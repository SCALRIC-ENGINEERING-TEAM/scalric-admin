import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { AuditService } from '../audit-views/audit.service.js';
import { ROLES, Require } from '../sessions/permissions.js';
import { SessionGuard, type AuthedRequest } from '../sessions/session.guard.js';
import { UsersService } from '../sessions/users.service.js';

const createSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/),
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[^\p{Cc}<>]+$/u),
    role: z.enum(ROLES),
  })
  .strict();

const updateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[^\p{Cc}<>]+$/u)
      .optional(),
    role: z.enum(ROLES).optional(),
    status: z.enum(['active', 'disabled']).optional(),
  })
  .strict()
  .refine((b) => Object.keys(b).length > 0, 'Nothing to change');

/** Who can sign in, and as what. Only administrators. */
@UseGuards(SessionGuard)
@Require('users.manage')
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly audit: AuditService,
  ) {}

  private note(req: AuthedRequest, action: string, target: string) {
    this.audit.record({ actor: req.session.email, action, target, ip: req.ip ?? 'unknown' });
  }

  @Get()
  async list() {
    return { items: await this.users.list() };
  }

  @Post()
  async create(@Body() body: unknown, @Req() req: AuthedRequest) {
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Enter a valid name, email and role.');
    const result = await this.users.create(parsed.data);
    this.note(req, 'user.created', result.user.id);
    return result;
  }

  @Patch(':id')
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
    @Req() req: AuthedRequest,
  ) {
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Check the name, role and status.');
    if (id === req.session.uid && (parsed.data.role || parsed.data.status)) {
      throw new ForbiddenException('You cannot change your own role or disable yourself.');
    }
    const user = await this.users.update(id, parsed.data);
    this.note(req, 'user.updated', id);
    return user;
  }

  @Post(':id/reset')
  async reset(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: AuthedRequest) {
    if (id === req.session.uid) {
      throw new ForbiddenException('Change your own password from the account menu.');
    }
    const result = await this.users.resetCredentials(id);
    this.note(req, 'user.reset', id);
    return result;
  }
}
