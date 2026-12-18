import type { AdminUser } from '../domain/authService.js';

declare module 'fastify' {
  interface FastifyRequest {
    admin?: AdminUser;
  }
}

export {};
