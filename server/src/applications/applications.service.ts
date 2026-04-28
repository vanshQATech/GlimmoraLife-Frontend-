import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DecisionOutcome, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { applicationId } from '../common/utils/id';
import { computeRiskScore } from './risk-score';
import { computeCompleteness } from './completeness';
import { TransitionService } from './transition.service';
import { APPLICATION_INCLUDE, serializeApplication, STAGE_IN, STATUS_IN } from './serializers/application.serializer';
import { CreateApplicationDto } from './dto/create-application.dto';
import { PatchApplicationDto } from './dto/patch-application.dto';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transitions: TransitionService,
  ) {}

  // -------- list / get --------

  async list() {
    const rows = await this.prisma.application.findMany({
      include: APPLICATION_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(serializeApplication);
  }

  async getOne(id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException('not found');
    return serializeApplication(app);
  }

  // -------- create --------

  async create(dto: CreateApplicationDto, actor: { id?: string; fullName?: string; isDemo?: boolean }) {
    const id = applicationId();
    const riskScore = computeRiskScore({
      age: dto.customer.age,
      smoker: dto.medical.smoker,
      preExisting: dto.medical.preExisting,
      height: dto.medical.height,
      weight: dto.medical.weight,
    });
    const customerId = actor?.id && !actor.isDemo ? actor.id : null;
    // Single nested-create avoids interactive transactions (which time out on
    // Neon cold-starts via the pooler). Completeness is computed in JS after
    // the row exists and updated in a second call — atomicity here is
    // unimportant since a fresh insert with completeness=0 is recoverable.
    const app = await this.prisma.application.create({
      data: {
        id,
        customerId,
        customerData: dto.customer as unknown as Prisma.InputJsonValue,
        medicalData: dto.medical as unknown as Prisma.InputJsonValue,
        professionalData: (dto.professional as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        nomineeData: (dto.nominee as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        planSnapshot: dto.plan as unknown as Prisma.InputJsonValue,
        riskScore,
        history: [{ at: Date.now(), text: 'Application submitted' }] as unknown as Prisma.InputJsonValue,
        documents: dto.documents.length
          ? {
              create: dto.documents.map(d => ({
                name: d.name,
                size: d.size,
                dataUrl: d.dataUrl,
                uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
              })),
            }
          : undefined,
        stageHistory: {
          create: [{ stage: 'submitted', byName: actor?.fullName ?? 'Customer', note: 'Submitted' }],
        },
      },
      include: APPLICATION_INCLUDE,
    });
    const completeness = computeCompleteness(app);
    const updated = await this.prisma.application.update({
      where: { id: app.id },
      data: { completeness },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }

  // -------- patch (action dispatcher) --------

  async patch(id: string, dto: PatchApplicationDto, actor: { id?: string; role?: string; fullName?: string; isDemo?: boolean }) {
    const existing = await this.prisma.application.findUnique({
      where: { id },
      include: APPLICATION_INCLUDE,
    });
    if (!existing) throw new NotFoundException('not found');

    switch (dto.action) {
      case 'decide':       return this.decide(existing, dto, actor);
      case 'addDocuments': return this.addDocuments(existing, dto);
      case 'advanceStage': return this.advanceStage(existing, dto, actor);
      case 'requestDocument': return this.requestDocument(existing, dto);
      case 'resolveDocument': return this.resolveDocument(existing, dto);
      case 'addNote':      return this.addNote(existing, dto, actor);
      default:
        throw new BadRequestException('unknown action');
    }
  }

  // ---- action handlers ----

  private async decide(existing: any, dto: PatchApplicationDto, actor: any) {
    if (!dto.status) throw new BadRequestException('status is required');
    const status = STATUS_IN(dto.status);
    if (!status) throw new BadRequestException('invalid status');

    const decidedByName = dto.decidedBy ?? actor?.fullName ?? 'System';
    const stageNext =
      status === 'Approved' ? 'approved' :
      status === 'Rejected' ? 'rejected' :
      existing.stage;

    if (status === 'Approved' || status === 'Rejected') {
      this.transitions.validate(existing.stage, stageNext, actor?.role);
    }

    const historyEntry = { at: Date.now(), text: `Decision: ${dto.status}${dto.comment ? ` — ${dto.comment}` : ''}` };

    const outcomeMap: Record<string, DecisionOutcome> = {
      Approved: 'Approved', Rejected: 'Rejected', Pending: 'Pending', Need_Info: 'Need_Info',
    };
    const outcome = outcomeMap[status] ?? 'Pending';

    // If the case already has a decision and a manager is changing it, mark as override.
    const priorDecision = await this.prisma.underwritingDecision.findFirst({
      where: { applicationId: existing.id },
      orderBy: { createdAt: 'desc' },
    });
    const isOverride = !!priorDecision && actor?.role === 'manager';

    const updated = await this.prisma.$transaction(async tx => {
      // Append-only decision row — every approve/reject/override is permanent.
      await tx.underwritingDecision.create({
        data: {
          applicationId: existing.id,
          outcome,
          comment: dto.comment,
          decidedByUserId: actor?.id && !actor.isDemo ? actor.id : null,
          decidedByName,
          decidedByRole: (actor?.role as Role) ?? Role.underwriter,
          isOverride,
          overridesId: isOverride ? priorDecision!.id : null,
        },
      });

      const app = await tx.application.update({
        where: { id: existing.id },
        data: {
          status,
          stage: stageNext,
          decidedByUserId: actor?.id && !actor.isDemo ? actor.id : null,
          decidedByName,
          decidedAt: new Date(),
          underwriterComment: dto.comment ?? existing.underwriterComment,
          history: [...(existing.history as any[]), historyEntry] as unknown as Prisma.InputJsonValue,
          ...(stageNext !== existing.stage && {
            stageHistory: {
              create: { stage: stageNext, byName: decidedByName, note: dto.comment },
            },
          }),
        },
        include: APPLICATION_INCLUDE,
      });
      return app;
    });
    return serializeApplication(updated);
  }

  // -------- decisions list --------

  async listDecisions(id: string) {
    const exists = await this.prisma.application.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('not found');
    const rows = await this.prisma.underwritingDecision.findMany({
      where: { applicationId: id },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(r => ({
      id: r.id,
      outcome: r.outcome === 'Need_Info' ? 'Need Info' : r.outcome,
      comment: r.comment ?? undefined,
      decidedBy: r.decidedByName,
      decidedByRole: r.decidedByRole,
      isOverride: r.isOverride,
      overridesId: r.overridesId ?? undefined,
      at: r.createdAt.getTime(),
    }));
  }

  private async addDocuments(existing: any, dto: PatchApplicationDto) {
    if (!dto.documents?.length) throw new BadRequestException('documents are required');
    // Sequential queries (no $transaction) — Neon's pooler closes interactive
    // transactions whose total wall-clock time exceeds the 5s default. Lost
    // atomicity here is acceptable: docs persist, status/completeness are
    // recoverable from a re-read.
    await this.prisma.applicationDocument.createMany({
      data: dto.documents!.map(d => ({
        applicationId: existing.id,
        name: d.name,
        size: d.size,
        dataUrl: d.dataUrl,
        uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
      })),
    });
    const nextStatus = existing.status === 'Need_Info' ? 'Pending' : existing.status;
    const reloaded = await this.prisma.application.findUnique({
      where: { id: existing.id }, include: APPLICATION_INCLUDE,
    });
    const completeness = computeCompleteness(reloaded!);
    const updated = await this.prisma.application.update({
      where: { id: existing.id },
      data: { status: nextStatus, completeness },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }

  private async advanceStage(existing: any, dto: PatchApplicationDto, actor: any) {
    if (!dto.stage) throw new BadRequestException('stage is required');
    const next = STAGE_IN(dto.stage);
    if (!next) throw new BadRequestException('invalid stage');
    this.transitions.validate(existing.stage, next, actor?.role);

    const byName = dto.by ?? actor?.fullName ?? 'System';
    const updated = await this.prisma.application.update({
      where: { id: existing.id },
      data: {
        stage: next,
        stageHistory: {
          create: { stage: next, byName, note: dto.note },
        },
        history: [
          ...(existing.history as any[]),
          { at: Date.now(), text: `Stage → ${next}${dto.note ? ` — ${dto.note}` : ''}` },
        ] as unknown as Prisma.InputJsonValue,
      },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }

  private async requestDocument(existing: any, dto: PatchApplicationDto) {
    if (!dto.label || !dto.requestedBy) {
      throw new BadRequestException('label and requestedBy are required');
    }
    await this.prisma.missingDocRequest.create({
      data: {
        applicationId: existing.id,
        label: dto.label!,
        requestedByRole: dto.requestedBy as Role,
        requestedByName: dto.requestedByName,
        reason: dto.reason,
      },
    });
    const reloaded = await this.prisma.application.findUnique({
      where: { id: existing.id }, include: APPLICATION_INCLUDE,
    });
    const completeness = computeCompleteness(reloaded!);
    const updated = await this.prisma.application.update({
      where: { id: existing.id },
      data: {
        status: 'Need_Info',
        completeness,
        history: [
          ...(existing.history as any[]),
          { at: Date.now(), text: `Document requested: ${dto.label}` },
        ] as unknown as Prisma.InputJsonValue,
      },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }

  private async resolveDocument(existing: any, dto: PatchApplicationDto) {
    if (!dto.reqId) throw new BadRequestException('reqId is required');
    const req = await this.prisma.missingDocRequest.findFirst({
      where: { id: dto.reqId, applicationId: existing.id },
    });
    if (!req) throw new NotFoundException('missing-doc request not found');
    await this.prisma.missingDocRequest.update({
      where: { id: req.id },
      data: { resolvedAt: new Date() },
    });
    const reloaded = await this.prisma.application.findUnique({
      where: { id: existing.id }, include: APPLICATION_INCLUDE,
    });
    const completeness = computeCompleteness(reloaded!);
    const updated = await this.prisma.application.update({
      where: { id: existing.id },
      data: { completeness },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }

  private async addNote(existing: any, dto: PatchApplicationDto, actor: any) {
    if (!dto.text || !dto.role) {
      throw new BadRequestException('text and role are required');
    }
    const updated = await this.prisma.application.update({
      where: { id: existing.id },
      data: {
        notes: {
          create: {
            byUserId: actor?.id && !actor.isDemo ? actor.id : null,
            byName: dto.by ?? actor?.fullName ?? 'System',
            role: dto.role as Role,
            text: dto.text,
          },
        },
      },
      include: APPLICATION_INCLUDE,
    });
    return serializeApplication(updated);
  }
}
