"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  Shield,
  Phone,
  User,
  Briefcase,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import GlimmoraLogo from "../components/GlimmoraLogo";
import dynamic from "next/dynamic";
const LoginShowcase = dynamic(() => import("../components/LoginShowcase"), { ssr: false });

type RoleId =
  | "customer"
  | "agent"
  | "ops"
  | "medical"
  | "underwriter"
  | "manager"
  | "admin"
  | "regulator";

type RoleDef = {
  id: RoleId;
  label: string;
  icon: string;
  desc: string;
  path: string;
  email: string;
  password: string;
};

const roles: RoleDef[] = [
  { id: "customer", label: "Customer", icon: "👤", desc: "Apply for insurance, upload documents, track application status", path: "/customer", email: "customer@glimmora.ai", password: "Customer@123" },
  { id: "agent", label: "Agent / Broker", icon: "🤝", desc: "Create proposals, onboard clients, track submissions", path: "/agent", email: "agent@glimmora.ai", password: "Agent@123" },
  { id: "ops", label: "Operations", icon: "⚙️", desc: "Validate completeness, route cases, manage missing info", path: "/ops", email: "ops@glimmora.ai", password: "Ops@123" },
  { id: "medical", label: "Medical Reviewer", icon: "🩺", desc: "Review medical evidence, OCR, chronology, risk flags", path: "/medical", email: "medical@glimmora.ai", password: "Medical@123" },
  { id: "underwriter", label: "Underwriter", icon: "🧾", desc: "Assess risk, score cases, take underwriting decisions", path: "/underwriter", email: "underwriter@glimmora.ai", password: "Underwriter@123" },
  { id: "manager", label: "Underwriting Manager", icon: "👥", desc: "Monitor workload, TAT, exceptions, reassign cases", path: "/manager", email: "manager@glimmora.ai", password: "Manager@123" },
  { id: "admin", label: "Insurance Company Admin", icon: "🏛️", desc: "Manage users, roles, products, rules, audit logs", path: "/admin", email: "admin@glimmora.ai", password: "Admin@123" },
  { id: "regulator", label: "Compliance / Audit / Regulator", icon: "📋", desc: "Decision traceability, override history, audit reports", path: "/regulator", email: "regulator@glimmora.ai", password: "Regulator@123" },
];

type FieldDef = { key: string; label: string; type: string; placeholder: string };

const roleFields: Record<RoleId, FieldDef[]> = {
  customer: [
    { key: "dob", label: "Date of Birth", type: "date", placeholder: "" },
    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+91 98765 43210" },
    { key: "pan", label: "PAN Number", type: "text", placeholder: "ABCDE1234F" },
  ],
  agent: [
    { key: "license", label: "IRDAI Agent License No.", type: "text", placeholder: "IRDA-XXXX-XXXX" },
    { key: "company", label: "Brokerage / Company", type: "text", placeholder: "Acme Insurance Brokers" },
    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+91 98765 43210" },
  ],
  ops: [
    { key: "employeeId", label: "Employee ID", type: "text", placeholder: "EMP-0001" },
    { key: "department", label: "Department", type: "text", placeholder: "Operations" },
    { key: "phone", label: "Work Phone", type: "tel", placeholder: "+91 98765 43210" },
  ],
  medical: [
    { key: "license", label: "Medical License No.", type: "text", placeholder: "MCI-XXXXXXXX" },
    { key: "specialization", label: "Specialization", type: "text", placeholder: "General Medicine" },
    { key: "hospital", label: "Hospital / Clinic", type: "text", placeholder: "Apollo Hospitals" },
  ],
  underwriter: [
    { key: "employeeId", label: "Employee ID", type: "text", placeholder: "UW-0001" },
    { key: "cert", label: "Underwriting Certification", type: "text", placeholder: "ACII / FCII / etc." },
    { key: "experience", label: "Years of Experience", type: "number", placeholder: "5" },
  ],
  manager: [
    { key: "employeeId", label: "Employee ID", type: "text", placeholder: "MGR-0001" },
    { key: "team", label: "Team / Pool Name", type: "text", placeholder: "Pool A" },
    { key: "experience", label: "Years of Experience", type: "number", placeholder: "10" },
  ],
  admin: [
    { key: "employeeId", label: "Employee ID", type: "text", placeholder: "ADM-0001" },
    { key: "company", label: "Insurance Company", type: "text", placeholder: "Glimmora Insurance" },
    { key: "adminCode", label: "Admin Invitation Code", type: "text", placeholder: "Enter invite code" },
  ],
  regulator: [
    { key: "organization", label: "Regulatory Body", type: "text", placeholder: "IRDAI / SEBI / etc." },
    { key: "regulatorId", label: "Regulator ID", type: "text", placeholder: "REG-XXXX" },
    { key: "jurisdiction", label: "Jurisdiction", type: "text", placeholder: "India" },
  ],
};

type Mode = "login" | "signup" | "signup-otp" | "phone" | "forgot" | "otp" | "reset";

/* ─── BRIGHT THEME PRIMITIVES ─────────────────────────────────────── */

const inputCls =
  "w-full pl-11 pr-4 py-3 rounded-xl bg-white/80 border border-slate-200 text-slate-900 placeholder-slate-400 " +
  "focus:outline-none focus:border-[#0F6C74] focus:ring-2 focus:ring-[#0F6C74]/15 transition-all text-sm shadow-sm";

const inputClsNoIcon =
  "w-full px-4 py-3 rounded-xl bg-white/80 border border-slate-200 text-slate-900 placeholder-slate-400 " +
  "focus:outline-none focus:border-[#0F6C74] focus:ring-2 focus:ring-[#0F6C74]/15 transition-all text-sm shadow-sm";

const labelCls =
  "block text-[11px] font-semibold text-slate-600 mb-1.5 uppercase tracking-wider";

const primaryBtnGradient =
  "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [signupRole, setSignupRole] = useState<RoleDef>(roles[0]);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const particles = Array.from({ length: 18 }, (_, i) => {
    const a = (i * 89 + 17) % 100;
    const b = (i * 47 + 23) % 100;
    const c = (i * 29 + 5) % 10;
    const d = (i * 13 + 2) % 5;
    return {
      top: `${a}%`,
      left: `${b}%`,
      animation: `float ${5 + c}s ease-in-out infinite`,
      animationDelay: `${d}s`,
    };
  });
  const router = useRouter();

  const handleLogin = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter valid credentials");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid email or password");
        return;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("auth.accessToken", data.accessToken);
        localStorage.setItem("auth.user", JSON.stringify(data.user));
      }
      const role = data.user?.role as RoleId | undefined;
      const target = roles.find((r) => r.id === role) ?? roles[0];
      router.push(target.path);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!fullName || !email || !signupPassword) {
      setError("Please fill in all required fields");
      return;
    }
    if (signupPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (signupPassword !== signupConfirm) {
      setError("Passwords do not match");
      return;
    }
    const missing = roleFields[signupRole.id].find((f) => !extra[f.key]);
    if (missing) {
      setError(`Please fill in ${missing.label}`);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send verification code");
        return;
      }
      setOtp("");
      setPreviewUrl(data.previewUrl ?? null);
      setMode("signup-otp");
      setSuccess(data.message ?? `Verification code sent to ${email}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setIsLoading(true);
    try {
      const verifyRes = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(verifyData.error ?? "Invalid or expired code");
        return;
      }
      const signupRes = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password: signupPassword,
          fullName,
          role: signupRole.id,
          profile: extra,
        }),
      });
      const signupData = await signupRes.json();
      if (!signupRes.ok) {
        setError(signupData.error ?? "Failed to create account");
        return;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("auth.accessToken", signupData.accessToken);
        localStorage.setItem("auth.user", JSON.stringify(signupData.user));
      }
      router.push(signupRole.path);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const resendSignupOtp = async () => {
    setError("");
    setSuccess("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to resend code");
        return;
      }
      setPreviewUrl(data.previewUrl ?? null);
      setSuccess(data.message ?? "Code resent");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneLogin = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("Phone login is not available yet — please sign up with email.");
  };

  const handleVerifyOtp = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    if (!forgotEmail) {
      setError("Please request a code first");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid or expired code");
        return;
      }
      setMode("reset");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!forgotEmail) {
      setError("Please enter your email");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to send code");
        return;
      }
      setOtp("");
      setPreviewUrl(data.previewUrl ?? null);
      setMode("otp");
      setSuccess(data.message ?? `Verification code sent to ${forgotEmail}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to reset password");
        return;
      }
      setSuccess("Password reset successfully! You can sign in now.");
      setMode("login");
      setForgotEmail("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const oauthSignup = (provider: "google" | "microsoft") => {
    const label = provider === "google" ? "Google" : "Microsoft";
    setError(`${label} sign-in is not available yet — please use email.`);
  };

  const AuthTabs = () => (
    <div className="mb-5 flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
      <button
        type="button"
        onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
          mode === "login"
            ? "bg-white text-slate-900 shadow-sm border border-slate-200"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >Sign In</button>
      <button
        type="button"
        onClick={() => { setMode("signup"); setError(""); setSuccess(""); }}
        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
          mode === "signup"
            ? "bg-white text-slate-900 shadow-sm border border-slate-200"
            : "text-slate-500 hover:text-slate-800"
        }`}
      >Create Account</button>
    </div>
  );

  return (
    <div
      className="relative min-h-screen flex overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 12% 12%, #E0F2FE 0%, transparent 50%)," +
          "radial-gradient(ellipse at 90% 88%, #FCE7F3 0%, transparent 50%)," +
          "radial-gradient(ellipse at 75% 8%,  #EDE9FE 0%, transparent 38%)," +
          "#F7F9FC",
      }}
    >
      {/* Soft glow orbs + floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] left-[-10%] w-[640px] h-[640px] rounded-full bg-cyan-300/30 blur-[140px] animate-pulse-glow" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[540px] h-[540px] rounded-full bg-violet-300/30 blur-[140px] animate-pulse-glow" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-[40%] left-[50%] w-[420px] h-[420px] rounded-full bg-sky-200/40 blur-[120px] animate-pulse-glow" style={{ animationDelay: "3s" }} />
        {mounted && particles.map((p, i) => (
          <div key={i} className="absolute w-1.5 h-1.5 rounded-full bg-indigo-400/40" style={p} />
        ))}
      </div>

      {/* Left brand column */}
      <div className="hidden lg:flex lg:w-[55%] relative z-10 flex-col p-10">
        <div className="flex items-center justify-between animate-slide-up">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <GlimmoraLogo size={48} textSize="default" />
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1.5"
          >
            ← Back to home
          </Link>
        </div>
        <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.2s", opacity: 0 }}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur border border-emerald-200 mb-4 shadow-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] text-emerald-700 font-semibold tracking-wide">AGI-NATIVE PLATFORM</span>
          </div>
          <h1 className="leading-tight">
            <span className="text-5xl font-black tracking-tight bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, #0EA5E9, #6366F1)" }}>LIFE</span>
            <span className="text-5xl font-black tracking-tight bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #6366F1, #818CF8, #4338CA, #6366F1)" }}>GLIMMORA</span>
          </h1>
          <p className="mt-3 text-sm text-slate-600 max-w-md">
            Welcome back to the intelligence platform behind every protected family. Sign in to your role workspace.
          </p>
        </div>
        <div className="flex-1 flex items-center justify-center animate-fade-in" style={{ animationDelay: "0.5s", opacity: 0 }}>
          <LoginShowcase />
        </div>
        <div className="text-xs text-slate-400 animate-fade-in" style={{ animationDelay: "1s", opacity: 0 }}>
          &copy; 2026 Glimmora International. All rights reserved. Confidential.
        </div>
      </div>

      {/* Right form column */}
      <div className="flex-1 flex items-center justify-center relative z-10 p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 animate-slide-up flex items-center justify-between">
            <Link href="/">
              <GlimmoraLogo size={42} textSize="default" />
            </Link>
            <Link href="/" className="text-xs font-semibold text-slate-600">← Home</Link>
          </div>

          {mode === "login" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08), 0 4px 14px rgba(99,102,241,0.07)",
              }}
              key="login"
            >
              <div className="mb-5">
                <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
                <p className="text-sm text-slate-500 mt-1">Sign in or create a new account</p>
              </div>

              <AuthTabs />

              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{success}</div>}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className={labelCls}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className={inputCls} required />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={inputCls + " pr-12"} required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-slate-300" />
                    <span className="text-xs text-slate-600">Remember me</span>
                  </label>
                  <button type="button" onClick={() => { setMode("forgot"); setError(""); setSuccess(""); }} className="text-xs text-indigo-600 hover:text-indigo-800 transition-colors font-semibold">Forgot password?</button>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-shadow">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Signing in...</span></>) : (<><span>Sign In to Platform</span><ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>)}
                  </div>
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs"><span className="px-3 text-slate-500 bg-white/80 rounded">or continue with</span></div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button type="button" onClick={() => oauthSignup("google")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                  <span className="text-xs pointer-events-none">Google</span>
                </button>
                <button type="button" onClick={() => oauthSignup("microsoft")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" fill="#F25022" /><rect x="13" y="1" width="10" height="10" fill="#7FBA00" /><rect x="1" y="13" width="10" height="10" fill="#00A4EF" /><rect x="13" y="13" width="10" height="10" fill="#FFB900" /></svg>
                  <span className="text-xs pointer-events-none">Microsoft</span>
                </button>
                <button type="button" onClick={() => { setMode("phone"); setError(""); setSuccess(""); }} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm">
                  <Phone className="w-4 h-4 text-slate-500 pointer-events-none" />
                  <span className="text-xs pointer-events-none">Phone</span>
                </button>
              </div>

              <p className="mt-5 text-center text-xs text-slate-500">
                Don&apos;t have an account?{" "}
                <button type="button" onClick={() => { setMode("signup"); setError(""); setSuccess(""); }} className="text-indigo-600 hover:text-indigo-800 font-semibold">Create one</button>
              </p>
            </div>
          )}

          {mode === "signup" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08), 0 4px 14px rgba(99,102,241,0.07)",
              }}
              key="signup"
            >
              <div className="mb-5">
                <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
                <p className="text-sm text-slate-500 mt-1">Pick a role and we&apos;ll set up the right workspace</p>
              </div>

              <AuthTabs />

              <div className="mb-4">
                <label className={labelCls}>I am a</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRoleMenuOpen((o) => !o)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 transition-all text-left shadow-sm"
                  >
                    <span className="text-xl">{signupRole.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{signupRole.label}</div>
                      <div className="text-[10px] text-slate-500 truncate">{signupRole.desc}</div>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${roleMenuOpen ? "rotate-180" : ""}`} />
                  </button>
                  {roleMenuOpen && (
                    <div className="absolute z-20 mt-2 w-full max-h-72 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-2xl">
                      {roles.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => { setSignupRole(role); setRoleMenuOpen(false); setExtra({}); }}
                          className={`w-full flex items-center gap-3 p-3 text-left border-b border-slate-100 last:border-b-0 hover:bg-indigo-50 transition-colors ${
                            signupRole.id === role.id ? "bg-indigo-50/70" : ""
                          }`}
                        >
                          <span className="text-xl">{role.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-slate-900">{role.label}</div>
                            <div className="text-[10px] text-slate-500 truncate">{role.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" className={inputCls} required />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className={inputCls} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input type={showSignupPassword ? "text" : "password"} value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} placeholder="Min 8 chars" className={inputCls + " pr-12"} required minLength={8} />
                      <button type="button" onClick={() => setShowSignupPassword(!showSignupPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Confirm</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input type="password" value={signupConfirm} onChange={(e) => setSignupConfirm(e.target.value)} placeholder="Re-enter" className={inputCls} required minLength={8} />
                    </div>
                  </div>
                </div>

                <div className="pt-2 pb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-indigo-600 font-bold">
                  <Briefcase className="w-3 h-3" />
                  <span>{signupRole.label} details</span>
                </div>

                {roleFields[signupRole.id].map((f) => (
                  <div key={f.key}>
                    <label className={labelCls}>{f.label}</label>
                    <input
                      type={f.type}
                      value={extra[f.key] ?? ""}
                      onChange={(e) => setExtra((x) => ({ ...x, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className={inputClsNoIcon}
                      required
                    />
                  </div>
                ))}

                <label className="flex items-start gap-2 cursor-pointer pt-1">
                  <input type="checkbox" className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300" required />
                  <span className="text-xs text-slate-600">I agree to the <span className="text-indigo-600 font-semibold">Terms of Service</span> and <span className="text-indigo-600 font-semibold">Privacy Policy</span></span>
                </label>

                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-shadow">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Creating account...</span></>) : (<><Sparkles className="w-4 h-4" /><span>Create Account</span><ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>)}
                  </div>
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs"><span className="px-3 text-slate-500 bg-white/80 rounded">or sign up with</span></div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => oauthSignup("google")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                  <span className="text-xs pointer-events-none">Google</span>
                </button>
                <button type="button" onClick={() => oauthSignup("microsoft")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" fill="#F25022" /><rect x="13" y="1" width="10" height="10" fill="#7FBA00" /><rect x="1" y="13" width="10" height="10" fill="#00A4EF" /><rect x="13" y="13" width="10" height="10" fill="#FFB900" /></svg>
                  <span className="text-xs pointer-events-none">Microsoft</span>
                </button>
              </div>

              <p className="mt-5 text-center text-xs text-slate-500">
                Already have an account?{" "}
                <button type="button" onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-indigo-600 hover:text-indigo-800 font-semibold">Sign in</button>
              </p>
            </div>
          )}

          {mode === "signup-otp" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08)",
              }}
              key="signup-otp"
            >
              <button onClick={() => { setMode("signup"); setError(""); setSuccess(""); }} className="text-xs text-slate-500 hover:text-slate-900 transition-colors mb-4 flex items-center gap-1">&larr; Back to sign up</button>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-900">Verify your email</h2>
                <p className="text-sm text-slate-500 mt-1">Enter the 6-digit code we sent to <span className="text-slate-900 font-medium">{email}</span> to finish creating your <span className="text-indigo-600 font-semibold">{signupRole.label}</span> account.</p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{success}</div>}
              {previewUrl && (
                <a href={previewUrl} target="_blank" rel="noreferrer" className="mb-4 block p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-700 hover:bg-indigo-100 transition-colors">
                  📬 Test email preview — click to open the inbox and read the code
                </a>
              )}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <form onSubmit={handleVerifySignupOtp} className="space-y-4">
                <div>
                  <label className={labelCls}>OTP Code</label>
                  <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter 6-digit OTP" className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-900 text-center text-xl font-mono tracking-[0.5em] placeholder-slate-400 placeholder:text-sm placeholder:tracking-normal focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" maxLength={6} required />
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Verifying...</span></>) : (<><span>Verify &amp; Create Account</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
                <button type="button" onClick={resendSignupOtp} disabled={isLoading} className="w-full text-xs text-slate-500 hover:text-indigo-700 transition-colors text-center disabled:opacity-50">Didn&apos;t receive the code? Resend</button>
              </form>
            </div>
          )}

          {mode === "phone" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08)",
              }}
              key="phone"
            >
              <button onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-xs text-slate-500 hover:text-slate-900 transition-colors mb-4 flex items-center gap-1">&larr; Back to login</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Sign in with Phone</h2>
                <p className="text-sm text-slate-500 mt-1">We&apos;ll send you a one-time verification code</p>
              </div>
              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <form onSubmit={handlePhoneLogin} className="space-y-4">
                <div>
                  <label className={labelCls}>Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} required />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Sending OTP...</span></>) : (<><span>Send OTP</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          {mode === "forgot" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08)",
              }}
              key="forgot"
            >
              <button onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-xs text-slate-500 hover:text-slate-900 transition-colors mb-4 flex items-center gap-1">&larr; Back to login</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Reset Password</h2>
                <p className="text-sm text-slate-500 mt-1">Enter your email to receive a verification code</p>
              </div>
              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className={labelCls}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@company.com" className={inputCls} required />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Sending OTP...</span></>) : (<><span>Send Verification Code</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          {mode === "otp" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08)",
              }}
              key="otp"
            >
              <button onClick={() => { setMode(forgotEmail ? "forgot" : "phone"); setError(""); setSuccess(""); }} className="text-xs text-slate-500 hover:text-slate-900 transition-colors mb-4 flex items-center gap-1">&larr; Back</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Enter Verification Code</h2>
                <p className="text-sm text-slate-500 mt-1">We sent a 6-digit code to <span className="text-slate-900 font-medium">{forgotEmail || phone}</span></p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{success}</div>}
              {previewUrl && (
                <a href={previewUrl} target="_blank" rel="noreferrer" className="mb-4 block p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-700 hover:bg-indigo-100 transition-colors">
                  📬 Test email preview — click to open the inbox and read the code
                </a>
              )}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className={labelCls}>OTP Code</label>
                  <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter 6-digit OTP" className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-900 text-center text-xl font-mono tracking-[0.5em] placeholder-slate-400 placeholder:text-sm placeholder:tracking-normal focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm" maxLength={6} required />
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Verifying...</span></>) : (<><span>Verify Code</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
                <button type="button" className="w-full text-xs text-slate-500 hover:text-indigo-700 transition-colors text-center">Didn&apos;t receive the code? Resend</button>
              </form>
            </div>
          )}

          {mode === "reset" && (
            <div
              className="rounded-3xl p-8 animate-slide-up"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 16px 48px rgba(15,23,42,0.08)",
              }}
              key="reset"
            >
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Set New Password</h2>
                <p className="text-sm text-slate-500 mt-1">Create a strong password for your account</p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{success}</div>}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className={labelCls}>New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" className={inputCls + " pr-12"} required minLength={8} />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className={inputCls} required minLength={8} />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait shadow-lg shadow-indigo-500/20">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: primaryBtnGradient }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Resetting...</span></>) : (<><span>Reset Password</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500 animate-fade-in" style={{ animationDelay: "1.2s", opacity: 0 }}>
            <Shield className="w-3.5 h-3.5" />
            <span>256-bit encryption &middot; SOC 2 Compliant &middot; HIPAA Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
}
