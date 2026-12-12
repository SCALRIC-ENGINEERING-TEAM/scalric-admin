import { Injectable } from '@nestjs/common';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { loadEnv } from '../../config/env.js';
import type { Role } from './permissions.js';

export interface Session {
  sid: string;
  /** Who: "env" for the bootstrap administrator, otherwise the user record id. */
  uid: string;
  email: string;
  role: Role;
  /** Expiry, in milliseconds since 1970. */
  exp: number;
  /** Last activity. A session idle for too long ends. */
  seen: number;
  /** Must choose a new password before anything else. */
  mc: boolean;
}

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const IDLE_LIMIT_MS = 30 * 60 * 1000;

/** Signed, tamper-proof session tokens. Logging out revokes a token before it expires. */
@Injectable()
export class SessionService {
  private readonly revoked = new Set<string>();
  private readonly fallbackSecret = randomBytes(32).toString('hex');

  private secret(): string {
    return loadEnv().SESSION_SECRET ?? this.fallbackSecret;
  }

  private sign(body: string): string {
    return createHmac('sha256', this.secret()).update(body).digest('base64url');
  }

  private encode(session: Session): string {
    const body = Buffer.from(JSON.stringify(session)).toString('base64url');
    return `${body}.${this.sign(body)}`;
  }

  issue(user: { uid: string; email: string; role: Role; mc: boolean }): {
    token: string;
    session: Session;
  } {
    const now = Date.now();
    const session: Session = {
      sid: randomBytes(16).toString('base64url'),
      ...user,
      exp: now + SESSION_TTL_MS,
      seen: now,
    };
    return { token: this.encode(session), session };
  }

  /** The same session with a fresh activity time. */
  touch(session: Session): string {
    return this.encode({ ...session, seen: Date.now() });
  }

  verify(token: string | undefined): Session | null {
    if (!token) return null;
    const [body, signature] = token.split('.');
    if (!body || !signature) return null;
    const expected = Buffer.from(this.sign(body));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      const session = JSON.parse(Buffer.from(body, 'base64url').toString()) as Session;
      const now = Date.now();
      if (
        session.exp < now ||
        now - session.seen > IDLE_LIMIT_MS ||
        this.revoked.has(session.sid)
      ) {
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  revoke(session: Session): void {
    this.revoked.add(session.sid);
  }
}
