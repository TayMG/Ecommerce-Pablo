import type { Pool, PoolClient } from 'pg';
import type { SiteContentPayload } from './contentSchema.js';
import { getDefaultContent } from './defaultContent.js';
import { consoleLogger, type LoggerLike } from '../lib/logger.js';

export interface ContentSnapshot {
  content: SiteContentPayload;
  revision: number;
  updatedAt: string;
}

interface ContentRow {
  content: SiteContentPayload;
  revision: number;
  updated_at: Date | string;
}

type ContentListener = (snapshot: ContentSnapshot) => void;

export class ContentConflictError extends Error {
  readonly current: ContentSnapshot;

  constructor(current: ContentSnapshot) {
    super('O conteúdo foi alterado por outra sessão.');
    this.name = 'ContentConflictError';
    this.current = current;
  }
}

function rowToSnapshot(row: ContentRow): ContentSnapshot {
  const updatedAt =
    row.updated_at instanceof Date
      ? row.updated_at.toISOString()
      : new Date(row.updated_at).toISOString();

  return {
    content: row.content,
    revision: Number(row.revision),
    updatedAt,
  };
}

const CONTENT_CHANNEL = 'obraviva_content_updated';
/** Rede de segurança: revalida o cache contra o banco mesmo sem NOTIFY. */
const CACHE_REVALIDATE_INTERVAL_MS = 15_000;

/**
 * Fonte única de verdade do conteúdo do site.
 *
 * - Mantém um cache em memória por instância (leituras não batem no banco).
 * - Invalida o cache de todas as instâncias via PostgreSQL LISTEN/NOTIFY.
 * - Revalida o cache ao reconectar o LISTEN e periodicamente (rede de
 *   segurança caso um NOTIFY seja perdido ou a conexão caia).
 * - Publica mudanças para os clientes conectados via SSE.
 * - Usa concorrência otimista (revisão) para impedir sobrescritas silenciosas.
 */
export class ContentService {
  private cache: ContentSnapshot | null = null;
  private readonly listeners = new Set<ContentListener>();
  private listenerClient: PoolClient | null = null;
  private listenerReconnectTimer: NodeJS.Timeout | null = null;
  private revalidateTimer: NodeJS.Timeout | null = null;
  private revalidateRunning = false;
  private closed = false;
  private readonly logger: LoggerLike;

  constructor(
    private readonly pool: Pool,
    logger?: LoggerLike,
  ) {
    this.logger = logger ?? consoleLogger;
  }

  async init(): Promise<void> {
    await this.getSnapshot();
    this.startRevalidateTimer();
    await this.startListener();
  }

  async getSnapshot(): Promise<ContentSnapshot> {
    if (this.cache) return this.cache;
    return this.loadFromDatabase();
  }

  async saveContent(
    content: SiteContentPayload,
    baseRevision: number,
    adminId: number,
  ): Promise<ContentSnapshot> {
    const result = await this.pool.query<ContentRow>(
      `UPDATE site_content
       SET content = $1::jsonb,
           revision = revision + 1,
           updated_at = NOW(),
           updated_by = $2
       WHERE id = 1 AND revision = $3
       RETURNING content, revision, updated_at`,
      [JSON.stringify(content), adminId, baseRevision],
    );

    if ((result.rowCount ?? 0) === 0) {
      const current = await this.loadFromDatabase();
      throw new ContentConflictError(current);
    }

    const snapshot = rowToSnapshot(result.rows[0]);
    await this.afterWrite(snapshot);
    return snapshot;
  }

  async resetContent(adminId: number): Promise<ContentSnapshot> {
    const defaults = getDefaultContent();
    const result = await this.pool.query<ContentRow>(
      `UPDATE site_content
       SET content = $1::jsonb,
           revision = revision + 1,
           updated_at = NOW(),
           updated_by = $2
       WHERE id = 1
       RETURNING content, revision, updated_at`,
      [JSON.stringify(defaults), adminId],
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Registro de conteúdo do site não encontrado.');
    }

    const snapshot = rowToSnapshot(result.rows[0]);
    await this.afterWrite(snapshot);
    return snapshot;
  }

  subscribe(listener: ContentListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async close(): Promise<void> {
    this.closed = true;
    if (this.revalidateTimer) {
      clearInterval(this.revalidateTimer);
      this.revalidateTimer = null;
    }
    if (this.listenerReconnectTimer) {
      clearTimeout(this.listenerReconnectTimer);
      this.listenerReconnectTimer = null;
    }
    const client = this.listenerClient;
    this.listenerClient = null;
    if (client) {
      try {
        await client.query('UNLISTEN *');
      } catch {
        // Conexão pode já estar encerrada.
      }
      try {
        client.release(true);
      } catch {
        // Ignora.
      }
    }
    this.listeners.clear();
  }

  private async loadFromDatabase(): Promise<ContentSnapshot> {
    const result = await this.pool.query<ContentRow>(
      'SELECT content, revision, updated_at FROM site_content WHERE id = 1',
    );

    if ((result.rowCount ?? 0) === 0) {
      const defaults = getDefaultContent();
      const inserted = await this.pool.query<ContentRow>(
        `INSERT INTO site_content (id, content, revision)
         VALUES (1, $1::jsonb, 1)
         ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
         RETURNING content, revision, updated_at`,
        [JSON.stringify(defaults)],
      );
      this.cache = rowToSnapshot(inserted.rows[0]);
      return this.cache;
    }

    this.cache = rowToSnapshot(result.rows[0]);
    return this.cache;
  }

  private async afterWrite(snapshot: ContentSnapshot): Promise<void> {
    this.cache = snapshot;
    this.emit(snapshot);
    try {
      await this.pool.query('SELECT pg_notify($1, $2)', [
        CONTENT_CHANNEL,
        JSON.stringify({ revision: snapshot.revision }),
      ]);
    } catch (error) {
      this.logger.warn(
        `[content] falha ao publicar NOTIFY: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private emit(snapshot: ContentSnapshot): void {
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (error) {
        this.logger.warn(
          `[content] erro em listener SSE: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  private async startListener(): Promise<void> {
    if (this.closed) return;

    let client: PoolClient | null = null;
    try {
      const connected = await this.pool.connect();
      client = connected;
      if (this.closed) {
        connected.release();
        return;
      }
      this.listenerClient = connected;

      connected.on('notification', (message) => {
        if (message.channel !== CONTENT_CHANNEL) return;
        void this.refreshFromDatabase('notify');
      });
      connected.on('error', (error) => {
        if (this.listenerClient !== connected) return;
        this.logger.warn(
          `[content] LISTEN desconectou (${error.message}); reconectando...`,
        );
        this.handleListenerFailure(connected);
      });
      connected.on('end', () => {
        if (this.listenerClient !== connected) return;
        this.listenerClient = null;
        if (!this.closed) this.scheduleListenerReconnect();
      });

      await connected.query(`LISTEN ${CONTENT_CHANNEL}`);
      // Ao (re)conectar, busca a revisão atual para não perder NOTIFYs do intervalo.
      await this.refreshFromDatabase('reconnect');
    } catch (error) {
      if (client && this.listenerClient === client) {
        this.listenerClient = null;
        try {
          client.release(true);
        } catch {
          // Ignora.
        }
      }
      this.logger.warn(
        `[content] não foi possível iniciar LISTEN: ${
          error instanceof Error ? error.message : String(error)
        }; tentando novamente.`,
      );
      this.scheduleListenerReconnect();
    }
  }

  private handleListenerFailure(client: PoolClient): void {
    if (this.listenerClient === client) this.listenerClient = null;
    try {
      client.release(true);
    } catch {
      // Ignora.
    }
    if (!this.closed) this.scheduleListenerReconnect();
  }

  private scheduleListenerReconnect(): void {
    if (this.closed || this.listenerReconnectTimer) return;
    this.listenerReconnectTimer = setTimeout(() => {
      this.listenerReconnectTimer = null;
      void this.startListener();
    }, 2000);
    this.listenerReconnectTimer.unref?.();
  }

  private startRevalidateTimer(): void {
    if (this.revalidateTimer || this.closed) return;
    this.revalidateTimer = setInterval(() => {
      if (this.closed || this.revalidateRunning) return;
      this.revalidateRunning = true;
      void this.refreshFromDatabase('poll').finally(() => {
        this.revalidateRunning = false;
      });
    }, CACHE_REVALIDATE_INTERVAL_MS);
    this.revalidateTimer.unref?.();
  }

  private async refreshFromDatabase(
    source: 'notify' | 'reconnect' | 'poll',
  ): Promise<void> {
    try {
      const result = await this.pool.query<ContentRow>(
        'SELECT content, revision, updated_at FROM site_content WHERE id = 1',
      );
      if ((result.rowCount ?? 0) === 0) return;
      const snapshot = rowToSnapshot(result.rows[0]);
      if (this.cache && snapshot.revision <= this.cache.revision) return;
      this.cache = snapshot;
      this.emit(snapshot);
    } catch (error) {
      // Falhas do poll periódico são silenciosas para não poluir logs em queda do banco;
      // notify/reconnect registram o aviso.
      if (source !== 'poll') {
        this.logger.warn(
          `[content] falha ao revalidar cache (${source}): ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }
}
