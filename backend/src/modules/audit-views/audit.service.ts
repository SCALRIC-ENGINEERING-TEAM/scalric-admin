import { Injectable, Logger } from '@nestjs/common';
import { ScalricApiClient } from '../api-proxy/scalric-api.client.js';

export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  target: string | null;
  ip: string;
}

const MAX_ENTRIES = 500;

/**
 * Who did what and when. Every entry is saved through scalric-api so it survives a restart;
 * a short copy is also kept here so recent activity still shows if the API is briefly down.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly entries: AuditEntry[] = [];

  constructor(private readonly api: ScalricApiClient) {}

  record(entry: Omit<AuditEntry, 'at'>): void {
    const full: AuditEntry = { at: new Date().toISOString(), ...entry };
    this.entries.unshift(full);
    if (this.entries.length > MAX_ENTRIES) this.entries.length = MAX_ENTRIES;
    // Free text is clipped to what the store accepts, and a failure never blocks the action.
    void this.api
      .request('/admin/content/audit', {
        method: 'POST',
        body: {
          data: {
            actor: full.actor.slice(0, 120).replace(/[<>\p{Cc}]/gu, ''),
            action: full.action.slice(0, 80),
            ...(full.target ? { target: full.target.slice(0, 120) } : {}),
            ip: full.ip.slice(0, 80),
          },
        },
      })
      .catch(() => this.logger.warn('audit entry kept in memory only'));
  }

  async recent(limit = 300): Promise<AuditEntry[]> {
    try {
      const { items } = await this.api.request<{
        items: {
          createdAt: string;
          data: Omit<AuditEntry, 'at' | 'target'> & { target?: string };
        }[];
      }>(`/admin/content/audit?limit=${limit}`);
      return items.map((r) => ({
        at: r.createdAt,
        actor: r.data.actor,
        action: r.data.action,
        target: r.data.target ?? null,
        ip: r.data.ip,
      }));
    } catch {
      return this.entries.slice(0, limit);
    }
  }
}
