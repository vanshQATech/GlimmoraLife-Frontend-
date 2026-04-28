import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const STATUS_OUT: Record<string, string> = {
  Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', Need_Info: 'Need Info',
};

/**
 * Builds compact, human-readable text snapshots of live system data, scoped
 * by role. Used by the unified AI assistant so Claude has real data — not
 * client-cached snapshots — when answering questions.
 *
 * All builders are READ-ONLY and trim to the most relevant N rows so we stay
 * inside Claude's input budget.
 */
@Injectable()
export class CaseContextBuilder {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────────────────── Underwriter (existing) ─────────────────────────

  async buildUnderwriterContext(opts: { limit?: number } = {}): Promise<string> {
    const limit = Math.max(1, Math.min(100, opts.limit ?? 50));
    const apps = await this.prisma.application.findMany({
      orderBy: { updatedAt: 'desc' },
      take: limit,
      include: {
        missingDocs: { where: { resolvedAt: null }, select: { id: true } },
        medicalSummaries: { orderBy: { createdAt: 'desc' }, take: 1, select: { contradictions: true } },
      },
    });

    if (apps.length === 0) {
      return '=== LIVE APPLICATION BOOK ===\n(empty — no applications yet)';
    }

    const lines: string[] = ['=== LIVE APPLICATION BOOK (most recent first) ==='];
    for (const a of apps) {
      const c = (a.customerData as any) ?? {};
      const plan = (a.planSnapshot as any) ?? {};
      const openDocs = a.missingDocs.length;
      const contradictions = a.medicalSummaries[0]
        ? (Array.isArray(a.medicalSummaries[0].contradictions) ? (a.medicalSummaries[0].contradictions as any[]).length : 0)
        : 0;
      const flags: string[] = [];
      if (a.riskScore >= 60) flags.push('HIGH-RISK');
      if (openDocs > 0) flags.push(`${openDocs} open doc${openDocs > 1 ? 's' : ''}`);
      if (contradictions > 0) flags.push(`${contradictions} contradictions`);
      const tail = flags.length ? ` [${flags.join(', ')}]` : '';

      lines.push(
        `${a.id} | ${c.name ?? 'unknown'} (${c.age ?? '?'}) | ${plan.name ?? '—'} ${plan.cover ?? ''} | risk=${a.riskScore} | stage=${a.stage} | status=${STATUS_OUT[a.status] ?? a.status}${tail}`,
      );
    }
    return lines.join('\n');
  }

  // ─────────────────────── Role-aware unified context ───────────────────────

  /**
   * Build a context block tailored to the caller's role. Each role only sees
   * the data it would normally have access to in its dashboard. The result is
   * injected into the assistant's system prompt so Claude can answer questions
   * about live data without being given write access.
   */
  async buildAssistantContext(opts: {
    role: string;
    userId?: string;
    userEmail?: string;
  }): Promise<string> {
    const role = (opts.role ?? 'customer').toLowerCase();
    const sections: string[] = [];

    sections.push(await this.plansSection());

    switch (role) {
      case 'customer':
        sections.push(await this.customerSection(opts.userId, opts.userEmail));
        break;
      case 'agent':
        sections.push(await this.agentSection(opts.userId, opts.userEmail));
        break;
      case 'ops':
        sections.push(await this.opsSection());
        break;
      case 'medical':
        sections.push(await this.medicalSection());
        break;
      case 'underwriter':
        sections.push(await this.buildUnderwriterContext({ limit: 30 }));
        break;
      case 'manager':
        sections.push(await this.managerSection());
        break;
      case 'admin':
        sections.push(await this.adminSection());
        break;
      case 'regulator':
        sections.push(await this.regulatorSection());
        break;
      default:
        sections.push(await this.customerSection(opts.userId, opts.userEmail));
    }

    return sections.filter(Boolean).join('\n\n');
  }

  // ─── Per-role builders (compact, READ-ONLY) ───

  private async plansSection(): Promise<string> {
    const plans = await this.prisma.plan.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      take: 10,
      select: { id: true, name: true, category: true, cover: true, premium: true, tagline: true },
    });
    if (plans.length === 0) return '=== ACTIVE PLANS ===\n(no active plans in catalog)';
    const lines = ['=== ACTIVE PLANS ==='];
    for (const p of plans) {
      lines.push(`${p.id} | ${p.name} (${p.category}) | cover ${p.cover} | premium ${p.premium}${p.tagline ? ` — ${p.tagline}` : ''}`);
    }
    return lines.join('\n');
  }

  private async resolveUserId(userId?: string, email?: string): Promise<string | null> {
    if (userId) return userId;
    if (!email) return null;
    const u = await this.prisma.user.findUnique({ where: { email }, select: { id: true } }).catch(() => null);
    return u?.id ?? null;
  }

  private async customerSection(userId?: string, email?: string): Promise<string> {
    const lines: string[] = ['=== YOUR APPLICATIONS & CLAIMS ==='];
    const id = await this.resolveUserId(userId, email);
    if (!id) {
      lines.push('(unable to identify the caller — no personal context available)');
      return lines.join('\n');
    }

    const apps = await this.prisma.application.findMany({
      where: { customerId: id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    if (apps.length === 0) {
      lines.push('(no applications yet)');
    } else {
      for (const a of apps) {
        const plan = (a.planSnapshot as any) ?? {};
        lines.push(
          `${a.id} | ${plan.name ?? '—'} ${plan.cover ?? ''} | stage=${a.stage} | status=${STATUS_OUT[a.status] ?? a.status} | completeness=${a.completeness}%`,
        );
      }
    }

    const claims = await this.prisma.claim.findMany({
      where: { customerId: id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    lines.push('\n=== YOUR CLAIMS ===');
    if (claims.length === 0) lines.push('(no claims filed yet)');
    else for (const c of claims) {
      lines.push(`${c.id} | ${c.type} | claimed ₹${Number(c.amountClaimed).toLocaleString('en-IN')} | status=${c.status.replace('_', ' ')}`);
    }

    return lines.join('\n');
  }

  private async agentSection(userId?: string, email?: string): Promise<string> {
    const lines: string[] = ['=== YOUR AGENT BOOK ==='];
    const id = await this.resolveUserId(userId, email);
    if (!id) {
      lines.push('(unable to identify agent)');
      return lines.join('\n');
    }
    const proposals = await this.prisma.proposal.findMany({
      where: { agentUserId: id },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });
    if (proposals.length === 0) lines.push('(no proposals yet)');
    else for (const p of proposals) {
      const c = (p.customerData as any) ?? {};
      const plan = (p.planSnapshot as any) ?? {};
      lines.push(`${p.id} | ${c.name ?? '—'} | ${plan.name ?? '(no plan)'} | status=${p.status}`);
    }
    return lines.join('\n');
  }

  private async opsSection(): Promise<string> {
    const lines: string[] = ['=== OPS QUEUE (latest 20) ==='];
    const queue = await this.prisma.application.findMany({
      where: { stage: { in: ['submitted', 'ops_review'] as any[] } },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });
    if (queue.length === 0) lines.push('(empty queue)');
    else for (const a of queue) {
      const c = (a.customerData as any) ?? {};
      lines.push(`${a.id} | ${c.name ?? '—'} | stage=${a.stage} | completeness=${a.completeness}% | created ${a.createdAt.toISOString().slice(0, 10)}`);
    }
    return lines.join('\n');
  }

  private async medicalSection(): Promise<string> {
    const lines: string[] = ['=== MEDICAL QUEUE (latest 20) ==='];
    const queue = await this.prisma.application.findMany({
      where: { stage: { in: ['medical_pending', 'medical_review'] as any[] } },
      orderBy: { createdAt: 'asc' },
      take: 20,
      include: { medicalSummaries: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true } } },
    });
    if (queue.length === 0) lines.push('(empty queue)');
    else for (const a of queue) {
      const c = (a.customerData as any) ?? {};
      const m = (a.medicalData as any) ?? {};
      const flags: string[] = [];
      if (m.smoker) flags.push('smoker');
      if (Array.isArray(m.preExisting) && m.preExisting.length) flags.push(`${m.preExisting.length} pre-existing`);
      if (a.medicalSummaries.length) flags.push('has summary');
      lines.push(`${a.id} | ${c.name ?? '—'} (${c.age ?? '?'}) | risk=${a.riskScore} | stage=${a.stage}${flags.length ? ` [${flags.join(', ')}]` : ''}`);
    }
    return lines.join('\n');
  }

  private async managerSection(): Promise<string> {
    const lines: string[] = ['=== MANAGER OVERVIEW ==='];
    const counts = await Promise.all([
      this.prisma.application.count({ where: { stage: 'submitted' as any } }),
      this.prisma.application.count({ where: { stage: 'ops_review' as any } }),
      this.prisma.application.count({ where: { stage: { in: ['medical_pending', 'medical_review'] as any[] } } }),
      this.prisma.application.count({ where: { stage: 'uw_review' as any } }),
      this.prisma.application.count({ where: { stage: 'referred' as any } }),
      this.prisma.application.count({ where: { stage: 'approved' as any } }),
      this.prisma.application.count({ where: { stage: 'rejected' as any } }),
    ]);
    lines.push(`Submitted: ${counts[0]} · Ops review: ${counts[1]} · Medical: ${counts[2]} · UW: ${counts[3]} · Referred: ${counts[4]} · Approved: ${counts[5]} · Rejected: ${counts[6]}`);

    const referred = await this.prisma.application.findMany({
      where: { stage: 'referred' as any },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    });
    if (referred.length) {
      lines.push('\n=== REFERRED CASES (need manager decision) ===');
      for (const a of referred) {
        const c = (a.customerData as any) ?? {};
        lines.push(`${a.id} | ${c.name ?? '—'} | risk=${a.riskScore}`);
      }
    }
    return lines.join('\n');
  }

  private async adminSection(): Promise<string> {
    const lines: string[] = ['=== ADMIN SNAPSHOT ==='];
    const userCount = await this.prisma.user.count();
    const appCount = await this.prisma.application.count();
    const claimCount = await this.prisma.claim.count();
    const auditCount = await this.prisma.auditLog.count();
    lines.push(`Users: ${userCount} · Applications: ${appCount} · Claims: ${claimCount} · Audit log entries: ${auditCount}`);

    const recent = await this.prisma.auditLog.findMany({
      orderBy: { at: 'desc' },
      take: 10,
      include: { actor: { select: { fullName: true, email: true } } },
    });
    if (recent.length) {
      lines.push('\n=== RECENT AUDIT EVENTS ===');
      for (const e of recent) {
        const who = e.actor?.fullName ?? e.actor?.email ?? 'system';
        lines.push(`${e.at.toISOString().slice(0, 19)} | ${who} | ${e.action} ${e.resourceType}${e.resourceId ? `:${e.resourceId}` : ''}`);
      }
    }
    return lines.join('\n');
  }

  private async regulatorSection(): Promise<string> {
    const lines: string[] = ['=== REGULATOR / COMPLIANCE SNAPSHOT ==='];
    const decisions = await this.prisma.underwritingDecision.count();
    const overrides = await this.prisma.underwritingDecision.count({ where: { isOverride: true } });
    const totalApps = await this.prisma.application.count();
    const approved = await this.prisma.application.count({ where: { status: 'Approved' as any } });
    const rejected = await this.prisma.application.count({ where: { status: 'Rejected' as any } });
    lines.push(`Total applications: ${totalApps} · Approved: ${approved} · Rejected: ${rejected}`);
    lines.push(`Underwriting decisions: ${decisions} (overrides: ${overrides}, ${decisions ? Math.round(overrides * 100 / decisions) : 0}%)`);
    return lines.join('\n');
  }
}
