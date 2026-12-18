import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyServerOptions,
} from 'fastify';
import fastifyCompress from '@fastify/compress';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import type { Pool } from 'pg';
import type { AppConfig } from './config/env.js';
import type { AuthService } from './domain/authService.js';
import type { ContentService } from './domain/contentService.js';
import { AppError, isAppError } from './lib/errors.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerContentRoutes } from './routes/content.js';
import { requireAdmin, verifyAdminOrigin, verifyCsrf } from './routes/guards.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerNewsletterRoutes } from './routes/newsletter.js';

export interface BuildAppDeps {
  config: AppConfig;
  pool: Pool;
  authService: AuthService;
  contentService: ContentService;
  /** Sobrescreve a detecção automática da pasta dist/ (útil em testes). */
  serveStatic?: boolean;
}

function buildLoggerOptions(config: AppConfig): FastifyServerOptions['logger'] {
  if (config.logLevel === 'silent') return false;
  const redact = {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
    ],
    censor: '[redacted]',
  };
  if (config.nodeEnv === 'development') {
    return {
      level: config.logLevel,
      redact,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
        },
      },
    };
  }
  return { level: config.logLevel, redact };
}

function errorBody(
  code: string,
  message: string,
  details?: unknown,
): { error: { code: string; message: string; details?: unknown } } {
  return {
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}

export async function buildApp(deps: BuildAppDeps): Promise<FastifyInstance> {
  const { config, pool, authService, contentService } = deps;
  const app = Fastify({
    logger: buildLoggerOptions(config),
    trustProxy: config.trustProxy,
    bodyLimit: 5 * 1024 * 1024,
    requestTimeout: 15_000,
    connectionTimeout: 10_000,
    keepAliveTimeout: 65_000,
  });

  // ---------- Segurança, CORS, compressão, cookies e rate limit ----------
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'"],
        upgradeInsecureRequests: config.cookieSecure ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    xFrameOptions: { action: 'deny' },
    strictTransportSecurity: config.cookieSecure
      ? { maxAge: 31_536_000, includeSubDomains: true }
      : false,
  });

  await app.register(fastifyCors, {
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'If-None-Match', 'Cache-Control', 'X-CSRF-Token'],
    exposedHeaders: ['ETag', 'Retry-After'],
    maxAge: 600,
  });

  await app.register(fastifyCompress, {
    global: true,
    threshold: 1024,
    encodings: ['br', 'gzip', 'deflate'],
  });

  await app.register(fastifyCookie);

  await app.register(fastifyRateLimit, {
    global: false,
    errorResponseBuilder: () =>
      new AppError(
        429,
        'RATE_LIMITED',
        'Muitas requisições em pouco tempo. Aguarde alguns instantes e tente novamente.',
      ),
  });

  // Respostas do painel e autenticação nunca devem ser cacheadas.
  app.addHook('onSend', async (request, reply, payload) => {
    if (
      request.url.startsWith('/api/admin/') ||
      request.url === '/api/admin'
    ) {
      reply.header('Cache-Control', 'no-store');
      reply.header('Pragma', 'no-cache');
    }
    return payload;
  });

  // ---------- Tratamento uniforme de erros ----------
  app.setErrorHandler((error, request, reply) => {
    if (isAppError(error)) {
      return reply
        .code(error.statusCode)
        .send(errorBody(error.code, error.message, error.details));
    }

    const err = error as FastifyError & { code?: string };
    const statusCode =
      typeof err.statusCode === 'number' &&
      err.statusCode >= 400 &&
      err.statusCode <= 599
        ? err.statusCode
        : 500;

    if (statusCode === 429) {
      return reply
        .code(429)
        .send(
          errorBody(
            'RATE_LIMITED',
            'Muitas requisições em pouco tempo. Aguarde alguns instantes e tente novamente.',
          ),
        );
    }
    if (statusCode === 413) {
      return reply
        .code(413)
        .send(
          errorBody(
            'PAYLOAD_TOO_LARGE',
            'O conteúdo enviado ultrapassa o limite permitido.',
          ),
        );
    }
    if (statusCode === 415) {
      return reply
        .code(415)
        .send(
          errorBody(
            'UNSUPPORTED_MEDIA_TYPE',
            'Envie a requisição com Content-Type: application/json.',
          ),
        );
    }
    if (statusCode === 400) {
      const isJsonError =
        err.code === 'FST_ERR_CTP_INVALID_JSON_BODY' ||
        /json/i.test(err.message ?? '');
      return reply
        .code(400)
        .send(
          errorBody(
            isJsonError ? 'INVALID_JSON' : 'BAD_REQUEST',
            isJsonError
              ? 'O corpo da requisição não é um JSON válido.'
              : 'Requisição inválida.',
          ),
        );
    }
    if (statusCode >= 500) {
      request.log.error({ err: error }, 'erro interno não tratado');
      return reply
        .code(500)
        .send(
          errorBody(
            'INTERNAL_ERROR',
            'Erro interno no servidor. Tente novamente em instantes.',
          ),
        );
    }
    return reply
      .code(statusCode)
      .send(
        errorBody(
          typeof err.code === 'string' ? err.code : 'REQUEST_ERROR',
          err.message || 'Não foi possível processar a requisição.',
        ),
      );
  });

  // ---------- Rotas da API ----------
  const adminGuard = requireAdmin(authService);
  const originGuard = verifyAdminOrigin(config);
  const csrfGuard = verifyCsrf();

  await app.register(
    async (api) => {
      registerHealthRoutes(api, pool, contentService);
      registerNewsletterRoutes(api, pool);
      registerContentRoutes(api, {
        contentService,
        requireAdmin: adminGuard,
        verifyAdminOrigin: originGuard,
        verifyCsrf: csrfGuard,
      });
      registerAuthRoutes(api, {
        config,
        authService,
        requireAdmin: adminGuard,
        verifyAdminOrigin: originGuard,
        verifyCsrf: csrfGuard,
      });
    },
    { prefix: '/api' },
  );

  // ---------- Front-end estático (build de produção) ----------
  const staticDir = resolve(process.cwd(), 'dist');
  const indexFile = join(staticDir, 'index.html');
  const serveStatic = deps.serveStatic ?? existsSync(indexFile);

  if (serveStatic) {
    await app.register(fastifyStatic, {
      root: staticDir,
      prefix: '/',
      index: ['index.html'],
      cacheControl: true,
      maxAge: 0,
      setHeaders(reply, filePath) {
        if (/[/\\]assets[/\\]/.test(filePath)) {
          reply.header('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          reply.header('Cache-Control', 'no-cache');
        }
      },
    });
  }

  app.setNotFoundHandler((request, reply) => {
    const url = request.url;
    const isApi = url === '/api' || url.startsWith('/api/') || url.startsWith('/api?');
    if (isApi) {
      return reply
        .code(404)
        .send(errorBody('NOT_FOUND', 'Rota da API não encontrada.'));
    }
    if (
      serveStatic &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      !url.startsWith('/assets/')
    ) {
      return reply
        .code(200)
        .header('Cache-Control', 'no-cache')
        .sendFile('index.html');
    }
    return reply
      .code(404)
      .send(errorBody('NOT_FOUND', 'Página não encontrada.'));
  });

  return app;
}
