import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CaseStage, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { ApplicationsService } from '../applications/applications.service';
import { APPLICATION_INCLUDE, serializeApplication } from '../applications/serializers/application.serializer';
import { AssignDto } from './dto/assign.dto';
import { DecideReferredDto } from './dto/decide-referred.dto';

interface MgrActor { id: string | null; name: string; }

const STAGE_TO_ROLE: Partial<Record<CaseStage, Role>> = {
  submitted: Role.ops,
  ops_review: Role.ops,
  medical_pending: Role.medical,
  medical_review: Role.medical,
  uw_review: Role.underwriter,
  referred: Role.manager,
};

@Injectable()
export class ManagerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly apps: ApplicationsService,
  ) {}

  // -------- demo-mode actor resolution --------

  private async resolveMgr(actor: AuthUser | undefined): Promise<MgrActor> {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? 'Manager' };
    const seeded = await this.prisma.user.findUnique({ where: { email: 'manager@glimmora.ai' } });
    if (!seeded) throw new BadRequestException('demo manager (manager@glimmora.ai) is not seeded');
    return { id: null, name: seeded.fullName };
  }

  private toActor(mgr: MgrActor): AuthUser {
    return { id: mgr.id ?? 'demo-user', email: '', role: 'manager', fullName: mgr.name, isDemo: mgr.id === null } as AuthUser;
  }

  // -------- workload --------

  async workload() {
    const users = await this.prisma.user.findMany({
      where: { role: { in: [Role.ops, Role.medical, Role.underwriter] }, status: 'ACTIVE' },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });

    const activeAssignments = await this.prisma.caseAssignment.findMany({
      where: { unassignedAt: null },
      include: {
        application: { select: { id: true, stage: true, status: true, riskScore: true, updatedAt: true, missingDocs: { select: { resolvedAt: true } } } },
      },
    });

    const byUser = new Map<string, {
      userId: string; fullName: string; email: string; role: Role;
      activeCases: number; highRisk: number; needInfo: number; withOpenDocs: number;
    }>();
    for (const u of users) {
      byUser.set(u.id, {
        userId: u.id, fullName: u.fullName, email: u.email, role: u.role,
        activeCases: 0, highRisk: 0, needInfo: 0, withOpenDocs: 0,
      });
    }
    for (const a of activeAssignments) {
      const row = byUser.get(a.assignedToId);
      if (!row) continue;
      row.activeCases += 1;
      if ((a.application.riskScore ?? 0) >= 60) row.highRisk += 1;
      if (a.application.status === 'Need_Info') row.needInfo += 1;
      if (a.application.missingDocs.some(d => !d.resolvedAt)) row.withOpenDocs += 1;
    }

    const unassigned = await this.unassignedByStage();
    return { byUser: Array.from(byUser.values()), unassigned };
  }

  /** Counts of non-terminal cases that don't have an active assignment for their role bucket. */
  private async unassignedByStage() {
    const apps = await this.prisma.application.findMany({
      where: { stage: { notIn: ['approved', 'rejected'] } },
      select: {
        id: true,
        stage: true,
        assignments: { where: { unassignedAt: null }, select: { role: true } },
      },
    });
    const buckets: Record<string, number> = {};
    for (const a of apps) {
      const role = STAGE_TO_ROLE[a.stage];
      if (!role) continue;
      const hasOwner = a.assignments.some(x => x.role === role);
      if (!hasOwner) buckets[a.stage] = (buckets[a.stage] ?? 0) + 1;
    }
    return buckets;
  }

  // -------- queue overview --------

  async queueOverview(filters: { stage?: CaseStage }) {
    const apps = await this.prisma.application.findMany({
      where: {
        stage: filters.stage ? filters.stage : { notIn: ['approved', 'rejected'] },
      },
      include: {
        ...APPLICATION_INCLUDE,
        assignments: { where: { unassignedAt: null }, include: { assignedTo: { select: { id: true, fullName: true, role: true } } } },
      },
      orderBy: { updatedAt: 'asc' },
    });

    const slaTargets = await this.prisma.slaTarget.findMany();
    const slaMap = new Map(slaTargets.map(t => [t.stage, t]));

    return apps.map(a => {
      const owner = a.assignments[0];
      const target = slaMap.get(a.stage);
      const lastEntry = [...a.stageHistory]
        .filter(s => s.stage === a.stage)
        .sort((x, y) => y.at.getTime() - x.at.getTime())[0];
      const enteredAt = lastEntry ? lastEntry.at : a.createdAt;
      const elapsedHours = +((Date.now() - enteredAt.getTime()) / 3_600_000).toFixed(2);
      const slaLevel: 'normal' | 'warn' | 'breach' | 'unset' =
        !target || !target.active ? 'unset'
        : elapsedHours >= target.breachHours ? 'breach'
        : elapsedHours >= target.warnHours   ? 'warn'
        : 'normal';

      return {
        ...serializeApplication(a),
        owner: owner
          ? { userId: owner.assignedTo.id, fullName: owner.assignedTo.fullName, role: owner.assignedTo.role, since: owner.assignedAt.getTime() }
          : null,
        sla: { level: slaLevel, elapsedHours, target: target ? { warnHours: target.warnHours, breachHours: target.breachHours } : null },
      };
    });
  }

  // -------- bottlenecks --------

  async bottlenecks() {
    const overview = await this.queueOverview({});
    const breaching = overview.filter(a => a.sla.level === 'breach');
    const warning = overview.filter(a => a.sla.level === 'warn');

    const byStage: Record<string, { breach: number; warn: number; total: number; sample: string[] }> = {};
    for (const a of overview) {
      const stage = a.stage as string;
      const row = byStage[stage] ??= { breach: 0, warn: 0, total: 0, sample: [] };
      row.total += 1;
      if (a.sla.level === 'breach') row.breach += 1;
      if (a.sla.level === 'warn') row.warn += 1;
      if (row.sample.length < 3 && a.sla.level !== 'normal') row.sample.push(a.id);
    }

    return {
      summary: {
        breaching: breaching.length,
        warning: warning.length,
        slowestHours: overview.length ? Math.max(...overview.map(a => a.sla.elapsedHours)) : 0,
      },
      byStage,
      breachingCases: breaching.map(a => ({
        id: a.id, stage: a.stage, owner: a.owner, elapsedHours: a.sla.elapsedHours,
        target: a.sla.target, riskScore: a.riskScore,
      })),
    };
  }

  async exceptions() {
    const apps = await this.prisma.application.findMany({
      where: {
        OR: [
          { status: 'Need_Info' },
          { stage: 'referred' },
          { missingDocs: { some: { resolvedAt: null, requestedAt: { lt: new Date(Date.now() - 48 * 3600 * 1000) } } } },
        ],
        stage: { notIn: ['approved', 'rejected'] },
      },
      include: { ...APPLICATION_INCLUDE, assignments: { where: { unassignedAt: null }, include: { assignedTo: { select: { id: true, fullName: true, role: true } } } } },
      orderBy: { updatedAt: 'asc' },
    });
    return apps.map(a => ({
      ...serializeApplication(a),
      kind:
        a.stage === 'referred'        ? 'referred-up'
        : a.status === 'Need_Info'    ? 'need-info'
                                      : 'stale-doc-request',
      owner: a.assignments[0]
        ? { userId: a.assignments[0].assignedTo.id, fullName: a.assignments[0].assignedTo.fullName, role: a.assignments[0].assignedTo.role }
        : null,
    }));
  }

  // -------- assignment --------

  async listOperationalUsers(role?: Role) {
    return this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        role: role
          ? role
          : { in: [Role.ops, Role.medical, Role.underwriter, Role.manager] },
      },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
    });
  }

  async assign(actor: AuthUser | undefined, applicationId: string, dto: AssignDto) {
    const mgr = await this.resolveMgr(actor);

    const target = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, fullName: true, role: true, status: true },
    });
    if (!target) throw new NotFoundException('user not found');
    if (target.status !== 'ACTIVE') throw new BadRequestException('target user is not active');
    if (target.role !== dto.role) {
      throw new BadRequestException(`User has role ${target.role}, cannot fill ${dto.role} bucket`);
    }

    const app = await this.prisma.application.findUnique({ where: { id: applicationId }, select: { id: true } });
    if (!app) throw new NotFoundException('application not found');

    const result = await this.prisma.$transaction(async tx => {
      // Close any existing active assignment for this (app, role) bucket.
      await tx.caseAssignment.updateMany({
        where: { applicationId, role: dto.role, unassignedAt: null },
        data: { unassignedAt: new Date() },
      });
      const created = await tx.caseAssignment.create({
        data: {
          applicationId,
          role: dto.role,
          assignedToId: target.id,
          assignedById: mgr.id,
          assignedByName: mgr.name,
          note: dto.note,
        },
      });
      return created;
    });

    // Drop a note on the case for visibility.
    await this.apps.patch(applicationId, {
      action: 'addNote',
      role: 'manager',
      by: mgr.name,
      text: `Assigned ${dto.role} bucket to ${target.fullName}${dto.note ? ` — ${dto.note}` : ''}`,
    } as any, this.toActor(mgr));

    return {
      id: result.id,
      applicationId,
      role: result.role,
      assignedTo: { id: target.id, fullName: target.fullName, role: target.role },
      assignedBy: mgr.name,
      assignedAt: result.assignedAt.getTime(),
      note: result.note ?? undefined,
    };
  }

  async unassign(actor: AuthUser | undefined, applicationId: string, assignmentId: string) {
    const mgr = await this.resolveMgr(actor);
    const a = await this.prisma.caseAssignment.findUnique({ where: { id: assignmentId } });
    if (!a) throw new NotFoundException('assignment not found');
    if (a.applicationId !== applicationId) throw new ForbiddenException('assignment does not belong to this application');
    if (a.unassignedAt) throw new BadRequestException('already unassigned');
    const updated = await this.prisma.caseAssignment.update({
      where: { id: assignmentId },
      data: { unassignedAt: new Date() },
    });
    await this.apps.patch(applicationId, {
      action: 'addNote', role: 'manager', by: mgr.name,
      text: `Unassigned ${updated.role} bucket`,
    } as any, this.toActor(mgr));
    return { ok: true as const };
  }

  async listAssignments(applicationId: string) {
    const exists = await this.prisma.application.findUnique({ where: { id: applicationId }, select: { id: true } });
    if (!exists) throw new NotFoundException('not found');
    const rows = await this.prisma.caseAssignment.findMany({
      where: { applicationId },
      include: { assignedTo: { select: { id: true, fullName: true, role: true } } },
      orderBy: { assignedAt: 'asc' },
    });
    return rows.map(r => ({
      id: r.id,
      role: r.role,
      assignedTo: r.assignedTo,
      assignedBy: r.assignedByName ?? undefined,
      assignedAt: r.assignedAt.getTime(),
      unassignedAt: r.unassignedAt ? r.unassignedAt.getTime() : null,
      active: r.unassignedAt === null,
      note: r.note ?? undefined,
    }));
  }

  // -------- decide referred --------

  async approveReferred(actor: AuthUser | undefined, id: string, dto: DecideReferredDto) {
    const mgr = await this.resolveMgr(actor);
    const app = await this.prisma.application.findUnique({ where: { id }, select: { stage: true } });
    if (!app) throw new NotFoundException('not found');
    if (app.stage !== 'referred') throw new BadRequestException(`Cannot approve from stage ${app.stage} via this endpoint`);
    return this.apps.patch(id, {
      action: 'decide', status: 'Approved', comment: `[Manager override] ${dto.comment}`, decidedBy: mgr.name,
    } as any, this.toActor(mgr));
  }

  async rejectReferred(actor: AuthUser | undefined, id: string, dto: DecideReferredDto) {
    const mgr = await this.resolveMgr(actor);
    const app = await this.prisma.application.findUnique({ where: { id }, select: { stage: true } });
    if (!app) throw new NotFoundException('not found');
    if (app.stage !== 'referred') throw new BadRequestException(`Cannot reject from stage ${app.stage} via this endpoint`);
    return this.apps.patch(id, {
      action: 'decide', status: 'Rejected', comment: `[Manager override] ${dto.comment}`, decidedBy: mgr.name,
    } as any, this.toActor(mgr));
  }
}
