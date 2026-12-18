import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Pool } from 'pg';
import { AppError } from '../lib/errors.js';

const newsletterBodySchema = z.object({
  email: z
    .string({
      required_error: 'Informe seu e-mail.',
      invalid_type_error: 'Informe seu e-mail.',
    })
    .trim()
    .min(1, 'Informe seu e-mail.')
    .max(254, 'E-mail muito longo.')
    .email('Informe um e-mail válido.'),
  source: z.string().trim().max(60).optional(),
});

export function registerNewsletterRoutes(app: FastifyInstance, pool: Pool): void {
  app.post(
    '/newsletter',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const parsed = newsletterBodySchema.safeParse(request.body);
      if (!parsed.success) {
        throw new AppError(
          422,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message ?? 'Informe um e-mail válido.',
        );
      }

      const email = parsed.data.email;
      const normalized = email.toLowerCase();
      const source = parsed.data.source || 'site';

      await pool.query(
        `INSERT INTO newsletter_subscribers (email, email_normalized, source, ip)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email_normalized) DO NOTHING`,
        [email, normalized, source, request.ip || null],
      );

      return reply.code(201).send({ ok: true });
    },
  );
}
