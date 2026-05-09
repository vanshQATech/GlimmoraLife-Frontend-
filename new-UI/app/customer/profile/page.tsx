"use client";

import { useEffect, useMemo, useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Users,
  Briefcase,
  HeartPulse,
  Bell,
  KeyRound,
  Save,
  Check,
  CheckCircle2,
  XCircle,
  Info,
  Lock,
  Eye,
  EyeOff,
  Camera,
  Upload,
  X,
  RotateCcw,
  GraduationCap,
  FileText,
  Trash2,
} from "lucide-react";
import HealthInfoSection from "@/app/components/HealthInfoSection";

type Gender = "Male" | "Female" | "Other" | "Prefer not to say";
type Occupation = "Salaried" | "Self-employed" | "Business" | "Student" | "Retired" | "Other";
type Nominee = "Spouse" | "Parent" | "Child" | "Sibling" | "Other";
type IncomeBand = "< ₹3L" | "₹3L–₹5L" | "₹5L–₹10L" | "₹10L–₹25L" | "₹25L–₹1Cr" | "₹1Cr+";
type Channel = "Email" | "SMS" | "WhatsApp";

type Verified = "verified" | "pending" | "none";

type UploadedFile = { name: string; size: number; dataUrl: string } | null;

type Education =
  | "High School"
  | "Diploma"
  | "Bachelor's"
  | "Master's"
  | "PhD / Doctorate"
  | "Other";

type ProfileState = {
  photo: UploadedFile;

  fullName: string;
  dob: string;
  gender: Gender | "";
  mobile: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  country: string;
  state: string;
  city: string;
  pincode: string;
  nationality: string;

  pan: string;
  aadhaar: string;
  kycStatus: Verified;

  nomineeName: string;
  nomineeRelation: Nominee | "";
  nomineeDob: string;
  nomineeContact: string;
  nomineeDocument: UploadedFile;

  education: Education | "";
  occupation: Occupation | "";
  employer: string;
  annualIncome: IncomeBand | "";

  hasConditions: "yes" | "no" | "";
  smoking: "yes" | "no" | "";
  alcohol: "yes" | "no" | "occasional" | "";

  channels: Channel[];
  marketingConsent: boolean;

  password: string;
  confirmPassword: string;
  twoFactor: boolean;

  mobileVerified: boolean;
  emailVerified: boolean;
  aadhaarVerified: boolean;
};

const EMPTY: ProfileState = {
  photo: null,

  fullName: "",
  dob: "",
  gender: "",
  mobile: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  country: "India",
  state: "",
  city: "",
  pincode: "",
  nationality: "Indian",

  pan: "",
  aadhaar: "",
  kycStatus: "none",

  nomineeName: "",
  nomineeRelation: "",
  nomineeDob: "",
  nomineeContact: "",
  nomineeDocument: null,

  education: "",
  occupation: "",
  employer: "",
  annualIncome: "",

  hasConditions: "",
  smoking: "",
  alcohol: "",

  channels: ["Email"],
  marketingConsent: false,

  password: "",
  confirmPassword: "",
  twoFactor: true,

  mobileVerified: false,
  emailVerified: false,
  aadhaarVerified: false,
};

const STORAGE_KEY = "glimmora.customer.profile.v1";

const COUNTRY_DATA: Record<string, Record<string, string[]>> = {
  India: {
    "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Tirupati", "Kurnool", "Rajahmundry", "Kakinada"],
    "Arunachal Pradesh": ["Itanagar", "Naharlagun", "Pasighat", "Tawang"],
    "Assam": ["Guwahati", "Dibrugarh", "Silchar", "Jorhat", "Nagaon", "Tinsukia"],
    "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga", "Purnia", "Ara"],
    "Chhattisgarh": ["Raipur", "Bhilai", "Bilaspur", "Korba", "Durg", "Rajnandgaon"],
    "Goa": ["Panaji", "Margao", "Vasco da Gama", "Mapusa", "Ponda"],
    "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar", "Jamnagar", "Gandhinagar", "Junagadh"],
    "Haryana": ["Gurugram", "Faridabad", "Panipat", "Ambala", "Karnal", "Hisar", "Rohtak", "Panchkula"],
    "Himachal Pradesh": ["Shimla", "Dharamshala", "Solan", "Mandi", "Kullu", "Manali"],
    "Jharkhand": ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Hazaribagh", "Deoghar"],
    "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi-Dharwad", "Belagavi", "Kalaburagi", "Davanagere", "Shivamogga"],
    "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam", "Kottayam", "Kannur", "Alappuzha"],
    "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur", "Gwalior", "Ujjain", "Sagar", "Dewas", "Satna"],
    "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Aurangabad", "Solapur", "Navi Mumbai", "Kolhapur", "Amravati"],
    "Manipur": ["Imphal", "Thoubal", "Bishnupur", "Churachandpur"],
    "Meghalaya": ["Shillong", "Tura", "Jowai", "Nongstoin"],
    "Mizoram": ["Aizawl", "Lunglei", "Champhai", "Serchhip"],
    "Nagaland": ["Kohima", "Dimapur", "Mokokchung", "Tuensang"],
    "Odisha": ["Bhubaneswar", "Cuttack", "Rourkela", "Berhampur", "Sambalpur", "Puri"],
    "Punjab": ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda", "Mohali", "Pathankot"],
    "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner", "Alwar", "Bhilwara"],
    "Sikkim": ["Gangtok", "Namchi", "Gyalshing", "Mangan"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Erode", "Vellore", "Thoothukudi"],
    "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam", "Ramagundam"],
    "Tripura": ["Agartala", "Udaipur", "Dharmanagar", "Kailashahar"],
    "Uttar Pradesh": ["Lucknow", "Kanpur", "Noida", "Ghaziabad", "Agra", "Varanasi", "Prayagraj", "Meerut", "Bareilly", "Aligarh"],
    "Uttarakhand": ["Dehradun", "Haridwar", "Roorkee", "Haldwani", "Rudrapur", "Rishikesh", "Nainital"],
    "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Asansol", "Siliguri", "Kharagpur", "Bardhaman", "Malda"],
    "Andaman and Nicobar Islands": ["Port Blair"],
    "Chandigarh": ["Chandigarh"],
    "Dadra and Nagar Haveli and Daman and Diu": ["Silvassa", "Daman", "Diu"],
    "Delhi": ["New Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi", "Central Delhi"],
    "Jammu and Kashmir": ["Srinagar", "Jammu", "Anantnag", "Baramulla", "Udhampur"],
    "Ladakh": ["Leh", "Kargil"],
    "Lakshadweep": ["Kavaratti"],
    "Puducherry": ["Puducherry", "Karaikal", "Mahe", "Yanam"],
  },
  "United States": {
    "California": ["Los Angeles", "San Francisco", "San Diego", "San Jose", "Sacramento", "Fresno", "Oakland"],
    "New York": ["New York City", "Buffalo", "Rochester", "Albany", "Syracuse"],
    "Texas": ["Houston", "Dallas", "Austin", "San Antonio", "Fort Worth", "El Paso"],
    "Florida": ["Miami", "Orlando", "Tampa", "Jacksonville", "Fort Lauderdale"],
    "Illinois": ["Chicago", "Aurora", "Naperville", "Springfield"],
    "Washington": ["Seattle", "Spokane", "Tacoma", "Bellevue"],
    "Massachusetts": ["Boston", "Worcester", "Cambridge", "Springfield"],
    "New Jersey": ["Newark", "Jersey City", "Paterson", "Edison"],
    "Georgia": ["Atlanta", "Savannah", "Augusta", "Columbus"],
    "Pennsylvania": ["Philadelphia", "Pittsburgh", "Allentown", "Erie"],
  },
  "United Kingdom": {
    "England": ["London", "Manchester", "Birmingham", "Leeds", "Liverpool", "Bristol", "Sheffield", "Newcastle"],
    "Scotland": ["Edinburgh", "Glasgow", "Aberdeen", "Dundee", "Inverness"],
    "Wales": ["Cardiff", "Swansea", "Newport", "Bangor"],
    "Northern Ireland": ["Belfast", "Derry", "Lisburn", "Newry"],
  },
  Canada: {
    "Ontario": ["Toronto", "Ottawa", "Mississauga", "Hamilton", "Brampton", "London"],
    "Quebec": ["Montreal", "Quebec City", "Laval", "Gatineau"],
    "British Columbia": ["Vancouver", "Victoria", "Surrey", "Burnaby", "Richmond"],
    "Alberta": ["Calgary", "Edmonton", "Red Deer", "Lethbridge"],
    "Manitoba": ["Winnipeg", "Brandon"],
    "Nova Scotia": ["Halifax", "Sydney"],
  },
  Australia: {
    "New South Wales": ["Sydney", "Newcastle", "Wollongong", "Central Coast"],
    "Victoria": ["Melbourne", "Geelong", "Ballarat", "Bendigo"],
    "Queensland": ["Brisbane", "Gold Coast", "Sunshine Coast", "Townsville", "Cairns"],
    "Western Australia": ["Perth", "Fremantle", "Bunbury"],
    "South Australia": ["Adelaide", "Mount Gambier"],
    "Tasmania": ["Hobart", "Launceston"],
    "Australian Capital Territory": ["Canberra"],
    "Northern Territory": ["Darwin", "Alice Springs"],
  },
  "United Arab Emirates": {
    "Abu Dhabi": ["Abu Dhabi", "Al Ain", "Al Dhafra"],
    "Dubai": ["Dubai", "Jebel Ali", "Hatta"],
    "Sharjah": ["Sharjah", "Khor Fakkan", "Kalba"],
    "Ajman": ["Ajman", "Masfout"],
    "Ras Al Khaimah": ["Ras Al Khaimah"],
    "Fujairah": ["Fujairah", "Dibba"],
    "Umm Al Quwain": ["Umm Al Quwain"],
  },
  Singapore: {
    "Central Region": ["Downtown Core", "Orchard", "Bukit Merah", "Toa Payoh", "Novena"],
    "East Region": ["Bedok", "Tampines", "Pasir Ris", "Changi"],
    "North Region": ["Woodlands", "Yishun", "Sembawang"],
    "North-East Region": ["Hougang", "Sengkang", "Punggol", "Serangoon"],
    "West Region": ["Jurong East", "Jurong West", "Clementi", "Bukit Batok"],
  },
  Germany: {
    "Bavaria": ["Munich", "Nuremberg", "Augsburg", "Regensburg"],
    "Berlin": ["Berlin"],
    "Hamburg": ["Hamburg"],
    "North Rhine-Westphalia": ["Cologne", "Düsseldorf", "Dortmund", "Essen"],
    "Baden-Württemberg": ["Stuttgart", "Karlsruhe", "Mannheim", "Freiburg"],
    "Hesse": ["Frankfurt", "Wiesbaden", "Kassel"],
  },
};

const COUNTRIES = Object.keys(COUNTRY_DATA).sort();

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR_RE = /^[0-9]{12}$/;
const PIN_RE = /^[0-9]{6}$/;
const MOBILE_RE = /^(\+91[\s-]?)?[6-9][0-9]{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ageFromDob(dob: string): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a;
}

function maskAadhaar(val: string) {
  const digits = val.replace(/\D/g, "").slice(0, 12);
  if (digits.length <= 8) return digits;
  return `XXXX XXXX ${digits.slice(8)}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function prettyBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function SectionCard({
  title,
  icon: Icon,
  tag,
  children,
}: {
  title: string;
  icon: typeof User;
  tag?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl p-5 bg-gradient-to-b from-white to-slate-50 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-[#6366F1]/15 to-[#4338CA]/10">
            <Icon className="w-3.5 h-3.5 text-[#4338CA]" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        </div>
        {tag}
      </div>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
  hint,
  error,
  required,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-medium text-slate-600 uppercase tracking-wider">
        {label}{required && <span className="text-[#6366F1] ml-1">*</span>}
      </label>
      {children}
      {error ? (
        <div className="text-[11px] text-red-600 flex items-center gap-1"><XCircle className="w-3 h-3" />{error}</div>
      ) : hint ? (
        <div className="text-[11px] text-slate-500 flex items-center gap-1"><Info className="w-3 h-3" />{hint}</div>
      ) : null}
    </div>
  );
}

const inputCls =
  "w-full px-3 py-2.5 rounded-lg bg-slate-50 border-0 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50 focus:bg-white transition-all disabled:opacity-60";

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-xs text-slate-300">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${value ? "bg-gradient-to-br from-[#6366F1] to-[#4338CA]" : "bg-slate-300"}`}
        aria-pressed={value}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${value ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}

function VerifyBadge({ state }: { state: Verified | boolean }) {
  const verified = state === true || state === "verified";
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
      <Info className="w-3.5 h-3.5" /> Pending
    </span>
  );
}

export default function CustomerProfilePage() {
  const [p, setP] = useState<ProfileState>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileState, string>>>({});
  const [showPwd, setShowPwd] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpBusy, setEmailOtpBusy] = useState(false);
  const [emailPreview, setEmailPreview] = useState<string | null>(null);
  const [emailOtpError, setEmailOtpError] = useState("");

  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtp, setMobileOtp] = useState("");
  const [mobileOtpDemo, setMobileOtpDemo] = useState<string | null>(null);
  const [mobileOtpError, setMobileOtpError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setP({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!savedToast) return;
    const t = setTimeout(() => setSavedToast(false), 1800);
    return () => clearTimeout(t);
  }, [savedToast]);

  const age = useMemo(() => ageFromDob(p.dob), [p.dob]);
  const kycResolved: Verified = useMemo(() => {
    if (PAN_RE.test(p.pan) && AADHAAR_RE.test(p.aadhaar) && p.aadhaarVerified) return "verified";
    if (p.pan || p.aadhaar) return "pending";
    return "none";
  }, [p.pan, p.aadhaar, p.aadhaarVerified]);

  const set = <K extends keyof ProfileState>(k: K, v: ProfileState[K]) => {
    setP((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => {
      if (!(k in prev)) return prev;
      const next = { ...prev };
      delete next[k];
      return next;
    });
  };

  const toggleChannel = (c: Channel) => {
    setP((prev) => ({
      ...prev,
      channels: prev.channels.includes(c) ? prev.channels.filter((x) => x !== c) : [...prev.channels, c],
    }));
  };

  const validate = (): boolean => {
    const e: Partial<Record<keyof ProfileState, string>> = {};
    if (!p.fullName.trim()) e.fullName = "Full name is required";
    if (!p.dob) e.dob = "Date of birth is required";
    else if ((age ?? 0) < 18) e.dob = "You must be at least 18 years old";
    if (!p.gender) e.gender = "Select a gender";
    if (!MOBILE_RE.test(p.mobile.trim())) e.mobile = "Enter a valid Indian mobile number";
    if (!p.mobileVerified) e.mobile = e.mobile ?? "Verify your mobile with OTP";
    if (!EMAIL_RE.test(p.email.trim())) e.email = "Enter a valid email";
    if (!p.emailVerified) e.email = e.email ?? "Verify your email with OTP";
    if (!p.addressLine1.trim()) e.addressLine1 = "Address is required";
    if (!p.country.trim()) e.country = "Country is required";
    if (!p.state.trim()) e.state = "State is required";
    if (!p.city.trim()) e.city = "City is required";
    if (p.country === "India" && !PIN_RE.test(p.pincode)) e.pincode = "6-digit pincode";
    else if (!p.pincode.trim()) e.pincode = "Postal / ZIP code is required";
    if (!p.nationality.trim()) e.nationality = "Nationality is required";
    if (!PAN_RE.test(p.pan)) e.pan = "Format: ABCDE1234F";
    if (!AADHAAR_RE.test(p.aadhaar)) e.aadhaar = "12-digit Aadhaar required";
    if (!p.nomineeName.trim()) e.nomineeName = "Nominee name is required";
    if (!p.nomineeRelation) e.nomineeRelation = "Select relationship";
    if (!p.nomineeDob) e.nomineeDob = "Nominee DOB is required";
    if (!MOBILE_RE.test(p.nomineeContact.trim())) e.nomineeContact = "Valid nominee contact";
    if (!p.education) e.education = "Select your highest education";
    if (!p.occupation) e.occupation = "Select occupation";
    if (p.occupation === "Salaried" && !p.employer.trim()) e.employer = "Employer name required for salaried";
    if (!p.annualIncome) e.annualIncome = "Select an income band";
    if (!p.hasConditions) e.hasConditions = "Please answer";
    if (!p.smoking) e.smoking = "Please answer";
    if (p.password || p.confirmPassword) {
      if (p.password.length < 8) e.password = "Min 8 characters";
      if (p.password !== p.confirmPassword) e.confirmPassword = "Passwords don't match";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = () => {
    if (!validate()) return;
    const toStore: ProfileState = { ...p, kycStatus: kycResolved };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {}
    setP(toStore);
    setSavedToast(true);
  };

  const clearAll = () => {
    if (typeof window !== "undefined" && !window.confirm("Clear all profile fields? This cannot be undone.")) return;
    setP(EMPTY);
    setErrors({});
    setEmailOtp("");
    setEmailOtpSent(false);
    setEmailPreview(null);
    setMobileOtp("");
    setMobileOtpSent(false);
    setMobileOtpDemo(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const onPhotoChange = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) return;
    const dataUrl = await readFileAsDataUrl(file);
    set("photo", { name: file.name, size: file.size, dataUrl });
  };

  const onNomineeDocChange = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return;
    const dataUrl = await readFileAsDataUrl(file);
    set("nomineeDocument", { name: file.name, size: file.size, dataUrl });
  };

  const sendEmailOtp = async () => {
    setEmailOtpError("");
    setEmailPreview(null);
    if (!EMAIL_RE.test(p.email.trim())) {
      setEmailOtpError("Enter a valid email first");
      return;
    }
    setEmailOtpBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: p.email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailOtpError(data.error ?? "Failed to send code");
        return;
      }
      setEmailOtpSent(true);
      setEmailPreview(data.previewUrl ?? null);
    } catch {
      setEmailOtpError("Network error");
    } finally {
      setEmailOtpBusy(false);
    }
  };

  const verifyEmailOtp = async () => {
    setEmailOtpError("");
    if (emailOtp.length !== 6) {
      setEmailOtpError("Enter the 6-digit code");
      return;
    }
    setEmailOtpBusy(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: p.email.trim(), code: emailOtp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEmailOtpError(data.error ?? "Invalid code");
        return;
      }
      set("emailVerified", true);
      setEmailOtpSent(false);
      setEmailOtp("");
      setEmailPreview(null);
    } catch {
      setEmailOtpError("Network error");
    } finally {
      setEmailOtpBusy(false);
    }
  };

  const sendMobileOtp = () => {
    setMobileOtpError("");
    if (!MOBILE_RE.test(p.mobile.trim())) {
      setMobileOtpError("Enter a valid mobile number first");
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setMobileOtpDemo(code);
    setMobileOtpSent(true);
  };

  const verifyMobileOtp = () => {
    if (mobileOtp === mobileOtpDemo) {
      set("mobileVerified", true);
      setMobileOtpSent(false);
      setMobileOtp("");
      setMobileOtpDemo(null);
      setMobileOtpError("");
    } else {
      setMobileOtpError("Incorrect code");
    }
  };

  const verifyAadhaar = () => {
    if (AADHAAR_RE.test(p.aadhaar)) set("aadhaarVerified", true);
  };

  if (!loaded) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Profile</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete your insurance profile — these details are used across all applications and policies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedToast && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 rounded px-2 py-1">
              <Check className="w-3 h-3" /> Profile saved
            </span>
          )}
          <button
            onClick={clearAll}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
            title="Clear every field (cannot be undone)"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear form
          </button>
          <button
            onClick={save}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] text-sm text-white font-semibold hover:from-[#6366F1] hover:to-[#7a5438] transition-all shadow-sm shadow-[#6366F1]/20 hover:shadow-md hover:shadow-[#6366F1]/25"
          >
            <Save className="w-4 h-4" /> Save profile
          </button>
        </div>
      </div>

      <SectionCard
        title="Profile Photo"
        icon={Camera}
        tag={<span className="text-[10px] text-slate-500 uppercase tracking-wider">Optional · Max 5 MB</span>}
      >
        <div className="flex items-center gap-5 flex-wrap">
          <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-[#F6EBDC] via-white to-[#EFE0CC] flex items-center justify-center shadow-sm ring-1 ring-[#6366F1]/20">
            {p.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photo.dataUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-slate-600" />
            )}
          </div>
          <div className="flex-1 min-w-[200px]">
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{p.photo ? "Change photo" : "Upload photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onPhotoChange(e.target.files?.[0])}
                />
              </label>
              {p.photo && (
                <button
                  type="button"
                  onClick={() => set("photo", null)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
            {p.photo ? (
              <div className="text-[11px] text-slate-400 mt-2 truncate">
                {p.photo.name} · {prettyBytes(p.photo.size)}
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 mt-2">PNG or JPG, up to 5 MB. Used on your customer dashboard and policies.</div>
            )}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="1. Basic Personal Details"
        icon={User}
        tag={<span className="text-[10px] text-slate-500 uppercase tracking-wider">Required</span>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Full name (as per ID)" required error={errors.fullName}>
            <input className={inputCls} value={p.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Rajesh Kumar" />
          </Field>
          <Field label="Date of birth" required hint={age !== null ? `Age ${age}` : undefined} error={errors.dob}>
            <input type="date" className={inputCls} value={p.dob} onChange={(e) => set("dob", e.target.value)} />
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <select className={inputCls} value={p.gender} onChange={(e) => set("gender", e.target.value as Gender)}>
              <option value="">Select…</option>
              {(["Male", "Female", "Other", "Prefer not to say"] as Gender[]).map((g) => (
                <option key={g} value={g} className="bg-white text-slate-900">{g}</option>
              ))}
            </select>
          </Field>
          <Field label="Nationality" required error={errors.nationality}>
            <input className={inputCls} value={p.nationality} onChange={(e) => set("nationality", e.target.value)} placeholder="Indian" />
          </Field>

          <Field label="Mobile number" required error={errors.mobile}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  className={`${inputCls} pl-9`}
                  value={p.mobile}
                  onChange={(e) => { set("mobile", e.target.value); set("mobileVerified", false); }}
                  placeholder="+91 98765 43210"
                  disabled={p.mobileVerified}
                />
              </div>
              {p.mobileVerified ? (
                <VerifyBadge state={true} />
              ) : !mobileOtpSent ? (
                <button type="button" onClick={sendMobileOtp} className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 transition-colors">Send OTP</button>
              ) : null}
            </div>
            {mobileOtpSent && !p.mobileVerified && (
              <div className="mt-2 p-2.5 rounded-lg bg-slate-50 space-y-2">
                <div className="text-[10px] text-[#6366F1] uppercase tracking-wider">Demo OTP: {mobileOtpDemo} (SMS not wired; enter this code)</div>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={mobileOtp}
                    onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit code"
                    maxLength={6}
                  />
                  <button type="button" onClick={verifyMobileOtp} className="px-3 py-2 rounded-lg bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors">Verify</button>
                </div>
                {mobileOtpError && <div className="text-[11px] text-red-600">{mobileOtpError}</div>}
              </div>
            )}
          </Field>

          <Field label="Email address" required error={errors.email}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  className={`${inputCls} pl-9`}
                  value={p.email}
                  onChange={(e) => { set("email", e.target.value); set("emailVerified", false); }}
                  placeholder="you@example.com"
                  disabled={p.emailVerified}
                />
              </div>
              {p.emailVerified ? (
                <VerifyBadge state={true} />
              ) : !emailOtpSent ? (
                <button type="button" onClick={sendEmailOtp} disabled={emailOtpBusy} className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 transition-colors disabled:opacity-60">{emailOtpBusy ? "Sending…" : "Send OTP"}</button>
              ) : null}
            </div>
            {emailOtpSent && !p.emailVerified && (
              <div className="mt-2 p-2.5 rounded-lg bg-slate-50 space-y-2">
                {emailPreview && (
                  <a href={emailPreview} target="_blank" rel="noreferrer" className="block text-[11px] text-[#818CF8] hover:text-white">
                    📬 Test email preview — click to read the code
                  </a>
                )}
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit code"
                    maxLength={6}
                  />
                  <button type="button" onClick={verifyEmailOtp} disabled={emailOtpBusy} className="px-3 py-2 rounded-lg bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-60">Verify</button>
                </div>
                {emailOtpError && <div className="text-[11px] text-red-600">{emailOtpError}</div>}
              </div>
            )}
          </Field>

          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-3">
              <Field label="Address line 1" required error={errors.addressLine1}>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input className={`${inputCls} pl-9`} value={p.addressLine1} onChange={(e) => set("addressLine1", e.target.value)} placeholder="House / Street" />
                </div>
              </Field>
            </div>
            <div className="md:col-span-3">
              <Field label="Address line 2">
                <input className={inputCls} value={p.addressLine2} onChange={(e) => set("addressLine2", e.target.value)} placeholder="Landmark / Apartment" />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Country" required error={errors.country}>
                <select
                  className={inputCls}
                  value={p.country}
                  onChange={(e) => {
                    const next = e.target.value;
                    setP((prev) => ({ ...prev, country: next, state: "", city: "" }));
                  }}
                >
                  <option value="">Select country…</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c} className="bg-white text-slate-900">{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field
                label="State / Province"
                required
                hint={!p.country ? "Select a country first" : undefined}
                error={errors.state}
              >
                <select
                  className={inputCls}
                  value={p.state}
                  onChange={(e) => {
                    const next = e.target.value;
                    setP((prev) => ({ ...prev, state: next, city: "" }));
                  }}
                  disabled={!p.country}
                >
                  <option value="">{p.country ? "Select state…" : "—"}</option>
                  {Object.keys(COUNTRY_DATA[p.country] ?? {}).sort().map((s) => (
                    <option key={s} value={s} className="bg-white text-slate-900">{s}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field
                label="City"
                required
                hint={!p.state ? "Select a state first" : undefined}
                error={errors.city}
              >
                <select
                  className={inputCls}
                  value={p.city}
                  onChange={(e) => set("city", e.target.value)}
                  disabled={!p.state}
                >
                  <option value="">{p.state ? "Select city…" : "—"}</option>
                  {(COUNTRY_DATA[p.country]?.[p.state] ?? []).map((c) => (
                    <option key={c} value={c} className="bg-white text-slate-900">{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="md:col-span-6">
              <Field label={p.country === "India" ? "Pincode" : "Postal / ZIP code"} required error={errors.pincode}>
                <input
                  className={inputCls}
                  value={p.pincode}
                  onChange={(e) => {
                    const v = p.country === "India" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value.slice(0, 12);
                    set("pincode", v);
                  }}
                  placeholder={p.country === "India" ? "400001" : "e.g. 94105"}
                />
              </Field>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="2. KYC / Identity"
        icon={Shield}
        tag={<VerifyBadge state={kycResolved} />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="PAN number" required hint="Format: ABCDE1234F" error={errors.pan}>
            <input
              className={`${inputCls} uppercase`}
              value={p.pan}
              onChange={(e) => set("pan", e.target.value.toUpperCase().slice(0, 10))}
              placeholder="ABCDE1234F"
              maxLength={10}
            />
          </Field>
          <Field label="Aadhaar number" required hint={p.aadhaar.length === 12 ? `Masked: ${maskAadhaar(p.aadhaar)}` : "12 digits, stored encrypted"} error={errors.aadhaar}>
            <div className="flex gap-2">
              <input
                className={`${inputCls} flex-1`}
                value={p.aadhaar}
                onChange={(e) => { set("aadhaar", e.target.value.replace(/\D/g, "").slice(0, 12)); set("aadhaarVerified", false); }}
                placeholder="12-digit Aadhaar"
                inputMode="numeric"
              />
              {p.aadhaarVerified ? (
                <VerifyBadge state={true} />
              ) : (
                <button type="button" onClick={verifyAadhaar} disabled={!AADHAAR_RE.test(p.aadhaar)} className="px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 transition-colors disabled:opacity-40">Verify</button>
              )}
            </div>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="3. Nominee Details" icon={Users}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Nominee full name" required error={errors.nomineeName}>
            <input className={inputCls} value={p.nomineeName} onChange={(e) => set("nomineeName", e.target.value)} placeholder="Name as per ID" />
          </Field>
          <Field label="Relationship" required error={errors.nomineeRelation}>
            <select className={inputCls} value={p.nomineeRelation} onChange={(e) => set("nomineeRelation", e.target.value as Nominee)}>
              <option value="">Select…</option>
              {(["Spouse", "Parent", "Child", "Sibling", "Other"] as Nominee[]).map((r) => (
                <option key={r} value={r} className="bg-white text-slate-900">{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Nominee date of birth" required error={errors.nomineeDob}>
            <input type="date" className={inputCls} value={p.nomineeDob} onChange={(e) => set("nomineeDob", e.target.value)} />
          </Field>
          <Field label="Nominee contact" required error={errors.nomineeContact}>
            <input className={inputCls} value={p.nomineeContact} onChange={(e) => set("nomineeContact", e.target.value)} placeholder="+91 98765 43210" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Nominee ID proof" hint="Aadhaar / PAN / passport. PDF or image, up to 10 MB.">
              <div className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-xs font-medium text-[#4338CA] hover:bg-slate-200 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{p.nomineeDocument ? "Replace file" : "Attach document"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => onNomineeDocChange(e.target.files?.[0])}
                  />
                </label>
                {p.nomineeDocument && (
                  <>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-xs text-slate-800 shadow-sm">
                      <FileText className="w-3.5 h-3.5 text-[#6366F1]" />
                      <a href={p.nomineeDocument.dataUrl} target="_blank" rel="noreferrer" className="hover:text-white truncate max-w-[200px]">
                        {p.nomineeDocument.name}
                      </a>
                      <span className="text-slate-500">· {prettyBytes(p.nomineeDocument.size)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => set("nomineeDocument", null)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </>
                )}
              </div>
            </Field>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="4. Professional Details" icon={Briefcase}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Highest education" required error={errors.education}>
            <div className="relative">
              <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <select className={`${inputCls} pl-9`} value={p.education} onChange={(e) => set("education", e.target.value as Education)}>
                <option value="">Select…</option>
                {(["High School", "Diploma", "Bachelor's", "Master's", "PhD / Doctorate", "Other"] as Education[]).map((o) => (
                  <option key={o} value={o} className="bg-white text-slate-900">{o}</option>
                ))}
              </select>
            </div>
          </Field>
          <Field label="Occupation" required error={errors.occupation}>
            <select className={inputCls} value={p.occupation} onChange={(e) => set("occupation", e.target.value as Occupation)}>
              <option value="">Select…</option>
              {(["Salaried", "Self-employed", "Business", "Student", "Retired", "Other"] as Occupation[]).map((o) => (
                <option key={o} value={o} className="bg-white text-slate-900">{o}</option>
              ))}
            </select>
          </Field>
          <Field label={p.occupation === "Salaried" ? "Employer name" : "Employer / Business (optional)"} error={errors.employer}>
            <input className={inputCls} value={p.employer} onChange={(e) => set("employer", e.target.value)} placeholder="Company / Firm" />
          </Field>
          <Field label="Annual income range" required error={errors.annualIncome}>
            <select className={inputCls} value={p.annualIncome} onChange={(e) => set("annualIncome", e.target.value as IncomeBand)}>
              <option value="">Select…</option>
              {(["< ₹3L", "₹3L–₹5L", "₹5L–₹10L", "₹10L–₹25L", "₹25L–₹1Cr", "₹1Cr+"] as IncomeBand[]).map((b) => (
                <option key={b} value={b} className="bg-white text-slate-900">{b}</option>
              ))}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="5. Health Declaration" icon={HeartPulse} tag={<span className="text-[10px] text-slate-500">Light disclosure — full health info during application</span>}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Existing medical conditions" required error={errors.hasConditions}>
            <div className="flex gap-2">
              {(["yes", "no"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set("hasConditions", p.hasConditions === v ? "" : v)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs capitalize transition-all ${p.hasConditions === v ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white shadow-sm shadow-[#6366F1]/25" : "bg-white text-slate-800 hover:bg-slate-100 shadow-sm border-0"}`}
                >{v}</button>
              ))}
            </div>
            {p.hasConditions && (
              <button type="button" onClick={() => set("hasConditions", "")} className="mt-1.5 text-[10px] text-slate-500 hover:text-[#6366F1] flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Clear selection
              </button>
            )}
          </Field>
          <Field label="Smoking / tobacco use" required error={errors.smoking}>
            <div className="flex gap-2">
              {(["yes", "no"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set("smoking", p.smoking === v ? "" : v)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs capitalize transition-all ${p.smoking === v ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white shadow-sm shadow-[#6366F1]/25" : "bg-white text-slate-800 hover:bg-slate-100 shadow-sm border-0"}`}
                >{v}</button>
              ))}
            </div>
            {p.smoking && (
              <button type="button" onClick={() => set("smoking", "")} className="mt-1.5 text-[10px] text-slate-500 hover:text-[#6366F1] flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Clear selection
              </button>
            )}
          </Field>
          <Field label="Alcohol consumption (optional)">
            <div className="flex gap-2">
              {(["no", "occasional", "yes"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => set("alcohol", p.alcohol === v ? "" : v)}
                  className={`flex-1 px-2 py-2 rounded-lg text-xs capitalize transition-all ${p.alcohol === v ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white shadow-sm shadow-[#6366F1]/25" : "bg-white text-slate-800 hover:bg-slate-100 shadow-sm border-0"}`}
                >{v}</button>
              ))}
            </div>
            {p.alcohol && (
              <button type="button" onClick={() => set("alcohol", "")} className="mt-1.5 text-[10px] text-slate-500 hover:text-[#6366F1] flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Clear selection
              </button>
            )}
          </Field>
        </div>
      </SectionCard>

      <HealthInfoSection />

      <SectionCard title="7. Communication Preferences" icon={Bell}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-2">Preferred channels</div>
            <div className="flex flex-wrap gap-2">
              {(["Email", "SMS", "WhatsApp"] as Channel[]).map((c) => {
                const on = p.channels.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleChannel(c)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${on ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] !text-white shadow-sm shadow-[#6366F1]/25" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                  >
                    {on && <Check className="w-3 h-3 inline mr-1 text-white" />}<span className={on ? "text-white" : ""}>{c}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <Toggle label="Receive marketing updates & offers" value={p.marketingConsent} onChange={(v) => set("marketingConsent", v)} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="8. Account & Security" icon={KeyRound}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="New password (optional)" hint="Leave blank to keep current" error={errors.password}>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type={showPwd ? "text" : "password"}
                className={`${inputCls} pl-9 pr-9`}
                value={p.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="Min 8 characters"
              />
              <button type="button" onClick={() => setShowPwd((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>
          <Field label="Confirm password" error={errors.confirmPassword}>
            <input
              type="password"
              className={inputCls}
              value={p.confirmPassword}
              onChange={(e) => set("confirmPassword", e.target.value)}
              placeholder="Re-enter password"
            />
          </Field>
          <div className="flex items-end">
            <div className="w-full">
              <Toggle label="Two-factor authentication (2FA)" value={p.twoFactor} onChange={(v) => set("twoFactor", v)} />
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
