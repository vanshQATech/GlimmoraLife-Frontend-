"use client";

import {
  FilePlus,
  ShieldCheck,
  ShieldAlert,
  Upload,
  CreditCard,
  ShoppingBag,
  FileText,
  ArrowRight,
  Clock,
} from "lucide-react";
import {
  cardCls,
  TileCard,
  DashedTile,
  StatusPill,
  PageHeader,
  PrimaryButton,
  AvatarStack,
  COLORS,
} from "../components/CustomerUI";
import InsuranceHeroArt from "../components/InsuranceHeroArt";
import Link from "next/link";

type Slice = { label: string; value: number; color: string };

function Donut({ size = 170, stroke = 22, data }: { size?: number; stroke?: number; data: Slice[] }) {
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
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-900" style={{ fontSize: 26, fontWeight: 800 }}>
        {Math.round((data[0]?.value / total) * 100)}%
      </text>
    </svg>
  );
}

export default function CustomerDashboard() {
  const storage: Slice[] = [
    { label: "Documents uploaded", value: 6, color: COLORS.documents },
    { label: "Identity proofs", value: 3, color: COLORS.images },
    { label: "Medical reports", value: 2, color: COLORS.videos },
    { label: "Pending", value: 5, color: COLORS.free },
  ];

  const recent = [
    { name: "Term Shield 1Cr proposal.pdf", tag: "Proposal", people: ["Priya Sharma", "Rajesh Kumar"], extra: 0, date: "Apr 14, 2026" },
    { name: "Aadhaar.jpg", tag: "KYC", people: ["Arjun Mehta", "Rajesh Kumar", "Neha Rao"], extra: 0, date: "Apr 12, 2026" },
    { name: "Lab report Q1.pdf", tag: "Medical", people: ["Neha Rao", "Kavi N."], extra: 0, date: "Apr 10, 2026" },
    { name: "Nominee ID.jpg", tag: "KYC", people: ["Arjun Mehta"], extra: 0, date: "Apr 09, 2026" },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Overview"
        subtitle="Your insurance journey at a glance"
        action={<PrimaryButton href="/customer/buy">Buy a plan <ArrowRight className="w-4 h-4" /></PrimaryButton>}
      />

      {/* Hero + quick action tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className={`${cardCls} relative overflow-hidden p-7 lg:col-span-2 flex flex-col justify-between`}>
          {/* Decorative animated insurance art — positioned bottom-right, low opacity so the heading still reads */}
          <div className="pointer-events-none absolute -right-6 -bottom-4 w-[230px] opacity-90 hidden md:block">
            <InsuranceHeroArt />
          </div>
          <div className="relative">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-[11px] font-semibold mb-4">
              Action • Complete profile
            </div>
            <h2 className="text-4xl font-black text-slate-900 leading-tight">Manage your<br />insurance life</h2>
            <p className="text-sm text-slate-500 mt-3 max-w-xs">
              Buy plans, track applications, upload documents and file claims — all in one place.
            </p>
          </div>
          <div className="relative flex items-center gap-3 mt-6">
            <PrimaryButton href="/customer/apply">Start application</PrimaryButton>
            <Link href="/customer/policies" className="text-sm font-medium text-slate-700 hover:text-blue-700">View policies →</Link>
          </div>
        </div>
        <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
          <DashedTile label="Add application" href="/customer/apply" />
          <TileCard index={1} title="Buy Insurance" hint="Recommend plans" accent="mint" icon={ShoppingBag} href="/customer/buy" />
          <TileCard index={2} title="My Policies" hint="3 active" accent="navy" icon={ShieldCheck} href="/customer/policies" />
          <TileCard index={3} title="Claims" hint="File & track" accent="coral" icon={ShieldAlert} href="/customer/claims" />
        </div>
      </div>

      {/* Storage + Last File row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className={`${cardCls} p-6 lg:col-span-2`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Documents</h3>
            <button className="text-slate-400 hover:text-slate-700 text-xl leading-none">⋮</button>
          </div>
          <div className="flex items-center gap-6">
            <Donut data={storage} />
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm flex-1">
              {storage.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center gap-2 text-slate-900 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                    {s.label.split(" ")[0]}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 pl-4">{s.value} files</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={`${cardCls} p-6 lg:col-span-3`}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-slate-900">Recent activity</h3>
            <Link href="/customer/documents" className="text-sm text-slate-500 hover:text-[#8B6247]">See all ▾</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent.map((r) => (
              <div key={r.name} className="flex items-center gap-4 py-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8ECFB] flex items-center justify-center">
                  <FileText className="w-5 h-5 text-[#4A5FC1]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-500">{r.tag}</div>
                </div>
                <AvatarStack names={r.people} extra={r.extra} />
                <div className="text-xs text-slate-500 w-24 text-right">{r.date}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Application timeline */}
      <div className={`${cardCls} p-6`}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-slate-900">Application timeline</h3>
          <Link href="/customer/status" className="text-sm text-slate-500 hover:text-[#8B6247]">Full tracker →</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {[
            { label: "Submitted", tone: "ok", date: "Apr 05" },
            { label: "KYC Done", tone: "ok", date: "Apr 06" },
            { label: "Medical Review", tone: "warn", date: "In progress" },
            { label: "Underwriting", tone: "neutral", date: "Pending" },
            { label: "Decision", tone: "neutral", date: "—" },
          ].map((s, i) => (
            <div key={s.label} className="relative rounded-2xl bg-slate-50 p-4">
              <div className="text-[10px] text-slate-400 font-semibold mb-2">STEP {i + 1}</div>
              <div className="text-sm font-semibold text-slate-900">{s.label}</div>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                <Clock className="w-3.5 h-3.5" /> {s.date}
              </div>
              <div className="mt-3"><StatusPill tone={s.tone as "ok" | "warn" | "neutral"}>{s.tone === "ok" ? "Done" : s.tone === "warn" ? "Active" : "Upcoming"}</StatusPill></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
