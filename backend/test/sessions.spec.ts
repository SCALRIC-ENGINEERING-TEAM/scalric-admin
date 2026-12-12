import { describe, expect, it } from 'vitest';
import { LoginThrottle } from '../src/modules/sessions/login-throttle.js';
import { hashPassword, verifyPassword } from '../src/modules/sessions/password.js';
import { SessionService } from '../src/modules/sessions/session.service.js';
import { totpCode, verifyTotp } from '../src/modules/sessions/totp.js';

describe('password hashing', () => {
  it('accepts the right password and refuses others', async () => {
    const stored = await hashPassword('a long passphrase 42');
    expect(await verifyPassword('a long passphrase 42', stored)).toBe(true);
    expect(await verifyPassword('a long passphrase 43', stored)).toBe(false);
  });

  it('refuses a stored value it cannot read', async () => {
    expect(await verifyPassword('x', 'plain-text')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$1$a$b')).toBe(false);
  });
});

describe('authenticator codes', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const now = 1_700_000_000_000;

  it('matches the RFC 6238 test vector', () => {
    // RFC 6238 SHA-1 secret "12345678901234567890", time 59s, 6 digits: 287082
    expect(totpCode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1)).toBe('287082');
  });

  it('accepts the current code and one step of drift, nothing else', () => {
    const step = Math.floor(now / 30_000);
    expect(verifyTotp(secret, totpCode(secret, step), now)).toBe(true);
    expect(verifyTotp(secret, totpCode(secret, step - 1), now)).toBe(true);
    expect(verifyTotp(secret, totpCode(secret, step + 5), now)).toBe(false);
    expect(verifyTotp(secret, 'abcdef', now)).toBe(false);
  });
});

describe('sessions', () => {
  it('verifies its own tokens and rejects tampered or revoked ones', () => {
    const sessions = new SessionService();
    const { token, session } = sessions.issue({
      uid: 'env',
      email: 'admin@example.com',
      role: 'admin',
      mc: false,
    });
    expect(sessions.verify(token)?.email).toBe('admin@example.com');
    expect(sessions.verify(`${token}x`)).toBeNull();
    expect(sessions.verify(undefined)).toBeNull();
    sessions.revoke(session);
    expect(sessions.verify(token)).toBeNull();
  });

  it('ends a session that has sat idle too long', () => {
    const sessions = new SessionService();
    const { token } = sessions.issue({ uid: 'env', email: 'a@b.co', role: 'admin', mc: false });
    const real = Date.now;
    Date.now = () => real() + 31 * 60 * 1000;
    try {
      expect(sessions.verify(token)).toBeNull();
    } finally {
      Date.now = real;
    }
  });
});

describe('login throttle', () => {
  it('locks after five failures and forgets after the window', () => {
    const throttle = new LoginThrottle();
    for (let i = 0; i < 5; i += 1) throttle.fail('1.1.1.1', 1000);
    expect(throttle.isLocked('1.1.1.1', 2000)).toBe(true);
    expect(throttle.isLocked('2.2.2.2', 2000)).toBe(false);
    expect(throttle.isLocked('1.1.1.1', 1000 + 16 * 60 * 1000)).toBe(false);
  });
});
