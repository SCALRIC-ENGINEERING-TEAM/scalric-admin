import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { AuditService } from '../audit-views/audit.service.js';
import { Require } from '../sessions/permissions.js';
import { SessionGuard, type AuthedRequest } from '../sessions/session.guard.js';
import { ScalricApiClient } from './scalric-api.client.js';

const statusSchema = z.object({ status: z.enum(['new', 'read', 'replied', 'archived']) }).strict();

interface Page<T> {
  items: T[];
}

/** Everything visitors sent through the website, read through scalric-api. */
@UseGuards(SessionGuard)
@Controller('inbox')
export class InboxController {
  constructor(
    private readonly api: ScalricApiClient,
    private readonly audit: AuditService,
  ) {}

  @Get('contacts')
  @Require('inbox.read')
  contacts() {
    return this.api.request<Page<unknown>>('/admin/inbox/contacts?limit=300');
  }

  @Get('leads')
  @Require('inbox.read')
  leads() {
    return this.api.request<Page<unknown>>('/admin/inbox/leads?limit=300');
  }

  @Get('demos')
  @Require('inbox.read')
  demos() {
    return this.api.request<Page<unknown>>('/admin/inbox/demos?limit=300');
  }

  @Get('event-registrations')
  @Require('inbox.read')
  eventRegistrations() {
    return this.api.request<Page<unknown>>('/admin/inbox/event-registrations?limit=300');
  }

  @Patch('contacts/:id')
  @Require('inbox.write')
  async setStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
    @Req() req: AuthedRequest,
  ) {
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Choose a valid status.');
    const result = await this.api.request<{ id: string; status: string }>(
      `/admin/inbox/contacts/${id}`,
      { method: 'PATCH', body: parsed.data },
    );
    this.audit.record({
      actor: req.session.email,
      action: `contact.${parsed.data.status}`,
      target: id,
      ip: req.ip ?? 'unknown',
    });
    return result;
  }
}
