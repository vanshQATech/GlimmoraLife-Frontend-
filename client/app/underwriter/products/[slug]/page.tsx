"use client";

import Link from "next/link";
import { use, useMemo } from "react";
import {
  ArrowLeft,
  Users,
  Shield,
  Heart,
  Activity,
  Umbrella,
  Package,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Eye,
  Calendar,
  Award,
  FileText,
} from "lucide-react";
import { useApplications } from "@/app/lib/applicationsStore";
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

const statusColors: Record<string, { text: string; bg: string }> = {
  Pending: { text: "text-amber-700", bg: "bg-amber-50" },
  Approved: { text: "text-emerald-700", bg: "bg-emerald-50" },
  Rejected: { text: "text-red-700", bg: "bg-red-50" },
  "Need Info": { text: "text-cyan-700", bg: "bg-cyan-50" },
};

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const allPlans = usePlans();
  const product = useMemo(() => allPlans.find((p) => p.slug === slug), [allPlans, slug]);
  const apps = useApplications();

  const data = useMemo(() => {
    if (!product) return null;
    const matched = apps.filter((a) => a.plan.name === product.name);
    const byStatus = {
      Pending: matched.filter((a) => a.status === "Pending").length,
      Approved: matched.filter((a) => a.status === "Approved").length,
      Rejected: matched.filter((a) => a.status === "Rejected").length,
      "Need Info": matched.filter((a) => a.status === "Need Info").length,
    };
    const totalCover = matched.reduce((s, a) => s + parseCoverToRupees(a.plan.cover), 0);
    const totalPremium = matched.reduce((s, a) => s + parsePremiumToRupees(a.plan.premium), 0);
    const avgRisk = matched.length
      ? Math.round(matched.reduce((s, a) => s + a.riskScore, 0) / matched.length)
      : 0;

    // 7-day trend
    const DAY = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const trend = Array.from({ length: 7 }).map((_, i) => {
      const day = new Date(now - (6 - i) * DAY);
      return {
        label: day.toLocaleDateString("en-IN", { weekday: "short" }),
        count: matched.filter((a) => new Date(a.createdAt).toDateString() === day.toDateString()).length,
      };
    });
    const maxTrend = Math.max(...trend.map((t) => t.count), 1);

    return { matched, byStatus, totalCover, totalPremium, avgRisk, trend, maxTrend };
  }, [apps, product]);

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Product not found.</p>
        <Link href="/underwriter/products" className="inline-block mt-4 text-sm text-cyan-600">
          ← Back to products
        </Link>
      </div>
    );
  }

  const Icon = iconFor(product.category);
  const color = colorFor(product.category);
  const startingPremium = product.monthlyPremium
    ? `₹${product.monthlyPremium.toLocaleString("en-IN")}/mo`
    : product.premium;

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/underwriter/products" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      {/* Hero */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-6">
        <div className="flex items-start gap-4 flex-wrap">
          <div className={`p-3 rounded-xl bg-${color}-500/10`}>
            <Icon className={`w-7 h-7 text-${color}-400`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                {product.category}
              </span>
              <span className="text-[9px] text-cyan-700 bg-cyan-50 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                Live Product
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{product.name}</h1>
            <p className="text-sm text-slate-500 mt-1">{product.tagline || product.description}</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Starting from</div>
            <div className="text-2xl font-bold text-[#C4956A]">{startingPremium}</div>
            <div className="text-[10px] text-slate-500">Max cover {product.cover}</div>
          </div>
        </div>

        <p className="text-sm text-slate-700 mt-4 leading-relaxed border-t border-slate-100 pt-4">
          {product.description}
        </p>
      </div>

      {/* Live stats for this product */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Stat icon={Users} label="Total Customers" value={String(data!.matched.length)} color="cyan" />
        <Stat icon={CheckCircle2} label="Approved" value={String(data!.byStatus.Approved)} color="emerald" />
        <Stat icon={Clock} label="Pending" value={String(data!.byStatus.Pending)} color="amber" />
        <Stat
          icon={Shield}
          label="Total Cover"
          value={`₹${(data!.totalCover / 10000000).toFixed(2)} Cr`}
          color="violet"
        />
        <Stat
          icon={TrendingUp}
          label="Annual Premium"
          value={`₹${data!.totalPremium.toLocaleString("en-IN")}`}
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Features */}
        <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-cyan-600" />
            <h3 className="text-sm font-semibold text-slate-900">Plan Features</h3>
          </div>
          <ul className="space-y-2">
            {(product.features || []).map((f) => (
              <li key={f} className="text-xs text-slate-700 flex gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Eligibility */}
        <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-cyan-600" />
            <h3 className="text-sm font-semibold text-slate-900">Eligibility & Tax</h3>
          </div>
          <dl className="text-xs space-y-2.5">
            <div className="flex justify-between">
              <dt className="text-slate-500">Min age</dt>
              <dd className="text-slate-900">{product.minAge} yrs</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Max age</dt>
              <dd className="text-slate-900">{product.maxAge} yrs</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Target users</dt>
              <dd className="text-slate-900 text-right max-w-[60%]">{product.targetUsers}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Status</dt>
              <dd className={product.active ? "text-emerald-600" : "text-red-600"}>
                {product.active ? "Active" : "Inactive"}
              </dd>
            </div>
          </dl>
        </div>

        {/* 7-day trend chart */}
        <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-cyan-600" />
            <h3 className="text-sm font-semibold text-slate-900">Submissions (7 days)</h3>
          </div>
          <svg viewBox="0 0 280 130" className="w-full h-[140px]">
            <defs>
              <linearGradient id="prodTrendGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="100%" stopColor="#0891b2" />
              </linearGradient>
            </defs>
            {data!.trend.map((t, i) => {
              const x = 20 + i * 38;
              const h = (t.count / data!.maxTrend) * 80;
              const y = 100 - h;
              return (
                <g key={i}>
                  <rect x={x} y={y} width="22" height={h || 2} rx="3" fill={t.count ? "url(#prodTrendGrad)" : "rgba(255,255,255,0.08)"} />
                  {t.count > 0 && (
                    <text x={x + 11} y={y - 4} fontSize="9" fill="#67e8f9" textAnchor="middle" fontWeight="700">
                      {t.count}
                    </text>
                  )}
                  <text x={x + 11} y={120} fontSize="9" fill="#94a3b8" textAnchor="middle">
                    {t.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Customer table */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Customers on this plan ({data!.matched.length})
          </h3>
          <span className="text-[10px] text-slate-500">
            Avg risk: <strong className={data!.avgRisk < 30 ? "text-emerald-600" : data!.avgRisk < 60 ? "text-amber-600" : "text-red-600"}>{data!.avgRisk}</strong>
          </span>
        </div>
        {data!.matched.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No customers have bought this plan yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">App ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Age</th>
                  <th className="px-5 py-3 font-medium">Cover</th>
                  <th className="px-5 py-3 font-medium">Premium</th>
                  <th className="px-5 py-3 font-medium">Risk</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Submitted</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data!.matched.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs font-mono text-cyan-700">{a.id}</td>
                    <td className="px-5 py-3 text-sm text-slate-900">{a.customer.name}</td>
                    <td className="px-5 py-3 text-sm text-slate-700">{a.customer.age}</td>
                    <td className="px-5 py-3 text-sm text-slate-700">{a.plan.cover}</td>
                    <td className="px-5 py-3 text-sm text-[#C4956A]">{a.plan.premium}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-mono ${a.riskScore < 30 ? "text-emerald-600" : a.riskScore < 60 ? "text-amber-600" : "text-red-600"}`}>
                        {a.riskScore}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColors[a.status].bg} ${statusColors[a.status].text}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-500">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/underwriter/${a.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-500/20 text-cyan-700 text-xs font-medium border border-cyan-500/20"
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

function Stat({ icon: Icon, label, value, color }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; color: "cyan" | "emerald" | "amber" | "violet" }) {
  const map = {
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-4`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-2`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-xl font-bold text-slate-900">{value}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
