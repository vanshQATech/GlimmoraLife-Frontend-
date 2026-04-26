"use client";

import Link from "next/link";
import { HeartPulse, Plus, ArrowRight } from "lucide-react";
import { useClaims, type ClaimStatus } from "@/app/lib/claimsStore";
import { cardCls, PageHeader, PrimaryButton, StatusPill } from "../../components/CustomerUI";

const toneOf = (s: ClaimStatus): "ok" | "warn" | "err" | "info" | "neutral" => {
  if (s === "Approved") return "ok";
  if (s === "Under Review") return "warn";
  if (s === "Rejected") return "err";
  if (s === "Need Info") return "info";
  return "neutral";
};

export default function CustomerClaimsPage() {
  const claims = useClaims();

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Claims"
        subtitle="File and track claims against your active policies"
        action={<PrimaryButton href="/customer/claims/new"><Plus className="w-4 h-4" /> File a claim</PrimaryButton>}
      />

      {claims.length === 0 ? (
        <div className={`${cardCls} p-12 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-[#FDE8E0] flex items-center justify-center mx-auto mb-4">
            <HeartPulse className="w-7 h-7 text-[#E07B5E]" />
          </div>
          <div className="text-base font-semibold text-slate-900">No claims filed yet</div>
          <p className="text-sm text-slate-500 mt-1">When you need to make a claim, start the guided flow below.</p>
          <div className="mt-5">
            <PrimaryButton href="/customer/claims/new"><Plus className="w-4 h-4" /> File a claim</PrimaryButton>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {claims.map((c) => (
            <Link
              key={c.id}
              href={`/customer/claims/${c.id}`}
              className={`${cardCls} p-5 block hover:translate-y-[-1px] transition-transform`}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="text-xs text-slate-500 font-mono">{c.id}</div>
                  <div className="text-base font-bold text-slate-900 mt-1">{c.policyName} · {c.type}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {c.claimant.name} · ₹{c.amountClaimed.toLocaleString("en-IN")} claimed · filed {new Date(c.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <StatusPill tone={toneOf(c.status)}>{c.status}</StatusPill>
              </div>
              {c.reviewerComment && (
                <div className="mt-3 pt-3 border-t border-slate-100 text-[12px] text-slate-600">
                  <span className="font-semibold text-slate-800">Claims Officer:</span> {c.reviewerComment}
                </div>
              )}
              <div className="mt-2 flex items-center gap-1 text-[12px] text-[#8B6247] font-medium">
                View details <ArrowRight className="w-3 h-3" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
