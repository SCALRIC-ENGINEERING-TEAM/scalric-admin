import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { SessionGuard } from './session.guard.js';
import { SessionService } from './session.service.js';
import { UsersService } from './users.service.js';

/** Admin login with a password and an authenticator code, the session that follows, and who may do what. */
@Global()
@Module({
  controllers: [AuthController],
  providers: [SessionService, SessionGuard, UsersService],
  exports: [SessionService, SessionGuard, UsersService],
})
export class SessionsModule {}
