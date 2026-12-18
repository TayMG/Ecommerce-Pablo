import pg from 'pg';
import type { AppConfig } from '../config/env.js';

const { Pool, types } = pg;

// BIGINT (OID 20) volta como número — revisões e IDs cabem com folga em Number.
types.setTypeParser(20, (value) => Number(value));

export function createPool(config: AppConfig): pg.Pool {
  const pool = new Pool({
    connectionString: config.databaseUrl,
    max: config.pgPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Limites no servidor (cancela queries presas) e no cliente (evita espera infinita).
    statement_timeout: config.pgStatementTimeoutMs,
    query_timeout: config.pgQueryTimeoutMs,
    idle_in_transaction_session_timeout: 30_000,
    keepAlive: true,
    application_name: 'obraviva-api',
  });

  pool.on('error', (error) => {
    console.error('[db] erro em conexão ociosa do pool:', error.message);
  });

  return pool;
}
