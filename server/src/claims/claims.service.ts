import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ClaimStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { claimId } from '../common/utils/id';
import { CLAIM_INCLUDE, serializeClaim, STATUS_IN, TYPE_IN } from './claims.serializer';
import { CreateClaimDto } from './dto/create-claim.dto';
import { PatchClaimDto } from './dto/patch-claim.dto';

interface ClaimsActor { id: string | null; name: string; role: string; }

@Injectable()
export class ClaimsService {
  constructor(private readonly prisma: PrismaService) {}

  // -------- demo-mode actor resolution --------

  private async resolveCustomer(actor: AuthUser | undefined): Promise<ClaimsActor> {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? 'Customer', role: actor.role ?? 'customer' };
    const seeded = await this.prisma.user.findUnique({ where: { email: 'customer@glimmora.ai' } });
    if (!seeded) throw new BadRequestException('demo customer (customer@glimmora.ai) is not seeded');
    return { id: seeded.id, name: seeded.fullName, role: 'customer' };
  }

  private resolveActor(actor: AuthUser | undefined, fallbackRole = 'admin'): ClaimsActor {
    if (actor?.id && !actor.isDemo) return { id: actor.id, name: actor.fullName ?? fallbackRole, role: actor.role ?? fallbackRole };
    return { id: null, name: actor?.fullName ?? `Demo ${fallbackRole}`, role: actor?.role ?? fallbackRole };
  }

  // -------- list / get --------

  async list(actor: AuthUser | undefined, opts: { status?: ClaimStatus; type?: string }) {
    const role = actor?.role ?? 'customer';
    const where: Prisma.ClaimWhereInput = {
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.type ? { type: TYPE_IN(opts.type) ?? undefined } : {}),
    };

    // Customers see only their own claims (matched by user id OR by claimant email when in demo mode).
    if (role === 'customer') {
      if (actor?.id && !actor.isDemo) {
        where.customerId = actor.id;
      } else {
        const demoCustomer = await this.prisma.user.findUnique({ where: { email: 'customer@glimmora.ai' } });
        if (demoCustomer) where.customerId = demoCustomer.id;
      }
    }

    const rows = await this.prisma.claim.findMany({
      where,
      include: CLAIM_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(serializeClaim);
  }

  async getOne(actor: AuthUser | undefined, id: string) {
    const c = await this.prisma.claim.findUnique({ where: { id }, include: CLAIM_INCLUDE });
    if (!c) throw new NotFoundException('claim not found');
    if (actor?.role === 'customer' && actor?.id && !actor.isDemo && c.customerId !== actor.id) {
      throw new ForbiddenException('not your claim');
    }
    return serializeClaim(c);
  }

  // -------- create --------

  async create(actor: AuthUser | undefined, dto: CreateClaimDto) {
    const customer = await this.resolveCustomer(actor);

    // Verify the linked application exists if supplied (best-effort; missing app shouldn't block claim filing for v1).
    if (dto.applicationId) {
      const exists = await this.prisma.application.findUnique({
        where: { id: dto.applicationId }, select: { id: true },
      });
      if (!exists) throw new BadRequestException(`application ${dto.applicationId} not found`);
    }

    const type = TYPE_IN(dto.type);
    if (!type) throw new BadRequestException('invalid claim type');

    const id = claimId();
    const now = Date.now();

    const claimantData = {
      name: dto.claimant.name,
      email: dto.claimant.email,
      phone: dto.claimant.phone,
      relationship: dto.claimant.relationship,
      phoneVerified: dto.claimantPhoneVerified ?? false,
    };

    const created = await this.prisma.claim.create({
      data: {
        id,
        customerId: customer.id,
        applicationId: dto.applicationId,
        policyId: dto.policyId,
        policyName: dto.policyName,
        type,
        otherTypeLabel: dto.otherTypeLabel,
        claimantData: claimantData as unknown as Prisma.InputJsonValue,
        incidentData: dto.incident as unknown as Prisma.InputJsonValue,
        amountClaimed: dto.amountClaimed,
        billBreakdown: (dto.billBreakdown ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
        bankDetails: (dto.bankDetails ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
        declarationAccepted: dto.declarationAccepted ?? false,
        history: [{ at: now, text: 'Claim submitted to insurance company' }] as unknown as Prisma.InputJsonValue,
        documents: dto.documents.length
          ? {
              create: dto.documents.map(d => ({
                name: d.name,
                size: d.size,
                dataUrl: d.dataUrl,
                docType: d.docType,
                uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
              })),
            }
          : undefined,
      },
      include: CLAIM_INCLUDE,
    });
    return serializeClaim(created);
  }

  // -------- patch (action dispatcher) --------

  async patch(actor: AuthUser | undefined, id: string, dto: PatchClaimDto) {
    const existing = await this.prisma.claim.findUnique({ where: { id }, include: CLAIM_INCLUDE });
    if (!existing) throw new NotFoundException('claim not found');

    // Customer-scoped guard: customer can only addDocuments / addNote on their own claims.
    if (actor?.role === 'customer' && actor?.id && !actor.isDemo) {
      if (existing.customerId !== actor.id) throw new ForbiddenException('not your claim');
      if (!['addDocuments', 'addNote'].includes(dto.action)) {
        throw new ForbiddenException(`Customer cannot perform "${dto.action}"`);
      }
    }

    switch (dto.action) {
      case 'addDocuments':    return this.addDocuments(existing, dto, actor);
      case 'validate':        return this.validate(existing, dto, actor);
      case 'decide':          return this.decide(existing, dto, actor);
      case 'requestDocument': return this.requestDocument(existing, dto, actor);
      case 'resolveDocument': return this.resolveDocument(existing, dto);
      case 'addNote':         return this.addNote(existing, dto, actor);
      case 'setStatus':       return this.setStatus(existing, dto, actor);
      default: throw new BadRequestException('unknown action');
    }
  }

  // ---- handlers ----

  private async addDocuments(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (!dto.documents?.length) throw new BadRequestException('documents are required');
    const wasNeedInfo = existing.status === 'Need_Info';
    const updated = await this.prisma.$transaction(async tx => {
      await tx.claimDocument.createMany({
        data: dto.documents!.map(d => ({
          claimId: existing.id,
          name: d.name, size: d.size, dataUrl: d.dataUrl, docType: d.docType,
          uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
        })),
      });
      const next = wasNeedInfo ? 'Under_Review' as const : existing.status;
      const histText = `${dto.documents!.length} document(s) uploaded${wasNeedInfo ? ' — returned to Under Review' : ''}`;
      return tx.claim.update({
        where: { id: existing.id },
        data: {
          status: next,
          history: [...(existing.history as any[]), { at: Date.now(), text: histText }] as unknown as Prisma.InputJsonValue,
        },
        include: CLAIM_INCLUDE,
      });
    });
    return serializeClaim(updated);
  }

  private async validate(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (existing.status !== 'Submitted' && existing.status !== 'Need_Info') {
      throw new BadRequestException(`Cannot validate from status ${existing.status}`);
    }
    const a = this.resolveActor(actor, 'ops');
    const updated = await this.prisma.claim.update({
      where: { id: existing.id },
      data: {
        status: 'Under_Review',
        history: [
          ...(existing.history as any[]),
          { at: Date.now(), text: `${a.name} validated → Under Review${dto.note ? `: ${dto.note}` : ''}` },
        ] as unknown as Prisma.InputJsonValue,
      },
      include: CLAIM_INCLUDE,
    });
    return serializeClaim(updated);
  }

  private async decide(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (!dto.status) throw new BadRequestException('status is required');
    const status = STATUS_IN(dto.status);
    if (!status) throw new BadRequestException('invalid status');
    if (status !== 'Approved' && status !== 'Rejected') {
      throw new BadRequestException('decide only supports Approved or Rejected — use setStatus or requestDocument otherwise');
    }
    const a = this.resolveActor(actor, 'underwriter');
    const decidedByName = dto.decidedBy ?? a.name;
    const now = new Date();
    const text = `${decidedByName} → ${dto.status}${dto.comment ? `: ${dto.comment}` : ''}`;

    const updated = await this.prisma.claim.update({
      where: { id: existing.id },
      data: {
        status,
        reviewerComment: dto.comment,
        amountApproved: dto.amountApproved !== undefined ? dto.amountApproved : undefined,
        decidedByUserId: a.id,
        decidedByName,
        decidedAt: now,
        history: [...(existing.history as any[]), { at: now.getTime(), text }] as unknown as Prisma.InputJsonValue,
      },
      include: CLAIM_INCLUDE,
    });
    return serializeClaim(updated);
  }

  private async requestDocument(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (!dto.label || !dto.requestedBy) {
      throw new BadRequestException('label and requestedBy are required');
    }
    const a = this.resolveActor(actor, dto.requestedBy);
    const updated = await this.prisma.$transaction(async tx => {
      await tx.claimMissingDocRequest.create({
        data: {
          claimId: existing.id,
          label: dto.label!,
          requestedByRole: dto.requestedBy as Role,
          requestedByName: dto.requestedByName ?? a.name,
          reason: dto.reason,
        },
      });
      return tx.claim.update({
        where: { id: existing.id },
        data: {
          status: 'Need_Info',
          history: [
            ...(existing.history as any[]),
            { at: Date.now(), text: `Document requested: ${dto.label}` },
          ] as unknown as Prisma.InputJsonValue,
        },
        include: CLAIM_INCLUDE,
      });
    });
    return serializeClaim(updated);
  }

  private async resolveDocument(existing: any, dto: PatchClaimDto) {
    if (!dto.reqId) throw new BadRequestException('reqId is required');
    const req = await this.prisma.claimMissingDocRequest.findFirst({
      where: { id: dto.reqId, claimId: existing.id },
    });
    if (!req) throw new NotFoundException('missing-doc request not found');
    const updated = await this.prisma.$transaction(async tx => {
      await tx.claimMissingDocRequest.update({ where: { id: req.id }, data: { resolvedAt: new Date() } });
      return tx.claim.update({
        where: { id: existing.id },
        data: {
          history: [
            ...(existing.history as any[]),
            { at: Date.now(), text: `Document request resolved: ${req.label}` },
          ] as unknown as Prisma.InputJsonValue,
        },
        include: CLAIM_INCLUDE,
      });
    });
    return serializeClaim(updated);
  }

  private async addNote(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (!dto.text || !dto.role) throw new BadRequestException('text and role are required');
    const a = this.resolveActor(actor, dto.role);
    const updated = await this.prisma.claim.update({
      where: { id: existing.id },
      data: {
        notes: {
          create: {
            byUserId: a.id,
            byName: dto.by ?? a.name,
            role: dto.role as Role,
            text: dto.text,
          },
        },
      },
      include: CLAIM_INCLUDE,
    });
    return serializeClaim(updated);
  }

  /** Admin-only override — skips state-machine checks. */
  private async setStatus(existing: any, dto: PatchClaimDto, actor: AuthUser | undefined) {
    if (!dto.status) throw new BadRequestException('status is required');
    if (actor?.role !== 'admin' && process.env.AUTH_DEMO_MODE !== 'true') {
      throw new ForbiddenException('only admin can setStatus directly');
    }
    const status = STATUS_IN(dto.status);
    if (!status) throw new BadRequestException('invalid status');
    const a = this.resolveActor(actor, 'admin');
    const updated = await this.prisma.claim.update({
      where: { id: existing.id },
      data: {
        status,
        history: [
          ...(existing.history as any[]),
          { at: Date.now(), text: `[admin] status set → ${dto.status}${dto.comment ? `: ${dto.comment}` : ''}` },
        ] as unknown as Prisma.InputJsonValue,
      },
      include: CLAIM_INCLUDE,
    });
    return serializeClaim(updated);
  }
}
