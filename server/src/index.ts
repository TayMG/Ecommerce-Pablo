import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import { loadConfig } from './config/env.js';
import { runMigrations, waitForDatabase } from './db/migrate.js';
import { createPool } from './db/pool.js';
import { seedDatabase } from './db/seed.js';
import { AuthService } from './domain/authService.js';
import { ContentService } from './domain/contentService.js';
import type { LoggerLike } from './lib/logger.js';

const SESSION_CLEANUP_INTERVAL_MS = 30 * 60 * 1000;

const log: LoggerLike = {
  info: (message) => console.log(message),
  warn: (message) => console.warn(message),
  error: (message) => console.error(message),
};

async function main(): Promise<void> {
  const config = loadConfig();
  const pool = createPool(config);

  let app: FastifyInstance | null = null;
  let contentService: ContentService | null = null;
  let cleanupTimer: NodeJS.Timeout | null = null;
  let shuttingDown = false;

  async function shutdown(signal: string, exitCode = 0): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    if (cleanupTimer) clearInterval(cleanupTimer);
    log.info(`[api] encerrando (${signal})...`);
    const timeout = setTimeout(() => process.exit(exitCode), 8_000);
    timeout.unref?.();
    try {
      if (app) await app.close();
    } catch (error) {
      log.warn(
        `[api] erro ao fechar servidor HTTP: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    try {
      if (contentService) await contentService.close();
    } catch {
      // Ignora erros de fechamento do LISTEN.
    }
    try {
      await pool.end();
    } catch {
      // Ignora erros de fechamento do pool.
    }
    if (timeout) clearTimeout(timeout);
    process.exit(exitCode);
  }

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    const message =
      reason instanceof Error ? reason.stack ?? reason.message : String(reason);
    log.error(`[api] promise rejeitada sem tratamento: ${message}`);
    void shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (error) => {
    log.error(`[api] exceção não tratada: ${error.stack ?? error.message}`);
    void shutdown('uncaughtException', 1);
  });

  try {
    // 1) Banco disponível
    await waitForDatabase(pool, 40, log);

    // 2) Estrutura e dados iniciais (idempotentes e seguros para múltiplas instâncias)
    await runMigrations(pool, log);
    await seedDatabase(pool, {
      adminUsername: config.adminUsername,
      adminInitialPassword: config.adminInitialPassword,
      logger: log,
    });

    // 3) Serviços de domínio
    const authService = new AuthService(pool, config);
    await authService.init();

    contentService = new ContentService(pool, log);
    await contentService.init();

    if (await authService.isUsingInitialPassword()) {
      log.warn(
        '[segurança] O super admin ainda usa a senha inicial. Entre em /admin e troque a senha em "Segurança e backup".',
      );
    }
    if (config.isProduction && !config.cookieSecure) {
      log.warn(
        '[segurança] NODE_ENV=production com COOKIE_SECURE=false. Use HTTPS e COOKIE_SECURE=true em produção.',
      );
    }

    // 4) Aplicação HTTP
    app = await buildApp({ config, pool, authService, contentService });

    cleanupTimer = setInterval(() => {
      void authService.purgeExpiredSessions().catch((error: unknown) => {
        log.warn(
          `[api] falha ao limpar sessões expiradas: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
    }, SESSION_CLEANUP_INTERVAL_MS);
    cleanupTimer.unref();

    await app.listen({ port: config.port, host: config.host });
    log.info(
      `[api] ObraViva API pronta em http://${config.host}:${config.port} (${config.nodeEnv}).`,
    );
  } catch (error) {
    log.error(
      `[api] falha na inicialização: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    if (app) {
      try {
        await app.close();
      } catch {
        // Ignora.
      }
    }
    if (contentService) {
      try {
        await contentService.close();
      } catch {
        // Ignora.
      }
    }
    try {
      await pool.end();
    } catch {
      // Ignora.
    }
    process.exit(1);
  }
}

void main();
