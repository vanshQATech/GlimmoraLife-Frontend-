"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Package,
  Shield,
  Heart,
  Activity,
  Umbrella,
  Users,
  TrendingUp,
  ChevronRight,
} from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";
import { usePlans, type AdminPlan } from "@/app/lib/plansStore";
import { parseCoverToRupees, parsePremiumToRupees } from "@/app/lib/productCatalog";

function iconFor(category: AdminPlan["category"]) {
  if (category === "Life") return Shield;
  if (category === "Health") return Heart;
  if (category === "Critical Illness") return Activity;
  if (category === "Accident") return Umbrella;
  return Package;
}

function colorFor(category: AdminPlan["category"]) {
  if (category === "Life") return "emerald";
  if (category === "Health") return "cyan";
  if (category === "Critical Illness") return "violet";
  if (category === "Accident") return "amber";
  return "slate";
}

const statusColors: Record<string, string> = {
  Pending: "text-amber-700",
  Approved: "text-emerald-700",
  Rejected: "text-red-700",
  "Need Info": "text-cyan-700",
};

function statsFor(name: string, apps: Application[]) {
  const matched = apps.filter((a) => a.plan.name === name);
  const byStatus = {
    Pending: matched.filter((a) => a.status === "Pending").length,
    Approved: matched.filter((a) => a.status === "Approved").length,
    Rejected: matched.filter((a) => a.status === "Rejected").length,
    "Need Info": matched.filter((a) => a.status === "Need Info").length,
  };
  const totalCover = matched.reduce((s, a) => s + parseCoverToRupees(a.plan.cover), 0);
  const totalPremium = matched.reduce((s, a) => s + parsePremiumToRupees(a.plan.premium), 0);
  return { count: matched.length, totalCover, totalPremium, byStatus };
}

export default function UnderwriterProductsPage() {
  const apps = useApplications();
  const plans = usePlans();

  const productStats = useMemo(
    () =>
      plans.map((p) => ({
        plan: p,
        icon: iconFor(p.category),
        color: colorFor(p.category),
        stats: statsFor(p.name, apps),
      })),
    [apps, plans]
  );

  const totals = useMemo(() => {
    const totalApps = apps.length;
    const totalCover = productStats.reduce((s, p) => s + p.stats.totalCover, 0);
    const totalPremium = productStats.reduce((s, p) => s + p.stats.totalPremium, 0);
    const activeCustomers = apps.filter((a) => a.status === "Approved").length;
    return { totalApps, totalCover, totalPremium, activeCustomers };
  }, [apps, productStats]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Insurance Products Portfolio</h1>
          <p className="text-sm text-slate-500 mt-1">Click any product to see details, customers, and analytics</p>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={Package} label="Active Products" value={String(plans.filter((p) => p.active).length)} sub="In catalog" color="cyan" />
        <Stat
          icon={Users}
          label="Total Customers"
          value={String(totals.totalApps)}
          sub={`${totals.activeCustomers} approved`}
          color="violet"
        />
        <Stat
          icon={Shield}
          label="Total Sum Insured"
          value={`₹${(totals.totalCover / 10000000).toFixed(2)} Cr`}
          sub="Across all plans"
          color="emerald"
        />
        <Stat
          icon={TrendingUp}
          label="Total Annual Premium"
          value={`₹${totals.totalPremium.toLocaleString("en-IN")}`}
          sub="Recurring revenue"
          color="amber"
        />
      </div>

      {/* Product grid — every card is a Link */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {productStats.length === 0 && (
          <div className="col-span-full rounded-2xl bg-[#0a0f1e] border border-slate-200 p-10 text-center text-sm text-slate-500">
            No plans in catalog yet. Add one from the Admin Panel → Plans.
          </div>
        )}
        {productStats.map((p) => {
          const Icon = p.icon;
          const startingPremium = p.plan.monthlyPremium
            ? `₹${p.plan.monthlyPremium.toLocaleString("en-IN")}/mo`
            : p.plan.premium;
          return (
            <Link
              key={p.plan.id}
              href={`/underwriter/products/${p.plan.slug}`}
              className="block rounded-2xl p-5 border bg-[#0a0f1e] border-slate-200 hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/5 transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2.5 rounded-xl bg-${p.color}-500/10`}>
                  <Icon className={`w-5 h-5 text-${p.color}-400`} />
                </div>
                <span className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">
                  {p.plan.category}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900">{p.plan.name}</div>
              <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">{p.plan.description}</div>
              <div className="text-[10px] text-slate-500 mt-2">
                Max cover: {p.plan.cover} · From {startingPremium}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Customers</div>
                  <div className="text-xl font-bold text-slate-900">{p.stats.count}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Premium</div>
                  <div className="text-base font-semibold text-[#6366F1]">
                    ₹{(p.stats.totalPremium / 1000).toFixed(0)}k/yr
                  </div>
                </div>
              </div>

              {p.stats.count > 0 && (
                <div className="mt-3 flex items-center gap-2 flex-wrap text-[9px]">
                  {Object.entries(p.stats.byStatus)
                    .filter(([, v]) => v > 0)
                    .map(([k, v]) => (
                      <span key={k} className={`${statusColors[k]} font-mono`}>
                        {v} {k.toLowerCase()}
                      </span>
                    ))}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between">
                <span className="text-[10px] text-cyan-600">View details</span>
                <ChevronRight className="w-3.5 h-3.5 text-cyan-600 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  color: "cyan" | "violet" | "emerald" | "amber";
}) {
  const map = {
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>
    </div>
  );
}
