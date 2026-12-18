import { createHash, randomBytes } from 'node:crypto';

/** Gera um token opaco de sessão (256 bits, seguro para URL). */
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Apenas o hash SHA-256 do token é salvo no banco. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
