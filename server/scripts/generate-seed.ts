/**
 * Gera o seed do back-end a partir do conteúdo padrão do front-end.
 * Assim o site e a API compartilham exatamente os mesmos dados iniciais.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDefaultContent } from '../../src/data/defaultContent.ts';

const outputPath = fileURLToPath(
  new URL('../seed/default-content.json', import.meta.url),
);

mkdirSync(fileURLToPath(new URL('../seed/', import.meta.url)), {
  recursive: true,
});
writeFileSync(
  outputPath,
  `${JSON.stringify(createDefaultContent(), null, 2)}\n`,
  'utf8',
);
console.log(`Seed gerado em ${outputPath}`);
