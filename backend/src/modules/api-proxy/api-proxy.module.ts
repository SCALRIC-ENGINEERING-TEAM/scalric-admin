import { Module } from '@nestjs/common';
import { ApiClientModule } from './api-client.module.js';
import { AuditController } from './audit.controller.js';
import { ContentController } from './content.controller.js';
import { InboxController } from './inbox.controller.js';
import { JobsController } from './jobs.controller.js';
import { UsersController } from './users.controller.js';

/** The admin's calls to scalric-api: the inbox, jobs, content, users and the audit log. */
@Module({
  imports: [ApiClientModule],
  controllers: [
    InboxController,
    AuditController,
    JobsController,
    ContentController,
    UsersController,
  ],
})
export class ApiProxyModule {}
