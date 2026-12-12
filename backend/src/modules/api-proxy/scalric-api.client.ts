import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { loadEnv } from '../../config/env.js';

/** The only door to scalric-api. Sends the admin key and never passes the browser's own headers on. */
@Injectable()
export class ScalricApiClient {
  async request<T>(
    path: string,
    init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {},
  ): Promise<T> {
    const env = loadEnv();
    const key = env.SCALRIC_API_ADMIN_CLIENT_SECRET;
    if (!env.SCALRIC_API_URL || !key) {
      throw new BadGatewayException('The Scalric API is not connected yet.');
    }
    let res: Response;
    try {
      res = await fetch(`${env.SCALRIC_API_URL.replace(/\/$/, '')}${path}`, {
        method: init.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${key}`,
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new BadGatewayException('The Scalric API could not be reached.');
    }
    if (res.status === 404) throw new NotFoundException();
    if (res.status === 400 || res.status === 409) {
      const data = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
      const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
      throw new (res.status === 400 ? BadRequestException : ConflictException)(
        message ?? 'The request was not accepted.',
      );
    }
    if (!res.ok) throw new BadGatewayException('The Scalric API refused the request.');
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}
