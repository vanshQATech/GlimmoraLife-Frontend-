"use client";

import { Zap, CheckCircle2, AlertTriangle, XCircle, Database, CreditCard, Phone, Mail, Shield, Brain, Activity, FileText } from "lucide-react";

type Integration = {
  id: string;
  name: string;
  category: "Identity" | "Payment" | "Messaging" | "AI" | "Data" | "Medical";
  status: "live" | "degraded" | "down" | "mocked";
  lastCheck: string;
  uptime: string;
  icon: React.ComponentType<{ className?: string }>;
  detail: string;
};

const integrations: Integration[] = [
  { id: "uidai", name: "UIDAI (Aadhaar e-KYC)", category: "Identity", status: "mocked", lastCheck: "1 min ago", uptime: "99.98%", icon: Shield, detail: "Aadhaar verification API — mocked for demo" },
  { id: "nsdl", name: "NSDL PAN Verification", category: "Identity", status: "mocked", lastCheck: "1 min ago", uptime: "99.95%", icon: Shield, detail: "PAN verification API — mocked" },
  { id: "razorpay", name: "Razorpay", category: "Payment", status: "mocked", lastCheck: "30 secs ago", uptime: "99.99%", icon: CreditCard, detail: "Payment gateway — mocked (7 payment methods UI)" },
  { id: "twilio", name: "Twilio SMS", category: "Messaging", status: "mocked", lastCheck: "45 secs ago", uptime: "99.97%", icon: Phone, detail: "OTP + notifications — demo OTP 1234" },
  { id: "sendgrid", name: "SendGrid Email", category: "Messaging", status: "mocked", lastCheck: "1 min ago", uptime: "99.96%", icon: Mail, detail: "Transactional email — mocked" },
  { id: "anthropic", name: "Anthropic Claude", category: "AI", status: "live", lastCheck: "just now", uptime: "99.99%", icon: Brain, detail: "Claude Haiku 4.5 streaming for customer + underwriter AI chats" },
  { id: "ocr", name: "Medical OCR Engine", category: "Medical", status: "mocked", lastCheck: "2 mins ago", uptime: "99.92%", icon: FileText, detail: "Document OCR — mocked extraction" },
  { id: "postgres", name: "Primary Database", category: "Data", status: "live", lastCheck: "just now", uptime: "99.99%", icon: Database, detail: "JSON file store at .data/ — production would use Postgres" },
  { id: "health", name: "Health Records API", category: "Medical", status: "down", lastCheck: "15 mins ago", uptime: "98.2%", icon: Activity, detail: "Hospital records integration — not yet wired" },
];

const statusStyles = {
  live: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-500/30", label: "LIVE" },
  degraded: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-500/30", label: "DEGRADED" },
  down: { icon: XCircle, color: "text-red-600", bg: "bg-red-50", border: "border-red-500/30", label: "DOWN" },
  mocked: { icon: Zap, color: "text-cyan-600", bg: "bg-cyan-50", border: "border-cyan-500/30", label: "MOCKED" },
};

export default function AdminIntegrationsPage() {
  const live = integrations.filter((i) => i.status === "live").length;
  const mocked = integrations.filter((i) => i.status === "mocked").length;
  const issues = integrations.filter((i) => i.status === "down" || i.status === "degraded").length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Integration Status</h1>
        <p className="text-sm text-slate-500 mt-1">Health of all external data sources and service integrations</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Total Integrations" value={String(integrations.length)} color="violet" />
        <Stat label="Live" value={String(live)} color="emerald" />
        <Stat label="Mocked" value={String(mocked)} color="cyan" />
        <Stat label="Issues" value={String(issues)} color="red" />
      </div>

      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-900">All Integrations ({integrations.length})</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {integrations.map((i) => {
            const s = statusStyles[i.status];
            const Icon = i.icon;
            const SIcon = s.icon;
            return (
              <div key={i.id} className="flex items-center gap-4 px-5 py-4">
                <div className="p-2.5 rounded-xl bg-violet-50 shrink-0">
                  <Icon className="w-5 h-5 text-violet-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900">{i.name}</span>
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">{i.category}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{i.detail}</div>
                  <div className="text-[10px] text-slate-400 mt-1">Last check: {i.lastCheck} · Uptime: {i.uptime}</div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${s.bg} ${s.color} ${s.border} shrink-0`}>
                  <SIcon className="w-3 h-3" />
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: "violet" | "emerald" | "cyan" | "red" }) {
  const map = {
    violet: { border: "border-violet-500/20" },
    emerald: { border: "border-emerald-500/20" },
    cyan: { border: "border-cyan-500/20" },
    red: { border: "border-red-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
