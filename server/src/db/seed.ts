import type { Pool } from 'pg';
import { getDefaultContent } from '../domain/defaultContent.js';
import { hashPassword, validateNewPassword } from '../lib/password.js';
import type { LoggerLike } from '../lib/logger.js';

export interface SeedOptions {
  adminUsername: string;
  adminInitialPassword?: string;
  logger?: LoggerLike;
}

/**
 * Garante os dados mínimos para o site funcionar:
 * - usuário super admin ( somente se ainda não existir )
 * - conteúdo inicial do site ( somente se a tabela estiver vazia )
 *
 * Nenhuma senha padrão fica no código: a senha inicial vem do arquivo de
 * ambiente seguro e é obrigatória apenas na criação do primeiro admin.
 * É idempotente e seguro para várias instâncias iniciando ao mesmo tempo.
 */
export async function seedDatabase(
  pool: Pool,
  options: SeedOptions,
): Promise<void> {
  const { adminUsername, logger } = options;

  const existingAdmin = await pool.query<{ id: number }>(
    'SELECT id FROM admin_users WHERE username = $1',
    [adminUsername],
  );

  if ((existingAdmin.rowCount ?? 0) === 0) {
    const initialPassword = options.adminInitialPassword;
    if (!initialPassword) {
      throw new Error(
        'ADMIN_INITIAL_PASSWORD é obrigatória para criar o primeiro super admin. Defina-a no arquivo de ambiente seguro.',
      );
    }
    const passwordError = validateNewPassword(initialPassword);
    if (passwordError) {
      throw new Error(
        `ADMIN_INITIAL_PASSWORD inválida para criação do super admin: ${passwordError}`,
      );
    }

    const passwordHash = await hashPassword(initialPassword);
    await pool.query(
      `INSERT INTO admin_users (username, password_hash, must_change_password)
       VALUES ($1, $2, TRUE)
       ON CONFLICT (username) DO NOTHING`,
      [adminUsername, passwordHash],
    );
    logger?.info(
      `[seed] super admin "${adminUsername}" criado. Troque a senha inicial no primeiro acesso.`,
    );
  }

  const defaultContent = getDefaultContent();
  await pool.query(
    `INSERT INTO site_content (id, content, revision)
     VALUES (1, $1::jsonb, 1)
     ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(defaultContent)],
  );
}
