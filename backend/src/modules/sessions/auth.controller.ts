import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { loadEnv } from '../../config/env.js';
import { AuditService } from '../audit-views/audit.service.js';
import { LoginThrottle } from './login-throttle.js';
import { passwordProblem } from './passwords.policy.js';
import { ROLE_PERMISSIONS, type Role } from './permissions.js';
import {
  AllowPasswordChange,
  AuthedRequest,
  COOKIE_NAME,
  cookieOptions,
  fromAdminInterface,
  readCookie,
  SessionGuard,
} from './session.guard.js';
import { SESSION_TTL_MS, SessionService } from './session.service.js';
import { totpCode, verifyTotp } from './totp.js';
import { UsersService } from './users.service.js';

const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254),
    password: z.string().min(1).max(200),
    code: z.string().trim().max(10).optional(),
  })
  .strict();

const changeSchema = z
  .object({ current: z.string().min(1).max(200), next: z.string().min(1).max(200) })
  .strict();

const BAD_LOGIN = 'Email, password or code is incorrect.';

const describe = (s: { email: string; role: Role; mc: boolean }) => ({
  email: s.email,
  role: s.role,
  permissions: ROLE_PERMISSIONS[s.role],
  mustChangePassword: s.mc,
});

@Controller('auth')
export class AuthController {
  private readonly throttle = new LoginThrottle();

  constructor(
    private readonly sessions: SessionService,
    private readonly users: UsersService,
    private readonly audit: AuditService,
  ) {}

  /** What the sign-in form needs to know before it asks. */
  @Get('config')
  config() {
    return { mfaRequired: true };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!fromAdminInterface(req)) throw new ForbiddenException();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(BAD_LOGIN);
    const ip = req.ip ?? 'unknown';
    const { email, password, code } = parsed.data;
    const keys = [`ip:${ip}`, `email:${email}`];
    if (keys.some((k) => this.throttle.isLocked(k))) {
      throw new HttpException(
        'Too many attempts. Try again in 15 minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // The code is checked even when the password is wrong, so timing does not say which failed.
    const candidate = await this.users.verifyLogin(email, password);
    const mfaOk = candidate?.totpSecret
      ? verifyTotp(candidate.totpSecret, code ?? '')
      : candidate !== null && loadEnv().NODE_ENV !== 'production';
    if (!candidate || !mfaOk) {
      if (!candidate) totpCode('JBSWY3DPEHPK3PXP', 0);
      for (const k of keys) this.throttle.fail(k);
      this.audit.record({ actor: email.slice(0, 120), action: 'login.failed', target: null, ip });
      throw new UnauthorizedException(BAD_LOGIN);
    }

    for (const k of keys) this.throttle.clear(k);
    const { token, session } = this.sessions.issue({
      uid: candidate.uid,
      email: candidate.email,
      role: candidate.role,
      mc: candidate.mustChangePassword,
    });
    res.cookie(COOKIE_NAME(), token, cookieOptions(SESSION_TTL_MS));
    this.audit.record({ actor: email, action: 'login', target: null, ip });
    return describe(session);
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  @AllowPasswordChange()
  logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response) {
    this.sessions.revoke(req.session);
    this.audit.record({
      actor: req.session.email,
      action: 'logout',
      target: null,
      ip: req.ip ?? 'unknown',
    });
    res.clearCookie(COOKIE_NAME(), { path: '/' });
  }

  @Post('change-password')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @AllowPasswordChange()
  async changePassword(
    @Body() body: unknown,
    @Req() req: AuthedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = changeSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Enter your current and new password.');
    const { current, next } = parsed.data;
    if (next === current) throw new BadRequestException('Choose a password you have not used.');
    const problem = passwordProblem(next, req.session.email);
    if (problem) throw new BadRequestException(problem);
    await this.users.changePassword(req.session.uid, current, next);
    this.sessions.revoke(req.session);
    const { token, session } = this.sessions.issue({
      uid: req.session.uid,
      email: req.session.email,
      role: req.session.role,
      mc: false,
    });
    res.cookie(COOKIE_NAME(), token, cookieOptions(SESSION_TTL_MS));
    this.audit.record({
      actor: req.session.email,
      action: 'password.changed',
      target: null,
      ip: req.ip ?? 'unknown',
    });
    return describe(session);
  }

  @Get('me')
  me(@Req() req: Request) {
    const session = this.sessions.verify(readCookie(req, COOKIE_NAME()));
    if (!session) throw new UnauthorizedException();
    return describe(session);
  }
}
