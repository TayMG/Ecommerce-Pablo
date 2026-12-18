import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import dotenv from 'dotenv';

export const ENV_FILE_ENV_VAR = 'OBRAVIVA_ENV_FILE';

/**
 * Arquivo de ambiente padrão fora do repositório:
 *   ~/.obraviva/env/.env
 *
 * Ordem de resolução:
 *   1. OBRAVIVA_ENV_FILE (caminho explícito)
 *   2. ~/.obraviva/env/.env (padrão desta máquina/servidor)
 *   3. .env na raiz do projeto (fallback para outros desenvolvedores)
 *
 * O arquivo do projeto nunca deve ser commitado — apenas .env.example.
 */
export function resolveEnvFile(explicitPath?: string): string | null {
  const explicit = explicitPath?.trim();
  if (explicit) return resolve(explicit);

  const homeFile = join(homedir(), '.obraviva', 'env', '.env');
  if (existsSync(homeFile)) return homeFile;

  const localFile = resolve(process.cwd(), '.env');
  if (existsSync(localFile)) return localFile;

  return null;
}

/** Carrega o arquivo de ambiente sem sobrescrever variáveis já definidas pelo processo. */
export function loadEnvFile(): string | null {
  const explicit = process.env[ENV_FILE_ENV_VAR]?.trim();
  const file = resolveEnvFile(explicit);
  if (!file) return null;

  if (!existsSync(file)) {
    if (explicit) {
      throw new Error(`Arquivo definido em ${ENV_FILE_ENV_VAR} não encontrado: ${file}`);
    }
    return null;
  }

  dotenv.config({ path: file, quiet: true, override: false });
  return file;
}
