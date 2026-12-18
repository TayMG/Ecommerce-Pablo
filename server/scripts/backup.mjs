import { spawnSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import dotenv from 'dotenv';

/**
 * Backup lógico do PostgreSQL em formato custom (pg_dump), compactado.
 *
 * - Usa o mesmo arquivo de ambiente seguro da aplicação.
 * - Roda dentro do container (sem expor senha na linha de comando).
 * - Mantém os N backups mais recentes (OBRAVIVA_BACKUP_KEEP, padrão 14).
 *
 * Uso: node server/scripts/backup.mjs
 * Restauração (com a API parada):
 *   docker exec -i obraviva-postgres pg_restore -U "$POSTGRES_USER" \
 *     -d "$POSTGRES_DB" --clean --if-exists < arquivo.dump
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

const envFile = resolveEnvFile();
if (!envFile || !existsSync(envFile)) {
  console.error(
    '[backup] Arquivo .env não encontrado. Defina OBRAVIVA_ENV_FILE ou coloque-o na Área de Trabalho.',
  );
  process.exit(1);
}
dotenv.config({ path: envFile, quiet: true });

const user = process.env.POSTGRES_USER;
const database = process.env.POSTGRES_DB;
const container = process.env.POSTGRES_CONTAINER || 'obraviva-postgres';
const keep = Math.max(1, Number(process.env.OBRAVIVA_BACKUP_KEEP) || 14);
const backupDir = resolve(
  process.env.OBRAVIVA_BACKUP_DIR || join(homedir(), '.obraviva', 'backups'),
);

if (!user || !database) {
  console.error('[backup] POSTGRES_USER e POSTGRES_DB precisam estar definidos no .env.');
  process.exit(1);
}

const docker = process.env.DOCKER_BIN || 'docker';
const running = spawnSync(
  docker,
  ['inspect', '-f', '{{.State.Running}}', container],
  { encoding: 'utf8' },
);
if (running.status !== 0 || running.stdout.trim() !== 'true') {
  console.error(
    `[backup] O container "${container}" não está em execução. Suba o PostgreSQL (npm run db:up ou docker compose -f docker-compose.prod.yml up -d).`,
  );
  process.exit(1);
}

mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const target = join(backupDir, `obraviva-${stamp}.dump`);
const fd = openSync(target, 'w');

const dump = spawnSync(
  docker,
  [
    'exec',
    container,
    'pg_dump',
    '-U',
    user,
    '-d',
    database,
    '--format=custom',
    '--compress=9',
    '--no-owner',
    '--no-privileges',
  ],
  { stdio: ['ignore', fd, 'inherit'] },
);
closeSync(fd);

if (dump.error || dump.status !== 0) {
  console.error(
    `[backup] Falha ao gerar o backup${dump.error ? `: ${dump.error.message}` : ''}.`,
  );
  try {
    unlinkSync(target);
  } catch {
    // Ignora.
  }
  process.exit(1);
}

const sizeMb = (statSync(target).size / (1024 * 1024)).toFixed(2);
console.log(`[backup] OK: ${target} (${sizeMb} MB)`);

const old = readdirSync(backupDir)
  .filter((name) => /^obraviva-.*\.dump$/.test(name))
  .map((name) => ({ name, path: join(backupDir, name), mtime: statSync(join(backupDir, name)).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime)
  .slice(keep);

for (const file of old) {
  try {
    unlinkSync(file.path);
    console.log(`[backup] removido antigo: ${file.name}`);
  } catch {
    // Ignora.
  }
}
