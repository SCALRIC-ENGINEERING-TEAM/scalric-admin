import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service.js';

/** The audit log of admin actions. */
@Global()
@Module({ providers: [AuditService], exports: [AuditService] })
export class AuditViewsModule {}
