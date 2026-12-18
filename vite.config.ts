import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import dotenv from 'dotenv';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O arquivo real de ambiente fica fora do repositório (por padrão em
// ~/.obraviva/env/.env). Nenhum segredo é exposto ao front-end: aqui só
// lemos a variável opcional VITE_API_PROXY_TARGET (endereço local do proxy).
function loadEnvFile(): void {
  const explicit = process.env.OBRAVIVA_ENV_FILE?.trim();
  const candidates = explicit
    ? [resolve(explicit)]
    : [
        join(homedir(), '.obraviva', 'env', '.env'),
        resolve(process.cwd(), '.env'),
      ];
  const file = candidates.find((candidate) => existsSync(candidate));
  if (file) dotenv.config({ path: file, quiet: true, override: false });
}

loadEnvFile();

const apiPort = process.env.PORT?.trim() || '3000';
const apiTarget =
  process.env.VITE_API_PROXY_TARGET?.trim() || `http://127.0.0.1:${apiPort}`;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: false,
        timeout: 0,
        proxyTimeout: 0,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: false,
        timeout: 0,
        proxyTimeout: 0,
      },
    },
  },
});
