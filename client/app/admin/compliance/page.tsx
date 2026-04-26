"use client";

import { useEffect, useState } from "react";
import {
  Scale,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Building2,
  CreditCard,
  AlertTriangle,
} from "lucide-react";
import { useApplications } from "@/app/lib/applicationsStore";

type KycStatus = "Pending" | "Verifying" | "Verified" | "Failed";

type KycRecord = {
  appId: string;
  customerName: string;
  aadhaar: string;
  pan: string;
  status: KycStatus;
  verifiedAt?: number;
  govtRef?: string;
};

const STORAGE_KEY = "glimmora_kyc_v1";

function maskAadhaar(name: string): string {
  // Generate a deterministic dummy Aadhaar from the name
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const last4 = String(hash % 10000).padStart(4, "0");
  return `XXXX XXXX ${last4}`;
}

function maskPan(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 17 + name.charCodeAt(i)) >>> 0;
  const letters = String.fromCharCode(65 + (hash % 26)) + String.fromCharCode(65 + ((hash >> 4) % 26));
  const num = String(hash % 10000).padStart(4, "0");
  return `${letters}XPK${num}A`;
}

function loadRecords(): Record<string, KycRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveRecords(rec: Record<string, KycRecord>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
}

export default function AdminCompliancePage() {
  const apps = useApplications();
  const [records, setRecords] = useState<Record<string, KycRecord>>({});
  const [verifyingAll, setVerifyingAll] = useState(false);

  useEffect(() => {
    setRecords(loadRecords());
  }, []);

  // Auto-create pending records for new applications
  useEffect(() => {
    setRecords((prev) => {
      const next = { ...prev };
      let changed = false;
      apps.forEach((a) => {
        if (!next[a.id]) {
          next[a.id] = {
            appId: a.id,
            customerName: a.customer.name,
            aadhaar: maskAadhaar(a.customer.name),
            pan: maskPan(a.customer.name),
            status: "Pending",
          };
          changed = true;
        }
      });
      if (changed) saveRecords(next);
      return next;
    });
  }, [apps]);

  const list = Object.values(records).sort((a, b) => a.customerName.localeCompare(b.customerName));
  const verified = list.filter((r) => r.status === "Verified").length;
  const pending = list.filter((r) => r.status === "Pending" || r.status === "Verifying").length;
  const failed = list.filter((r) => r.status === "Failed").length;

  function verifyOne(appId: string) {
    setRecords((prev) => {
      const next = { ...prev, [appId]: { ...prev[appId], status: "Verifying" as KycStatus } };
      saveRecords(next);
      return next;
    });
    // Mock government API call
    setTimeout(() => {
      setRecords((prev) => {
        const ref = "GOV-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        const next = {
          ...prev,
          [appId]: {
            ...prev[appId],
            status: "Verified" as KycStatus,
            verifiedAt: Date.now(),
            govtRef: ref,
          },
        };
        saveRecords(next);
        return next;
      });
    }, 1200);
  }

  async function verifyAll() {
    setVerifyingAll(true);
    const pendingIds = list.filter((r) => r.status === "Pending").map((r) => r.appId);
    for (const id of pendingIds) {
      verifyOne(id);
      // small stagger so the UI updates feel real
      await new Promise((r) => setTimeout(r, 250));
    }
    setTimeout(() => setVerifyingAll(false), 1500);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Compliance & KYC</h1>
        <p className="text-sm text-slate-500 mt-1">Government-mandated identity verification with mock UIDAI/NSDL integration</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={ShieldCheck} label="Total Records" value={String(list.length)} color="violet" />
        <Stat icon={CheckCircle2} label="Verified" value={String(verified)} color="emerald" />
        <Stat icon={Clock} label="Pending" value={String(pending)} color="amber" />
        <Stat icon={AlertTriangle} label="Failed" value={String(failed)} color="red" />
      </div>

      {/* Government API Card */}
      <div className="rounded-2xl p-5 bg-gradient-to-br from-violet-500/10 via-fuchsia-500/5 to-cyan-500/10 border border-violet-500/30">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-violet-500/20">
              <Building2 className="w-6 h-6 text-violet-700" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Government KYC Integration</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Connected to <strong className="text-violet-700">UIDAI Aadhaar e-KYC</strong> and <strong className="text-violet-700">NSDL PAN verification</strong> services. Click verify to fetch real-time identity confirmation from government databases.
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 text-[9px] text-emerald-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  UIDAI Live
                </span>
                <span className="inline-flex items-center gap-1 text-[9px] text-emerald-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  NSDL Live
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={verifyAll}
            disabled={verifyingAll || pending === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-slate-900 text-sm font-semibold disabled:opacity-40 hover:opacity-90"
          >
            <Scale className="w-4 h-4" />
            {verifyingAll ? "Verifying..." : `Verify All Pending (${pending})`}
          </button>
        </div>
      </div>

      {/* KYC table */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-900">KYC Records</h2>
          <span className="text-[10px] text-slate-500">({list.length})</span>
        </div>

        {list.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No customer records yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">App ID</th>
                  <th className="px-5 py-3 font-medium">Aadhaar</th>
                  <th className="px-5 py-3 font-medium">PAN</th>
                  <th className="px-5 py-3 font-medium">KYC Status</th>
                  <th className="px-5 py-3 font-medium">Govt Ref</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.appId} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-5 py-3 text-sm text-slate-900">{r.customerName}</td>
                    <td className="px-5 py-3 text-xs font-mono text-violet-700">{r.appId}</td>
                    <td className="px-5 py-3 text-xs font-mono text-slate-700 inline-flex items-center gap-1.5">
                      <CreditCard className="w-3 h-3 text-slate-500" />
                      {r.aadhaar}
                    </td>
                    <td className="px-5 py-3 text-xs font-mono text-slate-700">{r.pan}</td>
                    <td className="px-5 py-3">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="px-5 py-3 text-[10px] text-slate-500 font-mono">
                      {r.govtRef || "—"}
                    </td>
                    <td className="px-5 py-3">
                      {r.status === "Verified" ? (
                        <span className="text-[10px] text-emerald-600">
                          ✓ {r.verifiedAt ? new Date(r.verifiedAt).toLocaleDateString() : ""}
                        </span>
                      ) : r.status === "Verifying" ? (
                        <span className="text-[10px] text-amber-600 inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          Calling UIDAI...
                        </span>
                      ) : (
                        <button
                          onClick={() => verifyOne(r.appId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-500/20 text-violet-700 text-[11px] font-semibold border border-violet-500/30"
                        >
                          <Scale className="w-3 h-3" /> Verify with Govt API
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approval log */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">How Government Verification Works</h2>
        <ol className="text-xs text-slate-500 space-y-2 list-decimal list-inside">
          <li>Customer submits KYC documents (Aadhaar + PAN) during application.</li>
          <li>Insurance Company Admin Panel detects new applications and creates a KYC record automatically.</li>
          <li>Admin clicks <strong className="text-slate-900">Verify with Govt API</strong> — the system calls the mock UIDAI / NSDL endpoint.</li>
          <li>Government returns a verification reference (e.g. <code className="text-violet-700">GOV-A4B9X1</code>) and confirms identity.</li>
          <li>KYC status updates to <strong className="text-emerald-600">Verified ✓</strong> — application becomes eligible for underwriter review.</li>
        </ol>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: KycStatus }) {
  const map: Record<KycStatus, { text: string; bg: string; label: string; icon: React.ComponentType<{ className?: string }> }> = {
    Pending: { text: "text-slate-500", bg: "bg-slate-500/10 border-slate-500/30", label: "Pending", icon: Clock },
    Verifying: { text: "text-amber-700", bg: "bg-amber-50 border-amber-500/30", label: "Verifying", icon: Clock },
    Verified: { text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-500/30", label: "Verified", icon: CheckCircle2 },
    Failed: { text: "text-red-700", bg: "bg-red-50 border-red-500/30", label: "Failed", icon: AlertTriangle },
  };
  const m = map[status];
  const Icon = m.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${m.text} ${m.bg}`}>
      <Icon className="w-3 h-3" /> {m.label}
    </span>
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
  color: "violet" | "emerald" | "amber" | "red";
}) {
  const map = {
    violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
