import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import type { ContentService } from '../domain/contentService.js';

async function checkDatabase(pool: Pool, timeoutMs = 2_000): Promise<boolean> {
  let timer: NodeJS.Timeout | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('database timeout')), timeoutMs);
    timer.unref?.();
  });
  try {
    await Promise.race([pool.query('SELECT 1'), timeout]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function registerHealthRoutes(
  app: FastifyInstance,
  pool: Pool,
  contentService: ContentService,
): void {
  app.get('/health', { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (_request, reply) => {
    const dbOk = await checkDatabase(pool);
    let revision: number | null = null;
    try {
      revision = (await contentService.getSnapshot()).revision;
    } catch {
      revision = null;
    }
    return reply.code(dbOk ? 200 : 503).send({
      status: dbOk ? 'ok' : 'degraded',
      db: dbOk ? 'ok' : 'unavailable',
      revision,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });
}
