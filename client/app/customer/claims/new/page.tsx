"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  HeartPulse,
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  User,
  ClipboardCheck,
  Trash2,
  Shield,
  Banknote,
  Plus,
  Sparkles,
  Clock,
  ShieldAlert,
  Circle,
} from "lucide-react";
import { createClaim, REQUIRED_DOCS, type ClaimType } from "@/app/lib/claimsStore";
import { useApplications, getById as getApplication, type UploadedDoc } from "@/app/lib/applicationsStore";

const POLICIES = [
  { id: "POL-889234", name: "Term Life Insurance", cover: "₹2.5 Cr", maxClaim: 25000000 },
  { id: "POL-776521", name: "Health Shield Plus", cover: "₹10 Lakh", maxClaim: 1000000 },
  { id: "POL-998712", name: "Critical Illness Cover", cover: "₹25 Lakh", maxClaim: 2500000 },
];

// Parse a cover string like "₹1 Crore" / "₹50 Lakh" / "₹2.5 Cr" into rupees
function parseCoverToRupees(cover: string): number {
  const s = cover.replace(/[₹,\s]/g, "").toLowerCase();
  const num = parseFloat(s.replace(/[a-z]/g, ""));
  if (!isFinite(num)) return 0;
  if (/crore|cr/.test(s)) return Math.round(num * 10000000);
  if (/lakh|lac|l/.test(s)) return Math.round(num * 100000);
  if (/k/.test(s)) return Math.round(num * 1000);
  return Math.round(num);
}

// How much of the cover can be claimed in one claim, by claim type
function typicalClaimShare(type: ClaimType): number {
  if (type === "Death") return 1.0;
  if (type === "Critical Illness") return 1.0;
  if (type === "Accident") return 0.5;
  if (type === "Health / Hospitalization") return 0.3;
  return 0.25;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

type Step = 1 | 2 | 3 | 4 | 5 | 6;

type BillRow = { description: string; amount: string };

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const MOBILE_RE = /^(\+91[\s-]?)?[6-9][0-9]{9}$/;

function fileMatchesDoc(file: UploadedDoc, label: string): boolean {
  const name = file.name.toLowerCase();
  const words = label.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
  return words.some((w) => name.includes(w));
}

// Extract amount-like integers from a filename (e.g., "bill_12500.pdf")
function extractAmountsFromFilename(name: string): number[] {
  const digitsRuns = name.match(/\d{3,}/g) ?? [];
  return digitsRuns.map((d) => parseInt(d, 10)).filter((n) => n >= 500 && n <= 10_000_000);
}

function policyTypeLabel(name: string): string {
  if (/term/i.test(name)) return "Term Life";
  if (/health|shield/i.test(name)) return "Health";
  if (/critical/i.test(name)) return "Critical Illness";
  if (/accident/i.test(name)) return "Accident";
  return "Life Insurance";
}

export default function FileClaimPage() {
  return (
    <Suspense fallback={<div className="text-slate-400 text-sm p-6">Loading...</div>}>
      <FileClaimInner />
    </Suspense>
  );
}

function FileClaimInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const fromApp = sp.get("fromApp");
  const [step, setStep] = useState<Step>(1);

  // Force cache population so getApplication() works
  const allApps = useApplications();
  // Source application (if any) — drives prefill + max claim calc
  const sourceApp = useMemo(
    () => (fromApp ? allApps.find((a) => a.id === fromApp) || getApplication(fromApp) : undefined),
    [fromApp, allApps]
  );
  const sourceCoverRupees = useMemo(
    () => (sourceApp ? parseCoverToRupees(sourceApp.plan.cover) : 0),
    [sourceApp]
  );

  // 1. Policy + type
  const [policyId, setPolicyId] = useState(sourceApp ? sourceApp.id : POLICIES[1].id);
  const [claimType, setClaimType] = useState<ClaimType>("Health / Hospitalization");
  const [otherTypeLabel, setOtherTypeLabel] = useState("");

  // 2. Claimant — prefilled from application
  const [name, setName] = useState(sourceApp?.customer.name || "");
  const [email, setEmail] = useState(sourceApp?.customer.email || "");
  const [phone, setPhone] = useState(sourceApp?.customer.phone || "");
  const [relationship, setRelationship] = useState("Self");

  // Phone OTP verification
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpDemo, setPhoneOtpDemo] = useState<string | null>(null);
  const [phoneOtpError, setPhoneOtpError] = useState("");

  const sendPhoneOtp = () => {
    setPhoneOtpError("");
    if (!MOBILE_RE.test(phone.trim())) {
      setPhoneOtpError("Enter a valid mobile number first");
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setPhoneOtpDemo(code);
    setPhoneOtpSent(true);
  };
  const verifyPhoneOtp = () => {
    if (phoneOtp === phoneOtpDemo) {
      setPhoneVerified(true);
      setPhoneOtpSent(false);
      setPhoneOtp("");
      setPhoneOtpDemo(null);
      setPhoneOtpError("");
    } else {
      setPhoneOtpError("Incorrect code");
    }
  };

  // 3. Incident
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [hospital, setHospital] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatmentFrom, setTreatmentFrom] = useState("");
  const [treatmentTo, setTreatmentTo] = useState("");
  const [dateOfDeath, setDateOfDeath] = useState("");
  const [causeOfDeath, setCauseOfDeath] = useState("");
  const [fir, setFir] = useState("");
  const [policeStation, setPoliceStation] = useState("");
  const [description, setDescription] = useState("");
  const [amountClaimed, setAmountClaimed] = useState("");
  const [billRows, setBillRows] = useState<BillRow[]>([]);

  // 4. Documents
  const [docs, setDocs] = useState<UploadedDoc[]>([]);

  // 5. Bank details
  const [accountHolderName, setAccountHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [bankName, setBankName] = useState("");

  // 6. Declaration
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const policy = sourceApp
    ? { id: sourceApp.id, name: sourceApp.plan.name, cover: sourceApp.plan.cover, maxClaim: sourceCoverRupees }
    : POLICIES.find((p) => p.id === policyId) || POLICIES[0];
  const requiredDocs = REQUIRED_DOCS(claimType);

  const suggestedAmount = Math.round(policy.maxClaim * typicalClaimShare(claimType));

  // Auto-fill suggested amount whenever claim type changes (and source policy is known)
  useEffect(() => {
    if (policy.maxClaim && !amountClaimed) {
      setAmountClaimed(String(suggestedAmount));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claimType, policy.maxClaim]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const added: UploadedDoc[] = [];
    for (const f of Array.from(files)) {
      added.push({
        name: f.name,
        size: f.size,
        dataUrl: await fileToDataUrl(f),
        uploadedAt: Date.now(),
        verified: true,
        verificationNote: "Uploaded by claimant",
      });
    }
    setDocs((d) => [...d, ...added]);
  }

  async function submit() {
    setSubmitting(true);
    const cleanedBills = billRows
      .map((r) => ({ description: r.description.trim(), amount: parseInt(r.amount) || 0 }))
      .filter((r) => r.description && r.amount > 0);
    const claim = await createClaim({
      policyId,
      policyName: policy.name,
      type: claimType,
      otherTypeLabel: claimType === "Other" ? otherTypeLabel.trim() : undefined,
      claimant: { name, email, phone, relationship },
      claimantPhoneVerified: phoneVerified,
      incident: {
        date,
        time: time || undefined,
        place,
        description,
        hospital: hospital || undefined,
        diagnosis: diagnosis || undefined,
        treatmentFrom: treatmentFrom || undefined,
        treatmentTo: treatmentTo || undefined,
        dateOfDeath: dateOfDeath || undefined,
        causeOfDeath: causeOfDeath || undefined,
        fir: fir || undefined,
        policeStation: policeStation || undefined,
      },
      amountClaimed: parseInt(amountClaimed) || 0,
      billBreakdown: cleanedBills.length > 0 ? cleanedBills : undefined,
      bankDetails: {
        accountHolderName: accountHolderName.trim(),
        accountNumber: accountNumber.trim(),
        ifsc: ifsc.trim().toUpperCase(),
        bankName: bankName.trim(),
      },
      declarationAccepted: true,
      documents: docs,
    });
    router.push(`/customer/claims/${claim.id}`);
  }

  // Keep bill breakdown in sync with total if user edits rows
  const billsTotal = useMemo(
    () => billRows.reduce((s, r) => s + (parseInt(r.amount) || 0), 0),
    [billRows]
  );

  const canNext1 = !!policyId && !!claimType && (claimType !== "Other" || otherTypeLabel.trim().length >= 3);
  const canNext2 = !!name && !!email && !!phone && phoneVerified;
  const canNext3 = (() => {
    if (!date || !place || !description) return false;
    if (!amountClaimed || parseInt(amountClaimed) <= 0 || parseInt(amountClaimed) > policy.maxClaim) return false;
    if (claimType === "Death" && (!dateOfDeath || !causeOfDeath)) return false;
    if (claimType === "Accident" && (!fir || !policeStation)) return false;
    return true;
  })();
  const canNext4 = docs.length >= Math.min(3, requiredDocs.length);
  const ifscValid = IFSC_RE.test(ifsc.trim().toUpperCase());
  const canNext5 =
    accountHolderName.trim().length >= 3 &&
    /^\d{9,18}$/.test(accountNumber.trim()) &&
    ifscValid &&
    bankName.trim().length >= 2;
  const canSubmit = declarationAccepted && canNext5 && canNext4 && canNext3 && canNext2 && canNext1;

  const steps = [
    { n: 1, label: "Policy" },
    { n: 2, label: "Claimant" },
    { n: 3, label: "Incident" },
    { n: 4, label: "Documents" },
    { n: 5, label: "Bank" },
    { n: 6, label: "Review" },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <Link href="/customer/claims" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Claims
      </Link>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-2">
          <HeartPulse className="w-5 h-5 text-[#C4956A]" />
          <h1 className="text-xl font-bold text-white">File a New Claim</h1>
        </div>
        <p className="text-xs text-slate-400">Your claim will be sent to the insurance company for review.</p>

        <div className="flex items-center gap-1 mt-5">
          {steps.map((s, i) => {
            const done = step > s.n;
            const current = step === s.n;
            return (
              <div key={s.n} className="flex items-center flex-1">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold border ${
                    current
                      ? "bg-[#C4956A] text-white border-[#C4956A]"
                      : done
                      ? "bg-[#C4956A]/20 text-[#C4956A] border-[#C4956A]/40"
                      : "bg-white/5 text-slate-500 border-white/10"
                  }`}
                >
                  {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.n}
                </div>
                <span className={`ml-2 text-[10px] hidden sm:inline ${done || current ? "text-[#C4956A]" : "text-slate-600"}`}>
                  {s.label}
                </span>
                {i < steps.length - 1 && <div className={`flex-1 h-px mx-2 ${done ? "bg-[#C4956A]/40" : "bg-white/10"}`} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 1 — POLICY */}
      {step === 1 && (
        <Card title="Select Policy & Claim Type" icon={Shield}>
          {sourceApp ? (
            <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-white">Filing claim against your policy</span>
              </div>
              <div className="text-sm text-white mt-1">{sourceApp.plan.name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {sourceApp.id} · Cover {sourceApp.plan.cover} · Premium {sourceApp.plan.premium}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400">Select Policy *</label>
                <select
                  value={policyId}
                  onChange={(e) => setPolicyId(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-[#C4956A]/40"
                >
                  {POLICIES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.cover} · {p.id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-500 uppercase tracking-wider">Policy number (auto)</label>
                  <div className="mt-1 w-full rounded-xl bg-white/[0.03] border border-white/5 p-3 text-sm font-mono text-[#C4956A]">
                    {policy.id}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 uppercase tracking-wider">Policy type (auto)</label>
                  <div className="mt-1 w-full rounded-xl bg-white/[0.03] border border-white/5 p-3 text-sm text-white">
                    {policyTypeLabel(policy.name)}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="mt-4">
            <label className="text-xs text-slate-400">Claim Type *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {(["Health / Hospitalization", "Critical Illness", "Accident", "Death", "Other"] as ClaimType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setClaimType(t)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left ${
                    claimType === t
                      ? "bg-[#C4956A]/15 text-[#C4956A] border-[#C4956A]/40"
                      : "text-slate-400 border-white/10 hover:bg-white/5"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {claimType === "Other" && (
              <div className="mt-3 rounded-xl bg-[#C4956A]/5 border border-[#C4956A]/30 p-3">
                <label className="text-[10px] text-[#C4956A] uppercase tracking-wider font-semibold">
                  Tell us what this claim is about *
                </label>
                <textarea
                  value={otherTypeLabel}
                  onChange={(e) => setOtherTypeLabel(e.target.value.slice(0, 200))}
                  rows={3}
                  placeholder="e.g., Maternity benefit, OPD consultation refund, ambulance reimbursement…"
                  className="mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
                />
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className={otherTypeLabel.trim().length >= 3 ? "text-emerald-400" : "text-slate-500"}>
                    {otherTypeLabel.trim().length >= 3 ? "Looks good" : "At least 3 characters"}
                  </span>
                  <span className="text-slate-500">{otherTypeLabel.length}/200</span>
                </div>
              </div>
            )}
          </div>
          <Nav onNext={() => setStep(2)} canNext={!!canNext1} />
        </Card>
      )}

      {/* STEP 2 — CLAIMANT */}
      {step === 2 && (
        <Card title="Claimant Details" icon={User}>
          <Grid>
            <Field label="Full Name *" value={name} onChange={setName} />
            <div>
              <label className="text-xs text-slate-400">Relationship to policyholder *</label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-[#C4956A]/40"
              >
                <option>Self</option>
                <option>Spouse</option>
                <option>Child</option>
                <option>Parent</option>
                <option>Nominee</option>
                <option>Other</option>
              </select>
            </div>
            <Field label="Email *" value={email} onChange={setEmail} type="email" />
            <div>
              <label className="text-xs text-slate-400 flex items-center gap-2">
                Phone *
                {phoneVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-300">Unverified</span>
                )}
              </label>
              <div className="flex gap-2 mt-1">
                <input
                  type="tel"
                  value={phone}
                  disabled={phoneVerified}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneVerified) setPhoneVerified(false);
                    if (phoneOtpSent) {
                      setPhoneOtpSent(false);
                      setPhoneOtp("");
                      setPhoneOtpDemo(null);
                    }
                  }}
                  placeholder="+91 98765 43210"
                  className="flex-1 rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40 disabled:opacity-60"
                />
                {!phoneVerified && !phoneOtpSent && (
                  <button
                    type="button"
                    onClick={sendPhoneOtp}
                    className="px-3 py-2 rounded-xl bg-[#C4956A]/15 text-[#C4956A] border border-[#C4956A]/40 text-xs font-semibold whitespace-nowrap"
                  >
                    Send OTP
                  </button>
                )}
              </div>
              {phoneOtpSent && !phoneVerified && (
                <div className="mt-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                  <div className="text-[10px] text-[#C4956A] uppercase tracking-wider">
                    Demo OTP: {phoneOtpDemo} (SMS not wired — enter this code)
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="6-digit code"
                      maxLength={6}
                      className="flex-1 rounded-xl bg-white/5 border border-white/10 p-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
                    />
                    <button
                      type="button"
                      onClick={verifyPhoneOtp}
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 text-xs font-semibold"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={sendPhoneOtp}
                      className="px-3 py-2 rounded-xl border border-white/10 text-slate-300 text-xs"
                    >
                      Resend
                    </button>
                  </div>
                  {phoneOtpError && <div className="text-[10px] text-red-400">{phoneOtpError}</div>}
                </div>
              )}
              {!phoneVerified && !phoneOtpSent && phoneOtpError && (
                <div className="mt-1 text-[10px] text-red-400">{phoneOtpError}</div>
              )}
            </div>
          </Grid>
          <Nav onBack={() => setStep(1)} onNext={() => setStep(3)} canNext={!!canNext2} />
          {!phoneVerified && (
            <div className="mt-2 text-right text-[10px] text-amber-300">
              Verify your phone with OTP to continue.
            </div>
          )}
        </Card>
      )}

      {/* STEP 3 — INCIDENT */}
      {step === 3 && (
        <Card title="Incident Details" icon={FileText}>
          <Grid>
            <Field label="Date of incident *" value={date} onChange={setDate} type="date" />
            <Field label="Time of incident" value={time} onChange={setTime} type="time" />
            <Field label="Place *" value={place} onChange={setPlace} placeholder="City / hospital" />
          </Grid>

          {(claimType === "Health / Hospitalization" || claimType === "Critical Illness") && (
            <div className="mt-4 rounded-xl bg-white/[0.03] border border-white/10 p-4">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">Hospitalization details</div>
              <Grid>
                <Field label="Hospital Name" value={hospital} onChange={setHospital} />
                <Field label="Diagnosis" value={diagnosis} onChange={setDiagnosis} />
                <Field label="Admission Date" value={treatmentFrom} onChange={setTreatmentFrom} type="date" />
                <Field label="Discharge Date" value={treatmentTo} onChange={setTreatmentTo} type="date" />
              </Grid>
            </div>
          )}

          {claimType === "Death" && (
            <div className="mt-4 rounded-xl bg-white/[0.03] border border-white/10 p-4">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">Death details</div>
              <Grid>
                <Field label="Date of Death *" value={dateOfDeath} onChange={setDateOfDeath} type="date" />
                <Field label="Cause of Death *" value={causeOfDeath} onChange={setCauseOfDeath} placeholder="e.g., Cardiac arrest" />
              </Grid>
            </div>
          )}

          {claimType === "Accident" && (
            <div className="mt-4 rounded-xl bg-white/[0.03] border border-white/10 p-4">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">Accident / FIR details</div>
              <Grid>
                <Field label="FIR Number *" value={fir} onChange={setFir} placeholder="e.g., 0234/2026" />
                <Field label="Police Station *" value={policeStation} onChange={setPoliceStation} placeholder="Name of station" />
              </Grid>
            </div>
          )}

          {/* Amount with AI suggestion */}
          <div className="mt-4 rounded-xl bg-cyan-500/5 border border-cyan-500/20 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-semibold text-white">Amount claimed *</span>
            </div>
            <div className="text-[11px] text-slate-400 mb-2">
              Your policy cover is <strong className="text-white">{policy.cover}</strong> (₹{policy.maxClaim.toLocaleString("en-IN")}).
              For a <strong className="text-white">{claimType}</strong> claim, the typical settlement limit is{" "}
              <strong className="text-cyan-300">₹{suggestedAmount.toLocaleString("en-IN")}</strong>{" "}
              ({Math.round(typicalClaimShare(claimType) * 100)}% of cover).
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={amountClaimed}
                onChange={(e) => setAmountClaimed(e.target.value)}
                placeholder={String(suggestedAmount)}
                className="flex-1 rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
              />
              <button
                onClick={() => setAmountClaimed(String(suggestedAmount))}
                className="px-3 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold whitespace-nowrap"
              >
                Use ₹{(suggestedAmount / 100000).toFixed(1)}L
              </button>
            </div>
            {amountClaimed && parseInt(amountClaimed) > policy.maxClaim && (
              <div className="mt-2 flex items-start gap-1.5 text-[10px] text-red-400">
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <span>Exceeds your policy cover of ₹{policy.maxClaim.toLocaleString("en-IN")}. Reduce the amount.</span>
              </div>
            )}
            {amountClaimed && parseInt(amountClaimed) > suggestedAmount && parseInt(amountClaimed) <= policy.maxClaim && (
              <div className="mt-2 flex items-start gap-1.5 text-[10px] text-amber-400">
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <span>Above typical settlement limit. Underwriter may require extra documentation.</span>
              </div>
            )}
          </div>

          <div className="mt-3 rounded-xl bg-white/[0.03] border border-white/10 p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-xs font-semibold text-white">Bill breakdown (optional)</div>
                <div className="text-[10px] text-slate-500">Itemize bills so approval is faster. Total syncs with amount claimed.</div>
              </div>
              {billsTotal > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountClaimed(String(billsTotal))}
                  className="text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-lg px-2 py-1"
                >
                  Use total ₹{billsTotal.toLocaleString("en-IN")}
                </button>
              )}
            </div>
            <div className="space-y-2">
              {billRows.map((r, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={r.description}
                    onChange={(e) =>
                      setBillRows((rows) => rows.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)))
                    }
                    placeholder="e.g., Room charges"
                    className="flex-1 rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    value={r.amount}
                    onChange={(e) =>
                      setBillRows((rows) => rows.map((x, idx) => (idx === i ? { ...x, amount: e.target.value.replace(/\D/g, "") } : x)))
                    }
                    placeholder="Amount"
                    className="w-32 rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setBillRows((rows) => rows.filter((_, idx) => idx !== i))}
                    className="text-slate-500 hover:text-red-400 px-1"
                    aria-label="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setBillRows((rows) => [...rows, { description: "", amount: "" }])}
                className="flex items-center gap-1 text-[11px] text-[#C4956A] hover:text-[#D4A574]"
              >
                <Plus className="w-3.5 h-3.5" /> Add line item
              </button>
            </div>
            {billRows.length > 0 && (
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Sub-total</span>
                <span className="font-semibold text-white">₹{billsTotal.toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>

          <div className="mt-3">
            <label className="text-xs text-slate-400">Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Brief description of what happened..."
              className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <Nav onBack={() => setStep(2)} onNext={() => setStep(4)} canNext={!!canNext3} />
        </Card>
      )}

      {/* STEP 4 — DOCUMENTS */}
      {step === 4 && (
        <Card title="Required Documents" icon={Upload}>
          <div className="rounded-xl bg-cyan-500/5 border border-cyan-500/20 p-4">
            <div className="flex items-center gap-2 mb-2">
              <ClipboardCheck className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-semibold text-white">Documents required for {claimType}</span>
            </div>
            <ul className="space-y-1.5 mt-2">
              {requiredDocs.map((d) => (
                <li key={d.label} className="text-[11px] text-slate-300 flex gap-2">
                  <span className="text-cyan-400 shrink-0">•</span>
                  <div>
                    <strong className="text-white">{d.label}</strong>
                    <span className="text-slate-500"> — {d.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <label className="block mt-4 border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-[#C4956A]/40">
            <Upload className="w-6 h-6 mx-auto text-slate-400" />
            <div className="text-sm text-white mt-2">Click or drop files here</div>
            <div className="text-[11px] text-slate-500">You can upload multiple files at once</div>
            <input type="file" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </label>

          {docs.length > 0 && (
            <div className="mt-3 space-y-2">
              {docs.map((d, i) => (
                <div key={i} className="flex items-center gap-2 text-xs bg-white/5 rounded-lg p-2.5 border border-white/10">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="flex-1 truncate text-white">{d.name}</span>
                  <span className="text-slate-500">{(d.size / 1024).toFixed(1)} KB</span>
                  <button
                    onClick={() => setDocs((x) => x.filter((_, idx) => idx !== i))}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {!canNext4 && (
            <div className="mt-3 flex items-start gap-2 text-[11px] text-amber-300 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Upload at least {Math.min(3, requiredDocs.length)} supporting documents to continue.</span>
            </div>
          )}

          <AIDocInsights
            requiredDocs={requiredDocs}
            docs={docs}
            onUseAmount={(v) => setAmountClaimed(String(v))}
          />

          <Nav onBack={() => setStep(3)} onNext={() => setStep(5)} canNext={canNext4} />
        </Card>
      )}

      {/* STEP 5 — BANK DETAILS */}
      {step === 5 && (
        <Card title="Bank Details (for payout)" icon={Banknote}>
          <div className="text-[11px] text-slate-400 mb-2">
            Claim amount, once approved, will be transferred to this account. Ensure the account is in the claimant&rsquo;s name.
          </div>
          <Grid>
            <Field label="Account Holder Name *" value={accountHolderName} onChange={setAccountHolderName} placeholder="As per bank records" />
            <Field label="Bank Name *" value={bankName} onChange={setBankName} placeholder="e.g., HDFC Bank" />
            <Field label="Account Number *" value={accountNumber} onChange={(v) => setAccountNumber(v.replace(/\D/g, "").slice(0, 18))} placeholder="9–18 digits" />
            <div>
              <label className="text-xs text-slate-400">IFSC Code *</label>
              <input
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
                placeholder="e.g., HDFC0001234"
                className={`mt-1 w-full rounded-xl bg-white/5 border p-3 text-sm text-white placeholder-slate-500 focus:outline-none ${
                  ifsc && !ifscValid
                    ? "border-red-500/50 focus:border-red-500/70"
                    : "border-white/10 focus:border-[#C4956A]/40"
                }`}
              />
              {ifsc && !ifscValid && (
                <div className="text-[10px] text-red-400 mt-1">Format: AAAA0NNNNNN (e.g., HDFC0001234)</div>
              )}
            </div>
          </Grid>
          <Nav onBack={() => setStep(4)} onNext={() => setStep(6)} canNext={canNext5} />
        </Card>
      )}

      {/* STEP 6 — REVIEW */}
      {step === 6 && (
        <Card title="Review & Submit" icon={ClipboardCheck}>
          <ReviewSection title="Policy">
            <Kv k="Policy" v={`${policy.name} (${policy.id})`} />
            <Kv k="Policy Type" v={policyTypeLabel(policy.name)} />
            <Kv k="Claim Type" v={claimType === "Other" ? `Other — ${otherTypeLabel}` : claimType} />
          </ReviewSection>
          <ReviewSection title="Claimant">
            <Kv k="Name" v={name} />
            <Kv k="Relationship" v={relationship} />
            <Kv k="Email" v={email} />
            <Kv k="Phone" v={`${phone}${phoneVerified ? "  ✓ verified" : ""}`} />
          </ReviewSection>
          <ReviewSection title="Incident">
            <Kv k="Date" v={date} />
            {time && <Kv k="Time" v={time} />}
            <Kv k="Place" v={place} />
            {hospital && <Kv k="Hospital" v={hospital} />}
            {diagnosis && <Kv k="Diagnosis" v={diagnosis} />}
            {treatmentFrom && <Kv k="Admission Date" v={treatmentFrom} />}
            {treatmentTo && <Kv k="Discharge Date" v={treatmentTo} />}
            {dateOfDeath && <Kv k="Date of Death" v={dateOfDeath} />}
            {causeOfDeath && <Kv k="Cause of Death" v={causeOfDeath} />}
            {fir && <Kv k="FIR Number" v={fir} />}
            {policeStation && <Kv k="Police Station" v={policeStation} />}
            <Kv k="Amount claimed" v={`₹${parseInt(amountClaimed || "0").toLocaleString("en-IN")}`} />
          </ReviewSection>
          {billRows.some((r) => r.description && parseInt(r.amount) > 0) && (
            <ReviewSection title="Bill Breakdown">
              {billRows
                .filter((r) => r.description && parseInt(r.amount) > 0)
                .map((r, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-slate-400">{r.description}</span>
                    <span className="text-white font-medium">₹{parseInt(r.amount).toLocaleString("en-IN")}</span>
                  </div>
                ))}
            </ReviewSection>
          )}
          <ReviewSection title="Bank Details (payout)">
            <Kv k="Account Holder" v={accountHolderName} />
            <Kv k="Bank" v={bankName} />
            <Kv k="Account #" v={accountNumber ? `••••${accountNumber.slice(-4)}` : "—"} />
            <Kv k="IFSC" v={ifsc.toUpperCase()} />
          </ReviewSection>
          <ReviewSection title={`Documents (${docs.length})`}>
            {docs.map((d, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-white">{d.name}</span>
              </div>
            ))}
          </ReviewSection>

          <MissingFieldsWarning
            items={[
              !time && "Time of incident (optional)",
              billRows.filter((r) => r.description && parseInt(r.amount) > 0).length === 0 && "Bill breakdown (optional)",
            ].filter(Boolean) as string[]}
          />

          <TimelineTracker />

          <label className="flex items-start gap-3 mt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={declarationAccepted}
              onChange={(e) => setDeclarationAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#C4956A]"
            />
            <span className="text-[11px] text-slate-300 leading-relaxed">
              <span className="font-semibold text-white">Declaration &amp; Consent:</span> I hereby declare that all information
              provided is true and correct to the best of my knowledge. I authorize Glimmora Life to verify the details and
              process the claim. Any false information may lead to rejection and legal action.
            </span>
          </label>

          <div className="flex justify-between mt-5">
            <button onClick={() => setStep(5)} className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm">
              Back
            </button>
            <button
              disabled={submitting || !canSubmit}
              onClick={submit}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-semibold disabled:opacity-40"
            >
              {submitting ? "Submitting..." : "Submit Claim"}
            </button>
          </div>
          {!declarationAccepted && (
            <div className="mt-2 text-right text-[10px] text-amber-400">
              Accept the declaration to enable submission.
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-white">
        <Icon className="w-4 h-4 text-[#C4956A]" />
        {title}
      </div>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>;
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
      <label className="text-xs text-slate-400">{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
      />
    </div>
  );
}

function Nav({ onBack, onNext, canNext }: { onBack?: () => void; onNext: () => void; canNext: boolean }) {
  return (
    <div className="flex justify-between mt-3">
      {onBack ? (
        <button onClick={onBack} className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm">
          Back
        </button>
      ) : (
        <span />
      )}
      <button
        disabled={!canNext}
        onClick={onNext}
        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-medium disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

function ReviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-3">
      <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-slate-500">{k}</span>
      <span className="text-white font-medium text-right">{v}</span>
    </div>
  );
}

function AIDocInsights({
  requiredDocs,
  docs,
  onUseAmount,
}: {
  requiredDocs: { label: string; desc: string }[];
  docs: UploadedDoc[];
  onUseAmount: (v: number) => void;
}) {
  const coverage = requiredDocs.map((d) => ({
    ...d,
    uploaded: docs.some((file) => fileMatchesDoc(file, d.label)),
  }));
  const missing = coverage.filter((c) => !c.uploaded);

  const extractedAmounts = docs.flatMap((d) => extractAmountsFromFilename(d.name));
  const topAmount = extractedAmounts.length > 0 ? Math.max(...extractedAmounts) : 0;

  const suspicious = docs
    .map((d) => {
      const reasons: string[] = [];
      if (d.size < 10 * 1024) reasons.push("unusually small file (< 10 KB)");
      if (/\(\d+\)|copy|duplicate|edited?|final\W*final|forge/i.test(d.name))
        reasons.push("suspicious filename pattern");
      return reasons.length > 0 ? { name: d.name, reasons } : null;
    })
    .filter((x): x is { name: string; reasons: string[] } => x !== null);

  if (docs.length === 0) return null;

  return (
    <div className="mt-4 rounded-xl bg-gradient-to-br from-fuchsia-500/5 to-cyan-500/5 border border-fuchsia-500/20 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-fuchsia-300" />
        <span className="text-xs font-semibold text-white">AI document review</span>
      </div>

      <div>
        <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1.5">Required coverage</div>
        <ul className="space-y-1">
          {coverage.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-[11px]">
              {c.uploaded ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              <span className={c.uploaded ? "text-white" : "text-slate-400"}>{c.label}</span>
              {c.uploaded && <span className="text-[10px] text-emerald-400">matched</span>}
            </li>
          ))}
        </ul>
        {missing.length > 0 && (
          <div className="mt-2 flex items-start gap-1.5 text-[10px] text-amber-300">
            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
            <span>
              Missing: {missing.map((m) => m.label).join(", ")}. Filenames like &quot;discharge-summary.pdf&quot; or
              &quot;fir_copy.jpg&quot; are auto-matched.
            </span>
          </div>
        )}
      </div>

      {topAmount > 0 && (
        <div className="flex items-center justify-between rounded-lg bg-cyan-500/5 border border-cyan-500/20 p-2.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>
              OCR found <span className="text-white font-semibold">₹{topAmount.toLocaleString("en-IN")}</span> in
              uploaded filenames.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onUseAmount(topAmount)}
            className="text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-lg px-2 py-1"
          >
            Use as amount
          </button>
        </div>
      )}

      {suspicious.length > 0 && (
        <div className="rounded-lg bg-red-500/5 border border-red-500/20 p-2.5">
          <div className="flex items-center gap-2 text-[11px] text-red-300 font-semibold mb-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            Possible tampering
          </div>
          <ul className="space-y-1">
            {suspicious.map((s, i) => (
              <li key={i} className="text-[10px] text-slate-300">
                <span className="text-white">{s.name}</span>: {s.reasons.join(", ")}
              </li>
            ))}
          </ul>
          <div className="text-[10px] text-slate-500 mt-1.5">
            Heuristic flag only — originals may still be valid. Underwriter will verify.
          </div>
        </div>
      )}
    </div>
  );
}

function MissingFieldsWarning({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-3 mb-3 flex items-start gap-2">
      <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
      <div className="text-[11px] text-amber-100">
        <div className="font-semibold text-amber-200 mb-1">These fields are empty:</div>
        <ul className="list-disc pl-4 space-y-0.5 text-amber-100/80">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function TimelineTracker() {
  const stages = [
    { label: "Submitted", active: true, desc: "Claim goes to queue immediately" },
    { label: "Under Review", active: false, desc: "Officer verifies docs within 24–48h" },
    { label: "Approved", active: false, desc: "Payout initiated to your bank" },
  ];
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 mb-3">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-[#C4956A]" />
        <span className="text-xs font-semibold text-white">What happens after submission</span>
      </div>
      <div className="flex items-start gap-2">
        {stages.map((s, i) => (
          <div key={s.label} className="flex-1 flex items-start gap-2">
            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                  s.active
                    ? "bg-[#C4956A] text-white border-[#C4956A]"
                    : "bg-white/5 text-slate-500 border-white/10"
                }`}
              >
                {i + 1}
              </div>
            </div>
            <div className="flex-1">
              <div className={`text-[11px] font-semibold ${s.active ? "text-white" : "text-slate-400"}`}>{s.label}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{s.desc}</div>
            </div>
            {i < stages.length - 1 && <div className="h-px w-4 bg-white/10 mt-3.5 shrink-0" />}
          </div>
        ))}
      </div>
    </div>
  );
}
