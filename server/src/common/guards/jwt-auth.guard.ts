import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Global JWT guard.
 *
 * - Routes marked @Public() bypass auth entirely.
 * - When AUTH_DEMO_MODE=true and no Authorization header is present, the
 *   request is allowed through with a synthetic demo user attached. This is
 *   the transitional bridge that lets the existing frontend (which doesn't
 *   yet send Bearer tokens) keep working unchanged.
 * - Otherwise, behaves like the standard Passport JWT guard.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const hasAuthHeader = typeof req.headers?.authorization === 'string'
      && req.headers.authorization.startsWith('Bearer ');

    if (!hasAuthHeader && process.env.AUTH_DEMO_MODE === 'true') {
      req.user = {
        id: 'demo-user',
        email: 'demo@glimmora.ai',
        role: 'customer',
        fullName: 'Demo User',
        isDemo: true,
      };
      return true;
    }

    return super.canActivate(context);
  }
}
