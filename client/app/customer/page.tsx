"use client";

import {
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  FileText,
  ArrowRight,
  Clock,
  HeartPulse,
  Sparkles,
  AlertCircle,
  Phone,
  MessageSquare,
  Upload,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import {
  cardCls,
  StatusPill,
  PageHeader,
  PrimaryButton,
  AvatarStack,
  StatCard,
  SectionHeader,
  Badge,
  Timeline,
} from "../components/CustomerUI";
import InsuranceHeroArt from "../components/InsuranceHeroArt";
import Link from "next/link";

type Slice = { label: string; value: number; color: string };

function Donut({ size = 150, stroke = 18, data }: { size?: number; stroke?: number; data: Slice[] }) {
  const total = data.reduce((a, b) => a + b.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#f1f5f9" strokeWidth={stroke} fill="none" />
      {data.map((s, i) => {
        const frac = s.value / total;
        const dash = frac * c;
        const el = (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={s.color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${dash} ${c - dash}`}
            strokeDashoffset={-acc}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            strokeLinecap="butt"
          />
        );
        acc += dash;
        return el;
      })}
      <text x="50%" y="46%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-900" style={{ fontSize: 22, fontWeight: 800 }}>
        {Math.round((data[0]?.value / total) * 100)}%
      </text>
      <text x="50%" y="62%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-500" style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        verified
      </text>
    </svg>
  );
}

export default function CustomerDashboard() {
  // ─── Demo data ─────────────────────────────────────────────────────────
  const storage: Slice[] = [
    { label: "Documents uploaded", value: 6, color: "#0F6C74" },
    { label: "Identity proofs", value: 3, color: "#16878F" },
    { label: "Medical reports", value: 2, color: "#A7DADF" },
    { label: "Pending", value: 5, color: "#E2E8F0" },
  ];

  const recent = [
    { name: "Term Shield 1Cr proposal.pdf", tag: "Proposal", people: ["Priya Sharma", "Rajesh Kumar"], extra: 0, date: "Apr 14" },
    { name: "Aadhaar.jpg", tag: "KYC", people: ["Arjun Mehta", "Rajesh Kumar", "Neha Rao"], extra: 0, date: "Apr 12" },
    { name: "Lab report Q1.pdf", tag: "Medical", people: ["Neha Rao", "Kavi N."], extra: 0, date: "Apr 10" },
    { name: "Nominee ID.jpg", tag: "KYC", people: ["Arjun Mehta"], extra: 0, date: "Apr 09" },
  ];

  // Health-score breakdown — drives the "Policy Health" card visualization
  const profileCompletion = 78;

  return (
    <div className="space-y-7 animate-fade-in">
      <PageHeader
        title="Welcome back, Kavi"
        subtitle="Here's what needs your attention today"
        action={<PrimaryButton href="/customer/buy">Buy a plan <ArrowRight className="w-4 h-4" /></PrimaryButton>}
      />

      {/* ─────────────────────────────────────────────────────────────────
         ROW 1  ·  Welcome  ·  Policy Health  ·  Pending Action  ·  Quick CTA
         ───────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Welcome card */}
        <div className={`${cardCls} relative overflow-hidden p-6`}>
          <div className="pointer-events-none absolute -right-8 -bottom-6 w-[180px] opacity-90">
            <InsuranceHeroArt />
          </div>
          <div className="relative">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#0F6C74]">Your Day</div>
            <h3 className="text-[20px] font-bold text-slate-900 mt-1 leading-tight">Manage your<br />insurance life</h3>
            <p className="text-[12.5px] text-slate-500 mt-2.5 max-w-[180px]">
              Buy plans, track applications, upload docs and file claims — all here.
            </p>
            <div className="mt-5">
              <Link
                href="/customer/apply"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]"
              >
                Start application <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Policy Health */}
        <div className={`${cardCls} p-6`}>
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
              <HeartPulse className="w-[18px] h-[18px] text-emerald-700" />
            </div>
            <Badge tone="green" dot>Healthy</Badge>
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Policy Health</div>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-[26px] font-bold text-slate-900 tracking-tight">{profileCompletion}</span>
            <span className="text-[14px] font-semibold text-slate-500">/100</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 mt-2">Profile · KYC · Nominee</div>
        </div>

        {/* Pending Action */}
        <div className={`${cardCls} p-6 ring-1 ring-amber-200/60`} style={{ background: "linear-gradient(180deg, #fffbeb 0%, #ffffff 65%)" }}>
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
              <AlertCircle className="w-[18px] h-[18px] text-amber-700" />
            </div>
            <Badge tone="amber" dot>Action</Badge>
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Pending Action</div>
          <h4 className="text-[15px] font-bold text-slate-900 mt-1 leading-snug">
            Upload nominee ID
          </h4>
          <p className="text-[11.5px] text-slate-600 mt-1.5">
            Required to finalize Term Shield 1Cr proposal.
          </p>
          <Link
            href="/customer/documents"
            className="inline-flex items-center gap-1.5 mt-3 text-[12px] font-semibold text-amber-800 hover:text-amber-900"
          >
            <Upload className="w-3.5 h-3.5" /> Upload now
          </Link>
        </div>

        {/* Quick CTA — Buy / Apply */}
        <div
          className={`${cardCls} p-6 text-white relative overflow-hidden`}
          style={{ background: "linear-gradient(135deg, #138a91 0%, #0F6C74 65%, #0a4f55 100%)" }}
        >
          {/* soft shape */}
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-white/8" />
          <div className="absolute -right-6 -bottom-12 w-28 h-28 rounded-full bg-white/6" />
          <div className="relative">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center mb-3">
              <Sparkles className="w-[18px] h-[18px] text-white" />
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-white/70">Recommended</div>
            <h4 className="text-[16px] font-bold mt-1 leading-snug">Term Life Pro<br />₹1 Cr · ₹12K/yr</h4>
            <Link
              href="/customer/buy"
              className="inline-flex items-center gap-1.5 mt-4 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#0F6C74] bg-white hover:bg-slate-50 transition-colors"
            >
              Explore plan <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
         ROW 2  ·  Applications · Policies · Claims · Payments  (stat cards)
         ───────────────────────────────────────────────────────────────── */}
      <div>
        <SectionHeader
          eyebrow="Account at a glance"
          title="Your portfolio"
          subtitle="Live status across applications, policies, claims and payments."
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/customer/applications" className="block group">
            <StatCard
              icon={FileText}
              label="Applications"
              value="3"
              hint="1 pending UW review"
              tone="blue"
            />
          </Link>
          <Link href="/customer/policies" className="block group">
            <StatCard
              icon={ShieldCheck}
              label="Active policies"
              value="3"
              hint="₹1.5 Cr total cover"
              tone="emerald"
              delta={{ value: "+1", direction: "up" }}
            />
          </Link>
          <Link href="/customer/claims" className="block group">
            <StatCard
              icon={ShieldAlert}
              label="Claims"
              value="1"
              hint="In review · CLM-2241"
              tone="amber"
            />
          </Link>
          <Link href="/customer/payments" className="block group">
            <StatCard
              icon={CreditCard}
              label="Premium due"
              value="₹12,400"
              hint="In 5 days · POL-CTL-091"
              tone="red"
            />
          </Link>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
         ROW 3  ·  Documents · Recent Activity · Support / Advisor
         ───────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Documents Center */}
        <div className={`${cardCls} p-6 lg:col-span-4`}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">Documents</h3>
            <Link href="/customer/documents" className="text-[12px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View all</Link>
          </div>
          <div className="flex items-center gap-5">
            <Donut data={storage} />
            <div className="flex-1 space-y-2.5">
              {storage.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="text-[12px] text-slate-700 truncate">{s.label.split(" ").slice(0, 2).join(" ")}</span>
                  </div>
                  <span className="text-[12px] font-semibold text-slate-900">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100">
            <Link
              href="/customer/documents"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]"
            >
              <Upload className="w-3.5 h-3.5" /> Upload a document
            </Link>
          </div>
        </div>

        {/* Recent activity */}
        <div className={`${cardCls} p-6 lg:col-span-5`}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">Recent activity</h3>
            <Link href="/customer/status" className="text-[12px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Activity log</Link>
          </div>
          <div className="divide-y divide-slate-100 -my-2">
            {recent.map((r) => (
              <div key={r.name} className="flex items-center gap-3 py-3">
                <div className="w-9 h-9 rounded-lg bg-[#E6F2F3] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-[#0F6C74]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-500">{r.tag} · {r.date}</div>
                </div>
                <AvatarStack names={r.people} extra={r.extra} />
              </div>
            ))}
          </div>
        </div>

        {/* Support / Advisor */}
        <div className={`${cardCls} p-6 lg:col-span-3`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] flex items-center justify-center text-[12px] font-bold text-white ring-2 ring-white shadow-sm">
              PS
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-slate-900 truncate">Priya Sharma</div>
              <div className="text-[11px] text-slate-500 truncate">Your dedicated advisor</div>
            </div>
          </div>
          <p className="text-[12px] text-slate-600 leading-relaxed mb-4">
            Questions about a plan, claim, or KYC? Priya replies within 15 minutes during business hours.
          </p>
          <div className="space-y-2">
            <Link
              href="/customer/support"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-semibold text-[#0F6C74] bg-[#E6F2F3] hover:bg-[#D2EAEC] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Chat now
            </Link>
            <a
              href="tel:+918001234567"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> +91 800 123 4567
            </a>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="text-[11px] text-slate-500">Avg. response</div>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3 h-3" /> 12 min today
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
         Application timeline — keeps the existing tracker, restyled with
         the new Timeline primitive for consistency
         ───────────────────────────────────────────────────────────────── */}
      <div className={`${cardCls} p-6`}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#0F6C74] mb-0.5">Application APP-CTL-091</div>
            <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">Where your case is right now</h3>
          </div>
          <Link href="/customer/status" className="text-[12px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Full tracker →</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <Timeline
              nodes={[
                { title: "Submitted", subtitle: "Application received and queued", state: "done", meta: "Apr 05 · 10:14 AM" },
                { title: "KYC verified", subtitle: "PAN, Aadhaar and address proof matched", state: "done", meta: "Apr 06 · 2:48 PM" },
                { title: "Medical review", subtitle: "Lab reports being analysed by our medical team", state: "current", meta: "Apr 09 · in progress" },
                { title: "Underwriting", subtitle: "Risk assessment and final decision", state: "upcoming" },
                { title: "Decision", subtitle: "Issuance, approval, or referral", state: "upcoming" },
              ]}
            />
          </div>
          <div className="space-y-3">
            <div className="rounded-xl ring-1 ring-slate-200 p-4 bg-slate-50/60">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">SLA window</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[22px] font-bold text-slate-900">38h</span>
                <span className="text-[12px] text-slate-500">remaining</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: "62%" }} />
              </div>
              <div className="text-[11px] text-slate-500 mt-2">On track — no breach risk</div>
            </div>
            <div className="rounded-xl ring-1 ring-slate-200 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#E6F2F3] flex items-center justify-center shrink-0">
                <TrendingUp className="w-[18px] h-[18px] text-[#0F6C74]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-slate-900">Auto-approve eligible</div>
                <div className="text-[11.5px] text-slate-500 mt-0.5">Risk score 18 / 100 — likely to approve at standard rate.</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span className="inline-flex items-center gap-1.5"><Clock className="w-3 h-3" /> Last updated 2 mins ago</span>
              <StatusPill tone="warn">Active</StatusPill>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
