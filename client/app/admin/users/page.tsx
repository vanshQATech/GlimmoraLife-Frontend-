"use client";

import { useMemo, useState } from "react";
import {
  Users,
  Search,
  Filter,
  ChevronDown,
  UserPlus,
  Shield,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Mail,
  Download,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { ADMIN_USERS, type AdminUser } from "@/app/lib/adminData";

const roleBadge: Record<AdminUser["role"], string> = {
  Admin: "bg-red-50 text-red-700 border-red-500/30",
  "Underwriting Manager": "bg-violet-50 text-violet-700 border-violet-500/30",
  "Senior Underwriter": "bg-cyan-50 text-cyan-700 border-cyan-500/30",
  Underwriter: "bg-slate-50 text-slate-700 border-slate-200",
  "Medical Reviewer": "bg-emerald-50 text-emerald-700 border-emerald-500/30",
  "Ops Reviewer": "bg-amber-50 text-amber-700 border-amber-500/30",
  Agent: "bg-[#6366F1]/10 text-[#4338CA] border-[#6366F1]/30",
  Support: "bg-slate-50 text-slate-700 border-slate-200",
};

const statusBadge: Record<AdminUser["status"], string> = {
  Active: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
  Suspended: "bg-red-50 text-red-700 border-red-500/30",
  Invited: "bg-amber-50 text-amber-700 border-amber-500/30",
};

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminUser["role"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | AdminUser["status"]>("all");
  const [users, setUsers] = useState<AdminUser[]>(ADMIN_USERS);
  const [showInvite, setShowInvite] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<AdminUser["role"]>("Agent");
  const [flash, setFlash] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter, statusFilter]);

  function toggleStatus(id: string) {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: u.status === "Active" ? "Suspended" : "Active" } : u))
    );
    setFlash("User status updated");
    setTimeout(() => setFlash(null), 1800);
  }

  function toggleMfa(id: string) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, mfa: !u.mfa } : u)));
    setFlash("MFA setting updated");
    setTimeout(() => setFlash(null), 1800);
  }

  function invite() {
    if (!newName.trim() || !newEmail.trim()) return;
    const id = "u-new-" + Math.random().toString(36).slice(2, 7);
    const u: AdminUser = {
      id,
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      department:
        newRole === "Admin"
          ? "Admin"
          : newRole.includes("Underwrit")
          ? "Underwriting"
          : newRole === "Medical Reviewer"
          ? "Medical"
          : newRole === "Ops Reviewer"
          ? "Operations"
          : newRole === "Agent"
          ? "Sales"
          : "Support",
      status: "Invited",
      lastActive: "—",
      mfa: false,
      createdAt: Date.now(),
    };
    setUsers((prev) => [u, ...prev]);
    setNewName("");
    setNewEmail("");
    setShowInvite(false);
    setFlash(`Invitation sent to ${u.email}`);
    setTimeout(() => setFlash(null), 2000);
  }

  function exportCsv() {
    const head = ["Name", "Email", "Role", "Department", "Status", "MFA", "Last Active"];
    const body = users.map((u) => [u.name, u.email, u.role, u.department, u.status, u.mfa ? "Yes" : "No", u.lastActive]);
    const csv = [head, ...body].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `glimmora-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users & Roles</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage accounts, roles, MFA, and invitations for the entire platform.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => setShowInvite(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#4338CA] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:shadow-md"
          >
            <UserPlus className="w-3.5 h-3.5" /> Invite user
          </button>
        </div>
      </div>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Tile label="Total" value={users.length} tone="slate" />
        <Tile label="Active" value={users.filter((u) => u.status === "Active").length} tone="emerald" />
        <Tile label="Invited" value={users.filter((u) => u.status === "Invited").length} tone="amber" />
        <Tile label="Suspended" value={users.filter((u) => u.status === "Suspended").length} tone="red" />
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
          </div>
          <div className="relative">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All roles</option>
              {Object.keys(roleBadge).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Invited">Invited</option>
              <option value="Suspended">Suspended</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Users</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No users" description="Try a different filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">MFA</th>
                  <th className="px-5 py-3 font-medium">Last active</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                          {u.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div>
                          <div className="text-slate-900 font-semibold">{u.name}</div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleBadge[u.role]}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[12px] text-slate-600">{u.department}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge[u.status]}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => toggleMfa(u.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          u.mfa ? "bg-emerald-50 text-emerald-700 border-emerald-500/30" : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {u.mfa ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {u.mfa ? "ON" : "OFF"}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-500">{u.lastActive}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleStatus(u.id)}
                          className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                            u.status === "Active"
                              ? "border-red-500/40 bg-red-50 text-red-700 hover:bg-red-100"
                              : "border-emerald-500/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.status === "Active" ? "Suspend" : "Reactivate"}
                        </button>
                        <button className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50">
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite modal */}
      {showInvite && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowInvite(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-4 h-4 text-[#6366F1]" />
              <h3 className="text-sm font-semibold text-slate-900">Invite new user</h3>
            </div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Name</label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name"
              className="w-full mt-1 mb-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Email</label>
            <div className="relative mt-1 mb-3">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="user@glimmora.ai"
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
              />
            </div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Role</label>
            <div className="relative mt-1">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AdminUser["role"])}
                className="w-full appearance-none px-3 py-2 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
              >
                {Object.keys(roleBadge).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
            <div className="mt-4 flex gap-2 justify-end">
              <button onClick={() => setShowInvite(false)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={invite}
                disabled={!newName.trim() || !newEmail.trim()}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#4338CA] text-white text-xs font-semibold disabled:opacity-40"
              >
                Send invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: number; tone: "slate" | "emerald" | "amber" | "red" }) {
  const toneMap = {
    slate: "bg-white text-slate-700 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border ${toneMap} p-4`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
