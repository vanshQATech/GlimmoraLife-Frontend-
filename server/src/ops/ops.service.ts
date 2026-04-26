import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CaseStage } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { ApplicationsService } from '../applications/applications.service';
import { APPLICATION_INCLUDE, serializeApplication } from '../applications/serializers/application.serializer';
import { validateIntake } from './intake-validator';
import { RequestMissingDocDto } from './dto/missing-doc.dto';
import { UpdateSlaTargetDto } from './dto/sla-target.dto';

interface OpsActor { id: string | null; name: string; }

@Injectable()
export class OpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly apps: ApplicationsService,
  ) {}

  // -------- actor resolution (demo-mode bridge) --------

  private async resolveOps(actor: AuthUser | undefined): Promise<OpsActor> {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? 'Ops' };
    const seeded = await this.prisma.user.findUnique({ where: { email: 'ops@glimmora.ai' } });
    if (!seeded) throw new BadRequestException('demo ops user (ops@glimmora.ai) is not seeded');
    return { id: null, name: seeded.fullName };
  }

  // -------- queue --------

  /** Apps in stages where ops is the responsible party. */
  async queue(filters: { view?: 'all' | 'need_info' | 'missing_docs' | 'stale' }) {
    const apps = await this.prisma.application.findMany({
      where: { stage: { in: ['submitted', 'ops_review'] } },
      include: APPLICATION_INCLUDE,
      orderBy: { updatedAt: 'asc' }, // oldest first — ops works queue head-to-tail
    });
    const targets = await this.loadTargets();
    const enriched = apps.map(a => {
      const sla = this.computeSlaForApp(a, targets);
      const openDocs = a.missingDocs.filter(d => !d.resolvedAt).length;
      return {
        ...serializeApplication(a),
        sla,
        openDocRequests: openDocs,
      };
    });
    switch (filters.view) {
      case 'need_info':    return enriched.filter(a => a.status === 'Need Info');
      case 'missing_docs': return enriched.filter(a => a.openDocRequests > 0);
      case 'stale':        return enriched.filter(a => a.sla.level === 'breach' || a.sla.level === 'warn');
      default:             return enriched;
    }
  }

  async queueStats() {
    const [total, pending, needInfo, withMissing] = await Promise.all([
      this.prisma.application.count({ where: { stage: { in: ['submitted', 'ops_review'] } } }),
      this.prisma.application.count({ where: { stage: { in: ['submitted', 'ops_review'] }, status: 'Pending' } }),
      this.prisma.application.count({ where: { stage: { in: ['submitted', 'ops_review'] }, status: 'Need_Info' } }),
      this.prisma.application.count({
        where: {
          stage: { in: ['submitted', 'ops_review'] },
          missingDocs: { some: { resolvedAt: null } },
        },
      }),
    ]);
    return { total, pending, needInfo, withMissing };
  }

  // -------- intake validation --------

  async validate(id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id }, include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException('not found');
    const result = validateIntake(app);
    return {
      id: app.id,
      stage: app.stage,
      status: app.status,
      completeness: app.completeness,
      ...result,
    };
  }

  // -------- routing actions (delegate to applications service) --------

  async pickup(actor: AuthUser | undefined, id: string, note?: string) {
    const ops = await this.resolveOps(actor);
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'ops_review', by: ops.name, note: note ?? 'Ops picked up',
    } as any, this.toActor(ops, 'ops'));
  }

  async routeToMedical(actor: AuthUser | undefined, id: string, note?: string) {
    const ops = await this.resolveOps(actor);
    // Block routing if validation has open blockers.
    const app = await this.prisma.application.findUnique({ where: { id }, include: APPLICATION_INCLUDE });
    if (!app) throw new NotFoundException('not found');
    const v = validateIntake(app);
    if (!v.canRoute) {
      throw new BadRequestException(`Cannot route — ${v.blockers} blocker(s): ` + v.issues.filter(i => i.severity === 'blocker').map(i => i.message).join('; '));
    }
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'medical_pending', by: ops.name, note: note ?? 'Routed to medical',
    } as any, this.toActor(ops, 'ops'));
  }

  async sendBack(actor: AuthUser | undefined, id: string, reason: string) {
    if (!reason?.trim()) throw new BadRequestException('reason is required');
    const ops = await this.resolveOps(actor);
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'submitted', by: ops.name, note: `Sent back: ${reason}`,
    } as any, this.toActor(ops, 'ops'));
  }

  // -------- missing documents --------

  async requestMissingDoc(actor: AuthUser | undefined, id: string, dto: RequestMissingDocDto) {
    const ops = await this.resolveOps(actor);
    return this.apps.patch(id, {
      action: 'requestDocument',
      label: dto.label,
      requestedBy: 'ops',
      requestedByName: ops.name,
      reason: dto.reason,
    } as any, this.toActor(ops, 'ops'));
  }

  async resolveMissingDoc(actor: AuthUser | undefined, id: string, reqId: string) {
    const ops = await this.resolveOps(actor);
    return this.apps.patch(id, {
      action: 'resolveDocument', reqId,
    } as any, this.toActor(ops, 'ops'));
  }

  // -------- SLA --------

  async slaSnapshot() {
    const apps = await this.prisma.application.findMany({
      where: { stage: { notIn: ['approved', 'rejected'] } },
      include: { stageHistory: true },
    });
    const targets = await this.loadTargets();
    return apps.map(a => ({
      id: a.id,
      stage: a.stage,
      ...this.computeSlaForApp(a, targets),
    }));
  }

  async listTargets() {
    const rows = await this.prisma.slaTarget.findMany({ orderBy: { stage: 'asc' } });
    return rows.map(r => ({
      stage: r.stage, warnHours: r.warnHours, breachHours: r.breachHours, active: r.active,
    }));
  }

  async updateTarget(stage: CaseStage, dto: UpdateSlaTargetDto) {
    const existing = await this.prisma.slaTarget.findUnique({ where: { stage } });
    if (!existing) throw new NotFoundException(`No SLA target configured for stage ${stage}`);
    const updated = await this.prisma.slaTarget.update({
      where: { stage },
      data: {
        warnHours: dto.warnHours ?? undefined,
        breachHours: dto.breachHours ?? undefined,
        active: dto.active ?? undefined,
      },
    });
    return {
      stage: updated.stage, warnHours: updated.warnHours, breachHours: updated.breachHours, active: updated.active,
    };
  }

  // -------- helpers --------

  private async loadTargets(): Promise<Map<CaseStage, { warn: number; breach: number; active: boolean }>> {
    const rows = await this.prisma.slaTarget.findMany();
    return new Map(rows.map(r => [r.stage, { warn: r.warnHours, breach: r.breachHours, active: r.active }]));
  }

  private computeSlaForApp(
    app: { stage: CaseStage; updatedAt: Date; createdAt: Date; stageHistory: { stage: CaseStage; at: Date }[] },
    targets: Map<CaseStage, { warn: number; breach: number; active: boolean }>,
  ) {
    const target = targets.get(app.stage);
    // Find when current stage was entered.
    const lastEntry = [...app.stageHistory]
      .filter(s => s.stage === app.stage)
      .sort((a, b) => b.at.getTime() - a.at.getTime())[0];
    const enteredAt = lastEntry ? lastEntry.at : app.createdAt;
    const elapsedMs = Date.now() - enteredAt.getTime();
    const elapsedHours = +(elapsedMs / 3_600_000).toFixed(2);

    if (!target || !target.active) {
      return {
        level: 'unset' as const,
        elapsedHours,
        target: null,
        enteredAt: enteredAt.getTime(),
      };
    }
    let level: 'normal' | 'warn' | 'breach' = 'normal';
    if (elapsedHours >= target.breach) level = 'breach';
    else if (elapsedHours >= target.warn) level = 'warn';
    return {
      level,
      elapsedHours,
      target: { warnHours: target.warn, breachHours: target.breach },
      enteredAt: enteredAt.getTime(),
    };
  }

  private toActor(ops: OpsActor, role: string): AuthUser {
    return { id: ops.id ?? 'demo-user', email: '', role, fullName: ops.name, isDemo: ops.id === null } as AuthUser;
  }
}
