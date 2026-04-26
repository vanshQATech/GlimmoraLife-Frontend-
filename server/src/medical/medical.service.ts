import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { ApplicationsService } from '../applications/applications.service';
import { APPLICATION_INCLUDE, serializeApplication } from '../applications/serializers/application.serializer';
import { MedicalSummaryService } from './medical-summary.service';
import { AddMedicalNoteDto } from './dto/note.dto';
import { RequestMedicalDocDto } from './dto/missing-doc.dto';

interface MedicalActor { id: string | null; name: string; }

@Injectable()
export class MedicalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly apps: ApplicationsService,
    private readonly summarizer: MedicalSummaryService,
  ) {}

  // -------- demo-mode actor resolution --------

  private async resolveMedical(actor: AuthUser | undefined): Promise<MedicalActor> {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? 'Medical Reviewer' };
    const seeded = await this.prisma.user.findUnique({ where: { email: 'medical@glimmora.ai' } });
    if (!seeded) throw new BadRequestException('demo medical user (medical@glimmora.ai) is not seeded');
    return { id: null, name: seeded.fullName };
  }

  private toActor(med: MedicalActor): AuthUser {
    return { id: med.id ?? 'demo-user', email: '', role: 'medical', fullName: med.name, isDemo: med.id === null } as AuthUser;
  }

  // -------- queue --------

  async cases(filters: { view?: 'all' | 'high_risk' | 'contradictions' | 'awaiting_docs' }) {
    const apps = await this.prisma.application.findMany({
      where: { stage: { in: ['medical_pending', 'medical_review'] } },
      include: APPLICATION_INCLUDE,
      orderBy: { updatedAt: 'asc' },
    });

    // Pull latest summary per app to surface contradictions counts.
    const summaries = await this.prisma.medicalSummary.findMany({
      where: { applicationId: { in: apps.map(a => a.id) } },
      orderBy: { createdAt: 'desc' },
    });
    const latestByApp = new Map<string, typeof summaries[number]>();
    for (const s of summaries) {
      if (!latestByApp.has(s.applicationId)) latestByApp.set(s.applicationId, s);
    }

    const enriched = apps.map(a => {
      const latest = latestByApp.get(a.id);
      const contradictions = latest ? (latest.contradictions as unknown as any[]).length : 0;
      const findings = latest ? (latest.findings as unknown as any[]) : [];
      const highSeverity = findings.filter((f: any) => f.severity === 'high').length;
      return {
        ...serializeApplication(a),
        medicalSummary: latest
          ? { id: latest.id, source: latest.source, generatedAt: latest.createdAt.getTime(), summary: latest.summary }
          : null,
        contradictionCount: contradictions,
        highSeverityFindings: highSeverity,
        openDocRequests: a.missingDocs.filter(d => !d.resolvedAt).length,
      };
    });

    switch (filters.view) {
      case 'high_risk':       return enriched.filter(a => a.riskScore >= 60 || a.highSeverityFindings > 0);
      case 'contradictions':  return enriched.filter(a => a.contradictionCount > 0);
      case 'awaiting_docs':   return enriched.filter(a => a.openDocRequests > 0);
      default:                return enriched;
    }
  }

  async caseStats() {
    const [total, pending, inReview, withContradictions] = await Promise.all([
      this.prisma.application.count({ where: { stage: { in: ['medical_pending', 'medical_review'] } } }),
      this.prisma.application.count({ where: { stage: 'medical_pending' } }),
      this.prisma.application.count({ where: { stage: 'medical_review' } }),
      this.prisma.medicalSummary.count({
        where: { contradictions: { not: Prisma.JsonNull } },
      }),
    ]);
    return { total, pending, inReview, withContradictions };
  }

  async getCase(id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id }, include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException('not found');
    const latest = await this.prisma.medicalSummary.findFirst({
      where: { applicationId: id }, orderBy: { createdAt: 'desc' },
    });
    return {
      ...serializeApplication(app),
      medicalSummary: latest ? this.serializeSummary(latest) : null,
    };
  }

  // -------- routing --------

  async pickup(actor: AuthUser | undefined, id: string, note?: string) {
    const med = await this.resolveMedical(actor);
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'medical_review', by: med.name, note: note ?? 'Medical reviewer picked up',
    } as any, this.toActor(med));
  }

  async routeToUnderwriter(actor: AuthUser | undefined, id: string, note?: string) {
    const med = await this.resolveMedical(actor);

    // Require a recent medical summary before forwarding to UW.
    const latest = await this.prisma.medicalSummary.findFirst({
      where: { applicationId: id }, orderBy: { createdAt: 'desc' },
    });
    if (!latest) {
      throw new BadRequestException('Generate a medical summary before routing to underwriter');
    }
    const open = await this.prisma.missingDocRequest.count({ where: { applicationId: id, resolvedAt: null } });
    if (open > 0) {
      throw new BadRequestException(`Cannot route — ${open} document request(s) still open`);
    }

    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'uw_review', by: med.name, note: note ?? 'Medical clearance — sent to UW',
    } as any, this.toActor(med));
  }

  async sendBackToOps(actor: AuthUser | undefined, id: string, reason: string) {
    if (!reason?.trim()) throw new BadRequestException('reason is required');
    const med = await this.resolveMedical(actor);
    return this.apps.patch(id, {
      action: 'advanceStage', stage: 'ops_review', by: med.name, note: `Returned to ops: ${reason}`,
    } as any, this.toActor(med));
  }

  // -------- notes / docs --------

  async addNote(actor: AuthUser | undefined, id: string, dto: AddMedicalNoteDto) {
    const med = await this.resolveMedical(actor);
    return this.apps.patch(id, {
      action: 'addNote',
      role: 'medical',
      by: dto.by ?? med.name,
      text: dto.text,
    } as any, this.toActor(med));
  }

  async requestDoc(actor: AuthUser | undefined, id: string, dto: RequestMedicalDocDto) {
    const med = await this.resolveMedical(actor);
    return this.apps.patch(id, {
      action: 'requestDocument',
      label: dto.label,
      requestedBy: 'medical',
      requestedByName: med.name,
      reason: dto.reason,
    } as any, this.toActor(med));
  }

  async resolveDoc(actor: AuthUser | undefined, id: string, reqId: string) {
    const med = await this.resolveMedical(actor);
    return this.apps.patch(id, {
      action: 'resolveDocument', reqId,
    } as any, this.toActor(med));
  }

  // -------- medical summary --------

  async generateSummary(actor: AuthUser | undefined, id: string) {
    const med = await this.resolveMedical(actor);
    const app = await this.prisma.application.findUnique({
      where: { id }, include: APPLICATION_INCLUDE,
    });
    if (!app) throw new NotFoundException('not found');

    const result = await this.summarizer.generate({
      customer: app.customerData as any,
      medical: app.medicalData as any,
      documents: app.documents.map(d => ({ name: d.name, docType: d.docType ?? undefined })),
      notes: app.notes
        .filter(n => n.role === 'medical' || n.role === 'ops')
        .map(n => ({ text: n.text, by: n.byName })),
    });

    const created = await this.prisma.medicalSummary.create({
      data: {
        applicationId: id,
        summary: result.summary,
        findings: result.findings as unknown as Prisma.InputJsonValue,
        contradictions: result.contradictions as unknown as Prisma.InputJsonValue,
        source: result.source,
        promptVersion: result.promptVersion,
        generatedByName: med.name,
      },
    });

    // Drop a free-form audit-friendly note on the case so reviewers see it inline.
    await this.apps.patch(id, {
      action: 'addNote',
      role: 'medical',
      by: med.name,
      text: `Medical summary generated (${result.source}): ${result.summary.slice(0, 280)}${result.summary.length > 280 ? '…' : ''}`,
    } as any, this.toActor(med));

    return this.serializeSummary(created);
  }

  async latestSummary(id: string) {
    const exists = await this.prisma.application.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('not found');
    const latest = await this.prisma.medicalSummary.findFirst({
      where: { applicationId: id }, orderBy: { createdAt: 'desc' },
    });
    return latest ? this.serializeSummary(latest) : null;
  }

  async listSummaries(id: string) {
    const exists = await this.prisma.application.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('not found');
    const rows = await this.prisma.medicalSummary.findMany({
      where: { applicationId: id }, orderBy: { createdAt: 'asc' },
    });
    return rows.map(this.serializeSummary);
  }

  // -------- helper --------

  private serializeSummary = (s: any) => ({
    id: s.id,
    applicationId: s.applicationId,
    summary: s.summary,
    findings: s.findings,
    contradictions: s.contradictions,
    source: s.source,
    promptVersion: s.promptVersion ?? undefined,
    generatedBy: s.generatedByName ?? undefined,
    generatedAt: s.createdAt.getTime(),
  });
}
