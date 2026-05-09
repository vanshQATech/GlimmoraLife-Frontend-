"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  HeartPulse,
  Shield,
  AlertTriangle,
  CheckCircle2,
  FilePlus,
  Send,
  Bot,
  FileText,
  Upload,
  X,
  Save,
  RotateCcw,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
} from "../../../components/CustomerUI";
import { create, type UploadedDoc } from "@/app/lib/applicationsStore";
import { usePlans } from "@/app/lib/plansStore";

const DRAFT_KEY = "glimmora.agent.proposal.draft.v1";

type Form = {
  name: string;
  age: string;
  email: string;
  phone: string;
  occupation: string;
  annualIncome: string;
  height: string;
  weight: string;
  smoker: boolean;
  preExisting: string;
  nomineeName: string;
  nomineeRelationship: string;
  nomineeAge: string;
  nomineePhone: string;
  planSlug: string;
};

const EMPTY: Form = {
  name: "", age: "", email: "", phone: "", occupation: "", annualIncome: "",
  height: "", weight: "", smoker: false, preExisting: "",
  nomineeName: "", nomineeRelationship: "", nomineeAge: "", nomineePhone: "",
  planSlug: "",
};

type Warning = { level: "warn" | "block" | "ok"; title: string; detail: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^(\+91[\s-]?)?[6-9][0-9]{9}$/;

type DraftDoc = { name: string; size: number; dataUrl: string };

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ""));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function prettyBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const REQUIRED_DOCS_BY_TAG: Record<string, string[]> = {
  id: ["aadhaar", "pan", "passport", "id"],
  income: ["itr", "salary", "income", "form16", "form-16"],
  medical: ["report", "medical", "hba1c", "ecg", "cbc", "lipid"],
  address: ["address", "electricity", "utility", "bill", "rent"],
};

function classifyDoc(name: string): string[] {
  const lower = name.toLowerCase();
  const tags: string[] = [];
  for (const [tag, kws] of Object.entries(REQUIRED_DOCS_BY_TAG)) {
    if (kws.some((k) => lower.includes(k))) tags.push(tag);
  }
  return tags;
}

export default function NewProposalPage() {
  const router = useRouter();
  const plans = usePlans();
  const [f, setF] = useState<Form>(EMPTY);
  const [docs, setDocs] = useState<DraftDoc[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);

  // Load draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { form: Form; docs: DraftDoc[]; savedAt: number };
        if (parsed.form) {
          setF({ ...EMPTY, ...parsed.form });
          setDocs(parsed.docs ?? []);
          setDraftSavedAt(parsed.savedAt ?? null);
        }
      }
    } catch {}
    setDraftLoaded(true);
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const saveDraft = () => {
    try {
      const savedAt = Date.now();
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ form: f, docs, savedAt }));
      setDraftSavedAt(savedAt);
    } catch {}
  };

  const clearDraft = () => {
    if (typeof window !== "undefined" && !window.confirm("Discard this draft and start fresh?")) return;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    setF(EMPTY);
    setDocs([]);
    setDraftSavedAt(null);
  };

  const onAddFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const added: DraftDoc[] = [];
    for (const file of Array.from(fileList)) {
      if (file.size > 10 * 1024 * 1024) continue;
      added.push({ name: file.name, size: file.size, dataUrl: await readFileAsDataUrl(file) });
    }
    setDocs((d) => [...d, ...added]);
  };

  const removeDoc = (idx: number) => setDocs((d) => d.filter((_, i) => i !== idx));

  const docTags = useMemo(() => {
    const all = new Set<string>();
    docs.forEach((d) => classifyDoc(d.name).forEach((t) => all.add(t)));
    return all;
  }, [docs]);

  const missingDocTags = useMemo(() => {
    const needed = new Set<string>(["id"]);
    if (parseFloat((f.annualIncome || "").replace(/[^0-9.]/g, "")) > 0) needed.add("income");
    if (f.preExisting && f.preExisting.trim().toLowerCase() !== "none") needed.add("medical");
    if (f.smoker) needed.add("medical");
    const miss: string[] = [];
    needed.forEach((t) => {
      if (!docTags.has(t)) miss.push(t);
    });
    return miss;
  }, [docTags, f.annualIncome, f.preExisting, f.smoker]);

  const selectedPlan = plans.find((p) => p.slug === f.planSlug);

  // Compute live pre-checks
  const checks: Warning[] = useMemo(() => {
    const warns: Warning[] = [];
    const age = parseInt(f.age);
    const h = parseFloat(f.height);
    const w = parseFloat(f.weight);
    const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;
    const income = parseFloat((f.annualIncome || "").replace(/[^0-9.]/g, "")) || 0;

    // Hard blockers
    if (!f.name || !f.age) warns.push({ level: "block", title: "Basic details missing", detail: "Name and age are required to build a proposal." });
    else if (age < 18) warns.push({ level: "block", title: "Age below 18", detail: "Customer must be 18 or older for a personal policy." });
    else if (age > 70) warns.push({ level: "block", title: "Age above 70", detail: "Product may not accept applicants above 70. Refer to manager." });
    if (f.email && !EMAIL_RE.test(f.email)) warns.push({ level: "block", title: "Invalid email", detail: "Customer can't receive the OTP at this email." });
    if (f.phone && !MOBILE_RE.test(f.phone)) warns.push({ level: "block", title: "Invalid mobile number", detail: "Must be a 10-digit Indian mobile with 6-9 prefix." });
    if (!f.planSlug) warns.push({ level: "block", title: "Plan not selected", detail: "Pick a plan from the catalog before submitting." });
    if (!f.nomineeName) warns.push({ level: "block", title: "Nominee missing", detail: "All life-insurance policies require a nominee." });

    // Soft warnings
    if (selectedPlan) {
      const plan = selectedPlan.name.toLowerCase();
      if (age && age >= 45 && plan.includes("term")) {
        warns.push({ level: "warn", title: "Medical tests likely", detail: "Term cover at age ≥ 45 usually triggers an HbA1c + ECG panel. Prep the customer." });
      }
      if (age && age >= 50 && plan.includes("critical")) {
        warns.push({ level: "warn", title: "Extended medicals", detail: "Critical Illness at age ≥ 50 may require specialist sign-off — 2-5 extra days TAT." });
      }
      if (plan.includes("elite") && income > 0 && income < 1500000) {
        warns.push({ level: "warn", title: "Income may be low for Elite Term", detail: "Elite plan typically needs ≥ ₹15 L annual income. Financial UW will ask for ITR." });
      }
    }
    if (f.smoker) warns.push({ level: "warn", title: "Smoker disclosed", detail: "Premium loading of ~25% expected. Customer should be prepared for higher quote." });
    if (f.preExisting && f.preExisting.trim().toLowerCase() !== "none") {
      warns.push({ level: "warn", title: "Pre-existing condition", detail: "Case will route to Medical Reviewer after Ops. Upload supporting medical records upfront to cut TAT." });
    }
    if (bmi > 30) warns.push({ level: "warn", title: "High BMI", detail: `BMI ${bmi.toFixed(1)} — expect underwriting questions, possible loading.` });

    if (missingDocTags.includes("income")) {
      warns.push({
        level: "warn",
        title: "Income proof not uploaded",
        detail: "This proposal may get rejected due to missing income proof — add a salary slip or ITR before submitting.",
      });
    }
    if (missingDocTags.includes("id")) {
      warns.push({
        level: "block",
        title: "ID proof missing",
        detail: "Attach Aadhaar or PAN before submission — Ops will auto-reject without it.",
      });
    }
    if (missingDocTags.includes("medical")) {
      warns.push({
        level: "warn",
        title: "Medical records recommended",
        detail: "Pre-existing condition or smoker disclosed — attach recent medical reports to cut underwriting TAT.",
      });
    }

    if (warns.length === 0) warns.push({ level: "ok", title: "All clear", detail: "Pre-submission checks passed. Proposal is ready to submit." });
    return warns;
  }, [f, selectedPlan, missingDocTags]);

  const blockers = checks.filter((c) => c.level === "block");

  const submit = async () => {
    if (blockers.length > 0) return;
    if (!selectedPlan) return;
    setSubmitting(true);
    try {
      const app = await create({
        customer: {
          name: f.name,
          age: parseInt(f.age) || 0,
          email: f.email,
          phone: f.phone,
          occupation: f.occupation,
        },
        medical: {
          height: f.height,
          weight: f.weight,
          smoker: f.smoker,
          preExisting: f.preExisting || "None",
        },
        professional: { occupation: f.occupation, annualIncome: f.annualIncome },
        nominee: {
          name: f.nomineeName,
          relationship: f.nomineeRelationship,
          age: f.nomineeAge,
          phone: f.nomineePhone,
        },
        plan: { name: selectedPlan.name, cover: selectedPlan.cover, premium: selectedPlan.premium },
        documents: docs.map<UploadedDoc>((d) => ({
          name: d.name,
          size: d.size,
          dataUrl: d.dataUrl,
          uploadedAt: Date.now(),
          verified: true,
          verificationNote: "Uploaded by agent",
        })),
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.push(`/agent/proposals/${app.id}`);
    } catch {
      setSubmitting(false);
    }
  };

  const inputCls = "w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30";

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="New Proposal"
        subtitle="Pre-check warnings update live as you type — block submission on red, flag yellows."
        action={
          <div className="flex items-center gap-2">
            {draftSavedAt && (
              <span className="text-[11px] text-slate-500">
                Draft saved {new Date(draftSavedAt).toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={saveDraft}
              disabled={!draftLoaded}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save draft
            </button>
            <button
              type="button"
              onClick={clearDraft}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Section title="Customer" icon={User}>
            <Grid>
              <Field label="Full name" required><input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Age" required><input type="number" className={inputCls} value={f.age} onChange={(e) => set("age", e.target.value)} /></Field>
              <Field label="Email" required><input type="email" className={inputCls} value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
              <Field label="Mobile" required><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" /></Field>
              <Field label="Occupation"><input className={inputCls} value={f.occupation} onChange={(e) => set("occupation", e.target.value)} /></Field>
              <Field label="Annual income (₹)"><input className={inputCls} value={f.annualIncome} onChange={(e) => set("annualIncome", e.target.value)} placeholder="12,00,000" /></Field>
            </Grid>
          </Section>

          <Section title="Health disclosures" icon={HeartPulse}>
            <Grid>
              <Field label="Height (cm)"><input className={inputCls} value={f.height} onChange={(e) => set("height", e.target.value)} /></Field>
              <Field label="Weight (kg)"><input className={inputCls} value={f.weight} onChange={(e) => set("weight", e.target.value)} /></Field>
              <Field label="Smoker / tobacco?">
                <div className="flex gap-2">
                  {[{ k: true, l: "Yes" }, { k: false, l: "No" }].map((o) => (
                    <button key={o.l} type="button" onClick={() => set("smoker", o.k)} className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium ${f.smoker === o.k ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>{o.l}</button>
                  ))}
                </div>
              </Field>
              <Field label="Pre-existing conditions"><input className={inputCls} value={f.preExisting} onChange={(e) => set("preExisting", e.target.value)} placeholder="None / diabetes / hypertension…" /></Field>
            </Grid>
          </Section>

          <Section title="Nominee" icon={User}>
            <Grid>
              <Field label="Nominee name" required><input className={inputCls} value={f.nomineeName} onChange={(e) => set("nomineeName", e.target.value)} /></Field>
              <Field label="Relationship"><input className={inputCls} value={f.nomineeRelationship} onChange={(e) => set("nomineeRelationship", e.target.value)} placeholder="Spouse / Parent…" /></Field>
              <Field label="Age"><input className={inputCls} value={f.nomineeAge} onChange={(e) => set("nomineeAge", e.target.value)} /></Field>
              <Field label="Phone"><input className={inputCls} value={f.nomineePhone} onChange={(e) => set("nomineePhone", e.target.value)} /></Field>
            </Grid>
          </Section>

          <Section title="Plan" icon={Shield}>
            <select className={inputCls} value={f.planSlug} onChange={(e) => set("planSlug", e.target.value)}>
              <option value="">Select a plan from the catalog…</option>
              {plans.map((p) => (
                <option key={p.id} value={p.slug}>{p.name} — cover {p.cover} · {p.premium}</option>
              ))}
            </select>
            {selectedPlan && (
              <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">{selectedPlan.name}</span> · {selectedPlan.tagline || selectedPlan.targetUsers}
              </div>
            )}
          </Section>

          <Section title="Documents" icon={FileText}>
            <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center cursor-pointer hover:border-[#6366F1]/40 hover:bg-[#F6EBDC]/20 transition-colors">
              <Upload className="w-6 h-6 mx-auto text-slate-400" />
              <div className="text-sm text-slate-700 mt-2 font-medium">Drop files or click to upload</div>
              <div className="text-[11px] text-slate-500">
                Aadhaar / PAN, income proof, medical reports · up to 10 MB each. AI auto-tags based on filename.
              </div>
              <input
                type="file"
                multiple
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  onAddFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {docs.length > 0 && (
              <ul className="mt-3 space-y-2">
                {docs.map((d, i) => {
                  const tags = classifyDoc(d.name);
                  return (
                    <li
                      key={i}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50"
                    >
                      <FileText className="w-4 h-4 text-[#4338CA] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{d.name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-slate-500">{prettyBytes(d.size)}</span>
                          {tags.length > 0 ? (
                            tags.map((t) => (
                              <span
                                key={t}
                                className="text-[9px] uppercase tracking-wider font-semibold text-emerald-700 bg-emerald-50 rounded px-1.5 py-0.5"
                              >
                                {t}
                              </span>
                            ))
                          ) : (
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 bg-white rounded px-1.5 py-0.5">
                              untagged
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDoc(i)}
                        className="p-1.5 rounded-lg hover:bg-white text-slate-500"
                        aria-label="Remove"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {missingDocTags.length > 0 && (
              <div className="mt-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 p-2.5 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-800">
                  <span className="font-semibold">Suggested uploads:</span>{" "}
                  {missingDocTags
                    .map((t) =>
                      t === "id"
                        ? "ID proof (Aadhaar/PAN)"
                        : t === "income"
                        ? "income proof (salary slip/ITR)"
                        : t === "medical"
                        ? "medical reports"
                        : t
                    )
                    .join(", ")}
                  . AI spots these based on the filenames you upload.
                </div>
              </div>
            )}
          </Section>
        </div>

        <div className="space-y-5">
          <div className={`${cardCls} p-5 sticky top-[5.5rem]`}>
            <div className="flex items-center gap-2 mb-4">
              <Bot className="w-4 h-4 text-[#4338CA]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Pre-submission checks</h3>
            </div>
            <div className="space-y-2">
              {checks.map((c, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2.5 p-3 rounded-2xl ${
                    c.level === "block" ? "bg-red-50" : c.level === "warn" ? "bg-amber-50" : "bg-emerald-50"
                  }`}
                >
                  {c.level === "block" ? (
                    <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  ) : c.level === "warn" ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className={`text-xs font-semibold ${c.level === "block" ? "text-red-700" : c.level === "warn" ? "text-amber-700" : "text-emerald-700"}`}>
                      {c.title}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={submit}
              disabled={submitting || blockers.length > 0}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] shadow-sm shadow-[#6366F1]/30 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting…" : blockers.length > 0 ? `${blockers.length} blocker(s) — fix first` : "Submit proposal"}
            </button>

            <p className="text-[11px] text-slate-500 mt-3 text-center">
              On submit, the case appears in Ops and the customer instantly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof User; children: React.ReactNode }) {
  return (
    <div className={`${cardCls} p-5`}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-xl bg-[#FDF6ED] text-[#4338CA] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>;
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
        {label} {required && <span className="text-[#6366F1]">*</span>}
      </label>
      {children}
    </div>
  );
}
