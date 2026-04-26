import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { ApplicationsService } from '../applications/applications.service';
import { APPLICATION_INCLUDE, serializeApplication } from '../applications/serializers/application.serializer';
import { buildRiskSummary, RiskSummary } from './risk-summary';
import { ApproveDto, RejectDto, ReferDto, SendBackToMedicalDto } from './dto/decision.dto';
import { AddUwNoteDto } from './dto/note.dto';
import { RequestInfoDto } from './dto/request-info.dto';

interface UwActor { id: string | null; name: string; }

@Injectable()
export class UnderwriterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly apps: ApplicationsService,
  ) {}

  // -------- demo-mode actor resolution --------

  private async resolveUw(actor: AuthUser | undefined): Promise<UwActor> {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? 'Underwriter' };
    const seeded = await this.prisma.user.findUnique({ where: { email: 'underwriter@glimmora.ai' } });
    if (!seeded) throw new BadRequestException('demo underwriter (underwriter@glimmora.ai) is not seeded');
    return { id: null, name: seeded.fullName };
  }

  private toActor(uw: UwActor): AuthUser {
    return { id: uw.id ?? 'demo-user', email: '', role: 'underwriter', fullName: uw.name, isDemo: uw.id === null } as AuthUser;
  }

  // -------- queue --------

  async cases(filters: { view?: 'all' | 'high_risk' | 'auto_approve' | 'senior_review' | 'referred'; onlyMine?: boolean }, actor?: AuthUser) {
    const stages = filters.view === 'referred' ? ['referred'] : ['uw_review'];
    const apps = await this.prisma.application.findMany({
      where: { stage: { in: stages as any } },
      include: APPLICATION_INCLUDE,
      orderBy: { updatedAt: 'asc' },
    });

    const summaries = apps.length
      ? await this.prisma.medicalSummary.findMany({
          where: { applicationId: { in: apps.map(a => a.id) } },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    const latestByApp = new Map<string, typeof summaries[number]>();
    for (const s of summaries) {
      if (!latestByApp.has(s.applicationId)) latestByApp.set(s.applicationId, s);
    }

    const enriched = apps.map(a => {
      const latest = latestByApp.get(a.id);
      const risk = buildRiskSummary({
        customerData: a.customerData,
        medicalData: a.medicalData,
        professionalData: a.professionalData,
        documents: a.documents,
        missingDocs: a.missingDocs,
        riskScore: a.riskScore,
        completeness: a.completeness,
        latestSummary: latest ? { findings: latest.findings, contradictions: latest.contradictions } : null,
      });
      return {
        ...serializeApplication(a),
        risk,
      };
    });

    switch (filters.view) {
      case 'high_risk':     return enriched.filter(a => a.riskScore >= 60);
      case 'auto_approve':  return enriched.filter(a => a.risk.recommendation === 'auto-approve' && a.risk.readyToDecide);
      case 'senior_review': return enriched.filter(a => a.risk.recommendation === 'senior-review');
      default:              return enriched;
    }
  }

  async caseStats() {
    const [total, ready, highRisk, referredUp] = await Promise.all([
      this.prisma.application.count({ where: { stage: 'uw_review' } }),
      this.prisma.application.count({
        where: {
          stage: 'uw_review',
          missingDocs: { none: { resolvedAt: null } },
        },
      }),
      this.prisma.application.count({ where: { stage: 'uw_review', riskScore: { gte: 60 } } }),
      this.prisma.application.count({ where: { stage: 'referred' } }),
    ]);
    return { total, ready, highRisk, referredUp };
  }

  async getCase(id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id }, include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException('not found');
    const latest = await this.prisma.medicalSummary.findFirst({
      where: { applicationId: id }, orderBy: { createdAt: 'desc' },
    });
    const risk = buildRiskSummary({
      customerData: app.customerData,
      medicalData: app.medicalData,
      professionalData: app.professionalData,
      documents: app.documents,
      missingDocs: app.missingDocs,
      riskScore: app.riskScore,
      completeness: app.completeness,
      latestSummary: latest ? { findings: latest.findings, contradictions: latest.contradictions } : null,
    });
    return {
      ...serializeApplication(app),
      risk,
      medicalSummary: latest
        ? {
            id: latest.id,
            summary: latest.summary,
            findings: latest.findings,
            contradictions: latest.contradictions,
            source: latest.source,
            generatedAt: latest.createdAt.getTime(),
          }
        : null,
    };
  }

  async getRiskSummary(id: string): Promise<RiskSummary> {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: { documents: true, missingDocs: true },
    });
    if (!app) throw new NotFoundException('not found');
    const latest = await this.prisma.medicalSummary.findFirst({
      where: { applicationId: id }, orderBy: { createdAt: 'desc' },
    });
    return buildRiskSummary({
      customerData: app.customerData,
      medicalData: app.medicalData,
      professionalData: app.professionalData,
      documents: app.documents,
      missingDocs: app.missingDocs,
      riskScore: app.riskScore,
      completeness: app.completeness,
      latestSummary: latest ? { findings: latest.findings, contradictions: latest.contradictions } : null,
    });
  }

  async listDecisions(id: string) {
    return this.apps.listDecisions(id);
  }

  // -------- decisions --------

  async approve(actor: AuthUser | undefined, id: string, dto: ApproveDto) {
    const uw = await this.resolveUw(actor);
    await this.assertReadyToDecide(id);
    return this.apps.patch(id, {
      action: 'decide', status: 'Approved', comment: dto.comment, decidedBy: uw.name,
    } as any, this.toActor(uw));
  }

  async reject(actor: AuthUser | undefined, id: string, dto: RejectDto) {
    const uw = await this.resolveUw(actor);
    await this.assertReadyToDecide(id);
    return this.apps.patch(id, {
      action: 'decide', status: 'Rejected', comment: dto.comment, decidedBy: uw.name,
    } as any, this.toActor(uw));
  }

  async refer(actor: AuthUser | undefined, id: string, dto: ReferDto) {
    const uw = await this.resolveUw(actor);
    const existing = await this.prisma.application.findUnique({ where: { id }, select: { id: true, stage: true } });
    if (!existing) throw new NotFoundException('not found');
    if (existing.stage !== 'uw_review') {
      throw new BadRequestException(`Cannot refer from stage ${existing.stage}`);
    }
    // Append-only decision row capturing the refer.
    await this.prisma.underwritingDecision.create({
      data: {
        applicationId: id,
        outcome: 'Referred',
        comment: dto.reason,
        decidedByUserId: uw.id,
        decidedByName: uw.name,
        decidedByRole: Role.underwriter,
      },
    });
    // And advance the case to the `referred` stage.
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'referred', by: uw.name,
      note: `Referred${dto.toManagerName ? ` to ${dto.toManagerName}` : ''}: ${dto.reason}`,
    } as any, this.toActor(uw));
  }

  async sendBackToMedical(actor: AuthUser | undefined, id: string, dto: SendBackToMedicalDto) {
    const uw = await this.resolveUw(actor);
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'medical_review', by: uw.name, note: `Sent back to medical: ${dto.reason}`,
    } as any, this.toActor(uw));
  }

  // -------- ancillaries --------

  async addNote(actor: AuthUser | undefined, id: string, dto: AddUwNoteDto) {
    const uw = await this.resolveUw(actor);
    return this.apps.patch(id, {
      action: 'addNote', role: 'underwriter', by: dto.by ?? uw.name, text: dto.text,
    } as any, this.toActor(uw));
  }

  async requestInfo(actor: AuthUser | undefined, id: string, dto: RequestInfoDto) {
    const uw = await this.resolveUw(actor);
    return this.apps.patch(id, {
      action: 'requestDocument',
      label: dto.label,
      requestedBy: 'underwriter',
      requestedByName: uw.name,
      reason: dto.reason,
    } as any, this.toActor(uw));
  }

  // -------- helper --------

  private async assertReadyToDecide(id: string) {
    const summary = await this.getRiskSummary(id);
    if (!summary.readyToDecide) {
      throw new BadRequestException(`Cannot decide — ${summary.blockers.length} blocker(s): ${summary.blockers.join('; ')}`);
    }
  }
}
