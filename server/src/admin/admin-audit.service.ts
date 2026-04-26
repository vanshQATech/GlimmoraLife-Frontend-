import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditQueryDto } from './dto/audit-query.dto';

@Injectable()
export class AdminAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: AuditQueryDto) {
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(200, Math.max(1, q.pageSize ?? 50));

    const where: Prisma.AuditLogWhereInput = {
      ...(q.actorUserId  ? { actorUserId: q.actorUserId } : {}),
      ...(q.action       ? { action: q.action } : {}),
      ...(q.resourceType ? { resourceType: q.resourceType } : {}),
      ...(q.resourceId   ? { resourceId: q.resourceId } : {}),
      ...(q.from || q.to
        ? { at: { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) } }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { at: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { actor: { select: { id: true, fullName: true, email: true, role: true } } },
      }),
    ]);

    return {
      total, page, pageSize, pages: Math.ceil(total / pageSize),
      rows: rows.map(r => ({
        id: r.id,
        at: r.at.getTime(),
        action: r.action,
        resourceType: r.resourceType,
        resourceId: r.resourceId ?? undefined,
        actor: r.actor
          ? { id: r.actor.id, fullName: r.actor.fullName, email: r.actor.email, role: r.actor.role }
          : null,
        actorRole: r.actorRole ?? undefined,
        ip: r.ip ?? undefined,
        userAgent: r.userAgent ?? undefined,
        requestId: r.requestId ?? undefined,
        // before/after omitted from list view to keep response compact — see /api/admin/audit/:id for full payload
      })),
    };
  }

  async getOne(id: string) {
    const r = await this.prisma.auditLog.findUnique({
      where: { id },
      include: { actor: { select: { id: true, fullName: true, email: true, role: true } } },
    });
    if (!r) throw new NotFoundException('audit entry not found');
    return {
      id: r.id,
      at: r.at.getTime(),
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId ?? undefined,
      actor: r.actor
        ? { id: r.actor.id, fullName: r.actor.fullName, email: r.actor.email, role: r.actor.role }
        : null,
      actorRole: r.actorRole ?? undefined,
      before: r.before ?? null,
      after: r.after ?? null,
      ip: r.ip ?? undefined,
      userAgent: r.userAgent ?? undefined,
      requestId: r.requestId ?? undefined,
    };
  }

  async stats(opts: { from?: string; to?: string }) {
    const from = opts.from ? new Date(opts.from) : new Date(Date.now() - 30 * 86_400_000);
    const to = opts.to ? new Date(opts.to) : new Date();

    const where: Prisma.AuditLogWhereInput = { at: { gte: from, lte: to } };

    const [total, byActionRaw, byActorRaw] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.groupBy({
        by: ['action'],
        where,
        _count: { _all: true },
        orderBy: { _count: { action: 'desc' } },
        take: 10,
      }),
      this.prisma.auditLog.groupBy({
        by: ['actorUserId', 'actorRole'],
        where: { ...where, actorUserId: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { actorUserId: 'desc' } },
        take: 10,
      }),
    ]);

    const actorIds = byActorRaw.map(r => r.actorUserId).filter(Boolean) as string[];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, fullName: true, email: true, role: true },
        })
      : [];
    const actorById = new Map(actors.map(u => [u.id, u]));

    return {
      window: { from: from.toISOString(), to: to.toISOString() },
      total,
      topActions: byActionRaw.map(r => ({ action: r.action, count: r._count._all })),
      topActors: byActorRaw.map(r => ({
        actor: r.actorUserId ? actorById.get(r.actorUserId) ?? { id: r.actorUserId } : null,
        actorRole: r.actorRole ?? undefined,
        count: r._count._all,
      })),
    };
  }
}
