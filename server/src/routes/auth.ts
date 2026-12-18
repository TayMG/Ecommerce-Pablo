import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppConfig } from '../config/env.js';
import type { AuthService } from '../domain/authService.js';
import { AppError } from '../lib/errors.js';
import {
  CSRF_COOKIE,
  issueCsrfCookie,
  SESSION_COOKIE,
  type AdminGuard,
  type CsrfGuard,
  type OriginGuard,
} from './guards.js';

const loginBodySchema = z.object({
  password: z
    .string({ required_error: 'Digite a senha.' })
    .min(1, 'Digite a senha.')
    .max(256, 'Senha muito longa.'),
  username: z.string().trim().min(1).max(60).optional(),
});

const changePasswordBodySchema = z.object({
  currentPassword: z
    .string({ required_error: 'Informe a senha atual.' })
    .min(1, 'Informe a senha atual.')
    .max(256),
  newPassword: z
    .string({ required_error: 'Informe a nova senha.' })
    .min(1, 'Informe a nova senha.')
    .max(256),
});

function clientIp(request: FastifyRequest): string | undefined {
  return request.ip || undefined;
}

function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown,
  message: string,
): z.infer<T> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? message,
    );
  }
  return parsed.data;
}

export interface AuthRoutesDeps {
  config: AppConfig;
  authService: AuthService;
  requireAdmin: AdminGuard;
  verifyAdminOrigin: OriginGuard;
  verifyCsrf: CsrfGuard;
}

export function registerAuthRoutes(
  app: FastifyInstance,
  deps: AuthRoutesDeps,
): void {
  const { config, authService } = deps;

  function setSessionCookie(
    reply: FastifyReply,
    token: string,
    expiresAt: Date,
  ): void {
    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.cookieSecure,
      path: '/',
      expires: expiresAt,
    });
  }

  function clearSessionCookie(reply: FastifyReply): void {
    reply.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.cookieSecure,
      path: '/',
    });
  }

  function clearCsrfCookie(reply: FastifyReply): void {
    reply.clearCookie(CSRF_COOKIE, {
      httpOnly: false,
      sameSite: 'strict',
      secure: config.cookieSecure,
      path: '/api/admin',
    });
  }

  app.get(
    '/admin/session',
    {
      config: { rateLimit: { max: 120, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const csrfToken = issueCsrfCookie(config, request, reply);
      const token = request.cookies[SESSION_COOKIE];
      const admin = token ? await authService.validateSession(token) : null;
      if (admin) {
        return reply.send({
          authenticated: true as const,
          username: admin.username,
          mustChangePassword: admin.mustChangePassword,
          csrfToken,
        });
      }
      return reply.send({
        authenticated: false as const,
        usingInitialPassword: await authService.isUsingInitialPassword(),
        csrfToken,
      });
    },
  );

  app.post(
    '/admin/login',
    {
      config: { rateLimit: { max: 15, timeWindow: '5 minutes' } },
      preHandler: [deps.verifyAdminOrigin, deps.verifyCsrf],
    },
    async (request, reply) => {
      const body = parseBody(
        loginBodySchema,
        request.body,
        'Informe a senha para entrar.',
      );
      const username = body.username ?? config.adminUsername;
      const result = await authService.login(username, body.password, {
        ip: clientIp(request),
        userAgent: request.headers['user-agent'],
      });

      if (result.status === 'locked') {
        reply.header('Retry-After', String(result.retryAfterSeconds));
        throw new AppError(
          429,
          'TOO_MANY_ATTEMPTS',
          `Muitas tentativas sem sucesso. Aguarde ${Math.ceil(
            result.retryAfterSeconds / 60,
          )} minuto(s) para tentar novamente.`,
        );
      }
      if (result.status === 'invalid') {
        throw new AppError(
          401,
          'INVALID_CREDENTIALS',
          'Senha incorreta. Tente novamente.',
        );
      }

      setSessionCookie(reply, result.token, result.expiresAt);
      const csrfToken = issueCsrfCookie(config, request, reply, true);
      return reply.send({
        authenticated: true as const,
        username: result.user.username,
        mustChangePassword: result.user.mustChangePassword,
        csrfToken,
      });
    },
  );

  app.post(
    '/admin/logout',
    {
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
      preHandler: [deps.verifyAdminOrigin, deps.verifyCsrf],
    },
    async (request, reply) => {
      const token = request.cookies[SESSION_COOKIE];
      await authService.logout(token);
      clearSessionCookie(reply);
      clearCsrfCookie(reply);
      return reply.send({ ok: true });
    },
  );

  app.post(
    '/admin/password',
    {
      config: { rateLimit: { max: 10, timeWindow: '5 minutes' } },
      preHandler: [deps.verifyAdminOrigin, deps.verifyCsrf, deps.requireAdmin],
    },
    async (request, reply) => {
      const admin = request.admin!;
      const body = parseBody(
        changePasswordBodySchema,
        request.body,
        'Preencha a senha atual e a nova senha.',
      );
      const rotated = await authService.changePassword(
        admin,
        body.currentPassword,
        body.newPassword,
        {
          ip: clientIp(request),
          userAgent: request.headers['user-agent'],
        },
      );
      setSessionCookie(reply, rotated.token, rotated.expiresAt);
      const csrfToken = issueCsrfCookie(config, request, reply, true);
      return reply.send({ ok: true, mustChangePassword: false, csrfToken });
    },
  );
}
