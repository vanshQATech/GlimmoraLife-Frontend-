"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  Shield,
  User,
  HeartPulse,
  FileText,
  Briefcase,
  Users,
  ClipboardCheck,
  AlertTriangle,
  Trash2,
  XCircle,
  Send,
  CreditCard,
  Calendar,
} from "lucide-react";
import { create, type UploadedDoc, type DocType } from "@/app/lib/applicationsStore";
import { usePlans, type AdminPlan } from "@/app/lib/plansStore";

// Default term lengths inferred from category for the payment schedule
function termYearsForCategory(cat: AdminPlan["category"]): number {
  if (cat === "Life") return 20;
  if (cat === "Critical Illness") return 10;
  return 1;
}

// Fallback default plan if slug doesn't match (catalog may still be loading)
const FALLBACK_PLAN: AdminPlan = {
  id: "fallback",
  slug: "fallback",
  name: "Insurance Plan",
  category: "Life",
  cover: "₹10 Lakh",
  premium: "₹10,000/yr",
  yearlyPremium: 10000,
  description: "",
  targetUsers: "",
  minAge: 18,
  maxAge: 65,
  active: true,
  createdAt: 0,
};

const DEMO_OTP = "1234";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

function surnameCheck(filename: string, customerName: string): { ok: boolean; surname: string; note: string } {
  const parts = customerName.trim().split(/\s+/);
  const surname = (parts[parts.length - 1] || "").toLowerCase();
  const first = (parts[0] || "").toLowerCase();
  const clean = filename.toLowerCase().replace(/[^a-z]/g, " ");
  if (surname && clean.includes(surname)) {
    return { ok: true, surname, note: `✓ Surname "${surname}" matched on document` };
  }
  if (first && clean.includes(first)) {
    return { ok: true, surname: first, note: `✓ Name "${first}" matched on document` };
  }
  return {
    ok: false,
    surname,
    note: `✗ Surname "${surname || "—"}" not found on document — rejected`,
  };
}

type Frequency = "Monthly" | "Quarterly" | "Half-Yearly" | "Yearly";

function computeSchedule(start: Date, frequency: Frequency, years: number, yearlyPremium: number) {
  const periodsPerYear = frequency === "Monthly" ? 12 : frequency === "Quarterly" ? 4 : frequency === "Half-Yearly" ? 2 : 1;
  const monthsStep = 12 / periodsPerYear;
  const totalInstallments = periodsPerYear * years;
  const perInstallment = Math.round(yearlyPremium / periodsPerYear);
  const schedule: { n: number; date: Date; amount: number }[] = [];
  for (let i = 0; i < totalInstallments; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i * monthsStep);
    schedule.push({ n: i + 1, date: d, amount: perInstallment });
  }
  return { totalInstallments, perInstallment, schedule };
}

export default function ApplyPage() {
  return (
    <Suspense fallback={<div className="text-slate-400 text-sm p-6">Loading...</div>}>
      <ApplyInner />
    </Suspense>
  );
}

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

function ApplyInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const planKey = sp.get("plan") ?? "";
  const allPlans = usePlans();
  // Match by slug (preferred) or by id, fall back to first active plan
  const matched =
    allPlans.find((p) => p.slug === planKey) ||
    allPlans.find((p) => p.id === planKey) ||
    allPlans.filter((p) => p.active)[0];
  const plan = matched || FALLBACK_PLAN;
  const termYears = termYearsForCategory(plan.category);
  const yearlyPremium = plan.yearlyPremium ?? 10000;

  const [step, setStep] = useState<Step>(1);

  // 1. Personal
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);

  // 2. Professional
  const [occupation, setOccupation] = useState("");
  const [annualIncome, setAnnualIncome] = useState("");

  // 3. Medical
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [hasDisease, setHasDisease] = useState<"yes" | "no" | "">("");
  const [preExisting, setPreExisting] = useState("");
  const [smoker, setSmoker] = useState<"yes" | "no" | "">("");

  // 4. Nominee
  const [nomName, setNomName] = useState("");
  const [nomRel, setNomRel] = useState("");
  const [nomAge, setNomAge] = useState("");
  const [nomPhone, setNomPhone] = useState("");
  const [nomAddress, setNomAddress] = useState("");
  const [nomOtpSent, setNomOtpSent] = useState(false);
  const [nomOtp, setNomOtp] = useState("");
  const [nomVerified, setNomVerified] = useState(false);

  // 5. Documents
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [pendingType, setPendingType] = useState<DocType>("ID Proof");

  // 6. Payment Plan
  const [frequency, setFrequency] = useState<Frequency>("Yearly");
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const [submitting, setSubmitting] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files || !name) return;
    const added: UploadedDoc[] = [];
    for (const f of Array.from(files)) {
      const check = surnameCheck(f.name, name);
      added.push({
        name: f.name,
        size: f.size,
        dataUrl: await fileToDataUrl(f),
        uploadedAt: Date.now(),
        docType: pendingType,
        verified: check.ok,
        verificationNote: check.note,
      });
    }
    setDocs((d) => [...d, ...added]);
  }

  function removeDoc(i: number) {
    setDocs((d) => d.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setSubmitting(true);
    const app = await create({
      customer: { name, age: parseInt(age) || 0, email, phone, occupation },
      medical: {
        height,
        weight,
        smoker: smoker === "yes",
        preExisting: hasDisease === "yes" ? preExisting : "None",
      },
      plan: { name: plan.name, cover: plan.cover, premium: plan.premium },
      documents: docs,
      professional: { occupation, annualIncome },
      nominee: {
        name: nomName,
        relationship: nomRel,
        age: nomAge,
        phone: nomPhone,
        address: nomAddress || undefined,
      },
    });
    router.push(`/customer/applications/${app.id}`);
  }

  const canNext1 = name && age && email && phone && emailVerified && phoneVerified;
  const canNext2 = occupation && annualIncome;
  const canNext3 = height && weight && smoker !== "" && hasDisease !== "" && (hasDisease === "no" || preExisting);
  const canNext4 = nomName && nomRel && nomAge && nomPhone && nomVerified;
  const hasIdProof = docs.some((d) => d.docType === "ID Proof" && d.verified);
  const hasIncome = docs.some((d) => d.docType === "Income Proof" && d.verified);
  const anyRejected = docs.some((d) => !d.verified);
  const canNext5 = hasIdProof && hasIncome && !anyRejected;
  const canNext6 = !!startDate;

  const scheduleData = useMemo(() => {
    if (!startDate) return null;
    return computeSchedule(new Date(startDate), frequency, termYears, yearlyPremium);
  }, [startDate, frequency, termYears, yearlyPremium]);

  const steps = [
    { n: 1, label: "Personal", icon: User },
    { n: 2, label: "Work", icon: Briefcase },
    { n: 3, label: "Medical", icon: HeartPulse },
    { n: 4, label: "Nominee", icon: Users },
    { n: 5, label: "Docs", icon: FileText },
    { n: 6, label: "Payment", icon: CreditCard },
    { n: 7, label: "Review", icon: ClipboardCheck },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <Link href="/customer" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-5 h-5 text-[#C4956A]" />
          <h1 className="text-xl font-bold text-white">Apply: {plan.name}</h1>
        </div>
        <p className="text-xs text-slate-400">Cover {plan.cover} · Premium {plan.premium} · Term {termYears} yr</p>

        {/* Stepper */}
        <div className="flex items-center gap-1 mt-5">
          {steps.map((s, i) => {
            const Active = s.icon;
            const done = step > s.n;
            const current = step === s.n;
            return (
              <div key={s.n} className="flex items-center flex-1">
                <div className={`flex items-center gap-1.5 ${done || current ? "text-[#C4956A]" : "text-slate-600"}`}>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold border ${
                      current
                        ? "bg-[#C4956A] text-white border-[#C4956A]"
                        : done
                        ? "bg-[#C4956A]/20 text-[#C4956A] border-[#C4956A]/40"
                        : "bg-white/5 text-slate-500 border-white/10"
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Active className="w-3.5 h-3.5" />}
                  </div>
                  <span className="text-[10px] hidden sm:inline">{s.label}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-px mx-1 ${done ? "bg-[#C4956A]/40" : "bg-white/10"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 1 — PERSONAL + OTP */}
      {step === 1 && (
        <Card title="Personal Details" icon={User}>
          <Grid>
            <Field label="Full Name *" value={name} onChange={setName} />
            <Field label="Date of Birth" value={dob} onChange={setDob} type="date" />
            <Field label="Age *" value={age} onChange={setAge} type="number" />
          </Grid>

          <OtpField
            label="Email *"
            type="email"
            value={email}
            onChange={(v) => {
              setEmail(v);
              setEmailVerified(false);
              setEmailOtpSent(false);
            }}
            otp={emailOtp}
            onOtpChange={setEmailOtp}
            sent={emailOtpSent}
            verified={emailVerified}
            onSend={() => email && setEmailOtpSent(true)}
            onVerify={() => {
              if (emailOtp === DEMO_OTP) setEmailVerified(true);
            }}
            hint={`Demo OTP: ${DEMO_OTP}`}
          />

          <OtpField
            label="Phone *"
            value={phone}
            onChange={(v) => {
              setPhone(v);
              setPhoneVerified(false);
              setPhoneOtpSent(false);
            }}
            otp={phoneOtp}
            onOtpChange={setPhoneOtp}
            sent={phoneOtpSent}
            verified={phoneVerified}
            onSend={() => phone && setPhoneOtpSent(true)}
            onVerify={() => {
              if (phoneOtp === DEMO_OTP) setPhoneVerified(true);
            }}
            hint={`Demo OTP: ${DEMO_OTP}`}
          />

          <Nav onNext={() => setStep(2)} canNext={!!canNext1} />
        </Card>
      )}

      {/* STEP 2 — PROFESSIONAL */}
      {step === 2 && (
        <Card title="Professional Details" icon={Briefcase}>
          <p className="text-[11px] text-slate-500 mb-3">Used for risk assessment and affordability check.</p>
          <Grid>
            <Field label="Occupation *" value={occupation} onChange={setOccupation} />
            <Field label="Annual Income (₹) *" value={annualIncome} onChange={setAnnualIncome} type="number" placeholder="e.g. 1200000" />
          </Grid>
          <Nav onBack={() => setStep(1)} onNext={() => setStep(3)} canNext={!!canNext2} />
        </Card>
      )}

      {/* STEP 3 — MEDICAL */}
      {step === 3 && (
        <Card title="Medical Details" icon={HeartPulse}>
          <Grid>
            <Field label="Height (cm) *" value={height} onChange={setHeight} type="number" />
            <Field label="Weight (kg) *" value={weight} onChange={setWeight} type="number" />
          </Grid>
          <div className="mt-4">
            <label className="text-xs text-slate-400">Any existing disease? *</label>
            <div className="flex gap-2 mt-2">
              <YesNo value={hasDisease} onChange={setHasDisease} />
            </div>
            {hasDisease === "yes" && (
              <textarea
                value={preExisting}
                onChange={(e) => setPreExisting(e.target.value)}
                placeholder="Specify the conditions"
                className="mt-3 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
                rows={2}
              />
            )}
          </div>
          <div className="mt-4">
            <label className="text-xs text-slate-400">Smoker? *</label>
            <div className="flex gap-2 mt-2">
              <YesNo value={smoker} onChange={setSmoker} />
            </div>
          </div>
          <Nav onBack={() => setStep(2)} onNext={() => setStep(4)} canNext={!!canNext3} />
        </Card>
      )}

      {/* STEP 4 — NOMINEE + OTP */}
      {step === 4 && (
        <Card title="Nominee Details" icon={Users}>
          <p className="text-[11px] text-slate-500 mb-3">Person who receives benefits in case of a claim.</p>
          <Grid>
            <Field label="Nominee Name *" value={nomName} onChange={setNomName} />
            <div>
              <label className="text-xs text-slate-400">Relationship *</label>
              <select
                value={nomRel}
                onChange={(e) => setNomRel(e.target.value)}
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-[#C4956A]/40"
              >
                <option value="">Select...</option>
                <option>Father</option>
                <option>Mother</option>
                <option>Spouse</option>
                <option>Child</option>
                <option>Sibling</option>
                <option>Other</option>
              </select>
            </div>
            <Field label="Nominee Age *" value={nomAge} onChange={setNomAge} type="number" />
          </Grid>

          <OtpField
            label="Nominee Contact Number *"
            value={nomPhone}
            onChange={(v) => {
              setNomPhone(v);
              setNomVerified(false);
              setNomOtpSent(false);
            }}
            otp={nomOtp}
            onOtpChange={setNomOtp}
            sent={nomOtpSent}
            verified={nomVerified}
            onSend={() => nomPhone && setNomOtpSent(true)}
            onVerify={() => {
              if (nomOtp === DEMO_OTP) setNomVerified(true);
            }}
            hint={`Demo OTP: ${DEMO_OTP}`}
          />

          <div className="mt-3">
            <label className="text-xs text-slate-400">Address (optional)</label>
            <textarea
              value={nomAddress}
              onChange={(e) => setNomAddress(e.target.value)}
              className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-[#C4956A]/40"
              rows={2}
            />
          </div>
          <Nav onBack={() => setStep(3)} onNext={() => setStep(5)} canNext={!!canNext4} />
        </Card>
      )}

      {/* STEP 5 — DOCUMENTS (strict surname check) */}
      {step === 5 && (
        <Card title="Document Upload" icon={FileText}>
          <p className="text-[11px] text-slate-500 mb-3">
            Required: <strong className="text-white">ID Proof</strong> & <strong className="text-white">Income Proof</strong>. Medical is optional. Each document must contain your surname in the filename — otherwise it is rejected.
          </p>

          <div className="flex flex-wrap gap-2 mb-3">
            {(["ID Proof", "Income Proof", "Medical"] as DocType[]).map((t) => (
              <button
                key={t}
                onClick={() => setPendingType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  pendingType === t
                    ? "bg-[#C4956A]/10 text-[#C4956A] border-[#C4956A]/30"
                    : "text-slate-400 border-white/10 hover:bg-white/5"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <label className="block border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-[#C4956A]/40 transition-all">
            <Upload className="w-6 h-6 mx-auto text-slate-400" />
            <div className="text-sm text-white mt-2">Upload {pendingType}</div>
            <div className="text-[11px] text-slate-500">
              {pendingType === "ID Proof" && "Aadhaar / PAN / Passport"}
              {pendingType === "Income Proof" && "Salary slip / bank statement / ITR"}
              {pendingType === "Medical" && "Health checkup / medical reports"}
            </div>
            <div className="text-[10px] text-[#C4956A] mt-2">
              Surname detection: include &quot;{name ? name.split(/\s+/).slice(-1)[0] : "yoursurname"}&quot; in the filename (e.g. &quot;{name ? name.split(/\s+/).slice(-1)[0].toLowerCase() : "kumar"}_aadhaar.pdf&quot;)
            </div>
            <input type="file" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </label>

          {docs.length > 0 && (
            <div className="mt-4 space-y-2">
              {docs.map((d, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 rounded-lg p-3 border ${
                    d.verified ? "bg-emerald-500/5 border-emerald-500/20" : "bg-red-500/5 border-red-500/30"
                  }`}
                >
                  {d.verified ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white truncate">{d.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {d.docType} · {(d.size / 1024).toFixed(1)} KB
                    </div>
                    <div className={`text-[10px] mt-0.5 ${d.verified ? "text-emerald-400" : "text-red-400 font-semibold"}`}>
                      {d.verificationNote}
                    </div>
                  </div>
                  <button onClick={() => removeDoc(i)} className="text-slate-500 hover:text-red-400" title="Remove">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            <Check ok={hasIdProof} label="ID Proof uploaded & verified" />
            <Check ok={hasIncome} label="Income Proof uploaded & verified" />
            <Check ok={!anyRejected && docs.length > 0} label="No rejected documents" />
          </div>

          {anyRejected && (
            <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-red-300">
                One or more documents were rejected because your surname was not detected. Remove them and re-upload with the correct filename.
              </p>
            </div>
          )}

          <Nav onBack={() => setStep(4)} onNext={() => setStep(6)} canNext={canNext5} />
        </Card>
      )}

      {/* STEP 6 — PAYMENT PLAN */}
      {step === 6 && (
        <Card title="Payment Plan" icon={CreditCard}>
          <p className="text-[11px] text-slate-500 mb-3">
            Choose how you&apos;d like to pay your premium of <strong className="text-white">₹{yearlyPremium.toLocaleString("en-IN")}/yr</strong> over <strong className="text-white">{termYears} year(s)</strong>.
          </p>

          <div>
            <label className="text-xs text-slate-400">Payment frequency</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              {(["Monthly", "Quarterly", "Half-Yearly", "Yearly"] as Frequency[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFrequency(f)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                    frequency === f
                      ? "bg-[#C4956A]/15 text-[#C4956A] border-[#C4956A]/40"
                      : "text-slate-400 border-white/10 hover:bg-white/5"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label className="text-xs text-slate-400">First payment date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full sm:w-auto rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white focus:outline-none focus:border-[#C4956A]/40"
            />
            <p className="text-[10px] text-slate-500 mt-1">Subsequent installments fall on the same day of each {frequency === "Monthly" ? "month" : frequency === "Quarterly" ? "quarter" : frequency === "Half-Yearly" ? "half-year" : "year"}.</p>
          </div>

          {scheduleData && (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
              <Stat label="Total installments" value={String(scheduleData.totalInstallments)} />
              <Stat label="Per installment" value={`₹${scheduleData.perInstallment.toLocaleString("en-IN")}`} />
              <Stat label="Total outlay" value={`₹${(yearlyPremium * termYears).toLocaleString("en-IN")}`} />
            </div>
          )}

          {scheduleData && (
            <div className="mt-5">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <Calendar className="w-3.5 h-3.5 text-[#C4956A]" />
                <span>Upcoming schedule (first {Math.min(6, scheduleData.schedule.length)} of {scheduleData.totalInstallments})</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 divide-y divide-white/5">
                {scheduleData.schedule.slice(0, 6).map((s) => (
                  <div key={s.n} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="text-slate-500">#{s.n}</span>
                    <span className="text-white flex-1 text-center">
                      {s.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                    <span className="text-[#C4956A] font-semibold">
                      ₹{s.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
              {scheduleData.totalInstallments > 6 && (
                <p className="text-[10px] text-slate-600 mt-2 text-center">
                  + {scheduleData.totalInstallments - 6} more installments until {scheduleData.schedule[scheduleData.schedule.length - 1].date.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                </p>
              )}
            </div>
          )}

          <Nav onBack={() => setStep(5)} onNext={() => setStep(7)} canNext={canNext6} />
        </Card>
      )}

      {/* STEP 7 — REVIEW */}
      {step === 7 && (
        <Card title="Review & Submit" icon={ClipboardCheck}>
          <ReviewSection title="Personal">
            <Kv k="Name" v={name} />
            <Kv k="Age" v={age} />
            <Kv k="Email" v={`${email} ✓`} />
            <Kv k="Phone" v={`${phone} ✓`} />
          </ReviewSection>
          <ReviewSection title="Professional">
            <Kv k="Occupation" v={occupation} />
            <Kv k="Annual Income" v={`₹${annualIncome}`} />
          </ReviewSection>
          <ReviewSection title="Medical">
            <Kv k="Height" v={`${height} cm`} />
            <Kv k="Weight" v={`${weight} kg`} />
            <Kv k="Smoker" v={smoker === "yes" ? "Yes" : "No"} />
            <Kv k="Pre-existing" v={hasDisease === "yes" ? preExisting : "None"} />
          </ReviewSection>
          <ReviewSection title="Nominee">
            <Kv k="Name" v={nomName} />
            <Kv k="Relationship" v={nomRel} />
            <Kv k="Age" v={nomAge} />
            <Kv k="Phone" v={`${nomPhone} ✓`} />
            {nomAddress && <Kv k="Address" v={nomAddress} />}
          </ReviewSection>
          <ReviewSection title={`Documents (${docs.length})`}>
            {docs.map((d, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-white">{d.name}</span>
                <span className="text-slate-500">· {d.docType}</span>
                <span className="text-emerald-400">· surname verified</span>
              </div>
            ))}
          </ReviewSection>
          <ReviewSection title="Payment Plan">
            <Kv k="Frequency" v={frequency} />
            <Kv k="First payment" v={new Date(startDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} />
            {scheduleData && (
              <>
                <Kv k="Installments" v={String(scheduleData.totalInstallments)} />
                <Kv k="Per installment" v={`₹${scheduleData.perInstallment.toLocaleString("en-IN")}`} />
                <Kv k="Total outlay" v={`₹${(yearlyPremium * termYears).toLocaleString("en-IN")}`} />
              </>
            )}
          </ReviewSection>

          <div className="flex justify-between mt-5">
            <button onClick={() => setStep(6)} className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm">
              Back
            </button>
            <button
              disabled={submitting}
              onClick={submit}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-semibold disabled:opacity-40"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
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

function OtpField({
  label,
  type = "text",
  value,
  onChange,
  otp,
  onOtpChange,
  sent,
  verified,
  onSend,
  onVerify,
  hint,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  otp: string;
  onOtpChange: (v: string) => void;
  sent: boolean;
  verified: boolean;
  onSend: () => void;
  onVerify: () => void;
  hint?: string;
}) {
  return (
    <div className="mt-4 rounded-xl bg-white/5 border border-white/10 p-3">
      <label className="text-xs text-slate-400">{label}</label>
      <div className="flex gap-2 mt-1">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={verified}
          className="flex-1 rounded-lg bg-white/5 border border-white/10 p-2.5 text-sm text-white focus:outline-none focus:border-[#C4956A]/40 disabled:opacity-70"
        />
        {!verified && (
          <button
            onClick={onSend}
            disabled={!value}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#C4956A]/10 border border-[#C4956A]/30 text-[#C4956A] text-xs font-semibold disabled:opacity-40"
          >
            <Send className="w-3 h-3" /> {sent ? "Resend" : "Send OTP"}
          </button>
        )}
      </div>
      {sent && !verified && (
        <div className="flex gap-2 mt-2">
          <input
            value={otp}
            onChange={(e) => onOtpChange(e.target.value)}
            placeholder="Enter 4-digit OTP"
            className="flex-1 rounded-lg bg-white/5 border border-white/10 p-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
          />
          <button
            onClick={onVerify}
            className="px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold"
          >
            Verify
          </button>
        </div>
      )}
      {sent && !verified && hint && <p className="text-[10px] text-slate-500 mt-1">{hint}</p>}
      {sent && !verified && otp && otp !== "1234" && (
        <p className="text-[10px] text-red-400 mt-1">Incorrect OTP. Demo OTP is 1234.</p>
      )}
      {verified && (
        <div className="flex items-center gap-1.5 mt-2 text-[11px] text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
        </div>
      )}
    </div>
  );
}

function YesNo({
  value,
  onChange,
}: {
  value: "yes" | "no" | "";
  onChange: (v: "yes" | "no") => void;
}) {
  return (
    <>
      <button
        onClick={() => onChange("yes")}
        className={`px-5 py-2 rounded-lg text-xs font-medium border ${
          value === "yes"
            ? "bg-[#C4956A]/20 text-[#C4956A] border-[#C4956A]/40"
            : "text-slate-400 border-white/10 hover:bg-white/5"
        }`}
      >
        Yes
      </button>
      <button
        onClick={() => onChange("no")}
        className={`px-5 py-2 rounded-lg text-xs font-medium border ${
          value === "no"
            ? "bg-[#C4956A]/20 text-[#C4956A] border-[#C4956A]/40"
            : "text-slate-400 border-white/10 hover:bg-white/5"
        }`}
      >
        No
      </button>
    </>
  );
}

function Nav({
  onBack,
  onNext,
  canNext,
}: {
  onBack?: () => void;
  onNext: () => void;
  canNext: boolean;
}) {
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
      <span className="text-white font-medium">{v}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
      <div className="text-[9px] text-slate-500 uppercase tracking-wider">{label}</div>
      <div className="text-sm font-bold text-white mt-1">{value}</div>
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${ok ? "text-emerald-400" : "text-slate-500"}`}>
      {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border border-current" />}
      <span>{label}</span>
    </div>
  );
}
