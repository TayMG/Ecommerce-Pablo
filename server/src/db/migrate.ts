import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool } from 'pg';
import type { LoggerLike } from '../lib/logger.js';

const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../migrations/', import.meta.url),
);
const MIGRATION_LOCK_ID = 948372615;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Aguarda o PostgreSQL aceitar conexões (ex.: enquanto o container sobe).
 * Evita corrida de inicialização entre API e banco.
 */
export async function waitForDatabase(
  pool: Pool,
  attempts = 20,
  logger?: LoggerLike,
): Promise<void> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const client = await pool.connect();
      try {
        await client.query('SELECT 1');
      } finally {
        client.release();
      }
      return;
    } catch (error) {
      lastError = error;
      logger?.warn(
        `[db] PostgreSQL indisponível (tentativa ${attempt}/${attempts}); aguardando...`,
      );
      await sleep(Math.min(1500, 250 * attempt));
    }
  }
  const reason =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(
    `Não foi possível conectar ao PostgreSQL após ${attempts} tentativas: ${reason}. Verifique DATABASE_URL e execute "npm run db:up".`,
  );
}

/**
 * Aplica migrações SQL pendentes em ordem, com advisory lock para que
 * múltiplas instâncias da API possam iniciar ao mesmo tempo com segurança.
 */
export async function runMigrations(
  pool: Pool,
  logger?: LoggerLike,
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const files = (await readdir(MIGRATIONS_DIR))
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query<{ checksum: string }>(
        'SELECT checksum FROM schema_migrations WHERE filename = $1',
        [file],
      );

      if ((existing.rowCount ?? 0) > 0) {
        if (existing.rows[0].checksum !== checksum) {
          logger?.warn(
            `[db] a migração ${file} mudou depois de aplicada; a versão do banco foi mantida.`,
          );
        }
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)',
          [file, checksum],
        );
        await client.query('COMMIT');
        logger?.info(`[db] migração aplicada: ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]);
    } catch {
      // A conexão será descartada; o lock de sessão é liberado pelo Postgres.
    }
    client.release();
  }
}
