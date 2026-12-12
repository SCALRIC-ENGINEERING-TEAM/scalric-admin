import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { loadEnv } from '../../config/env.js';
import { can, PERMISSION_KEY, type Permission } from './permissions.js';
import { SessionService, type Session } from './session.service.js';
import { UsersService } from './users.service.js';

export const COOKIE_NAME = () =>
  loadEnv().NODE_ENV === 'production' ? '__Host-scalric_admin' : 'scalric_admin';

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: loadEnv().NODE_ENV === 'production',
  path: '/',
  maxAge,
});

export type AuthedRequest = Request & { session: Session };

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

/** Marks routes a person may use even while they still have to choose a new password. */
export const AllowPasswordChange = () => SetMetadata('allow-password-change', true);

/** Whether this request really comes from the admin interface itself, not another site. */
export const fromAdminInterface = (request: Request) =>
  request.headers.origin === loadEnv().ADMIN_WEB_ORIGIN &&
  request.headers['x-requested-with'] === 'scalric-admin';

/**
 * Lets in only a valid, active session with the right permission. Anything that changes data
 * must also come from the admin interface. Activity renews the idle timer.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionService,
    private readonly users: UsersService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthedRequest>();
    const session = this.sessions.verify(readCookie(request, COOKIE_NAME()));
    if (!session || !(await this.users.isActive(session.uid))) throw new UnauthorizedException();
    if (request.method !== 'GET' && !fromAdminInterface(request)) throw new ForbiddenException();

    const handler = context.getHandler();
    if (session.mc && !this.reflector.get<boolean>('allow-password-change', handler)) {
      throw new ForbiddenException('Choose a new password first.');
    }
    const needed = this.reflector.getAllAndOverride<Permission[] | undefined>(PERMISSION_KEY, [
      handler,
      context.getClass(),
    ]);
    if (needed && !needed.some((p) => can(session.role, p))) throw new ForbiddenException();

    if (Date.now() - session.seen > 60_000) {
      http
        .getResponse<Response>()
        .cookie(
          COOKIE_NAME(),
          this.sessions.touch(session),
          cookieOptions(session.exp - Date.now()),
        );
    }
    request.session = session;
    return true;
  }
}
