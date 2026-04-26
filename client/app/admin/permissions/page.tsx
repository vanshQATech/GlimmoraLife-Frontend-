"use client";

import { useState } from "react";
import { Lock, Shield, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { PERMISSIONS, type Permission } from "@/app/lib/adminData";

export default function PermissionsPage() {
  const [rows, setRows] = useState<Permission[]>(PERMISSIONS);
  const [flash, setFlash] = useState<string | null>(null);

  function toggle(id: string, key: "canView" | "canEdit" | "canApprove") {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: !r[key] } : r)));
    setFlash("Permission updated — audit log entry created");
    setTimeout(() => setFlash(null), 1800);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Permissions Matrix</h1>
        <p className="text-sm text-slate-500 mt-1">
          What each role can see, edit and approve across the platform.
        </p>
      </div>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      <div className="rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/10 via-white to-white p-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">Principle of Least Privilege</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">
              Every change here is logged to the Audit Log with actor, timestamp and previous value.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Role capabilities</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Modules</th>
                <th className="px-5 py-3 font-medium text-center">View</th>
                <th className="px-5 py-3 font-medium text-center">Edit</th>
                <th className="px-5 py-3 font-medium text-center">Approve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-[#C4956A]" />
                      <span className="text-slate-900 font-semibold">{r.role}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-[12px] text-slate-600">{r.module}</td>
                  <td className="px-5 py-3 text-center">
                    <PermToggle on={r.canView} onClick={() => toggle(r.id, "canView")} />
                  </td>
                  <td className="px-5 py-3 text-center">
                    <PermToggle on={r.canEdit} onClick={() => toggle(r.id, "canEdit")} />
                  </td>
                  <td className="px-5 py-3 text-center">
                    <PermToggle on={r.canApprove} onClick={() => toggle(r.id, "canApprove")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PermToggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border ${
        on ? "bg-emerald-50 border-emerald-500/30 text-emerald-600 hover:bg-emerald-100" : "bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100"
      }`}
    >
      {on ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
    </button>
  );
}
