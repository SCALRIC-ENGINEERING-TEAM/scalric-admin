import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { loadEnv } from '../../config/env.js';
import { ScalricApiClient } from '../api-proxy/scalric-api.client.js';
import { hashPassword, verifyPassword } from './password.js';
import type { Role } from './permissions.js';

interface UserData {
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  totpSecret?: string;
  mustChangePassword?: boolean;
}

interface UserRecord {
  id: string;
  status: 'active' | 'disabled';
  data: UserData;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: 'active' | 'disabled';
  createdAt: string;
}

/** A person who passed the first check, ready for the code check. */
export interface LoginCandidate {
  uid: string;
  email: string;
  role: Role;
  totpSecret?: string;
  mustChangePassword: boolean;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const base32 = (bytes: Buffer) => {
  let bits = 0;
  let acc = 0;
  let out = '';
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(acc >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
};

const DUMMY_HASH = 'scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA$' + 'A'.repeat(86);

const toPublic = (r: UserRecord): PublicUser => ({
  id: r.id,
  email: r.data.email,
  name: r.data.name,
  role: r.data.role,
  status: r.status,
  createdAt: r.createdAt,
});

@Injectable()
export class UsersService {
  private readonly active = new Map<string, { until: number; ok: boolean }>();

  constructor(private readonly api: ScalricApiClient) {}

  private async all(): Promise<UserRecord[]> {
    return (await this.api.request<{ items: UserRecord[] }>('/admin/content/admin_user?limit=500'))
      .items;
  }

  /** Checks the password. The same work is done whether or not the email exists. */
  async verifyLogin(email: string, password: string): Promise<LoginCandidate | null> {
    const env = loadEnv();
    if (env.ADMIN_EMAIL && email === env.ADMIN_EMAIL) {
      const ok = env.ADMIN_PASSWORD_HASH
        ? await verifyPassword(password, env.ADMIN_PASSWORD_HASH)
        : false;
      return ok
        ? {
            uid: 'env',
            email,
            role: 'admin',
            totpSecret: env.ADMIN_TOTP_SECRET,
            mustChangePassword: false,
          }
        : null;
    }
    let user: UserRecord | undefined;
    try {
      user = (await this.all()).find((u) => u.data.email === email);
    } catch {
      user = undefined;
    }
    const ok = await verifyPassword(password, user?.data.passwordHash ?? DUMMY_HASH);
    if (!user || !ok || user.status !== 'active') return null;
    return {
      uid: user.id,
      email: user.data.email,
      role: user.data.role,
      totpSecret: user.data.totpSecret,
      mustChangePassword: user.data.mustChangePassword ?? false,
    };
  }

  /** Whether this session's person may still sign in. Looked up at most every 30 seconds. */
  async isActive(uid: string): Promise<boolean> {
    if (uid === 'env') return true;
    const cached = this.active.get(uid);
    if (cached && cached.until > Date.now()) return cached.ok;
    let ok: boolean;
    try {
      ok = (await this.all()).some((u) => u.id === uid && u.status === 'active');
    } catch {
      ok = cached?.ok ?? false;
    }
    this.active.set(uid, { until: Date.now() + 30_000, ok });
    return ok;
  }

  forget(uid: string) {
    this.active.delete(uid);
  }

  async list(): Promise<PublicUser[]> {
    return (await this.all()).map(toPublic);
  }

  private credentials() {
    return { password: randomBytes(12).toString('base64url'), totpSecret: base32(randomBytes(20)) };
  }

  private setup(email: string, totpSecret: string) {
    const issuer = loadEnv().MFA_ISSUER;
    return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${totpSecret}&issuer=${encodeURIComponent(issuer)}`;
  }

  /** The temporary password and authenticator key are shown once and never stored in plain form. */
  async create(input: { email: string; name: string; role: Role }) {
    const { password, totpSecret } = this.credentials();
    try {
      const record = await this.api.request<UserRecord>('/admin/content/admin_user', {
        method: 'POST',
        body: {
          data: {
            ...input,
            passwordHash: await hashPassword(password),
            totpSecret,
            mustChangePassword: true,
          },
        },
      });
      return {
        user: toPublic(record),
        temporaryPassword: password,
        totpSecret,
        otpauthUri: this.setup(input.email, totpSecret),
      };
    } catch (e) {
      if (e instanceof ConflictException)
        throw new ConflictException('This email already has an account');
      throw e;
    }
  }

  async update(id: string, change: { role?: Role; name?: string; status?: 'active' | 'disabled' }) {
    const { status, ...data } = change;
    const record = await this.api.request<UserRecord>(`/admin/content/admin_user/${id}`, {
      method: 'PATCH',
      body: { ...(Object.keys(data).length ? { data } : {}), ...(status ? { status } : {}) },
    });
    this.forget(id);
    return toPublic(record);
  }

  async resetCredentials(id: string) {
    const { password, totpSecret } = this.credentials();
    const record = await this.api.request<UserRecord>(`/admin/content/admin_user/${id}`, {
      method: 'PATCH',
      body: {
        data: {
          passwordHash: await hashPassword(password),
          totpSecret,
          mustChangePassword: true,
        },
      },
    });
    this.forget(id);
    return {
      user: toPublic(record),
      temporaryPassword: password,
      totpSecret,
      otpauthUri: this.setup(record.data.email, totpSecret),
    };
  }

  async changePassword(uid: string, current: string, next: string) {
    if (uid === 'env') {
      throw new BadRequestException('Change this password in the server settings.');
    }
    const record = (await this.all()).find((u) => u.id === uid);
    if (!record) throw new NotFoundException();
    if (!(await verifyPassword(current, record.data.passwordHash))) {
      throw new BadRequestException('The current password is not correct.');
    }
    await this.api.request(`/admin/content/admin_user/${uid}`, {
      method: 'PATCH',
      body: { data: { passwordHash: await hashPassword(next), mustChangePassword: false } },
    });
  }
}
