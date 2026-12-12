import { Global, Module } from '@nestjs/common';
import { ScalricApiClient } from './scalric-api.client.js';

@Global()
@Module({ providers: [ScalricApiClient], exports: [ScalricApiClient] })
export class ApiClientModule {}
