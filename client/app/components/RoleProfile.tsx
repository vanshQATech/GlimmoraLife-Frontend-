"use client";

import {
  Mail,
  Phone,
  Shield,
  KeyRound,
  Clock,
  Bell,
  Languages,
  Monitor,
  Bot,
  Sparkles,
  CheckCircle2,
  Circle,
  Edit3,
  Lock,
  Save,
  X,
  Check,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export type RoleKey =
  | "customer"
  | "agent"
  | "ops"
  | "medical"
  | "underwriter"
  | "manager"
  | "admin"
  | "regulator"
  | "bank"
  | "hospital";

interface RoleProfileProps {
  role: RoleKey;
}

interface EditableFields {
  name: string;
  email: string;
  phone: string;
  department: string;
  language: string;
  timezone: string;
  density: "comfortable" | "compact";
  darkMode: boolean;
  emailNotifications: boolean;
  smsAlerts: boolean;
  inAppAlerts: boolean;
  allowAI: boolean;
  showTips: boolean;
  shareUsage: boolean;
}

interface RoleMeta extends EditableFields {
  displayName: string;
  subtitle: string;
  initials: string;
  permissions: string[];
  lastLogin: string;
  ssoProvider: string;
  mfaEnabled: boolean;
  aiPrompts: string[];
}

const BASE_DEFAULTS: EditableFields = {
  name: "",
  email: "",
  phone: "",
  department: "",
  language: "English (IN)",
  timezone: "Asia/Kolkata",
  density: "comfortable",
  darkMode: true,
  emailNotifications: true,
  smsAlerts: false,
  inAppAlerts: true,
  allowAI: true,
  showTips: true,
  shareUsage: false,
};

const ROLE_META: Record<RoleKey, RoleMeta> = {
  customer: {
    ...BASE_DEFAULTS,
    displayName: "Customer",
    subtitle: "Policyholder",
    name: "Rajesh Kumar",
    initials: "RK",
    email: "rajesh.kumar@example.com",
    phone: "+91 98765 43210",
    department: "Retail Customer",
    permissions: ["View own policies", "Raise service requests", "Upload documents"],
    lastLogin: "Today, 09:12 IST",
    ssoProvider: "Glimmora ID",
    mfaEnabled: true,
    aiPrompts: [
      "Where is my application stuck?",
      "What document is pending?",
      "Summarize my active policies",
    ],
  },
  agent: {
    ...BASE_DEFAULTS,
    displayName: "Agent / Broker",
    subtitle: "Channel Partner",
    name: "Priya Sharma",
    initials: "PS",
    email: "priya.sharma@partners.glimmora.ai",
    phone: "+91 99887 11223",
    department: "North Zone – Mumbai Branch",
    permissions: ["Retail Life – Sell", "Health – Sell", "View own portfolio"],
    lastLogin: "Today, 08:45 IST",
    ssoProvider: "Partner SSO",
    mfaEnabled: true,
    aiPrompts: [
      "Which of my proposals are stuck?",
      "Who should I call today?",
      "Show missing documents across my cases",
    ],
  },
  ops: {
    ...BASE_DEFAULTS,
    displayName: "Operations",
    subtitle: "Intake & Routing",
    name: "Arjun Mehta",
    initials: "AM",
    email: "arjun.mehta@glimmora.ai",
    phone: "+91 98100 44521",
    department: "Retail Life Operations",
    permissions: ["Intake queue", "Route to Underwriter", "Flag manual hold"],
    lastLogin: "Today, 07:58 IST",
    ssoProvider: "Corporate SSO (Okta)",
    mfaEnabled: true,
    aiPrompts: [
      "Which cases are near SLA breach?",
      "What is blocking this case?",
      "Show today's exception trends",
    ],
  },
  medical: {
    ...BASE_DEFAULTS,
    displayName: "Medical Reviewer",
    subtitle: "Clinical Assessment",
    name: "Dr. Neha Rao",
    initials: "NR",
    email: "neha.rao@glimmora.ai",
    phone: "+91 97000 12345",
    department: "Medical Underwriting",
    permissions: ["Health Claims", "Critical Illness UW", "Add medical notes"],
    lastLogin: "Today, 08:30 IST",
    ssoProvider: "Corporate SSO (Okta)",
    mfaEnabled: true,
    aiPrompts: [
      "Summarize this medical file",
      "What contradictions exist in this case?",
      "List recent lab values out of range",
    ],
  },
  underwriter: {
    ...BASE_DEFAULTS,
    displayName: "Underwriter",
    subtitle: "Retail Life",
    name: "Kavi Narayanan",
    initials: "KN",
    email: "kavi@glimmora.ai",
    phone: "+91 98232 55440",
    department: "Retail Life Underwriting",
    permissions: ["Approve up to ₹2 Cr", "Load / Decline", "Refer to manager"],
    lastLogin: "Today, 09:05 IST",
    ssoProvider: "Corporate SSO (Okta)",
    mfaEnabled: true,
    aiPrompts: [
      "Why is this case high risk?",
      "Draft a decision summary for this case",
      "Compare this to similar approved cases",
    ],
  },
  manager: {
    ...BASE_DEFAULTS,
    displayName: "Underwriting Manager",
    subtitle: "Team Lead",
    name: "Sunita Iyer",
    initials: "SI",
    email: "sunita.iyer@glimmora.ai",
    phone: "+91 98100 77665",
    department: "Underwriting – Retail Life & Health",
    permissions: ["Approve above ₹2 Cr", "Reassign cases", "Override decisions"],
    lastLogin: "Today, 07:42 IST",
    ssoProvider: "Corporate SSO (Okta)",
    mfaEnabled: true,
    aiPrompts: [
      "Which underwriter is overloaded?",
      "Where are we missing SLA today?",
      "Show override trends by underwriter",
    ],
  },
  admin: {
    ...BASE_DEFAULTS,
    displayName: "Insurance Company Admin",
    subtitle: "Enterprise Administrator",
    name: "Rahul Verma",
    initials: "RV",
    email: "rahul.verma@glimmora.ai",
    phone: "+91 98100 11122",
    department: "Platform Administration",
    permissions: ["Users & Roles", "Rules & Products", "Partners & APIs"],
    lastLogin: "Today, 06:30 IST",
    ssoProvider: "Corporate SSO (Okta)",
    mfaEnabled: true,
    aiPrompts: [
      "What did I change last week?",
      "Who has access to underwriting rules?",
      "List pending admin approvals",
    ],
  },
  regulator: {
    ...BASE_DEFAULTS,
    displayName: "Compliance / Regulator",
    subtitle: "Audit & Oversight",
    name: "Meera Krishnan",
    initials: "MK",
    email: "meera.krishnan@irdai.gov.in",
    phone: "+91 98100 33456",
    department: "Regulatory Oversight",
    permissions: ["Read-only decisions", "Model logs", "Export reports"],
    lastLogin: "Yesterday, 18:22 IST",
    ssoProvider: "Regulator SSO",
    mfaEnabled: true,
    aiPrompts: [
      "Why was this decision made?",
      "Show all overrides in last 30 days",
      "List adverse decisions pending review",
    ],
  },
  bank: {
    ...BASE_DEFAULTS,
    displayName: "Bank Partner",
    subtitle: "Premium & Payouts",
    name: "HDFC Partner",
    initials: "HB",
    email: "ops@bankpartner.example",
    phone: "+91 22 6100 0000",
    department: "Banking Integration",
    permissions: ["View premium mandates", "Confirm payouts", "Reconcile ledger"],
    lastLogin: "Today, 06:55 IST",
    ssoProvider: "Partner SSO",
    mfaEnabled: true,
    aiPrompts: [
      "Which mandates failed last night?",
      "Show today's reconciliation gaps",
      "List pending claim payouts",
    ],
  },
  hospital: {
    ...BASE_DEFAULTS,
    displayName: "Hospital Partner",
    subtitle: "Cashless & Claims",
    name: "Apollo Partner",
    initials: "AP",
    email: "claims@hospital.example",
    phone: "+91 40 2345 0000",
    department: "Network Hospital",
    permissions: ["Upload claim docs", "View cashless status", "Submit pre-auth"],
    lastLogin: "Today, 07:10 IST",
    ssoProvider: "Partner SSO",
    mfaEnabled: true,
    aiPrompts: [
      "What is the status of our pre-auths?",
      "Which claims need more documents?",
      "Summarize this patient's claim history",
    ],
  },
};

const LANGUAGES = ["English (IN)", "English (US)", "हिन्दी", "தமிழ்", "Français", "Español"];
const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Singapore",
];

function storageKey(role: RoleKey) {
  return `glimmora.profile.${role}`;
}

function deriveInitials(name: string, fallback: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function SectionCard({
  title,
  icon: Icon,
  children,
  right,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#6366F1]/10 border border-[#6366F1]/20">
            <Icon className="w-3.5 h-3.5 text-[#6366F1]" />
          </div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Toggle({
  label,
  value,
  onChange,
  locked = false,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  locked?: boolean;
  disabled?: boolean;
}) {
  const inactive = locked || disabled;
  return (
    <div className="flex items-center justify-between w-full py-2">
      <span className="text-xs text-slate-300 flex items-center gap-1.5">
        {label}
        {locked && <Lock className="w-3 h-3 text-slate-500" />}
      </span>
      <button
        type="button"
        disabled={inactive}
        onClick={() => !inactive && onChange(!value)}
        className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${
          value ? "bg-[#6366F1]" : "bg-white/10"
        } ${inactive ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
        aria-pressed={value}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            value ? "translate-x-4" : ""
          }`}
        />
      </button>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
      <span className="text-[11px] text-slate-500 uppercase tracking-wider">{label}</span>
      <span className="text-xs text-white font-medium">{value}</span>
    </div>
  );
}

function EditableText({
  label,
  value,
  editing,
  onChange,
  type = "text",
  icon: Icon,
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  type?: "text" | "email" | "tel";
  icon?: LucideIcon;
}) {
  return (
    <div className="flex items-center gap-2 text-slate-400 text-xs">
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      {editing ? (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-[#6366F1]/40"
        />
      ) : (
        <span className="truncate">{value}</span>
      )}
    </div>
  );
}

function RoleSpecificSection({ role }: { role: RoleKey }) {
  switch (role) {
    case "customer":
      return (
        <>
          <SectionCard title="Policy & Application Snapshot" icon={Shield}>
            <div className="space-y-2">
              {[
                { name: "Glimmora Term Shield 1Cr", status: "Active", tag: "₹18,400 / yr" },
                { name: "Health Guard Family Floater", status: "Active", tag: "₹32,100 / yr" },
                { name: "Critical Illness Plus", status: "Medical review", tag: "In progress" },
              ].map((p) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/5"
                >
                  <div>
                    <div className="text-sm text-white">{p.name}</div>
                    <div className="text-[10px] text-slate-500">{p.status}</div>
                  </div>
                  <span className="text-xs text-[#6366F1] font-medium">{p.tag}</span>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Service & Communication" icon={Bell}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                  Recent requests
                </div>
                <ul className="text-xs text-slate-300 space-y-1">
                  <li>• Address update – Resolved</li>
                  <li>• Nominee change – In review</li>
                </ul>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                  Channels
                </div>
                <ul className="text-xs text-slate-300 space-y-1">
                  <li>• Email · SMS · WhatsApp</li>
                  <li>• Marketing consent: On</li>
                </ul>
              </div>
            </div>
          </SectionCard>
        </>
      );
    case "agent":
      return (
        <>
          <SectionCard title="Partner & License" icon={Shield}>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <StatRow label="Partner Code" value="GLM-N-2291" />
              <StatRow label="Branch" value="Mumbai – Andheri" />
              <StatRow label="License" value="Valid till 2028" />
              <StatRow label="Hierarchy" value="Regional / Cluster" />
            </div>
          </SectionCard>
          <SectionCard title="Portfolio & Performance" icon={Sparkles}>
            <div className="grid grid-cols-4 gap-3">
              {[
                { k: "Active customers", v: "184" },
                { k: "In-flight proposals", v: "27" },
                { k: "Conversion rate", v: "38%" },
                { k: "Missing-doc cases", v: "6" },
              ].map((x) => (
                <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                  <div className="text-lg text-white font-bold">{x.v}</div>
                  <div className="text-[10px] text-slate-500">{x.k}</div>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Access Scope" icon={KeyRound}>
            <div className="flex flex-wrap gap-2">
              {["Term Life", "Health", "ULIP", "Savings", "North Zone", "Digital channel"].map(
                (t) => (
                  <span
                    key={t}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#6366F1]/10 text-[#6366F1] border border-[#6366F1]/20"
                  >
                    {t}
                  </span>
                ),
              )}
            </div>
          </SectionCard>
        </>
      );
    case "ops":
      return (
        <>
          <SectionCard title="Responsibility Scope" icon={Shield}>
            <div className="space-y-2 text-xs">
              <StatRow label="Queues" value="Retail Life Intake · Health Ops Intake" />
              <StatRow label="SLA target" value="Intake within 24 hrs" />
              <StatRow label="Escalation path" value="Ops Lead · Manager" />
            </div>
          </SectionCard>
          <SectionCard title="Performance Snapshot" icon={Sparkles}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { k: "Cases this week", v: "164" },
                { k: "SLA compliance", v: "94%" },
                { k: "Exceptions", v: "11" },
              ].map((x) => (
                <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                  <div className="text-lg text-white font-bold">{x.v}</div>
                  <div className="text-[10px] text-slate-500">{x.k}</div>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Routing Rights" icon={KeyRound}>
            <div className="space-y-1.5 text-xs">
              {[
                { k: "Route to Underwriter", v: true },
                { k: "Route to Medical Reviewer", v: true },
                { k: "Flag manual hold", v: true },
                { k: "Close case without review", v: false },
              ].map((r) => (
                <div key={r.k} className="flex items-center gap-2 text-slate-300">
                  {r.v ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  {r.k}
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      );
    case "medical":
      return (
        <>
          <SectionCard title="Medical Scope" icon={Shield}>
            <div className="space-y-2 text-xs">
              <StatRow label="Lines handled" value="Health Claims · Critical Illness UW" />
              <StatRow label="Specializations" value="Cardio · Oncology · Endocrinology" />
            </div>
          </SectionCard>
          <SectionCard title="Work & Decision Snapshot" icon={Sparkles}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { k: "Reviews this week", v: "42" },
                { k: "Avg TAT", v: "1.8 d" },
                { k: "Top flag", v: "BP > 160" },
              ].map((x) => (
                <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                  <div className="text-lg text-white font-bold">{x.v}</div>
                  <div className="text-[10px] text-slate-500">{x.k}</div>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="AI & Tool Access" icon={KeyRound}>
            <div className="space-y-1.5 text-xs">
              {[
                { k: "Medical chronology tool", v: true },
                { k: "Add medical notes", v: true },
                { k: "Modify prior notes", v: false },
              ].map((r) => (
                <div key={r.k} className="flex items-center gap-2 text-slate-300">
                  {r.v ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  {r.k}
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      );
    case "underwriter":
      return (
        <>
          <SectionCard title="Underwriting Scope" icon={Shield}>
            <div className="space-y-2 text-xs">
              <StatRow label="Product lines" value="Retail Life · Health" />
              <StatRow label="Approval authority" value="Up to ₹2 Cr sum assured" />
              <StatRow label="Reinsurance" value="Can recommend facultative" />
            </div>
          </SectionCard>
          <SectionCard title="Decision Analytics (30 days)" icon={Sparkles}>
            <div className="grid grid-cols-4 gap-3">
              {[
                { k: "Standard", v: "112" },
                { k: "Loaded", v: "38" },
                { k: "Declined", v: "14" },
                { k: "Referred", v: "9" },
              ].map((x) => (
                <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                  <div className="text-lg text-white font-bold">{x.v}</div>
                  <div className="text-[10px] text-slate-500">{x.k}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[11px] text-slate-500">
              Avg TAT 1.4 d · Override rate 12% vs. AI
            </div>
          </SectionCard>
        </>
      );
    case "manager":
      return (
        <>
          <SectionCard title="Team & Scope" icon={Shield}>
            <div className="space-y-2 text-xs">
              <StatRow label="Team size" value="8 underwriters" />
              <StatRow label="Segments" value="Retail Life · Health" />
              <StatRow label="Reassign authority" value="Enabled" />
            </div>
          </SectionCard>
          <SectionCard title="Team Performance" icon={Sparkles}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { k: "Team TAT", v: "1.6 d" },
                { k: "SLA adherence", v: "91%" },
                { k: "Override trend", v: "↓ 4%" },
              ].map((x) => (
                <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                  <div className="text-lg text-white font-bold">{x.v}</div>
                  <div className="text-[10px] text-slate-500">{x.k}</div>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Approval Rights" icon={KeyRound}>
            <div className="space-y-1.5 text-xs">
              {[
                { k: "Override decisions above ₹2 Cr", v: true },
                { k: "Reassign cases", v: true },
                { k: "Change underwriter scope", v: false },
              ].map((r) => (
                <div key={r.k} className="flex items-center gap-2 text-slate-300">
                  {r.v ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  {r.k}
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      );
    case "admin":
      return (
        <>
          <SectionCard title="Admin Domains" icon={Shield}>
            <div className="flex flex-wrap gap-2">
              {["Users & Roles", "Rules", "Products", "Partners", "APIs"].map((t) => (
                <span
                  key={t}
                  className="text-[11px] px-2 py-0.5 rounded bg-[#6366F1]/10 text-[#6366F1] border border-[#6366F1]/20"
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 mt-3">Environments: UAT · Prod</div>
          </SectionCard>
          <SectionCard title="Change Impact (last 10 changes)" icon={Sparkles}>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li>• Updated UW rule R-142 – 2026-04-16 14:22</li>
              <li>• Added partner API key for Apollo – 2026-04-15 11:07</li>
              <li>• Role edit: Ops – 2026-04-14 18:40</li>
              <li>• Product config: Critical Illness Plus – 2026-04-12 09:15</li>
            </ul>
          </SectionCard>
          <SectionCard title="Security Responsibilities" icon={KeyRound}>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div>• Quarterly access review owner</div>
              <div>• Integration keys: Hospital EMR, Bank Payout</div>
              <div>• Pending approvals: 3</div>
            </div>
          </SectionCard>
        </>
      );
    case "regulator":
      return (
        <>
          <SectionCard title="Access Scope" icon={Shield}>
            <div className="flex flex-wrap gap-2">
              {["UW decisions", "Claims decisions", "Model logs", "Audit logs"].map((t) => (
                <span
                  key={t}
                  className="text-[11px] px-2 py-0.5 rounded bg-[#6366F1]/10 text-[#6366F1] border border-[#6366F1]/20"
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 mt-3">
              Mode: Read-only + annotate review notes
            </div>
          </SectionCard>
          <SectionCard title="Review Responsibilities" icon={Sparkles}>
            <div className="space-y-2 text-xs">
              <StatRow label="Review types" value="Adverse decisions · Random samples" />
              <StatRow label="Monthly quota" value="10 cases" />
              <StatRow label="Completed this month" value="6 / 10" />
            </div>
          </SectionCard>
          <SectionCard title="Audit & Governance" icon={KeyRound}>
            <div className="space-y-1.5 text-xs">
              {[
                { k: "Model registry visibility", v: true },
                { k: "Rule registry visibility", v: true },
                { k: "Export regulator-ready reports", v: true },
              ].map((r) => (
                <div key={r.k} className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  {r.k}
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      );
    case "bank":
      return (
        <SectionCard title="Integration Scope" icon={Shield}>
          <div className="grid grid-cols-3 gap-3">
            {[
              { k: "Mandates active", v: "12,441" },
              { k: "Failed last night", v: "3" },
              { k: "Payouts queued", v: "58" },
            ].map((x) => (
              <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                <div className="text-lg text-white font-bold">{x.v}</div>
                <div className="text-[10px] text-slate-500">{x.k}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      );
    case "hospital":
      return (
        <SectionCard title="Network Scope" icon={Shield}>
          <div className="grid grid-cols-3 gap-3">
            {[
              { k: "Pre-auths open", v: "7" },
              { k: "Cashless today", v: "23" },
              { k: "Docs pending", v: "4" },
            ].map((x) => (
              <div key={x.k} className="rounded-lg bg-white/[0.02] border border-white/5 p-3">
                <div className="text-lg text-white font-bold">{x.v}</div>
                <div className="text-[10px] text-slate-500">{x.k}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      );
  }
}

export default function RoleProfile({ role }: RoleProfileProps) {
  const base = ROLE_META[role];

  const initial: EditableFields = useMemo(
    () => ({
      name: base.name,
      email: base.email,
      phone: base.phone,
      department: base.department,
      language: base.language,
      timezone: base.timezone,
      density: base.density,
      darkMode: base.darkMode,
      emailNotifications: base.emailNotifications,
      smsAlerts: base.smsAlerts,
      inAppAlerts: base.inAppAlerts,
      allowAI: base.allowAI,
      showTips: base.showTips,
      shareUsage: base.shareUsage,
    }),
    [base],
  );

  const [fields, setFields] = useState<EditableFields>(initial);
  const [draft, setDraft] = useState<EditableFields>(initial);
  const [editing, setEditing] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(role));
      if (raw) {
        const parsed = { ...initial, ...JSON.parse(raw) } as EditableFields;
        setFields(parsed);
        setDraft(parsed);
      }
    } catch {
      // ignore corrupt storage
    }
  }, [role, initial]);

  useEffect(() => {
    if (!savedToast) return;
    const t = setTimeout(() => setSavedToast(false), 1800);
    return () => clearTimeout(t);
  }, [savedToast]);

  const current = editing ? draft : fields;
  const initials = deriveInitials(current.name, base.initials);
  const update = <K extends keyof EditableFields>(k: K, v: EditableFields[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const startEdit = () => {
    setDraft(fields);
    setEditing(true);
  };
  const cancelEdit = () => {
    setDraft(fields);
    setEditing(false);
  };
  const saveEdit = () => {
    setFields(draft);
    try {
      localStorage.setItem(storageKey(role), JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
    setEditing(false);
    setSavedToast(true);
  };
  const resetAll = () => {
    setFields(initial);
    setDraft(initial);
    try {
      localStorage.removeItem(storageKey(role));
    } catch {
      // ignore
    }
    setEditing(false);
    setSavedToast(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Profile</h1>
          <p className="text-xs text-slate-500 mt-1">
            Your identity, access, preferences and what you can ask the AI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedToast && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded px-2 py-1">
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
          {editing ? (
            <>
              <button
                onClick={cancelEdit}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-xs text-slate-300 hover:bg-white/5 transition-all"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={saveEdit}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-xs text-white font-semibold hover:from-[#6366F1] hover:to-[#7a5438] transition-all shadow-md shadow-[#6366F1]/30"
              >
                <Save className="w-3.5 h-3.5" /> Save changes
              </button>
            </>
          ) : (
            <>
              <button
                onClick={resetAll}
                className="px-3 py-2 rounded-lg border border-white/10 text-[11px] text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                title="Reset to defaults"
              >
                Reset
              </button>
              <button
                onClick={startEdit}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#6366F1]/30 bg-[#6366F1]/10 text-xs text-[#6366F1] hover:bg-[#6366F1]/20 transition-all"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit profile
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="glass rounded-xl p-6 text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] flex items-center justify-center mx-auto text-2xl font-bold text-white shadow-lg shadow-[#6366F1]/30">
              {initials}
            </div>
            {editing ? (
              <input
                value={current.name}
                onChange={(e) => update("name", e.target.value)}
                aria-label="Full name"
                className="mt-4 w-full text-center text-lg font-bold px-2 py-1 rounded bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#6366F1]/40"
              />
            ) : (
              <h2 className="text-lg font-bold text-white mt-4">{current.name}</h2>
            )}
            <p className="text-xs text-[#6366F1] font-semibold mt-1">{base.displayName}</p>
            <p className="text-[11px] text-slate-500">{base.subtitle}</p>
            <div className="mt-4 space-y-2 text-xs text-left">
              <EditableText
                label="Email"
                icon={Mail}
                type="email"
                value={current.email}
                editing={editing}
                onChange={(v) => update("email", v)}
              />
              <EditableText
                label="Phone"
                icon={Phone}
                type="tel"
                value={current.phone}
                editing={editing}
                onChange={(v) => update("phone", v)}
              />
              <EditableText
                label="Department"
                icon={Shield}
                value={current.department}
                editing={editing}
                onChange={(v) => update("department", v)}
              />
            </div>
          </div>

          <SectionCard title="Access & Security" icon={KeyRound}>
            <div className="space-y-3">
              <div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  Permissions summary
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {base.permissions.map((p) => (
                    <span
                      key={p}
                      className="text-[11px] px-2 py-0.5 rounded bg-white/5 text-slate-300 border border-white/10"
                    >
                      {p}
                    </span>
                  ))}
                </div>
                <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Editable only by Admin
                </div>
              </div>
              <div className="border-t border-white/5 pt-3 space-y-1.5 text-xs">
                <StatRow label="Last login" value={base.lastLogin} />
                <StatRow label="Active sessions" value="1" />
                <StatRow label="SSO provider" value={base.ssoProvider} />
                <StatRow label="MFA" value={base.mfaEnabled ? "Enabled" : "Disabled"} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Preferences" icon={Monitor}>
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-300 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5" /> Language
                </span>
                {editing ? (
                  <select
                    value={current.language}
                    onChange={(e) => update("language", e.target.value)}
                    className="text-xs bg-white/5 border border-white/10 rounded px-2 py-1 text-white focus:outline-none focus:border-[#6366F1]/40"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l} className="bg-[#0a0f1e]">
                        {l}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-white">{current.language}</span>
                )}
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Timezone
                </span>
                {editing ? (
                  <select
                    value={current.timezone}
                    onChange={(e) => update("timezone", e.target.value)}
                    className="text-xs bg-white/5 border border-white/10 rounded px-2 py-1 text-white focus:outline-none focus:border-[#6366F1]/40"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz} className="bg-[#0a0f1e]">
                        {tz}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-white">{current.timezone}</span>
                )}
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-300">Table density</span>
                {editing ? (
                  <div className="flex rounded-lg border border-white/10 overflow-hidden">
                    {(["comfortable", "compact"] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() => update("density", d)}
                        className={`px-2 py-1 text-[11px] capitalize ${
                          current.density === d
                            ? "bg-[#6366F1]/20 text-[#6366F1]"
                            : "text-slate-400 hover:bg-white/5"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-white capitalize">{current.density}</span>
                )}
              </div>
              <div className="border-t border-white/5 pt-1">
                <Toggle
                  label="Email notifications"
                  value={current.emailNotifications}
                  onChange={(v) => update("emailNotifications", v)}
                  disabled={!editing}
                />
                <Toggle
                  label="SMS alerts for SLA breach"
                  value={current.smsAlerts}
                  onChange={(v) => update("smsAlerts", v)}
                  disabled={!editing}
                />
                <Toggle
                  label="In-app task alerts"
                  value={current.inAppAlerts}
                  onChange={(v) => update("inAppAlerts", v)}
                  disabled={!editing}
                />
                <Toggle
                  label="Dark mode"
                  value={current.darkMode}
                  onChange={(v) => update("darkMode", v)}
                  disabled={!editing}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="AI Assistant Preferences" icon={Bot}>
            <div className="space-y-1">
              <Toggle
                label="Allow AI suggestions"
                value={current.allowAI}
                onChange={(v) => update("allowAI", v)}
                disabled={!editing}
              />
              <Toggle
                label="Show tips / prompts for this role"
                value={current.showTips}
                onChange={(v) => update("showTips", v)}
                disabled={!editing}
              />
              <Toggle
                label="Share anonymized usage (governance-approved)"
                value={current.shareUsage}
                onChange={(v) => update("shareUsage", v)}
                disabled={!editing}
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
              AI features operate within Glimmora's governance policy. No PII leaves the regulated
              data perimeter.
            </p>
          </SectionCard>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <RoleSpecificSection role={role} />

          {current.showTips && (
            <div className="glass rounded-xl p-5 border border-[#6366F1]/20 bg-gradient-to-br from-[#6366F1]/5 to-transparent">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-[#6366F1]" />
                <span className="text-xs font-semibold text-[#6366F1] uppercase tracking-widest">
                  Try asking the AI
                </span>
              </div>
              <div className="space-y-2">
                {base.aiPrompts.map((q) => (
                  <button
                    key={q}
                    disabled={!current.allowAI}
                    className="w-full text-left px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 text-xs text-slate-300 hover:bg-white/5 hover:border-[#6366F1]/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    &quot;{q}&quot;
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 mt-3">
                {current.allowAI
                  ? `Prompts tailored for ${base.displayName.toLowerCase()}s. Click any to open in the AI panel.`
                  : "AI suggestions are currently off. Enable 'Allow AI suggestions' to use them."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
