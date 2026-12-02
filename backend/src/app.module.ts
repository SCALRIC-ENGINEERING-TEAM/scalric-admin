import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { featureModules } from './modules/index.js';

@Module({
  imports: [HealthModule, ...featureModules],
})
export class AppModule {}
