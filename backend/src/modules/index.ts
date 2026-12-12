import type { Type } from '@nestjs/common';
import { SessionsModule } from './sessions/sessions.module.js';
import { RoleChecksModule } from './role-checks/role-checks.module.js';
import { AuditViewsModule } from './audit-views/audit-views.module.js';
import { ApiProxyModule } from './api-proxy/api-proxy.module.js';
import { ApiClientModule } from './api-proxy/api-client.module.js';

/** Every feature module, registered in one place. Add new modules here. */
export const featureModules: Type<unknown>[] = [
  ApiClientModule,
  SessionsModule,
  RoleChecksModule,
  AuditViewsModule,
  ApiProxyModule,
];
