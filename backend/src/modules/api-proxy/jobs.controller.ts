import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuditService } from '../audit-views/audit.service.js';
import { Require } from '../sessions/permissions.js';
import { SessionGuard, type AuthedRequest } from '../sessions/session.guard.js';
import { ScalricApiClient } from './scalric-api.client.js';

/** The API validates every field; here we only make sure a real object is passed on. */
function object(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Send the role as an object.');
  }
  return body as Record<string, unknown>;
}

/** Open roles: write, publish, close and reopen. */
@UseGuards(SessionGuard)
@Require('jobs.manage')
@Controller('jobs')
export class JobsController {
  constructor(
    private readonly api: ScalricApiClient,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list() {
    return this.api.request<{ items: unknown[] }>('/admin/inbox/jobs');
  }

  @Post()
  async create(@Body() body: unknown, @Req() req: AuthedRequest) {
    const job = await this.api.request<{ id: string }>('/admin/inbox/jobs', {
      method: 'POST',
      body: object(body),
    });
    this.audit.record({
      actor: req.session.email,
      action: 'job.created',
      target: job.id,
      ip: req.ip ?? 'unknown',
    });
    return job;
  }

  @Patch(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
    @Req() req: AuthedRequest,
  ) {
    const change = object(body);
    const job = await this.api.request<{ id: string }>(`/admin/inbox/jobs/${id}`, {
      method: 'PATCH',
      body: change,
    });
    const action = typeof change.status === 'string' ? `job.${change.status}` : 'job.edited';
    this.audit.record({ actor: req.session.email, action, target: id, ip: req.ip ?? 'unknown' });
    return job;
  }
}
