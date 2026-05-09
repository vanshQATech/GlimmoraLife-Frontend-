"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Gauge,
  HeartPulse,
  Info,
  Mic,
  MicOff,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
  Thermometer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Volume2,
  X,
  XCircle,
} from "lucide-react";

type YesNo = "yes" | "no" | "";
type Severity = "mild" | "moderate" | "severe" | "";
type HealthFile = { name: string; size: number; type: string; dataUrl: string } | null;

type Disease = {
  id: string;
  name: string;
  custom: boolean;
  since: string;
  severity: Severity;
  document: HealthFile;
  aiSuggestion?: string;
};

type HealthInfoState = {
  heightCm: string;
  weightKg: string;

  hasPreExisting: YesNo;
  diseases: Disease[];

  hadCovid: YesNo;
  covidDate: string;
  covidSeverity: Severity;
  covidHospitalized: YesNo;
  covidReport: HealthFile;

  vaccinated: YesNo;
  vaccineDoses: string;
  vaccineName: string;
  vaccineNameCustom: string;
  lastDoseDate: string;
  vaccineCertificate: HealthFile;
};

const EMPTY: HealthInfoState = {
  heightCm: "",
  weightKg: "",
  hasPreExisting: "",
  diseases: [],
  hadCovid: "",
  covidDate: "",
  covidSeverity: "",
  covidHospitalized: "",
  covidReport: null,
  vaccinated: "",
  vaccineDoses: "",
  vaccineName: "",
  vaccineNameCustom: "",
  lastDoseDate: "",
  vaccineCertificate: null,
};

const STORAGE_KEY = "glimmora.customer.health.v1";

const DISEASE_OPTIONS = [
  "Diabetes",
  "Hypertension",
  "Asthma",
  "Thyroid disorder",
  "Heart disease",
  "Kidney disease",
  "Liver disease",
  "Cancer",
  "Stroke history",
  "Depression / Anxiety",
  "Arthritis",
  "High cholesterol",
  "Epilepsy",
];

const VACCINE_OPTIONS = ["Covishield", "Covaxin", "Sputnik V", "Pfizer", "Moderna", "Johnson & Johnson"];

const ACCEPTED_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
const MAX_MB = 8;

const DISEASE_KEYWORDS: { keyword: string; disease: string }[] = [
  { keyword: "diabet", disease: "Diabetes" },
  { keyword: "sugar", disease: "Diabetes" },
  { keyword: "hba1c", disease: "Diabetes" },
  { keyword: "hyperten", disease: "Hypertension" },
  { keyword: "blood pressure", disease: "Hypertension" },
  { keyword: "asthm", disease: "Asthma" },
  { keyword: "thyroid", disease: "Thyroid disorder" },
  { keyword: "cardi", disease: "Heart disease" },
  { keyword: "ecg", disease: "Heart disease" },
  { keyword: "renal", disease: "Kidney disease" },
  { keyword: "kidney", disease: "Kidney disease" },
  { keyword: "liver", disease: "Liver disease" },
  { keyword: "cancer", disease: "Cancer" },
  { keyword: "oncolog", disease: "Cancer" },
  { keyword: "cholest", disease: "High cholesterol" },
  { keyword: "lipid", disease: "High cholesterol" },
  { keyword: "arthrit", disease: "Arthritis" },
  { keyword: "depress", disease: "Depression / Anxiety" },
  { keyword: "anxiet", disease: "Depression / Anxiety" },
  { keyword: "epileps", disease: "Epilepsy" },
];

function detectDiseaseFromFilename(name: string): string | null {
  const lower = name.toLowerCase();
  for (const { keyword, disease } of DISEASE_KEYWORDS) {
    if (lower.includes(keyword)) return disease;
  }
  return null;
}

function calcBmi(h: number, w: number): number | null {
  if (!h || !w || h < 50 || w < 10) return null;
  const m = h / 100;
  return +(w / (m * m)).toFixed(1);
}

function bmiCategory(bmi: number) {
  if (bmi < 18.5) return { label: "Underweight", color: "text-sky-700" };
  if (bmi < 25) return { label: "Normal", color: "text-emerald-700" };
  if (bmi < 30) return { label: "Overweight", color: "text-amber-700" };
  return { label: "Obese", color: "text-red-700" };
}

function severityWeight(s: Severity): number {
  return s === "mild" ? 8 : s === "moderate" ? 14 : s === "severe" ? 22 : 0;
}

function calcHealthRisk(h: HealthInfoState): number {
  let score = 10;
  const height = parseFloat(h.heightCm);
  const weight = parseFloat(h.weightKg);
  const bmi = calcBmi(height, weight);
  if (bmi !== null) {
    if (bmi >= 30) score += 18;
    else if (bmi >= 25) score += 9;
    else if (bmi < 18.5) score += 6;
  }
  if (h.hasPreExisting === "yes") {
    const total = h.diseases.reduce((s, d) => s + severityWeight(d.severity), 0);
    score += Math.min(40, total);
  }
  if (h.hadCovid === "yes") {
    score += 4;
    if (h.covidSeverity === "severe") score += 10;
    else if (h.covidSeverity === "moderate") score += 5;
    if (h.covidHospitalized === "yes") score += 6;
  }
  if (h.vaccinated === "no") score += 8;
  else if (h.vaccinated === "yes") {
    const doses = parseInt(h.vaccineDoses || "0", 10);
    if (doses < 2) score += 2;
  }
  return Math.min(99, Math.max(0, Math.round(score)));
}

function riskBucket(score: number) {
  if (score < 30) return { label: "Low", text: "text-emerald-700", bar: "from-emerald-400 to-emerald-600" };
  if (score < 60) return { label: "Medium", text: "text-amber-700", bar: "from-amber-400 to-amber-600" };
  return { label: "High", text: "text-red-700", bar: "from-red-500 to-red-700" };
}

function premiumDelta(score: number): number {
  return +(((score - 10) / 89) * 55 - 5).toFixed(1);
}

function approvalChance(score: number): number {
  return Math.max(15, Math.min(98, Math.round(96 - ((score - 10) / 89) * 64)));
}

function prettyBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function readFile(file: File): Promise<HealthFile> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () =>
      resolve({ name: file.name, size: file.size, type: file.type, dataUrl: String(r.result ?? "") });
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function validateFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Only PDF, PNG, or JPG allowed";
  if (file.size > MAX_MB * 1024 * 1024) return `File too large (max ${MAX_MB} MB)`;
  return null;
}

function makeId() {
  return `d_${Math.random().toString(36).slice(2, 9)}`;
}

function parseVoice(transcript: string): { height?: number; weight?: number } {
  const result: { height?: number; weight?: number } = {};
  const s = transcript.toLowerCase();

  const hRe =
    s.match(/(?:height|tall|i am|i'm)[^\d]{0,25}(\d+(?:\.\d+)?)\s*(centimet\w*|cm|meters?|m(?=\s|$|\.|,)|feet|ft)/) ||
    s.match(/(\d+(?:\.\d+)?)\s*(centimet\w*|cm)\b/) ||
    s.match(/(\d+(?:\.\d+)?)\s*(feet|ft)\b/);
  if (hRe) {
    let v = parseFloat(hRe[1]);
    const u = hRe[2];
    if (u === "m" || u.startsWith("meter")) v *= 100;
    if (u.startsWith("feet") || u.startsWith("ft")) v *= 30.48;
    result.height = Math.round(v);
  }

  const wRe =
    s.match(/(?:weight|weigh)[^\d]{0,25}(\d+(?:\.\d+)?)\s*(kilogram\w*|kilo\w*|kgs?|pound\w*|lbs?)/) ||
    s.match(/(\d+(?:\.\d+)?)\s*(kgs?|kilogram\w*|kilo\w*)\b/) ||
    s.match(/(\d+(?:\.\d+)?)\s*(pound\w*|lbs?)\b/);
  if (wRe) {
    let v = parseFloat(wRe[1]);
    const u = wRe[2];
    if (u.startsWith("pound") || u.startsWith("lb")) v *= 0.453592;
    result.weight = +v.toFixed(1);
  }

  return result;
}

const inputCls =
  "w-full px-3 py-2.5 rounded-lg bg-slate-50 border-0 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50 focus:bg-white transition-all disabled:opacity-60";

function SubHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: typeof HeartPulse;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-3 pb-2 border-b border-slate-100">
      <div className="p-2 rounded-xl bg-gradient-to-br from-[#6366F1]/15 to-[#4338CA]/10">
        <Icon className="w-4 h-4 text-[#4338CA]" />
      </div>
      <div>
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-medium text-slate-600 uppercase tracking-wider">
        {label}
        {required && <span className="text-[#6366F1] ml-1">*</span>}
      </label>
      {children}
      {error ? (
        <div className="text-[11px] text-red-600 flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          {error}
        </div>
      ) : hint ? (
        <div className="text-[11px] text-slate-500 flex items-center gap-1">
          <Info className="w-3 h-3" />
          {hint}
        </div>
      ) : null}
    </div>
  );
}

function YesNoPill({
  value,
  onChange,
  disabled,
}: {
  value: YesNo;
  onChange: (v: YesNo) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-2">
      {(["yes", "no"] as const).map((v) => (
        <button
          key={v}
          type="button"
          disabled={disabled}
          onClick={() => onChange(value === v ? "" : v)}
          className={`flex-1 px-3 py-2 rounded-lg text-xs capitalize transition-all disabled:opacity-40 ${
            value === v
              ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white shadow-sm shadow-[#6366F1]/25"
              : "bg-white text-slate-800 hover:bg-slate-100 shadow-sm border-0"
          }`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

function SeverityPills({ value, onChange }: { value: Severity; onChange: (v: Severity) => void }) {
  return (
    <div className="flex gap-2">
      {(["mild", "moderate", "severe"] as const).map((v) => {
        const on = value === v;
        const toneOn =
          v === "mild"
            ? "from-emerald-400 to-emerald-600"
            : v === "moderate"
            ? "from-amber-400 to-amber-600"
            : "from-red-500 to-red-700";
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(on ? "" : v)}
            className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] capitalize transition-all ${
              on
                ? `bg-gradient-to-br ${toneOn} text-white shadow-sm`
                : "bg-white text-slate-700 hover:bg-slate-100 shadow-sm"
            }`}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}

function FilePicker({
  value,
  onPick,
  onError,
  onClear,
  accept = "application/pdf,image/png,image/jpeg,image/jpg",
}: {
  value: HealthFile;
  onPick: (f: HealthFile) => void;
  onError: (msg: string) => void;
  onClear: () => void;
  accept?: string;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 cursor-pointer transition-colors">
        <Upload className="w-3.5 h-3.5" />
        <span>{value ? "Replace" : "Upload"}</span>
        <input
          type="file"
          accept={accept}
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const err = validateFile(f);
            if (err) {
              onError(err);
              return;
            }
            const hf = await readFile(f);
            onPick(hf);
          }}
        />
      </label>
      {value && (
        <>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-xs text-slate-800 shadow-sm">
            <FileText className="w-3.5 h-3.5 text-[#6366F1]" />
            <a
              href={value.dataUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate max-w-[200px] hover:text-[#4338CA]"
            >
              {value.name}
            </a>
            <span className="text-slate-500">· {prettyBytes(value.size)}</span>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-red-50 text-xs text-red-600 hover:bg-red-100 transition-colors"
            aria-label="Remove file"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </>
      )}
    </div>
  );
}

export default function HealthInfoSection() {
  const [h, setH] = useState<HealthInfoState>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [fileError, setFileError] = useState("");
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const recognitionRef = useRef<unknown>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setH({ ...EMPTY, ...(JSON.parse(raw) as HealthInfoState) });
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(h));
    } catch {}
  }, [h, loaded]);

  useEffect(() => {
    if (!fileError) return;
    const t = setTimeout(() => setFileError(""), 4000);
    return () => clearTimeout(t);
  }, [fileError]);

  const set = <K extends keyof HealthInfoState>(k: K, v: HealthInfoState[K]) =>
    setH((prev) => ({ ...prev, [k]: v }));

  const bmi = useMemo(
    () => calcBmi(parseFloat(h.heightCm), parseFloat(h.weightKg)),
    [h.heightCm, h.weightKg]
  );
  const risk = useMemo(() => calcHealthRisk(h), [h]);
  const bucket = riskBucket(risk);
  const premDelta = premiumDelta(risk);
  const approval = approvalChance(risk);

  const heightError = (() => {
    if (!h.heightCm) return "";
    const v = parseFloat(h.heightCm);
    if (!isFinite(v)) return "Enter a valid number";
    if (v < 50 || v > 250) return "Height must be 50–250 cm";
    return "";
  })();
  const weightError = (() => {
    if (!h.weightKg) return "";
    const v = parseFloat(h.weightKg);
    if (!isFinite(v)) return "Enter a valid number";
    if (v < 20 || v > 300) return "Weight must be 20–300 kg";
    return "";
  })();

  const addDisease = () => {
    setH((p) => ({
      ...p,
      diseases: [
        ...p.diseases,
        { id: makeId(), name: "", custom: false, since: "", severity: "", document: null },
      ],
    }));
  };
  const updateDisease = (id: string, patch: Partial<Disease>) => {
    setH((p) => ({
      ...p,
      diseases: p.diseases.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };
  const removeDisease = (id: string) => {
    setH((p) => ({ ...p, diseases: p.diseases.filter((d) => d.id !== id) }));
  };

  type SR = {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
  };

  const startVoice = () => {
    if (voiceOn) return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SR;
      webkitSpeechRecognition?: new () => SR;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceMsg("Voice input not supported in this browser");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? "";
      const parsed = parseVoice(transcript);
      let msg = `Heard: "${transcript}"`;
      if (parsed.height) {
        set("heightCm", String(parsed.height));
        msg += ` → height ${parsed.height} cm`;
      }
      if (parsed.weight) {
        set("weightKg", String(parsed.weight));
        msg += ` → weight ${parsed.weight} kg`;
      }
      if (!parsed.height && !parsed.weight) msg += ' — say e.g. "my weight is 70 kg"';
      setVoiceMsg(msg);
    };
    rec.onerror = () => setVoiceMsg("Voice input failed");
    rec.onend = () => {
      setVoiceOn(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    setVoiceOn(true);
    setVoiceMsg("Listening…");
    try {
      rec.start();
    } catch {}
  };
  const stopVoice = () => {
    const r = recognitionRef.current as SR | null;
    if (r)
      try {
        r.stop();
      } catch {}
    setVoiceOn(false);
  };

  const timeline = useMemo(() => {
    type Ev = { date: string; kind: "pill" | "covid" | "vax"; title: string; note?: string };
    const evs: Ev[] = [];
    h.diseases.forEach((d) => {
      if (d.since && d.name) {
        evs.push({
          date: d.since,
          kind: "pill",
          title: d.name,
          note: d.severity ? `Severity: ${d.severity}` : undefined,
        });
      }
    });
    if (h.hadCovid === "yes" && h.covidDate) {
      evs.push({
        date: h.covidDate,
        kind: "covid",
        title: "COVID-19 infection",
        note: [h.covidSeverity, h.covidHospitalized === "yes" ? "hospitalized" : ""]
          .filter(Boolean)
          .join(" · "),
      });
    }
    if (h.vaccinated === "yes" && h.lastDoseDate) {
      const vn = h.vaccineName === "Other" ? h.vaccineNameCustom : h.vaccineName;
      evs.push({
        date: h.lastDoseDate,
        kind: "vax",
        title: `${vn || "Vaccination"} — last dose`,
        note: h.vaccineDoses ? `${h.vaccineDoses} dose(s)` : undefined,
      });
    }
    return evs.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [h]);

  const assistantTip = (() => {
    if (!h.heightCm || !h.weightKg)
      return "Start with your height and weight — BMI unlocks a faster risk estimate.";
    if (h.hasPreExisting === "" || h.hadCovid === "" || h.vaccinated === "")
      return "A few more answers and I can give you a premium indication.";
    if (
      h.hasPreExisting === "yes" &&
      h.diseases.some((d) => !d.name || !d.since || !d.severity)
    )
      return "Fill in every condition's name, date, and severity so underwriters don't follow up later.";
    if (bmi !== null && (bmi >= 30 || bmi < 18.5))
      return "Your BMI is outside the typical range — a short lifestyle note during application can help.";
    if (risk >= 60)
      return "Consider uploading recent medical reports — they often lower the final risk score materially.";
    return "Your profile looks solid. Uploading supporting documents can further speed up approval.";
  })();

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  if (!loaded) return null;

  return (
    <div className="rounded-2xl p-5 bg-gradient-to-b from-white to-slate-50 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-[#6366F1]/15 to-[#4338CA]/10">
            <HeartPulse className="w-3.5 h-3.5 text-[#4338CA]" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">6. Health Information</h3>
        </div>
        <span className="text-[10px] text-slate-500 uppercase tracking-wider">
          Auto-saved · drives risk & premium
        </span>
      </div>

      <SubHeader icon={Ruler} title="Basic Health Details" subtitle="Used for BMI and risk calculation" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Height (cm)" required error={heightError}>
          <div className="relative">
            <Ruler className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              className={`${inputCls} pl-9`}
              inputMode="decimal"
              value={h.heightCm}
              onChange={(e) => set("heightCm", e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="170"
            />
          </div>
        </Field>
        <Field label="Weight (kg)" required error={weightError}>
          <div className="relative">
            <Scale className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              className={`${inputCls} pl-9`}
              inputMode="decimal"
              value={h.weightKg}
              onChange={(e) => set("weightKg", e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="68"
            />
          </div>
        </Field>
        <Field
          label="BMI (auto)"
          hint={bmi !== null ? bmiCategory(bmi).label : "Enter height & weight"}
        >
          <div
            className={`w-full px-3 py-2.5 rounded-lg bg-white text-sm font-semibold shadow-sm ${
              bmi !== null ? bmiCategory(bmi).color : "text-slate-400"
            }`}
          >
            {bmi !== null ? bmi : "—"}
          </div>
        </Field>
      </div>
      <div className="flex items-center flex-wrap gap-2 mt-3 mb-6">
        <button
          type="button"
          onClick={voiceOn ? stopVoice : startVoice}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
            voiceOn
              ? "bg-red-50 text-red-600 hover:bg-red-100"
              : "bg-[#6366F1]/10 text-[#4338CA] hover:bg-[#6366F1]/20"
          }`}
        >
          {voiceOn ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          {voiceOn ? "Stop listening" : "Voice input"}
        </button>
        <span className="text-[11px] text-slate-500 flex items-center gap-1">
          <Volume2 className="w-3 h-3" />
          Try: &quot;my height is 175 cm&quot; or &quot;my weight is 70 kg&quot;
        </span>
        {voiceMsg && (
          <span className="text-[11px] text-[#4338CA] bg-[#6366F1]/10 px-2 py-1 rounded">
            {voiceMsg}
          </span>
        )}
      </div>

      <SubHeader
        icon={Stethoscope}
        title="Medical History"
        subtitle="Pre-existing conditions help underwriting decide faster"
      />
      <div className="space-y-3 mb-6">
        <Field label="Do you have any pre-existing disease?" required>
          <YesNoPill
            value={h.hasPreExisting}
            onChange={(v) => {
              set("hasPreExisting", v);
              if (v === "no") set("diseases", []);
              else if (v === "yes" && h.diseases.length === 0) addDisease();
            }}
          />
        </Field>
        {h.hasPreExisting === "yes" && (
          <div className="space-y-3">
            {h.diseases.map((d, idx) => (
              <div key={d.id} className="rounded-xl bg-white/70 ring-1 ring-slate-100 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[11px] text-slate-500 uppercase tracking-wider">
                    Condition {idx + 1}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDisease(d.id)}
                    className="flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Field label="Disease name" required>
                    <select
                      className={inputCls}
                      value={d.custom ? "__other" : d.name}
                      onChange={(e) => {
                        if (e.target.value === "__other")
                          updateDisease(d.id, { custom: true, name: "" });
                        else updateDisease(d.id, { custom: false, name: e.target.value });
                      }}
                    >
                      <option value="">Select…</option>
                      {DISEASE_OPTIONS.map((o) => (
                        <option key={o} value={o} className="bg-white text-slate-900">
                          {o}
                        </option>
                      ))}
                      <option value="__other">Other (type below)</option>
                    </select>
                    {d.custom && (
                      <input
                        className={`${inputCls} mt-2`}
                        value={d.name}
                        onChange={(e) => updateDisease(d.id, { name: e.target.value })}
                        placeholder="Type disease name"
                      />
                    )}
                    {d.aiSuggestion && d.aiSuggestion !== d.name && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDisease(d.id, {
                            custom: false,
                            name: d.aiSuggestion!,
                            aiSuggestion: undefined,
                          })
                        }
                        className="mt-2 flex items-center gap-1 text-[11px] text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20 px-2 py-1 rounded"
                      >
                        <Sparkles className="w-3 h-3" />
                        AI suggests: {d.aiSuggestion} (tap to apply)
                      </button>
                    )}
                  </Field>
                  <Field label="Since when" required>
                    <input
                      type="date"
                      className={inputCls}
                      value={d.since}
                      max={today}
                      onChange={(e) => updateDisease(d.id, { since: e.target.value })}
                    />
                  </Field>
                  <Field label="Severity" required>
                    <SeverityPills
                      value={d.severity}
                      onChange={(v) => updateDisease(d.id, { severity: v })}
                    />
                  </Field>
                  <div className="md:col-span-3">
                    <Field
                      label="Supporting document"
                      hint="PDF, PNG or JPG — up to 8 MB. AI will auto-detect disease from the filename."
                    >
                      <FilePicker
                        value={d.document}
                        onPick={(f) => {
                          const suggestion = f ? detectDiseaseFromFilename(f.name) : null;
                          updateDisease(d.id, {
                            document: f,
                            aiSuggestion: suggestion || undefined,
                          });
                        }}
                        onError={setFileError}
                        onClear={() =>
                          updateDisease(d.id, { document: null, aiSuggestion: undefined })
                        }
                      />
                    </Field>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addDisease}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#6366F1]/10 text-xs font-medium text-[#4338CA] hover:bg-[#6366F1]/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add another condition
            </button>
          </div>
        )}
      </div>

      <SubHeader icon={Thermometer} title="COVID History" />
      <div className="space-y-3 mb-6">
        <Field label="Have you ever had COVID-19?" required>
          <YesNoPill
            value={h.hadCovid}
            onChange={(v) => {
              set("hadCovid", v);
              if (v === "no") {
                set("covidDate", "");
                set("covidSeverity", "");
                set("covidHospitalized", "");
                set("covidReport", null);
              }
            }}
          />
        </Field>
        {h.hadCovid === "yes" && (
          <div className="rounded-xl bg-white/70 ring-1 ring-slate-100 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Date of infection" required>
              <input
                type="date"
                className={inputCls}
                value={h.covidDate}
                max={today}
                onChange={(e) => set("covidDate", e.target.value)}
              />
            </Field>
            <Field label="Severity" required>
              <SeverityPills value={h.covidSeverity} onChange={(v) => set("covidSeverity", v)} />
            </Field>
            <Field label="Hospitalized?" required>
              <YesNoPill value={h.covidHospitalized} onChange={(v) => set("covidHospitalized", v)} />
            </Field>
            <div className="md:col-span-3">
              <Field label="Reports" hint="PDF, PNG or JPG — up to 8 MB">
                <FilePicker
                  value={h.covidReport}
                  onPick={(f) => set("covidReport", f)}
                  onError={setFileError}
                  onClear={() => set("covidReport", null)}
                />
              </Field>
            </div>
          </div>
        )}
      </div>

      <SubHeader icon={Syringe} title="Vaccination Status" />
      <div className="space-y-3 mb-6">
        <Field label="COVID vaccination done?" required>
          <YesNoPill
            value={h.vaccinated}
            onChange={(v) => {
              set("vaccinated", v);
              if (v === "no") {
                set("vaccineDoses", "");
                set("vaccineName", "");
                set("vaccineNameCustom", "");
                set("lastDoseDate", "");
                set("vaccineCertificate", null);
              }
            }}
          />
        </Field>
        {h.vaccinated === "yes" && (
          <div className="rounded-xl bg-white/70 ring-1 ring-slate-100 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Number of doses" required>
              <input
                className={inputCls}
                inputMode="numeric"
                value={h.vaccineDoses}
                onChange={(e) =>
                  set("vaccineDoses", e.target.value.replace(/\D/g, "").slice(0, 2))
                }
                placeholder="2"
              />
            </Field>
            <Field label="Vaccine name" required>
              <select
                className={inputCls}
                value={h.vaccineName}
                onChange={(e) => set("vaccineName", e.target.value)}
              >
                <option value="">Select…</option>
                {VACCINE_OPTIONS.map((v) => (
                  <option key={v} value={v} className="bg-white text-slate-900">
                    {v}
                  </option>
                ))}
                <option value="Other">Other (type below)</option>
              </select>
              {h.vaccineName === "Other" && (
                <input
                  className={`${inputCls} mt-2`}
                  value={h.vaccineNameCustom}
                  onChange={(e) => set("vaccineNameCustom", e.target.value)}
                  placeholder="Vaccine name"
                />
              )}
            </Field>
            <Field label="Last dose date" required>
              <input
                type="date"
                className={inputCls}
                value={h.lastDoseDate}
                max={today}
                onChange={(e) => set("lastDoseDate", e.target.value)}
              />
            </Field>
            <div className="md:col-span-3">
              <Field label="Vaccination certificate" hint="PDF, PNG or JPG — up to 8 MB">
                <FilePicker
                  value={h.vaccineCertificate}
                  onPick={(f) => set("vaccineCertificate", f)}
                  onError={setFileError}
                  onClear={() => set("vaccineCertificate", null)}
                />
              </Field>
            </div>
          </div>
        )}
      </div>

      {fileError && (
        <div className="mb-4 flex items-center gap-2 text-[11px] text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5" /> {fileError}
        </div>
      )}

      <SubHeader icon={Sparkles} title="AI Health Insights" subtitle="Live — updates as you fill the form" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-gradient-to-br from-slate-50 to-white p-4 ring-1 ring-slate-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[#4338CA]" />
              <span className="text-[12px] font-medium text-slate-700">Risk score</span>
            </div>
            <span className={`text-[11px] font-semibold ${bucket.text}`}>{bucket.label}</span>
          </div>
          <div className="relative h-3 rounded-full bg-slate-200 overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${bucket.bar} transition-all`}
              style={{ width: `${risk}%` }}
            />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-[11px] text-slate-500">0</span>
            <span className="text-xl font-bold text-slate-900">{risk}</span>
            <span className="text-[11px] text-slate-500">99</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-2 flex items-start gap-1">
            <Sparkles className="w-3 h-3 mt-0.5 text-[#6366F1] shrink-0" />
            <span>
              Based on your health, your risk is
              <span className={`font-semibold ${bucket.text} mx-1`}>{bucket.label}</span>.
              {" "}
              {risk < 30
                ? "Most products will onboard you smoothly."
                : risk < 60
                ? "Most plans still fit — premiums may see a small bump."
                : "Specialist plans may suit you better; an agent can walk you through."}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-slate-50 to-white p-4 ring-1 ring-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {premDelta >= 0 ? (
                <TrendingUp className="w-4 h-4 text-amber-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-emerald-600" />
              )}
              <span className="text-[12px] font-medium text-slate-700">Premium estimate</span>
            </div>
            <span
              className={`text-sm font-bold ${
                premDelta >= 0 ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              {premDelta >= 0 ? "+" : ""}
              {premDelta}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#4338CA]" />
              <span className="text-[12px] font-medium text-slate-700">Approval chance</span>
            </div>
            <span className="text-sm font-bold text-slate-900">{approval}%</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#818CF8] to-[#4338CA]"
              style={{ width: `${approval}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-600 flex items-start gap-1">
            <Info className="w-3 h-3 mt-0.5 shrink-0" />
            Indicative only — final premium and approval depend on full underwriting.
          </p>
        </div>
      </div>

      {timeline.length > 0 && (
        <div className="mt-5 rounded-xl bg-white/70 ring-1 ring-slate-100 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-[#4338CA]" />
            <span className="text-[12px] font-medium text-slate-800">Health Timeline</span>
          </div>
          <ul className="space-y-2">
            {timeline.map((ev, i) => (
              <li key={`${ev.kind}-${ev.date}-${i}`} className="flex items-start gap-3 text-xs">
                <div className="shrink-0 w-8 text-slate-500 mt-0.5">
                  <Clock className="w-3 h-3 inline" />
                </div>
                <div className="shrink-0 w-24 text-[11px] text-slate-500 mt-0.5">
                  {new Date(ev.date).toLocaleDateString()}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-slate-900">{ev.title}</div>
                  {ev.note && <div className="text-[11px] text-slate-500">{ev.note}</div>}
                </div>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex items-start gap-3 p-3 rounded-xl bg-gradient-to-br from-[#6366F1]/10 to-[#4338CA]/5 ring-1 ring-[#6366F1]/20">
        <div className="p-1.5 rounded-lg bg-white/60">
          <Sparkles className="w-3.5 h-3.5 text-[#4338CA]" />
        </div>
        <div className="flex-1 text-[12px] text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">AI Assistant:</span> {assistantTip}
        </div>
      </div>
    </div>
  );
}
