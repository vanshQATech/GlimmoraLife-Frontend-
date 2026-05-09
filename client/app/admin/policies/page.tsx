"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ShieldCheck, Eye, Calendar, IndianRupee } from "lucide-react";
import { useApplications } from "@/app/lib/applicationsStore";

function parseCoverToRupees(cover: string): number {
  const s = cover.replace(/[₹,\s]/g, "").toLowerCase();
  const num = parseFloat(s.replace(/[a-z]/g, ""));
  if (!isFinite(num)) return 0;
  if (/crore|cr/.test(s)) return Math.round(num * 10000000);
  if (/lakh|lac|l/.test(s)) return Math.round(num * 100000);
  return Math.round(num);
}

function parsePremiumToRupees(premium: string): number {
  const s = premium.replace(/[₹,\s/yrmonth]/gi, "");
  return parseInt(s) || 0;
}

export default function AdminPoliciesPage() {
  const apps = useApplications();
  const issued = useMemo(() => apps.filter((a) => a.status === "Approved"), [apps]);

  const totalCover = issued.reduce((s, a) => s + parseCoverToRupees(a.plan.cover), 0);
  const totalPremium = issued.reduce((s, a) => s + parsePremiumToRupees(a.plan.premium), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Policy Management</h1>
        <p className="text-sm text-slate-500 mt-1">All issued (approved) policies with full status</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat icon={ShieldCheck} label="Active Policies" value={String(issued.length)} color="emerald" />
        <Stat
          icon={ShieldCheck}
          label="Total Sum Insured"
          value={`₹${(totalCover / 10000000).toFixed(2)} Cr`}
          color="violet"
        />
        <Stat
          icon={IndianRupee}
          label="Annual Premium"
          value={`₹${totalPremium.toLocaleString("en-IN")}`}
          color="amber"
        />
      </div>

      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-900">Issued Policies ({issued.length})</h2>
        </div>
        {issued.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No active policies yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">Policy ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Cover</th>
                  <th className="px-5 py-3 font-medium">Premium</th>
                  <th className="px-5 py-3 font-medium">Issued</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {issued.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs font-mono text-emerald-700">POL-{a.id.slice(-5)}</td>
                    <td className="px-5 py-3 text-sm text-slate-900">
                      {a.customer.name}
                      <div className="text-[10px] text-slate-500">Age {a.customer.age}</div>
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-700">{a.plan.name}</td>
                    <td className="px-5 py-3 text-sm text-slate-700">{a.plan.cover}</td>
                    <td className="px-5 py-3 text-sm text-[#6366F1]">{a.plan.premium}</td>
                    <td className="px-5 py-3 text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {a.decidedAt ? new Date(a.decidedAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-500/30">
                        ✓ Active
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/underwriter/${a.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-500/20 text-violet-700 text-xs font-medium border border-violet-500/30"
                      >
                        <Eye className="w-3 h-3" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: "emerald" | "violet" | "amber";
}) {
  const map = {
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
