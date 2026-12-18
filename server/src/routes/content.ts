import type { FastifyInstance } from 'fastify';
import {
  ContentConflictError,
  type ContentService,
  type ContentSnapshot,
} from '../domain/contentService.js';
import {
  formatContentIssues,
  siteContentSchema,
} from '../domain/contentSchema.js';
import { AppError } from '../lib/errors.js';
import { formatContentEvent } from '../lib/sse.js';
import type { AdminGuard, CsrfGuard, OriginGuard } from './guards.js';

export interface ContentRoutesDeps {
  contentService: ContentService;
  requireAdmin: AdminGuard;
  verifyAdminOrigin: OriginGuard;
  verifyCsrf: CsrfGuard;
}

const MAX_CONTENT_BODY = 5 * 1024 * 1024;
const MAX_SSE_CONNECTIONS = 2_000;
const MAX_SSE_PER_IP = 50;
const SSE_HEARTBEAT_MS = 20_000;

function etagMatches(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  return header
    .split(',')
    .map((value) => value.trim())
    .some((value) => value === '*' || value === etag || value === `W/${etag}`);
}

export function registerContentRoutes(
  app: FastifyInstance,
  deps: ContentRoutesDeps,
): void {
  const { contentService } = deps;
  const activeStreams = new Set<() => void>();
  const streamsByIp = new Map<string, number>();

  app.get(
    '/content',
    {
      config: { rateLimit: { max: 600, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const snapshot = await contentService.getSnapshot();
      const etag = `"rev-${snapshot.revision}"`;
      reply.header('ETag', etag);
      reply.header('Cache-Control', 'no-cache');
      if (etagMatches(request.headers['if-none-match'], etag)) {
        return reply.code(304).send();
      }
      return reply.send(snapshot);
    },
  );

  /**
   * Fluxo SSE de atualizações do conteúdo: quando o admin salva, todos os
   * visitantes conectados recebem a nova versão sem recarregar a página.
   */
  app.get(
    '/content/events',
    {
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const ip = request.ip || 'unknown';
      const ipStreams = streamsByIp.get(ip) ?? 0;
      if (
        activeStreams.size >= MAX_SSE_CONNECTIONS ||
        ipStreams >= MAX_SSE_PER_IP
      ) {
        throw new AppError(
          503,
          'TOO_MANY_CONNECTIONS',
          'Muitas conexões em tempo real abertas. Tente novamente em instantes.',
        );
      }

      const snapshot = await contentService.getSnapshot();

      reply.hijack();
      const res = reply.raw;
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('retry: 3000\n\n');
      res.write(formatContentEvent(snapshot));

      let closed = false;
      let heartbeat: NodeJS.Timeout | null = null;
      let unsubscribe: (() => void) | null = null;

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        heartbeat = null;
        unsubscribe?.();
        unsubscribe = null;
        activeStreams.delete(cleanup);
        const remaining = (streamsByIp.get(ip) ?? 1) - 1;
        if (remaining <= 0) streamsByIp.delete(ip);
        else streamsByIp.set(ip, remaining);
        try {
          res.end();
        } catch {
          // Conexão já encerrada pelo cliente.
        }
      };

      activeStreams.add(cleanup);
      streamsByIp.set(ip, ipStreams + 1);

      unsubscribe = contentService.subscribe((next: ContentSnapshot) => {
        if (closed) return;
        try {
          res.write(formatContentEvent(next));
        } catch {
          cleanup();
        }
      });

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          res.write(`: ping ${Date.now()}\n\n`);
        } catch {
          cleanup();
        }
      }, SSE_HEARTBEAT_MS);
      heartbeat.unref?.();

      request.raw.on('close', cleanup);
      request.raw.on('error', cleanup);
      res.on('error', cleanup);
    },
  );

  app.put(
    '/admin/content',
    {
      bodyLimit: MAX_CONTENT_BODY,
      config: { rateLimit: { max: 120, timeWindow: '1 minute' } },
      preHandler: [deps.verifyAdminOrigin, deps.verifyCsrf, deps.requireAdmin],
    },
    async (request, reply) => {
      const admin = request.admin!;
      const body = request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new AppError(
          400,
          'BAD_REQUEST',
          'Envie um JSON com "baseRevision" e "content".',
        );
      }
      const { baseRevision, content } = body as {
        baseRevision?: unknown;
        content?: unknown;
      };
      if (
        typeof baseRevision !== 'number' ||
        !Number.isInteger(baseRevision) ||
        baseRevision < 1
      ) {
        throw new AppError(
          422,
          'VALIDATION_ERROR',
          'A revisão base do conteúdo é inválida.',
        );
      }

      const parsed = siteContentSchema.safeParse(content);
      if (!parsed.success) {
        const details = formatContentIssues(parsed.error.issues);
        throw new AppError(
          422,
          'VALIDATION_ERROR',
          details[0]
            ? `Revise o conteúdo: ${details[0].path || 'conteúdo'} — ${details[0].message}`
            : 'Revise o conteúdo antes de salvar.',
          details,
        );
      }

      try {
        const saved = await contentService.saveContent(
          parsed.data,
          baseRevision,
          admin.id,
        );
        return reply.send(saved);
      } catch (error) {
        if (error instanceof ContentConflictError) {
          return reply.code(409).send({
            error: {
              code: 'REVISION_CONFLICT',
              message: 'O conteúdo foi alterado por outra sessão.',
            },
            current: error.current,
          });
        }
        throw error;
      }
    },
  );

  app.post(
    '/admin/content/reset',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      preHandler: [deps.verifyAdminOrigin, deps.verifyCsrf, deps.requireAdmin],
    },
    async (request, reply) => {
      const admin = request.admin!;
      const snapshot = await contentService.resetContent(admin.id);
      return reply.send(snapshot);
    },
  );

  // Encerra os fluxos SSE quando o servidor estiver desligando.
  app.addHook('onClose', async () => {
    for (const cleanup of [...activeStreams]) {
      cleanup();
    }
  });
}
