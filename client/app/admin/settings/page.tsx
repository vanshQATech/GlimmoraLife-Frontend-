"use client";

import { useState, useEffect } from "react";
import { Building2, Sliders, Bell, Lock, Save, CheckCircle2 } from "lucide-react";
import { useSettings, updateSettings, type CompanySettings } from "@/app/lib/settingsStore";

export default function AdminSettingsPage() {
  const settings = useSettings();
  const [form, setForm] = useState<CompanySettings>(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  function set<K extends keyof CompanySettings>(key: K, value: CompanySettings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function save() {
    updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Settings</h1>
          <p className="text-sm text-slate-500 mt-1">Configure company profile, underwriting rules, and notifications</p>
        </div>
        <button
          onClick={save}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-slate-900 text-sm font-semibold shadow-lg shadow-blue-500/20"
        >
          {saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Saved" : "Save Changes"}
        </button>
      </div>

      {/* Company Profile */}
      <Section icon={Building2} title="Company Profile">
        <Field label="Company Name" value={form.companyName} onChange={(v) => set("companyName", v)} />
        <Field label="Company Email" value={form.companyEmail} onChange={(v) => set("companyEmail", v)} type="email" />
        <Field label="Support Phone" value={form.companyPhone} onChange={(v) => set("companyPhone", v)} />
        <Field label="IRDAI License" value={form.irdaiLicense} onChange={(v) => set("irdaiLicense", v)} />
        <div className="md:col-span-2">
          <label className="text-xs text-slate-500">Registered Address</label>
          <textarea
            value={form.companyAddress}
            onChange={(e) => set("companyAddress", e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500/40"
          />
        </div>
      </Section>

      {/* Underwriting Rules */}
      <Section icon={Sliders} title="Underwriting Rules">
        <div className="md:col-span-2">
          <label className="text-xs text-slate-500">
            Auto-approve threshold (risk score below)
          </label>
          <div className="flex items-center gap-3 mt-2">
            <input
              type="range"
              min="0"
              max="100"
              value={form.autoApproveThreshold}
              onChange={(e) => set("autoApproveThreshold", parseInt(e.target.value))}
              className="flex-1 accent-blue-500"
            />
            <span className="text-lg font-bold text-emerald-600 w-12 text-right">{form.autoApproveThreshold}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">
            Applications with risk score below this are auto-approved without human review.
          </p>
        </div>

        <div className="md:col-span-2">
          <label className="text-xs text-slate-500">
            Senior review threshold (risk score above)
          </label>
          <div className="flex items-center gap-3 mt-2">
            <input
              type="range"
              min="0"
              max="100"
              value={form.seniorReviewThreshold}
              onChange={(e) => set("seniorReviewThreshold", parseInt(e.target.value))}
              className="flex-1 accent-blue-500"
            />
            <span className="text-lg font-bold text-red-600 w-12 text-right">{form.seniorReviewThreshold}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">
            Applications with risk score above this require a senior underwriter&apos;s review.
          </p>
        </div>

        <Toggle
          label="Auto-flag suspected fraud"
          desc="High-risk applications with mismatches are sent to the Fraud team automatically"
          value={form.autoFraudFlag}
          onChange={(v) => set("autoFraudFlag", v)}
        />
        <Toggle
          label="Require KYC verification before review"
          desc="Underwriter cannot approve until government KYC is verified"
          value={form.requireKycBeforeReview}
          onChange={(v) => set("requireKycBeforeReview", v)}
        />
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notification Preferences">
        <Toggle
          label="Notify on high-risk cases"
          desc="Send bell notification when a high-risk application arrives"
          value={form.notifyOnHighRisk}
          onChange={(v) => set("notifyOnHighRisk", v)}
        />
        <Toggle
          label="Notify on stale pending"
          desc="Alert when an application has been pending for more than 2 days"
          value={form.notifyOnStalePending}
          onChange={(v) => set("notifyOnStalePending", v)}
        />
      </Section>

      {/* Security */}
      <Section icon={Lock} title="Security">
        <div>
          <label className="text-xs text-slate-500">Session timeout (minutes)</label>
          <input
            type="number"
            value={form.sessionTimeoutMinutes}
            onChange={(e) => set("sessionTimeoutMinutes", parseInt(e.target.value) || 30)}
            className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500/40"
          />
          <p className="text-[10px] text-slate-500 mt-1">Auto-logout after this many minutes of inactivity.</p>
        </div>
      </Section>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-blue-600" />
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500/40"
      />
    </div>
  );
}

function Toggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="md:col-span-2 flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-slate-900">{label}</div>
        <div className="text-[10px] text-slate-500 mt-0.5">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-10 h-5 rounded-full transition-all shrink-0 ${
          value ? "bg-blue-500" : "bg-slate-100"
        }`}
        aria-label={label}
      >
        <div
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
            value ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}
