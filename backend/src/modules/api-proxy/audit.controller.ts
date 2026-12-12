import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuditService } from '../audit-views/audit.service.js';
import { Require } from '../sessions/permissions.js';
import { SessionGuard } from '../sessions/session.guard.js';

@UseGuards(SessionGuard)
@Require('audit.read')
@Controller('audit')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  async list() {
    return { items: await this.audit.recent() };
  }
}
