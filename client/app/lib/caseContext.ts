"use client";

import type { Application, MissingDoc, CaseStage } from "./applicationsStore";
import { STAGE_LABEL } from "./applicationsStore";
import type { Claim } from "./claimsStore";
import type { AdminPlan } from "./plansStore";

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const daysSince = (ts: number) => Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));

function openDocs(md: MissingDoc[] | undefined) {
  return (md ?? []).filter((m) => !m.resolvedAt);
}

function describeStage(stage?: CaseStage) {
  if (!stage) return "Unknown stage";
  return STAGE_LABEL[stage];
}

function whoIsBlocking(app: Application): string {
  const opens = openDocs(app.missingDocs);
  if (opens.length) {
    const by = Array.from(new Set(opens.map((d) => d.requestedBy))).join(", ");
    return `Customer (${opens.length} document(s) requested by ${by})`;
  }
  const map: Record<CaseStage, string> = {
    submitted: "Operations team (intake queue)",
    ops_review: "Operations team",
    medical_pending: "Medical Reviewer",
    medical_review: "Medical Reviewer",
    uw_review: "Underwriter",
    approved: "Nobody — approved",
    referred: "Manager (referred)",
    rejected: "Nobody — rejected",
  };
  return app.stage ? map[app.stage] : "Operations team";
}

export function buildCaseContext(params: {
  role: string;
  applications: Application[];
  claims: Claim[];
  plans?: AdminPlan[];
  customerEmail?: string;
}): string {
  const { role, applications, claims, plans, customerEmail } = params;
  const lines: string[] = [];

  const mine = customerEmail
    ? applications.filter((a) => a.customer?.email?.toLowerCase() === customerEmail.toLowerCase())
    : applications;

  lines.push(`Current role: ${role}`);
  lines.push(`Server time: ${new Date().toISOString()}`);
  if (customerEmail) lines.push(`Customer email: ${customerEmail}`);

  if (mine.length === 0 && role === "customer") {
    lines.push("\nThis customer has no applications yet.");
  } else {
    lines.push(`\nApplications (${mine.length}):`);
    for (const a of mine.slice(0, 10)) {
      const opens = openDocs(a.missingDocs);
      lines.push(
        `- ${a.id} | ${a.plan?.name ?? "(no plan)"} | stage: ${describeStage(a.stage)} | status: ${a.status} | risk: ${a.riskScore} | completeness: ${a.completeness ?? "n/a"}%` +
          ` | last update: ${fmtDate(a.updatedAt)} (${daysSince(a.updatedAt)}d ago)` +
          ` | blocker: ${whoIsBlocking(a)}`
      );
      if (opens.length) {
        lines.push(
          `    Pending documents from customer:\n` +
            opens.map((d) => `      • ${d.label} (requested by ${d.requestedBy}${d.reason ? ` — ${d.reason}` : ""})`).join("\n")
        );
      }
      const recent = (a.stageHistory ?? []).slice(-3);
      if (recent.length) {
        lines.push(`    Recent stage events:`);
        for (const e of recent) {
          lines.push(`      • ${fmtDate(e.at)} → ${STAGE_LABEL[e.stage]}${e.note ? ` — ${e.note}` : ""}${e.by ? ` (by ${e.by})` : ""}`);
        }
      }
      const notes = (a.notes ?? []).slice(-2);
      if (notes.length) {
        lines.push(`    Recent notes: ` + notes.map((n) => `${n.role}/${n.by}: "${n.text}"`).join(" | "));
      }
    }
  }

  if (claims?.length) {
    lines.push(`\nClaims (${claims.length}):`);
    for (const c of claims.slice(0, 5)) {
      lines.push(
        `- ${c.id} | ${c.policyName} | ${c.type} | status: ${c.status} | claimed ₹${c.amountClaimed?.toLocaleString("en-IN")}` +
          (c.reviewerComment ? ` | reviewer: "${c.reviewerComment}"` : "") +
          ` | filed: ${fmtDate(c.createdAt)}`
      );
    }
  }

  if (plans?.length) {
    lines.push(`\nActive plan catalog (${plans.length}):`);
    for (const p of plans.slice(0, 8)) {
      lines.push(`- ${p.name} | ${p.category} | cover ${p.cover} | premium ${p.premium}${p.tagline ? ` | ${p.tagline}` : ""}`);
    }
  }

  return lines.join("\n");
}
