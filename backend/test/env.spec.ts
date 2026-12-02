import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const productionBase = {
  NODE_ENV: 'production',
  SCALRIC_API_URL: 'https://api.example.com/v1',
  SCALRIC_API_ADMIN_CLIENT_ID: 'client-id',
  SCALRIC_API_ADMIN_CLIENT_SECRET: 'client-secret',
  SESSION_SECRET: 'x'.repeat(32),
};

describe('loadEnv', () => {
  it('applies safe defaults in development', () => {
    const env = loadEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.ADMIN_PORT).toBe(5000);
    expect(env.MFA_ISSUER).toBe('Scalric Admin');
  });

  it('accepts a complete production configuration', () => {
    expect(loadEnv(productionBase).NODE_ENV).toBe('production');
  });

  it('refuses to start in production without secrets', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(/SESSION_SECRET: is required/);
  });

  it('refuses a short session secret in production', () => {
    expect(() => loadEnv({ ...productionBase, SESSION_SECRET: 'short' })).toThrow(
      /at least 32 characters/,
    );
  });

  it('rejects a bad port', () => {
    expect(() => loadEnv({ ADMIN_PORT: 'abc' })).toThrow(/Invalid environment configuration/);
  });
});
