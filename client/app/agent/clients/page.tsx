"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Users,
  Mail,
  Phone as PhoneIcon,
  UserPlus,
  X,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Sparkles,
  ShieldCheck,
  Send,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
  StatusPill,
  PrimaryButton,
} from "../../components/CustomerUI";
import { useApplications, STAGE_LABEL } from "@/app/lib/applicationsStore";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^(\+91[\s-]?)?[6-9][0-9]{9}$/;
const AADHAAR_RE = /^\d{12}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

type NewCustomer = {
  name: string;
  email: string;
  phone: string;
  address: string;
  aadhaar: string;
  pan: string;
  kycFileName: string | null;
};

const EMPTY_CUSTOMER: NewCustomer = {
  name: "",
  email: "",
  phone: "",
  address: "",
  aadhaar: "",
  pan: "",
  kycFileName: null,
};

// OCR stub: look at the filename for patterns we can prefill
function ocrFromFilename(name: string): Partial<NewCustomer> {
  const out: Partial<NewCustomer> = {};
  const digitsRun = name.match(/\d{12}/);
  if (digitsRun) out.aadhaar = digitsRun[0];
  const panMatch = name.toUpperCase().match(/[A-Z]{5}\d{4}[A-Z]/);
  if (panMatch) out.pan = panMatch[0];
  // Strip extension + separators, title-case the remainder as a name hint
  const base = name.replace(/\.[^.]+$/, "").replace(/[_\-]+/g, " ");
  const words = base.split(/\s+/).filter((w) => /^[a-zA-Z]{2,}$/.test(w));
  if (words.length >= 2) {
    out.name = words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }
  return out;
}

export default function AgentClientsPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [nc, setNc] = useState<NewCustomer>(EMPTY_CUSTOMER);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpDemo, setOtpDemo] = useState<string | null>(null);
  const [otpError, setOtpError] = useState("");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [ocrMsg, setOcrMsg] = useState<string | null>(null);

  const setField = <K extends keyof NewCustomer>(k: K, v: NewCustomer[K]) =>
    setNc((p) => ({ ...p, [k]: v }));

  // Group applications by customer (email is the key — same customer can have multiple proposals)
  const clients = useMemo(() => {
    const map = new Map<string, { key: string; name: string; email: string; phone: string; occupation: string; proposals: typeof apps }>();
    for (const a of apps) {
      const key = (a.customer?.email || a.customer?.name || a.id).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: a.customer?.name ?? "—",
          email: a.customer?.email ?? "",
          phone: a.customer?.phone ?? "",
          occupation: a.customer?.occupation ?? "",
          proposals: [],
        });
      }
      map.get(key)!.proposals.push(a);
    }
    let list = Array.from(map.values());
    if (q) {
      const s = q.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(s) ||
          c.email.toLowerCase().includes(s) ||
          c.phone.toLowerCase().includes(s) ||
          c.occupation.toLowerCase().includes(s)
      );
    }
    return list.sort((a, b) => b.proposals.length - a.proposals.length);
  }, [apps, q]);

  const activeProposals = apps.filter((a) => a.stage && !["approved", "rejected"].includes(a.stage)).length;
  const missingCount = apps.reduce((acc, a) => acc + ((a.missingDocs ?? []).filter((m) => !m.resolvedAt).length), 0);

  // Duplicate detection — scan existing customers for email/phone/name matches
  const duplicates = useMemo(() => {
    const dups: { type: "email" | "phone" | "name"; match: string }[] = [];
    const emailNorm = nc.email.trim().toLowerCase();
    const phoneNorm = nc.phone.replace(/\D/g, "").slice(-10);
    const nameNorm = nc.name.trim().toLowerCase();
    for (const c of clients) {
      if (emailNorm && c.email.trim().toLowerCase() === emailNorm) {
        dups.push({ type: "email", match: c.name });
      } else if (phoneNorm && c.phone.replace(/\D/g, "").slice(-10) === phoneNorm) {
        dups.push({ type: "phone", match: c.name });
      } else if (nameNorm && nameNorm.length >= 4 && c.name.trim().toLowerCase() === nameNorm) {
        dups.push({ type: "name", match: c.name });
      }
    }
    return dups;
  }, [clients, nc.email, nc.phone, nc.name]);

  const sendOtp = () => {
    setOtpError("");
    if (!MOBILE_RE.test(nc.phone.trim())) {
      setOtpError("Enter a valid mobile number first");
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpDemo(code);
    setOtpSent(true);
  };
  const verifyOtp = () => {
    if (otpCode === otpDemo) {
      setPhoneVerified(true);
      setOtpSent(false);
      setOtpCode("");
      setOtpDemo(null);
      setOtpError("");
    } else {
      setOtpError("Incorrect code");
    }
  };

  const resetForm = () => {
    setNc(EMPTY_CUSTOMER);
    setPhoneVerified(false);
    setOtpSent(false);
    setOtpCode("");
    setOtpDemo(null);
    setOtpError("");
    setOcrMsg(null);
  };

  const onKycFile = (file: File | undefined) => {
    if (!file) return;
    setField("kycFileName", file.name);
    const parsed = ocrFromFilename(file.name);
    setNc((p) => ({ ...p, kycFileName: file.name, ...parsed }));
    const picked = Object.keys(parsed);
    setOcrMsg(
      picked.length > 0
        ? `OCR autofilled: ${picked.join(", ")}. Please verify before saving.`
        : "No recognizable fields in filename — fill the form manually."
    );
  };

  const saveOk =
    nc.name.trim().length >= 2 &&
    EMAIL_RE.test(nc.email.trim()) &&
    MOBILE_RE.test(nc.phone.trim()) &&
    phoneVerified &&
    (!nc.aadhaar || AADHAAR_RE.test(nc.aadhaar)) &&
    (!nc.pan || PAN_RE.test(nc.pan.toUpperCase()));

  const save = () => {
    if (!saveOk) return;
    // In-memory add — persists until the agent creates a proposal via /new. We store a lightweight
    // marker in localStorage so agent workflows elsewhere can see pending onboarded customers.
    try {
      const key = "glimmora.agent.customers.v1";
      const raw = localStorage.getItem(key);
      const list = raw ? (JSON.parse(raw) as NewCustomer[]) : [];
      list.unshift({ ...nc, pan: nc.pan.toUpperCase() });
      localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
    } catch {}
    setSaveMsg(`✓ ${nc.name} onboarded. Start a proposal to create a case.`);
    resetForm();
    setShowAdd(false);
    setTimeout(() => setSaveMsg(null), 3500);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Client Portfolio"
        subtitle={`${clients.length} customers · ${activeProposals} active proposals · ${missingCount} doc requests open`}
        action={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] shadow-sm shadow-[#6366F1]/25"
          >
            <UserPlus className="w-4 h-4" /> Add customer
          </button>
        }
      />

      {saveMsg && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {saveMsg}
        </div>
      )}

      <div className={`${cardCls} p-4`}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, phone or occupation…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
          />
        </div>
      </div>

      {clients.length === 0 ? (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-[#E8ECFB] flex items-center justify-center mx-auto mb-4">
            <Users className="w-7 h-7 text-[#4A5FC1]" />
          </div>
          <div className="text-base font-semibold text-slate-900">No customers yet</div>
          <p className="text-sm text-slate-500 mt-1">Create a new proposal to onboard your first customer.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clients.map((c) => {
            const latest = c.proposals.sort((a, b) => b.updatedAt - a.updatedAt)[0];
            const open = c.proposals.reduce((acc, a) => acc + ((a.missingDocs ?? []).filter((m) => !m.resolvedAt).length), 0);
            return (
              <div key={c.key} className={`${cardCls} p-5`}>
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] flex items-center justify-center text-xs font-bold text-white shadow-sm shadow-[#6366F1]/20">
                    {(c.name || "C").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{c.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{c.occupation || "—"}</div>
                  </div>
                  {open > 0 && <StatusPill tone="err">{open} missing</StatusPill>}
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <a href={`mailto:${c.email}`} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs text-slate-700 hover:bg-slate-100 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0 text-slate-500" /> <span className="truncate">{c.email || "—"}</span>
                  </a>
                  <a href={`tel:${c.phone}`} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs text-slate-700 hover:bg-slate-100 truncate">
                    <PhoneIcon className="w-3.5 h-3.5 shrink-0 text-slate-500" /> <span className="truncate">{c.phone || "—"}</span>
                  </a>
                </div>

                <div className="rounded-2xl bg-slate-50 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2 px-1">
                    Proposals ({c.proposals.length})
                  </div>
                  <div className="space-y-1.5">
                    {c.proposals.slice(0, 3).map((a) => (
                      <Link key={a.id} href={`/agent/proposals/${a.id}`} className="flex items-center gap-2 px-2 py-2 rounded-xl bg-white hover:bg-slate-50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">{a.plan?.name ?? "—"}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{a.id}</div>
                        </div>
                        <StatusPill tone={a.stage === "approved" ? "ok" : "info"}>
                          {a.stage ? STAGE_LABEL[a.stage] : a.status}
                        </StatusPill>
                      </Link>
                    ))}
                    {c.proposals.length > 3 && (
                      <Link href={`/agent/proposals?q=${encodeURIComponent(c.name)}`} className="text-[11px] text-[#4338CA] font-medium px-2">
                        + {c.proposals.length - 3} more →
                      </Link>
                    )}
                  </div>
                </div>

                {latest && (
                  <div className="mt-3 text-[11px] text-slate-500">
                    Last activity: {new Date(latest.updatedAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-slate-100 sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Add new customer</h2>
                  <p className="text-[11px] text-slate-500">
                    Verify phone via OTP. Upload a KYC doc for OCR autofill. Duplicates are flagged.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAdd(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {duplicates.length > 0 && (
                <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-200 p-3 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-[12px] text-amber-800">
                    <span className="font-semibold">Possible duplicate{duplicates.length > 1 ? "s" : ""}:</span>{" "}
                    {duplicates
                      .map((d) => `${d.match} (matched ${d.type})`)
                      .join(", ")}
                    . Check the portfolio before adding again.
                  </div>
                </div>
              )}

              <div>
                <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#6366F1]/10 text-xs font-medium text-[#4338CA] hover:bg-[#6366F1]/20 cursor-pointer w-fit">
                  <Upload className="w-3.5 h-3.5" />
                  {nc.kycFileName ? "Replace KYC file" : "Upload Aadhaar / PAN for OCR autofill"}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      onKycFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                {nc.kycFileName && (
                  <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {nc.kycFileName}
                  </div>
                )}
                {ocrMsg && (
                  <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#4338CA] bg-[#F6EBDC]/50 px-2.5 py-1.5 rounded-lg">
                    <Sparkles className="w-3 h-3 mt-0.5 shrink-0" /> {ocrMsg}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ModalField label="Full name *">
                  <input
                    className={modalInputCls}
                    value={nc.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="As per ID"
                  />
                </ModalField>
                <ModalField label="Email *">
                  <input
                    type="email"
                    className={modalInputCls}
                    value={nc.email}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="customer@example.com"
                  />
                </ModalField>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Mobile *
                    </label>
                    {phoneVerified ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-700 font-semibold">Unverified</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      className={modalInputCls}
                      disabled={phoneVerified}
                      value={nc.phone}
                      onChange={(e) => {
                        setField("phone", e.target.value);
                        if (phoneVerified) setPhoneVerified(false);
                        if (otpSent) {
                          setOtpSent(false);
                          setOtpCode("");
                          setOtpDemo(null);
                        }
                      }}
                      placeholder="+91 98765 43210"
                    />
                    {!phoneVerified && !otpSent && (
                      <button
                        type="button"
                        onClick={sendOtp}
                        className="px-3 py-2 rounded-xl bg-[#6366F1]/15 text-[#4338CA] text-xs font-semibold whitespace-nowrap"
                      >
                        Send OTP
                      </button>
                    )}
                  </div>
                  {otpSent && !phoneVerified && (
                    <div className="mt-2 p-2.5 rounded-xl bg-slate-50 space-y-2">
                      <div className="text-[10px] text-[#4338CA] uppercase tracking-wider font-semibold">
                        Demo OTP: {otpDemo} (SMS not wired — enter this code)
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          placeholder="6-digit code"
                          maxLength={6}
                          className={modalInputCls}
                        />
                        <button
                          type="button"
                          onClick={verifyOtp}
                          className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-700 text-xs font-semibold"
                        >
                          Verify
                        </button>
                      </div>
                      {otpError && <div className="text-[10px] text-red-600">{otpError}</div>}
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <ModalField label="Address">
                    <input
                      className={modalInputCls}
                      value={nc.address}
                      onChange={(e) => setField("address", e.target.value)}
                      placeholder="House / Street, City, PIN"
                    />
                  </ModalField>
                </div>
                <ModalField label="Aadhaar (optional)">
                  <input
                    className={modalInputCls}
                    value={nc.aadhaar}
                    onChange={(e) => setField("aadhaar", e.target.value.replace(/\D/g, "").slice(0, 12))}
                    placeholder="12-digit Aadhaar"
                  />
                </ModalField>
                <ModalField label="PAN (optional)">
                  <input
                    className={`${modalInputCls} uppercase`}
                    value={nc.pan}
                    onChange={(e) => setField("pan", e.target.value.toUpperCase().slice(0, 10))}
                    placeholder="ABCDE1234F"
                  />
                </ModalField>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-600">
                  KYC data is stored locally for this demo. In production this submits to the core
                  policy system and runs an Aadhaar/PAN validity check before creating the customer
                  record.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-5 border-t border-slate-100 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAdd(false);
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!saveOk}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] shadow-sm shadow-[#6366F1]/25 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Save customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const modalInputCls =
  "w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30 disabled:opacity-60";

function ModalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}
