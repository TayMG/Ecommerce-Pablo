import { z } from 'zod';
import { loadEnvFile } from './envFile.js';

loadEnvFile();

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  port: number;
  host: string;
  logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  databaseUrl: string;
  pgPoolMax: number;
  pgStatementTimeoutMs: number;
  pgQueryTimeoutMs: number;
  adminUsername: string;
  adminInitialPassword?: string;
  sessionTtlHours: number;
  cookieSecure: boolean;
  trustProxy: boolean;
  corsOrigins: string[];
}

function booleanFromEnv(defaultValue: boolean) {
  return z.preprocess((value) => {
    if (value === undefined || value === null || value === '') return defaultValue;
    if (typeof value === 'boolean') return value;
    if (typeof value !== 'string') return defaultValue;
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
    return defaultValue;
  }, z.boolean());
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_URL: z
    .string()
    .trim()
    .min(
      1,
      'DATABASE_URL é obrigatória. Configure o arquivo .env da Área de Trabalho (ou defina OBRAVIVA_ENV_FILE).',
    ),
  PG_POOL_MAX: z.coerce.number().int().min(1).max(100).default(20),
  PG_STATEMENT_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1_000)
    .max(120_000)
    .default(15_000),
  PG_QUERY_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1_000)
    .max(180_000)
    .default(20_000),
  ADMIN_USERNAME: z.string().trim().min(1).max(60).default('admin'),
  ADMIN_INITIAL_PASSWORD: z.preprocess(
    // Variável vazia (comum em Docker/systemd depois do primeiro acesso)
    // equivale a não definida: o admin existente continua válido.
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z
      .string()
      .min(
        12,
        'ADMIN_INITIAL_PASSWORD precisa ter ao menos 12 caracteres e ser definida no arquivo de ambiente.',
      )
      .max(128)
      .optional(),
  ),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(12),
  COOKIE_SECURE: booleanFromEnv(process.env.NODE_ENV === 'production'),
  TRUST_PROXY: booleanFromEnv(false),
  CORS_ORIGINS: z.string().optional(),
});

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuração de ambiente inválida: ${details}`);
  }

  const data = parsed.data;
  const isProduction = data.NODE_ENV === 'production';
  const rawCors =
    data.CORS_ORIGINS ??
    (isProduction
      ? ''
      : 'http://localhost:5173,http://127.0.0.1:5173');

  return {
    nodeEnv: data.NODE_ENV,
    isProduction,
    port: data.PORT,
    host: data.HOST,
    logLevel: data.LOG_LEVEL,
    databaseUrl: data.DATABASE_URL,
    pgPoolMax: data.PG_POOL_MAX,
    pgStatementTimeoutMs: data.PG_STATEMENT_TIMEOUT_MS,
    pgQueryTimeoutMs: data.PG_QUERY_TIMEOUT_MS,
    adminUsername: data.ADMIN_USERNAME,
    adminInitialPassword: data.ADMIN_INITIAL_PASSWORD,
    sessionTtlHours: data.SESSION_TTL_HOURS,
    cookieSecure: data.COOKIE_SECURE,
    trustProxy: data.TRUST_PROXY,
    corsOrigins: rawCors
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
