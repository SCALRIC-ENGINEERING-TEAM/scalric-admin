import { z } from 'zod';

/**
 * Every environment variable the admin backend reads, validated once at start-up.
 * In production the secrets and the API address are mandatory, so a misconfigured
 * deployment refuses to start instead of running unprotected.
 */
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    ADMIN_PORT: z.coerce.number().int().min(1).max(65535).default(5000),

    // scalric-api and the service account used to call it
    SCALRIC_API_URL: z.string().url().optional(),
    SCALRIC_API_ADMIN_CLIENT_ID: z.string().optional(),
    SCALRIC_API_ADMIN_CLIENT_SECRET: z.string().optional(),

    // The administrator. Generate the hash with `npm run hash-password -w backend`.
    ADMIN_EMAIL: z.string().trim().toLowerCase().email().optional(),
    ADMIN_PASSWORD_HASH: z.string().optional(),
    ADMIN_TOTP_SECRET: z
      .string()
      .regex(/^[A-Z2-7]{16,}$/, 'must be a base32 secret')
      .optional(),
    // Where the admin interface is served from. The only origin allowed to call this backend.
    ADMIN_WEB_ORIGIN: z.string().url().default('http://localhost:5173'),

    // Sessions, MFA and network access
    SESSION_SECRET: z.string().optional(),
    MFA_ISSUER: z.string().default('Scalric Admin'),
    ADMIN_IP_ALLOWLIST: z.string().optional(),

    SENTRY_DSN: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    const required = [
      'SCALRIC_API_URL',
      'SCALRIC_API_ADMIN_CLIENT_ID',
      'SCALRIC_API_ADMIN_CLIENT_SECRET',
      'SESSION_SECRET',
      'ADMIN_EMAIL',
      'ADMIN_PASSWORD_HASH',
      'ADMIN_TOTP_SECRET',
    ] as const;
    for (const key of required) {
      if (!env[key]) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'is required in production' });
      }
    }
    if (env.SESSION_SECRET && env.SESSION_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_SECRET'],
        message: 'must be at least 32 characters in production',
      });
    }
  });

export type Env = z.infer<typeof schema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return result.data;
}
