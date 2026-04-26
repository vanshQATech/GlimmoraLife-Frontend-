import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const STATUS_OUT: Record<string, string> = {
  Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', Need_Info: 'Need Info',
};

/**
 * Builds a compact, human-readable text snapshot of the live application book
 * for the underwriter AI assistant. Limited to the most recent N rows and key
 * fields so we stay well under Claude's input token budget.
 */
@Injectable()
export class CaseContextBuilder {
  constructor(private readonly prisma: PrismaService) {}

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
}
