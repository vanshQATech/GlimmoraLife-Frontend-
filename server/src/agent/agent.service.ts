import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProposalStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { proposalId } from '../common/utils/id';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';

@Injectable()
export class AgentService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolve the active agent's user-id. In demo mode (no real JWT) we fall
   * back to the seeded `agent@glimmora.ai` user so the demo flow works without
   * needing a login. Once AUTH_DEMO_MODE is off this just returns actor.id.
   */
  private async resolveAgentId(actor: AuthUser | undefined): Promise<string> {
    if (actor?.id && !actor.isDemo) return actor.id;
    const demoAgent = await this.prisma.user.findUnique({ where: { email: 'agent@glimmora.ai' } });
    if (!demoAgent) throw new BadRequestException('demo agent (agent@glimmora.ai) is not seeded');
    return demoAgent.id;
  }

  // -------- list / get --------

  async listProposals(actor: AuthUser | undefined, opts: { status?: ProposalStatus }) {
    const agentId = await this.resolveAgentId(actor);
    const rows = await this.prisma.proposal.findMany({
      where: {
        agentUserId: agentId,
        ...(opts.status ? { status: opts.status } : {}),
      },
      include: { documents: true },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(this.serialize);
  }

  async getProposal(actor: AuthUser | undefined, id: string) {
    const agentId = await this.resolveAgentId(actor);
    const p = await this.prisma.proposal.findUnique({
      where: { id },
      include: { documents: true },
    });
    if (!p) throw new NotFoundException('not found');
    if (p.agentUserId !== agentId) throw new ForbiddenException('not your proposal');
    return this.serialize(p);
  }

  // -------- create --------

  async createProposal(actor: AuthUser | undefined, dto: CreateProposalDto) {
    const agentId = await this.resolveAgentId(actor);
    const id = proposalId();
    const now = Date.now();
    const validUntil = dto.validUntil ? new Date(dto.validUntil) : null;

    const created = await this.prisma.proposal.create({
      data: {
        id,
        agentUserId: agentId,
        customerData: dto.customer as unknown as Prisma.InputJsonValue,
        planSnapshot: (dto.plan ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
        validUntil,
        notes: dto.notes,
        history: [{ at: now, text: 'Proposal created' }] as unknown as Prisma.InputJsonValue,
        documents: dto.documents?.length
          ? {
              create: dto.documents.map(d => ({
                name: d.name, size: d.size, dataUrl: d.dataUrl, docType: d.docType,
              })),
            }
          : undefined,
      },
      include: { documents: true },
    });
    return this.serialize(created);
  }

  // -------- update --------

  async updateProposal(actor: AuthUser | undefined, id: string, dto: UpdateProposalDto) {
    const agentId = await this.resolveAgentId(actor);
    const existing = await this.prisma.proposal.findUnique({ where: { id }, include: { documents: true } });
    if (!existing) throw new NotFoundException('not found');
    if (existing.agentUserId !== agentId) throw new ForbiddenException('not your proposal');

    const historyAdd: Array<{ at: number; text: string }> = [];
    if (dto.status && dto.status !== existing.status) {
      historyAdd.push({ at: Date.now(), text: `Status: ${existing.status} → ${dto.status}` });
    }
    if (dto.plan) historyAdd.push({ at: Date.now(), text: `Plan updated` });
    if (dto.notes && dto.notes !== existing.notes) historyAdd.push({ at: Date.now(), text: 'Notes updated' });

    const updated = await this.prisma.proposal.update({
      where: { id },
      data: {
        status: (dto.status as ProposalStatus | undefined) ?? undefined,
        planSnapshot: dto.plan
          ? ({ ...((existing.planSnapshot as object) ?? {}), ...dto.plan }) as unknown as Prisma.InputJsonValue
          : undefined,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
        notes: dto.notes ?? undefined,
        history: [...(existing.history as any[]), ...historyAdd] as unknown as Prisma.InputJsonValue,
        ...(dto.documents?.length
          ? {
              documents: {
                create: dto.documents.map(d => ({
                  name: d.name, size: d.size, dataUrl: d.dataUrl, docType: d.docType,
                })),
              },
            }
          : {}),
      },
      include: { documents: true },
    });
    return this.serialize(updated);
  }

  // -------- delete --------

  async deleteProposal(actor: AuthUser | undefined, id: string) {
    const agentId = await this.resolveAgentId(actor);
    const existing = await this.prisma.proposal.findUnique({ where: { id }, select: { id: true, agentUserId: true, status: true } });
    if (!existing) throw new NotFoundException('not found');
    if (existing.agentUserId !== agentId) throw new ForbiddenException('not your proposal');
    if (existing.status !== 'Draft') {
      throw new BadRequestException('only Draft proposals may be deleted; use status=Withdrawn instead');
    }
    await this.prisma.proposal.delete({ where: { id } });
    return { ok: true as const };
  }

  // -------- documents --------

  async addDocuments(actor: AuthUser | undefined, id: string, docs: { name: string; size: number; dataUrl: string; docType?: string }[]) {
    if (!docs?.length) throw new BadRequestException('documents are required');
    const agentId = await this.resolveAgentId(actor);
    const existing = await this.prisma.proposal.findUnique({ where: { id }, select: { id: true, agentUserId: true } });
    if (!existing) throw new NotFoundException('not found');
    if (existing.agentUserId !== agentId) throw new ForbiddenException('not your proposal');

    await this.prisma.proposalDocument.createMany({
      data: docs.map(d => ({
        proposalId: id,
        name: d.name, size: d.size, dataUrl: d.dataUrl, docType: d.docType,
      })),
    });
    const reloaded = await this.prisma.proposal.findUnique({ where: { id }, include: { documents: true } });
    return this.serialize(reloaded!);
  }

  // -------- assigned customers --------

  async listClients(actor: AuthUser | undefined) {
    const agentId = await this.resolveAgentId(actor);
    const proposals = await this.prisma.proposal.findMany({
      where: { agentUserId: agentId },
      select: { customerData: true, status: true, updatedAt: true, planSnapshot: true },
    });

    const byEmail = new Map<string, {
      name: string; email: string; phone: string;
      proposalCount: number;
      lastInteraction: number;
      activePlan?: string;
      statusBreakdown: Record<string, number>;
    }>();

    for (const p of proposals) {
      const c = (p.customerData as any) ?? {};
      const email = String(c.email ?? '').toLowerCase();
      if (!email) continue;
      const ts = p.updatedAt.getTime();
      const cur = byEmail.get(email) ?? {
        name: c.name ?? '',
        email,
        phone: c.phone ?? '',
        proposalCount: 0,
        lastInteraction: 0,
        activePlan: undefined as string | undefined,
        statusBreakdown: {} as Record<string, number>,
      };
      cur.proposalCount += 1;
      cur.lastInteraction = Math.max(cur.lastInteraction, ts);
      const statusKey = p.status as string;
      cur.statusBreakdown[statusKey] = (cur.statusBreakdown[statusKey] ?? 0) + 1;
      const plan = (p.planSnapshot as any)?.name;
      if (plan && (p.status === 'Sent' || p.status === 'Accepted')) cur.activePlan = plan;
      byEmail.set(email, cur);
    }

    return Array.from(byEmail.values()).sort((a, b) => b.lastInteraction - a.lastInteraction);
  }

  // -------- serializer --------

  private serialize = (p: any) => ({
    id: p.id,
    createdAt: p.createdAt.getTime(),
    updatedAt: p.updatedAt.getTime(),
    status: p.status,
    customer: p.customerData,
    plan: p.planSnapshot ?? undefined,
    validUntil: p.validUntil ? p.validUntil.getTime() : undefined,
    notes: p.notes ?? undefined,
    history: p.history ?? [],
    documents: (p.documents ?? []).map((d: any) => ({
      id: d.id, name: d.name, size: d.size, dataUrl: d.dataUrl,
      docType: d.docType ?? undefined, uploadedAt: d.uploadedAt.getTime(),
    })),
  });
}
