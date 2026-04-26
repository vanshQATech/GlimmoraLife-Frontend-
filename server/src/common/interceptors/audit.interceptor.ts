import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { AUDIT_KEY, AuditMeta } from '../decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit');

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.get<AuditMeta>(AUDIT_KEY, context.getHandler());
    if (!meta) return next.handle();

    const req = context.switchToHttp().getRequest();
    const actor = req.user;
    const resourceId = req.params?.[meta.resourceIdParam ?? 'id'];

    return next.handle().pipe(
      tap({
        next: async (after) => {
          try {
            await this.prisma.auditLog.create({
              data: {
                actorUserId: actor?.id && !actor.isDemo ? actor.id : null,
                actorRole: actor?.role ?? null,
                action: meta.action,
                resourceType: meta.resourceType,
                resourceId: resourceId ?? null,
                after: this.safeJson(after) as Prisma.InputJsonValue,
                ip: req.ip ?? null,
                userAgent: req.headers?.['user-agent'] ?? null,
                requestId: req.headers?.['x-request-id'] ?? null,
              },
            });
          } catch (e) {
            this.logger.error(`audit write failed: ${(e as Error).message}`);
          }
        },
      }),
    );
  }

  private safeJson(v: unknown): unknown {
    try {
      return JSON.parse(JSON.stringify(v));
    } catch {
      return null;
    }
  }
}
