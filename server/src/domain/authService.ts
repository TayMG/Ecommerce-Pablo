import type { Pool } from 'pg';
import type { AppConfig } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { hashPassword, validateNewPassword, verifyPassword } from '../lib/password.js';
import { generateSessionToken, hashToken } from '../lib/tokens.js';

export interface AdminUser {
  id: number;
  username: string;
  mustChangePassword: boolean;
  tokenHash: string;
}

export interface LoginMeta {
  ip?: string;
  userAgent?: string;
}

export type LoginResult =
  | {
      status: 'ok';
      token: string;
      expiresAt: Date;
      user: { id: number; username: string; mustChangePassword: boolean };
    }
  | { status: 'invalid' }
  | { status: 'locked'; retryAfterSeconds: number };

interface AdminRow {
  id: number;
  username: string;
  password_hash: string;
  must_change_password: boolean;
  failed_login_attempts: number;
  locked_until: Date | null;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 5;

function normalizeUserAgent(value: string | undefined): string | null {
  if (!value) return null;
  return value.slice(0, 400);
}

/**
 * Autenticação do super admin:
 * - senha com scrypt + salt (nunca em texto puro);
 * - sessões opacas com hash no banco e expiração;
 * - bloqueio temporário após tentativas repetidas de senha errada.
 */
export class AuthService {
  private dummyHash: string | null = null;

  constructor(
    private readonly pool: Pool,
    private readonly config: AppConfig,
  ) {}

  /** Pré-calcula um hash fictício para igualar o tempo de login de usuário inexistente. */
  async init(): Promise<void> {
    if (!this.dummyHash) {
      this.dummyHash = await hashPassword(generateSessionToken());
    }
  }

  async login(
    username: string,
    password: string,
    meta: LoginMeta = {},
  ): Promise<LoginResult> {
    const result = await this.pool.query<AdminRow>(
      `SELECT id, username, password_hash, must_change_password,
              failed_login_attempts, locked_until
         FROM admin_users
        WHERE username = $1`,
      [username],
    );

    const row = result.rows[0];
    if (!row) {
      await this.verifyDummy(password);
      return { status: 'invalid' };
    }

    const now = Date.now();
    if (row.locked_until && row.locked_until.getTime() > now) {
      return {
        status: 'locked',
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((row.locked_until.getTime() - now) / 1000),
        ),
      };
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      const failed = await this.pool.query<{
        failed_login_attempts: number;
        locked_until: Date | null;
      }>(
        `UPDATE admin_users
            SET failed_login_attempts = CASE
                  WHEN failed_login_attempts + 1 >= $2 THEN 0
                  ELSE failed_login_attempts + 1
                END,
                locked_until = CASE
                  WHEN failed_login_attempts + 1 >= $2
                    THEN NOW() + ($3 * INTERVAL '1 minute')
                  ELSE locked_until
                END,
                updated_at = NOW()
          WHERE id = $1
          RETURNING failed_login_attempts, locked_until`,
        [row.id, MAX_FAILED_ATTEMPTS, LOCK_MINUTES],
      );
      const updated = failed.rows[0];
      const lockedUntil = updated?.locked_until;
      if (lockedUntil && lockedUntil.getTime() > now + 1000) {
        return {
          status: 'locked',
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((lockedUntil.getTime() - now) / 1000),
          ),
        };
      }
      return { status: 'invalid' };
    }

    const token = generateSessionToken();
    const expiresAt = new Date(
      Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000,
    );

    await this.pool.query(
      `UPDATE admin_users
          SET failed_login_attempts = 0,
              locked_until = NULL,
              updated_at = NOW()
        WHERE id = $1`,
      [row.id],
    );

    await this.pool.query(
      `INSERT INTO admin_sessions (user_id, token_hash, user_agent, ip, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        row.id,
        hashToken(token),
        normalizeUserAgent(meta.userAgent),
        meta.ip ?? null,
        expiresAt,
      ],
    );

    // Limpeza oportunista de sessões vencidas (usa índice em expires_at).
    void this.purgeExpiredSessions().catch(() => undefined);

    return {
      status: 'ok',
      token,
      expiresAt,
      user: {
        id: row.id,
        username: row.username,
        mustChangePassword: row.must_change_password,
      },
    };
  }

  async validateSession(token: string): Promise<AdminUser | null> {
    if (!token || token.length < 20 || token.length > 200) return null;
    const tokenHash = hashToken(token);
    const result = await this.pool.query<{
      id: number;
      username: string;
      must_change_password: boolean;
    }>(
      `SELECT u.id, u.username, u.must_change_password
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.user_id
        WHERE s.token_hash = $1
          AND s.expires_at > NOW()`,
      [tokenHash],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      mustChangePassword: row.must_change_password,
      tokenHash,
    };
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.pool.query('DELETE FROM admin_sessions WHERE token_hash = $1', [
      hashToken(token),
    ]);
  }

  async changePassword(
    admin: AdminUser,
    currentPassword: string,
    newPassword: string,
    meta: LoginMeta = {},
  ): Promise<{ token: string; expiresAt: Date }> {
    const validationError = validateNewPassword(newPassword);
    if (validationError) {
      throw new AppError(422, 'WEAK_PASSWORD', validationError);
    }
    if (newPassword === currentPassword) {
      throw new AppError(
        422,
        'SAME_PASSWORD',
        'A nova senha precisa ser diferente da senha atual.',
      );
    }
    if (newPassword.toLowerCase() === admin.username.toLowerCase()) {
      throw new AppError(
        422,
        'WEAK_PASSWORD',
        'A nova senha não pode ser igual ao nome de usuário.',
      );
    }
    if (
      this.config.adminInitialPassword &&
      newPassword === this.config.adminInitialPassword
    ) {
      throw new AppError(
        422,
        'DEFAULT_PASSWORD_NOT_ALLOWED',
        'Escolha uma senha diferente da senha inicial fornecida na configuração.',
      );
    }

    const result = await this.pool.query<{ password_hash: string }>(
      'SELECT password_hash FROM admin_users WHERE id = $1',
      [admin.id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new AppError(401, 'UNAUTHORIZED', 'Sessão inválida.');
    }

    const currentOk = await verifyPassword(currentPassword, row.password_hash);
    if (!currentOk) {
      throw new AppError(
        400,
        'INVALID_CURRENT_PASSWORD',
        'A senha atual não confere.',
      );
    }

    if (await verifyPassword(newPassword, row.password_hash)) {
      throw new AppError(
        422,
        'SAME_PASSWORD',
        'A nova senha precisa ser diferente da senha atual.',
      );
    }

    const passwordHash = await hashPassword(newPassword);
    const token = generateSessionToken();
    const expiresAt = new Date(
      Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000,
    );

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `UPDATE admin_users
            SET password_hash = $2,
                must_change_password = FALSE,
                failed_login_attempts = 0,
                locked_until = NULL,
                updated_at = NOW()
          WHERE id = $1`,
        [admin.id, passwordHash],
      );
      // Invalida todas as sessões antigas (inclusive a atual) e emite uma nova.
      await client.query('DELETE FROM admin_sessions WHERE user_id = $1', [
        admin.id,
      ]);
      await client.query(
        `INSERT INTO admin_sessions (user_id, token_hash, user_agent, ip, expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          admin.id,
          hashToken(token),
          normalizeUserAgent(meta.userAgent),
          meta.ip ?? null,
          expiresAt,
        ],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }

    return { token, expiresAt };
  }

  /** Indica se o admin ainda está com a senha inicial (para orientar o primeiro acesso). */
  async isUsingInitialPassword(): Promise<boolean> {
    const result = await this.pool.query<{ must_change_password: boolean }>(
      'SELECT must_change_password FROM admin_users WHERE username = $1',
      [this.config.adminUsername],
    );
    return result.rows[0]?.must_change_password ?? false;
  }

  async purgeExpiredSessions(): Promise<void> {
    await this.pool.query('DELETE FROM admin_sessions WHERE expires_at < NOW()');
  }

  private async verifyDummy(password: string): Promise<void> {
    if (!this.dummyHash) {
      this.dummyHash = await hashPassword(generateSessionToken());
    }
    await verifyPassword(password, this.dummyHash);
  }
}
