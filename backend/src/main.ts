import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';
import { ipAllowed } from './security/ip-allowlist.js';
import { RequestLimiter } from './security/request-limiter.js';

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create(AppModule, { bodyParser: true });

  // Behind a host's load balancer the real address is in the forwarded header.
  if (env.NODE_ENV === 'production') app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Security headers, and nothing the admin returns is ever cached.
  app.use(helmet());
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Only listed addresses (or ranges such as 203.0.113.0/24) may reach the admin at all.
  const allowed = (env.ADMIN_IP_ALLOWLIST ?? '')
    .split(',')
    .map((ip) => ip.trim())
    .filter(Boolean);
  if (allowed.length > 0) {
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (ipAllowed(req.ip ?? '', allowed)) next();
      else res.status(403).json({ statusCode: 403, message: 'Forbidden' });
    });
  }

  // A ceiling on requests per address, on top of the stricter limit on sign-in.
  const limiter = new RequestLimiter(300, 60_000);
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (limiter.hit(req.ip ?? 'unknown')) next();
    else res.status(429).json({ statusCode: 429, message: 'Too many requests' });
  });

  app.setGlobalPrefix('admin-api');
  app.enableCors({
    origin: env.ADMIN_WEB_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
    maxAge: 600,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();

  await app.listen(env.ADMIN_PORT);
}

void bootstrap();
