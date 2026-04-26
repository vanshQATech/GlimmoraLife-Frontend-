"use client";

import { useState } from "react";
import {
  Package,
  Plus,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  Shield,
  Heart,
  Activity,
  Umbrella,
  AlertTriangle,
} from "lucide-react";
import { usePlans, createPlan, updatePlan, deletePlan, type AdminPlan } from "@/app/lib/plansStore";

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  Life: Shield,
  Health: Heart,
  Accident: Umbrella,
  "Critical Illness": Activity,
  Other: Package,
};

const categoryColors: Record<string, string> = {
  Life: "text-emerald-700 bg-emerald-50 border-emerald-500/30",
  Health: "text-cyan-700 bg-cyan-50 border-cyan-500/30",
  Accident: "text-amber-700 bg-amber-50 border-amber-500/30",
  "Critical Illness": "text-violet-700 bg-violet-50 border-violet-500/30",
  Other: "text-slate-700 bg-slate-500/10 border-slate-500/30",
};

export default function AdminPlansPage() {
  const plans = usePlans();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(plan: AdminPlan) {
    setEditing(plan);
    setModalOpen(true);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plan Management</h1>
          <p className="text-sm text-slate-500 mt-1">Create, edit, and manage insurance products offered by your company</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-slate-900 text-sm font-semibold hover:opacity-90"
        >
          <Plus className="w-4 h-4" /> Add Package
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((p) => {
          const Icon = categoryIcons[p.category] || Package;
          return (
            <div
              key={p.id}
              className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5 hover:border-violet-500/30 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-violet-50">
                  <Icon className="w-5 h-5 text-violet-700" />
                </div>
                <span className={`text-[9px] px-2 py-0.5 rounded-full border font-semibold ${categoryColors[p.category]}`}>
                  {p.category}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900">{p.name}</div>
              <div className="text-[10px] text-slate-400 font-mono mt-0.5">{p.id}</div>
              <p className="text-[11px] text-slate-500 mt-2 line-clamp-2">{p.description}</p>

              <div className="mt-3 pt-3 border-t border-slate-100">
                <div className="text-slate-500 text-[9px] uppercase tracking-wider mb-1">Cover</div>
                <div className="text-slate-900 font-semibold text-[13px]">{p.cover}</div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <FreqPill label="Monthly" value={p.monthlyPremium} />
                <FreqPill label="Quarterly" value={p.quarterlyPremium} />
                <FreqPill label="Yearly" value={p.yearlyPremium} highlight />
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <div className="text-slate-500 text-[9px] uppercase tracking-wider">Target users</div>
                <div className="mt-0.5">{p.targetUsers}</div>
              </div>

              <div className="mt-3 flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-[10px] text-slate-500">
                  Age {p.minAge}–{p.maxAge}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded-lg bg-slate-50 hover:bg-violet-50 text-slate-500 hover:text-violet-700"
                    title="Edit"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(p.id)}
                    className="p-1.5 rounded-lg bg-slate-50 hover:bg-red-50 text-slate-500 hover:text-red-700"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit modal */}
      {modalOpen && (
        <PlanModal
          plan={editing}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-[#0a0f1e] border border-red-500/30 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="text-sm font-semibold text-slate-900">Delete plan?</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">This will remove the plan from your catalog. Existing customer policies are unaffected.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded-lg text-xs text-slate-700 border border-slate-200">
                Cancel
              </button>
              <button
                onClick={() => {
                  deletePlan(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-500/20 text-red-700 border border-red-500/40"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlanModal({ plan, onClose }: { plan: AdminPlan | null; onClose: () => void }) {
  const [name, setName] = useState(plan?.name || "");
  const [category, setCategory] = useState<AdminPlan["category"]>(plan?.category || "Life");
  const [cover, setCover] = useState(plan?.cover || "");
  const [yearly, setYearly] = useState(plan?.yearlyPremium ? String(plan.yearlyPremium) : "");
  const [quarterly, setQuarterly] = useState(plan?.quarterlyPremium ? String(plan.quarterlyPremium) : "");
  const [monthly, setMonthly] = useState(plan?.monthlyPremium ? String(plan.monthlyPremium) : "");
  const [description, setDescription] = useState(plan?.description || "");
  const [targetUsers, setTargetUsers] = useState(plan?.targetUsers || "");
  const [minAge, setMinAge] = useState(String(plan?.minAge ?? 18));
  const [maxAge, setMaxAge] = useState(String(plan?.maxAge ?? 65));
  const [saved, setSaved] = useState(false);

  // Auto-suggest the other frequencies when yearly is entered
  function onYearlyChange(v: string) {
    setYearly(v);
    const y = parseInt(v) || 0;
    if (y > 0) {
      // Quarterly is ~25% of yearly + 4% discount over monthly
      if (!quarterly) setQuarterly(String(Math.round(y / 4 * 1.04)));
      // Monthly is ~1/12 + 8% admin fee
      if (!monthly) setMonthly(String(Math.round((y / 12) * 1.08)));
    }
  }

  const canSave = name && cover && yearly && description;

  function save() {
    if (!canSave) return;
    const y = parseInt(yearly) || 0;
    const q = parseInt(quarterly) || 0;
    const m = parseInt(monthly) || 0;
    const headlinePremium = `₹${y.toLocaleString("en-IN")}/yr`;
    const payload = {
      name,
      category,
      cover,
      premium: headlinePremium,
      yearlyPremium: y,
      quarterlyPremium: q || undefined,
      monthlyPremium: m || undefined,
      description,
      targetUsers,
      minAge: parseInt(minAge),
      maxAge: parseInt(maxAge),
    };
    if (plan) {
      updatePlan(plan.id, payload);
    } else {
      createPlan(payload);
    }
    setSaved(true);
    setTimeout(onClose, 700);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0a0f1e] border border-violet-500/30 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-violet-700" />
            <h3 className="text-sm font-semibold text-slate-900">{plan ? "Edit Plan" : "Add New Plan"}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-50">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {saved ? (
            <div className="text-center py-6">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <div className="text-base font-bold text-slate-900">{plan ? "Plan updated" : "Plan created"}</div>
              <p className="text-xs text-slate-500 mt-1">Available immediately in your catalog.</p>
            </div>
          ) : (
            <>
              <Field label="Plan Name *" value={name} onChange={setName} placeholder="e.g. Smart Term Plus" />

              <div>
                <label className="text-xs text-slate-500">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AdminPlan["category"])}
                  className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-violet-500/40"
                >
                  <option>Life</option>
                  <option>Health</option>
                  <option>Critical Illness</option>
                  <option>Accident</option>
                  <option>Other</option>
                </select>
              </div>

              <Field label="Coverage *" value={cover} onChange={setCover} placeholder="e.g. ₹1 Crore" />

              <div>
                <label className="text-xs text-slate-500">Premium Amounts *</label>
                <p className="text-[10px] text-slate-500 mt-0.5 mb-2">
                  Enter the yearly premium first — monthly &amp; quarterly will be suggested automatically (you can override).
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <FreqField label="Yearly (₹)" value={yearly} onChange={onYearlyChange} placeholder="5880" highlight />
                  <FreqField label="Quarterly (₹)" value={quarterly} onChange={setQuarterly} placeholder="1525" />
                  <FreqField label="Monthly (₹)" value={monthly} onChange={setMonthly} placeholder="525" />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500">Description *</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="What does this plan cover and who is it for?"
                  className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500/40"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500">Target Users</label>
                <input
                  value={targetUsers}
                  onChange={(e) => setTargetUsers(e.target.value)}
                  placeholder="e.g. Salaried professionals, age 25–45 with families"
                  className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Min Age" type="number" value={minAge} onChange={setMinAge} />
                <Field label="Max Age" type="number" value={maxAge} onChange={setMaxAge} />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs text-slate-700 border border-slate-200">
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={!canSave}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-500 to-fuchsia-500 text-slate-900 disabled:opacity-40"
                >
                  {plan ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500/40"
      />
    </div>
  );
}

function FreqPill({ label, value, highlight }: { label: string; value?: number; highlight?: boolean }) {
  return (
    <div
      className={`rounded-lg p-1.5 text-center border ${
        highlight ? "bg-[#C4956A]/10 border-[#C4956A]/30" : "bg-slate-50 border-slate-200"
      }`}
    >
      <div className="text-[8px] text-slate-500 uppercase tracking-wider">{label}</div>
      <div className={`text-[11px] font-semibold ${highlight ? "text-[#C4956A]" : "text-slate-900"}`}>
        {value ? `₹${value.toLocaleString("en-IN")}` : "—"}
      </div>
    </div>
  );
}

function FreqField({
  label,
  value,
  onChange,
  placeholder,
  highlight,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <label className={`text-[10px] uppercase tracking-wider font-semibold ${highlight ? "text-violet-700" : "text-slate-500"}`}>{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`mt-1 w-full rounded-lg bg-slate-50 border p-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500/40 ${
          highlight ? "border-violet-500/30" : "border-slate-200"
        }`}
      />
    </div>
  );
}
