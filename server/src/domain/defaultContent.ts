import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  siteContentSchema,
  type SiteContentPayload,
} from './contentSchema.js';

let cachedSeed: SiteContentPayload | null = null;

function loadSeed(): SiteContentPayload {
  const seedPath = fileURLToPath(
    new URL('../../seed/default-content.json', import.meta.url),
  );
  const raw = readFileSync(seedPath, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  const result = siteContentSchema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(
      `Seed padrão inválido em ${seedPath}: ${details}. Rode "npm run seed:generate".`,
    );
  }
  return result.data;
}

/** Conteúdo padrão de fábrica (mesmo usado pelo front-end). */
export function getDefaultContent(): SiteContentPayload {
  if (!cachedSeed) {
    cachedSeed = loadSeed();
  }
  return structuredClone(cachedSeed);
}
