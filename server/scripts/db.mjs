import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Sobe/derruba o PostgreSQL sempre usando o arquivo de ambiente seguro
 * (por padrão ~/.obraviva/env/.env), fora do repositório.
 */
function resolveEnvFile() {
  const explicit = process.env.OBRAVIVA_ENV_FILE?.trim();
  if (explicit) return resolve(explicit);

  const homeFile = join(homedir(), '.obraviva', 'env', '.env');
  if (existsSync(homeFile)) return homeFile;

  const localFile = resolve(process.cwd(), '.env');
  if (existsSync(localFile)) return localFile;

  return null;
}

const commands = {
  up: ['up', '-d', '--wait'],
  down: ['down'],
};

const action = process.argv[2] ?? 'up';
const command = commands[action];
if (!command) {
  console.error('Uso: node server/scripts/db.mjs [up|down]');
  process.exit(1);
}

const envFile = resolveEnvFile();
if (!envFile || !existsSync(envFile)) {
  console.error(
    `[db] Arquivo .env não encontrado. Coloque-o em ${join(
      homedir(),
      '.obraviva',
      'env',
      '.env',
    )} ou defina OBRAVIVA_ENV_FILE.`,
  );
  process.exit(1);
}

const result = spawnSync(
  process.env.DOCKER_BIN || 'docker',
  ['compose', '--env-file', envFile, ...command],
  { stdio: 'inherit', cwd: process.cwd() },
);

if (result.error) {
  console.error('[db] Não foi possível executar o Docker:', result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
