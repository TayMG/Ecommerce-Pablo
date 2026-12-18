import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Sobe/derruba o PostgreSQL sempre usando o arquivo de ambiente seguro
 * fora do repositório (Área de Trabalho, ~/.obraviva/env/.env ou
 * OBRAVIVA_ENV_FILE).
 */
function resolveEnvFile() {
  const explicit = process.env.OBRAVIVA_ENV_FILE?.trim();
  if (explicit) return resolve(explicit);

  const home = homedir();
  const oneDrive = process.env.OneDrive?.trim();
  const candidates = [
    join(home, 'Desktop', '.env'),
    ...(oneDrive ? [join(oneDrive, 'Desktop', '.env')] : []),
    join(home, 'OneDrive', 'Desktop', '.env'),
    join(home, '.obraviva', 'env', '.env'),
    resolve(process.cwd(), '.env'),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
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
    `[db] Arquivo .env não encontrado. Coloque-o na Área de Trabalho (${join(
      homedir(),
      'Desktop',
      '.env',
    )}), em ${join(homedir(), '.obraviva', 'env', '.env')} ou defina OBRAVIVA_ENV_FILE.`,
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
