import type { FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { AppConfig } from '../config/env.js';
import type { AuthService } from '../domain/authService.js';
import { AppError } from '../lib/errors.js';

export const SESSION_COOKIE = 'obraviva_admin_session';
export const CSRF_COOKIE = 'obraviva_admin_csrf';
export const CSRF_HEADER = 'x-csrf-token';

export type OriginGuard = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void>;
export type AdminGuard = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void>;
export type CsrfGuard = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void>;

export function generateCsrfToken(): string {
  return randomBytes(32).toString('base64url');
}

export function isValidCsrfToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 32 &&
    value.length <= 128 &&
    /^[A-Za-z0-9_-]+$/.test(value)
  );
}

/**
 * Garante o cookie CSRF (double-submit): o front lê o cookie e envia o valor
 * no header X-CSRF-Token nas ações administrativas. O cookie de sessão em si
 * continua HttpOnly e inacessível ao JavaScript.
 */
export function issueCsrfCookie(
  config: AppConfig,
  request: FastifyRequest,
  reply: FastifyReply,
  forceNew = false,
): string {
  const existing = request.cookies[CSRF_COOKIE];
  const token =
    !forceNew && isValidCsrfToken(existing) ? existing : generateCsrfToken();
  reply.setCookie(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: 'strict',
    secure: config.cookieSecure,
    path: '/api/admin',
    maxAge: config.sessionTtlHours * 60 * 60,
  });
  return token;
}

/** Exige que o cookie CSRF e o header X-CSRF-Token coincidam. */
export function verifyCsrf(): CsrfGuard {
  return async (request) => {
    const cookieToken = request.cookies[CSRF_COOKIE];
    const rawHeader = request.headers[CSRF_HEADER];
    const headerToken = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!isValidCsrfToken(cookieToken) || !isValidCsrfToken(headerToken)) {
      throw new AppError(
        403,
        'CSRF_TOKEN_INVALID',
        'Sessão de segurança expirada. Recarregue a página e tente novamente.',
      );
    }

    const a = Buffer.from(cookieToken);
    const b = Buffer.from(headerToken);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new AppError(
        403,
        'CSRF_TOKEN_INVALID',
        'Sessão de segurança expirada. Recarregue a página e tente novamente.',
      );
    }
  };
}

/**
 * Garante que a requisição veio de uma origem confiável (same-origin ou
 * origens permitidas em CORS_ORIGINS). Complementa os cookies SameSite=Strict
 * e a verificação de CSRF nas ações administrativas.
 */
export function verifyAdminOrigin(config: AppConfig): OriginGuard {
  return async (request) => {
    const fetchSite = request.headers['sec-fetch-site'];
    if (fetchSite === 'cross-site') {
      throw new AppError(403, 'FORBIDDEN_ORIGIN', 'Origem não permitida.');
    }

    const origin = request.headers.origin;
    if (!origin) return;

    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new AppError(403, 'FORBIDDEN_ORIGIN', 'Origem não permitida.');
    }

    const host = request.headers.host;
    if (host && parsed.host === host) return;
    if (config.corsOrigins.includes(origin)) return;

    throw new AppError(403, 'FORBIDDEN_ORIGIN', 'Origem não permitida.');
  };
}

/** Exige uma sessão válida do super admin e anexa os dados em request.admin. */
export function requireAdmin(authService: AuthService): AdminGuard {
  return async (request) => {
    const token = request.cookies[SESSION_COOKIE];
    const admin = token ? await authService.validateSession(token) : null;
    if (!admin) {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Sessão expirada ou inválida. Entre novamente no painel.',
      );
    }
    request.admin = admin;
  };
}
