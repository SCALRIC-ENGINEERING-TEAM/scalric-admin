import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuditService } from '../audit-views/audit.service.js';
import { can, type Permission } from '../sessions/permissions.js';
import { SessionGuard, type AuthedRequest } from '../sessions/session.guard.js';
import { ScalricApiClient } from './scalric-api.client.js';

type Kind = 'event' | 'partner' | 'redirect' | 'campaign' | 'post' | 'application';

/** Who may read and change each kind of content. The API validates every field itself. */
const ACCESS: Record<Kind, { read: Permission[]; write: Permission[] }> = {
  event: { read: ['events.manage'], write: ['events.manage'] },
  partner: { read: ['partners.manage'], write: ['partners.manage'] },
  redirect: { read: ['redirects.manage'], write: ['redirects.manage'] },
  campaign: { read: ['campaigns.manage'], write: ['campaigns.manage'] },
  application: { read: ['applications.manage'], write: ['applications.manage'] },
  post: {
    read: ['posts.write', 'posts.review', 'posts.publish'],
    write: ['posts.write'],
  },
};

/** The step a post is moving to decides who may do it, so review and publishing stay separate. */
const POST_STATUS: Record<string, Permission[]> = {
  in_review: ['posts.write'],
  approved: ['posts.review'],
  draft: ['posts.write', 'posts.review', 'posts.publish'],
  published: ['posts.publish'],
  archived: ['posts.publish'],
};

function object(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Send the record as an object.');
  }
  return body as Record<string, unknown>;
}

@UseGuards(SessionGuard)
@Controller('content/:kind')
export class ContentController {
  constructor(
    private readonly api: ScalricApiClient,
    private readonly audit: AuditService,
  ) {}

  private kind(raw: string): Kind {
    if (!(raw in ACCESS)) throw new NotFoundException();
    return raw as Kind;
  }

  private allow(req: AuthedRequest, needed: Permission[]) {
    if (!needed.some((p) => can(req.session.role, p))) throw new ForbiddenException();
  }

  private note(req: AuthedRequest, action: string, id: string) {
    this.audit.record({ actor: req.session.email, action, target: id, ip: req.ip ?? 'unknown' });
  }

  @Get()
  list(@Param('kind') raw: string, @Req() req: AuthedRequest) {
    const kind = this.kind(raw);
    this.allow(req, ACCESS[kind].read);
    return this.api.request<{ items: unknown[] }>(`/admin/content/${kind}?limit=300`);
  }

  @Post()
  async create(@Param('kind') raw: string, @Body() body: unknown, @Req() req: AuthedRequest) {
    const kind = this.kind(raw);
    if (kind === 'application') throw new ForbiddenException();
    this.allow(req, ACCESS[kind].write);
    const payload = object(body);
    const data = object(payload.data);
    // Posts written here are always the team's own. Scalric One drafts arrive another way.
    if (kind === 'post') data.source = 'admin';
    const record = await this.api.request<{ id: string }>(`/admin/content/${kind}`, {
      method: 'POST',
      body: { data },
    });
    this.note(req, `${kind}.created`, record.id);
    return record;
  }

  @Patch(':id')
  async update(
    @Param('kind') raw: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
    @Req() req: AuthedRequest,
  ) {
    const kind = this.kind(raw);
    const payload = object(body);
    const status = typeof payload.status === 'string' ? payload.status : undefined;
    if (payload.data !== undefined) {
      const data = object(payload.data);
      if (kind === 'application') throw new ForbiddenException();
      this.allow(req, kind === 'post' ? ['posts.write', 'posts.review'] : ACCESS[kind].write);
      if (kind === 'post') delete data.source;
      payload.data = data;
    }
    if (status !== undefined) {
      this.allow(
        req,
        kind === 'post' ? (POST_STATUS[status] ?? ['users.manage']) : ACCESS[kind].write,
      );
    }
    const record = await this.api.request<{ id: string }>(`/admin/content/${kind}/${id}`, {
      method: 'PATCH',
      body: payload,
    });
    this.note(req, status ? `${kind}.${status}` : `${kind}.edited`, id);
    return record;
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('kind') raw: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthedRequest,
  ) {
    const kind = this.kind(raw);
    this.allow(req, ACCESS[kind].write);
    await this.api.request(`/admin/content/${kind}/${id}`, { method: 'DELETE' });
    this.note(req, `${kind}.deleted`, id);
  }
}
