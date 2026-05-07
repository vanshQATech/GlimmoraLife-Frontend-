"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
} from "lucide-react";
import GlimmoraLogo from "./components/GlimmoraLogo";
import dynamic from "next/dynamic";
const LoginShowcase = dynamic(() => import("./components/LoginShowcase"), { ssr: false });

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(config: {
            client_id: string;
            callback: (r: { credential: string }) => void;
            use_fedcm_for_prompt?: boolean;
          }): void;
          renderButton(
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              type?: "standard" | "icon";
              shape?: "rectangular" | "pill" | "circle" | "square";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              width?: number;
            }
          ): void;
          prompt(listener?: (n: { isNotDisplayed(): boolean; isSkippedMoment(): boolean }) => void): void;
        };
      };
    };
  }
}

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
  const googleLoginButtonRef = useRef<HTMLDivElement | null>(null);
  const googleSignupButtonRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => setMounted(true), []);
  const particles = useMemo(
    () =>
      Array.from({ length: 15 }).map(() => ({
        top: `${Math.random() * 100}%`,
        left: `${Math.random() * 100}%`,
        animation: `float ${5 + Math.random() * 10}s ease-in-out infinite`,
        animationDelay: `${Math.random() * 5}s`,
      })),
    []
  );
  const router = useRouter();

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setIsLoading(true);
    setError("");
    try {
      const r = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.detail ?? data.message ?? "Google sign-in failed");
        return;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("auth.accessToken", data.accessToken);
        localStorage.setItem("auth.user", JSON.stringify(data.user));
      }
      const role = data.user?.role as RoleId | undefined;
      const target = roles.find((rd) => rd.id === role) ?? roles[0];
      router.push(target.path);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || typeof window === "undefined") return;

    let cancelled = false;
    let attempts = 0;

    const renderGoogleButtons = () => {
      if (cancelled) return true;
      const googleIdentity = window.google?.accounts?.id;
      if (!googleIdentity) return false;

      googleIdentity.initialize({
        client_id: clientId,
        callback: (res) => {
          if (res.credential) {
            void handleGoogleCredential(res.credential);
          } else {
            setError("Google did not return a sign-in credential. Please try again.");
          }
        },
      });

      const renderButton = (el: HTMLDivElement | null, text: "signin_with" | "signup_with", width: number) => {
        if (!el) return;
        el.innerHTML = "";
        googleIdentity.renderButton(el, {
          theme: "outline",
          size: "large",
          type: "standard",
          shape: "rectangular",
          text,
          width,
        });
      };

      renderButton(googleLoginButtonRef.current, "signin_with", 132);
      renderButton(googleSignupButtonRef.current, "signup_with", 180);
      return true;
    };

    if (renderGoogleButtons()) return;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (renderGoogleButtons() || attempts > 30) {
        window.clearInterval(timer);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [handleGoogleCredential, mode]);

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
        setError(data.message ?? "Invalid email or password");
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
        setError(verifyData.message ?? "Invalid code");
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
        setError(signupData.message ?? "Failed to create account");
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
        setError(data.message ?? "Invalid code");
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

  const AuthTabs = () => (
    <div className="mb-5 flex items-center p-1 rounded-xl bg-white/5 border border-white/10">
      <button
        type="button"
        onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
          mode === "login" ? "bg-[#C4956A]/20 text-white border border-[#C4956A]/30" : "text-slate-400 hover:text-white"
        }`}
      >Sign In</button>
      <button
        type="button"
        onClick={() => { setMode("signup"); setError(""); setSuccess(""); }}
        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
          mode === "signup" ? "bg-[#C4956A]/20 text-white border border-[#C4956A]/30" : "text-slate-400 hover:text-white"
        }`}
      >Create Account</button>
    </div>
  );

  return (
    <div className="relative min-h-screen flex overflow-hidden bg-[#030712]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-cyan-500/8 blur-[120px] animate-pulse-glow" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-500/8 blur-[120px] animate-pulse-glow" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-[40%] left-[50%] w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-[100px] animate-pulse-glow" style={{ animationDelay: "3s" }} />
        <div className="absolute inset-0 grid-pattern opacity-40" />
        {mounted && particles.map((p, i) => (
          <div key={i} className="absolute w-1 h-1 rounded-full bg-[#C4956A]/20" style={p} />
        ))}
      </div>

      <div className="hidden lg:flex lg:w-[55%] relative z-10 flex-col p-10">
        <div className="animate-slide-up">
          <GlimmoraLogo size={48} textSize="default" />
        </div>
        <div className="mt-6 animate-slide-up" style={{ animationDelay: "0.2s", opacity: 0 }}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-light mb-4">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-emerald-300/90 font-medium tracking-wide">AGI-NATIVE PLATFORM</span>
          </div>
          <h1>
            <span className="text-5xl font-black tracking-tight bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, #E8CBA8, #F0D9B5, #DFC099, #E8CBA8)" }}>LIFE</span>
            <span className="text-5xl font-black tracking-tight bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #C4956A, #D4A574, #8B6247, #C4956A)" }}>GLIMMORA</span>
          </h1>
        </div>
        <div className="flex-1 flex items-center justify-center animate-fade-in" style={{ animationDelay: "0.5s", opacity: 0 }}>
          <LoginShowcase />
        </div>
        <div className="text-xs text-slate-600 animate-fade-in" style={{ animationDelay: "1s", opacity: 0 }}>
          &copy; 2026 Glimmora International. All rights reserved. Confidential.
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center relative z-10 p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 animate-slide-up">
            <GlimmoraLogo size={44} textSize="default" />
            <h2 className="text-3xl font-black mt-4">
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, #E8CBA8, #F0D9B5)" }}>LIFE</span>
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg, #C4956A, #D4A574)" }}>GLIMMORA</span>
            </h2>
          </div>

          {mode === "login" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="login">
              <div className="mb-5">
                <h2 className="text-2xl font-bold text-white">Welcome back</h2>
                <p className="text-sm text-slate-400 mt-1">Sign in or create a new account</p>
              </div>

              <AuthTabs />

              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">{success}</div>}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full pl-11 pr-12 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-white/20 bg-white/5" />
                    <span className="text-xs text-slate-400">Remember me</span>
                  </label>
                  <button type="button" onClick={() => { setMode("forgot"); setError(""); setSuccess(""); }} className="text-xs text-[#C4956A] hover:text-[#D4A574] transition-colors font-medium">Forgot password?</button>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Signing in...</span></>) : (<><span>Sign In to Platform</span><ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>)}
                  </div>
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5" /></div>
                <div className="relative flex justify-center text-xs"><span className="px-3 text-slate-500" style={{ background: "rgba(15,23,42,0.6)" }}>or continue with</span></div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="flex items-center justify-center py-0.5 min-h-[44px] overflow-hidden">
                  <div ref={googleLoginButtonRef} />
                </div>
                <button type="button" onClick={() => setError("Microsoft sign-in is not available yet — please use email.")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" fill="#F25022" /><rect x="13" y="1" width="10" height="10" fill="#7FBA00" /><rect x="1" y="13" width="10" height="10" fill="#00A4EF" /><rect x="13" y="13" width="10" height="10" fill="#FFB900" /></svg>
                  <span className="text-xs pointer-events-none">Microsoft</span>
                </button>
                <button type="button" onClick={() => { setMode("phone"); setError(""); setSuccess(""); }} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
                  <Phone className="w-4 h-4 text-slate-400 pointer-events-none" />
                  <span className="text-xs pointer-events-none">Phone</span>
                </button>
              </div>

              <p className="mt-5 text-center text-xs text-slate-500">
                Don&apos;t have an account?{" "}
                <button type="button" onClick={() => { setMode("signup"); setError(""); setSuccess(""); }} className="text-[#C4956A] hover:text-[#D4A574] font-semibold">Create one</button>
              </p>
            </div>
          )}

          {mode === "signup" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="signup">
              <div className="mb-5">
                <h2 className="text-2xl font-bold text-white">Create your account</h2>
                <p className="text-sm text-slate-400 mt-1">Pick a role and we&apos;ll set up the right workspace</p>
              </div>

              <AuthTabs />

              <div className="mb-4">
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">I am a</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRoleMenuOpen((o) => !o)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-[#C4956A]/40 transition-all text-left"
                  >
                    <span className="text-xl">{signupRole.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{signupRole.label}</div>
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
                          className={`w-full flex items-center gap-3 p-3 text-left border-b border-slate-100 last:border-b-0 hover:bg-[#C4956A]/10 transition-colors ${
                            signupRole.id === role.id ? "bg-[#C4956A]/15" : ""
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

              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}

              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input type={showSignupPassword ? "text" : "password"} value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} placeholder="Min 8 chars" className="w-full pl-11 pr-12 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required minLength={8} />
                      <button type="button" onClick={() => setShowSignupPassword(!showSignupPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Confirm</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input type="password" value={signupConfirm} onChange={(e) => setSignupConfirm(e.target.value)} placeholder="Re-enter" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required minLength={8} />
                    </div>
                  </div>
                </div>

                <div className="pt-2 pb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#C4956A] font-semibold">
                  <Briefcase className="w-3 h-3" />
                  <span>{signupRole.label} details</span>
                </div>

                {roleFields[signupRole.id].map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">{f.label}</label>
                    <input
                      type={f.type}
                      value={extra[f.key] ?? ""}
                      onChange={(e) => setExtra((x) => ({ ...x, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm"
                      required
                    />
                  </div>
                ))}

                <label className="flex items-start gap-2 cursor-pointer pt-1">
                  <input type="checkbox" className="mt-0.5 w-3.5 h-3.5 rounded border-white/20 bg-white/5" required />
                  <span className="text-xs text-slate-400">I agree to the <span className="text-[#C4956A]">Terms of Service</span> and <span className="text-[#C4956A]">Privacy Policy</span></span>
                </label>

                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Creating account...</span></>) : (<><span>Create Account</span><ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>)}
                  </div>
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5" /></div>
                <div className="relative flex justify-center text-xs"><span className="px-3 text-slate-500" style={{ background: "rgba(15,23,42,0.6)" }}>or sign up with</span></div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex items-center justify-center py-0.5 min-h-[44px] overflow-hidden">
                  <div ref={googleSignupButtonRef} />
                </div>
                <button type="button" onClick={() => setError("Microsoft sign-in is not available yet — please use email.")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
                  <svg className="w-4 h-4 pointer-events-none" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" fill="#F25022" /><rect x="13" y="1" width="10" height="10" fill="#7FBA00" /><rect x="1" y="13" width="10" height="10" fill="#00A4EF" /><rect x="13" y="13" width="10" height="10" fill="#FFB900" /></svg>
                  <span className="text-xs pointer-events-none">Microsoft</span>
                </button>
              </div>

              <p className="mt-5 text-center text-xs text-slate-500">
                Already have an account?{" "}
                <button type="button" onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-[#C4956A] hover:text-[#D4A574] font-semibold">Sign in</button>
              </p>
            </div>
          )}

          {mode === "signup-otp" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="signup-otp">
              <button onClick={() => { setMode("signup"); setError(""); setSuccess(""); }} className="text-xs text-slate-400 hover:text-white transition-colors mb-4 flex items-center gap-1">&larr; Back to sign up</button>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-white">Verify your email</h2>
                <p className="text-sm text-slate-400 mt-1">Enter the 6-digit code we sent to <span className="text-white font-medium">{email}</span> to finish creating your <span className="text-[#C4956A] font-medium">{signupRole.label}</span> account.</p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">{success}</div>}
              {previewUrl && (
                <a href={previewUrl} target="_blank" rel="noreferrer" className="mb-4 block p-3 rounded-xl bg-[#C4956A]/10 border border-[#C4956A]/25 text-xs text-[#D4A574] hover:text-white transition-colors">
                  📬 Test email preview — click to open the inbox and read the code
                </a>
              )}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              <form onSubmit={handleVerifySignupOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">OTP Code</label>
                  <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter 6-digit OTP" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-center text-xl font-mono tracking-[0.5em] placeholder-slate-600 placeholder:text-sm placeholder:tracking-normal focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all" maxLength={6} required />
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Verifying...</span></>) : (<><span>Verify &amp; Create Account</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
                <button type="button" onClick={resendSignupOtp} disabled={isLoading} className="w-full text-xs text-slate-500 hover:text-[#C4956A] transition-colors text-center disabled:opacity-50">Didn&apos;t receive the code? Resend</button>
              </form>
            </div>
          )}

          {mode === "phone" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="phone">
              <button onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-xs text-slate-400 hover:text-white transition-colors mb-4 flex items-center gap-1">&larr; Back to login</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">Sign in with Phone</h2>
                <p className="text-sm text-slate-400 mt-1">We&apos;ll send you a one-time verification code</p>
              </div>
              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              <form onSubmit={handlePhoneLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Sending OTP...</span></>) : (<><span>Send OTP</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          {mode === "forgot" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="forgot">
              <button onClick={() => { setMode("login"); setError(""); setSuccess(""); }} className="text-xs text-slate-400 hover:text-white transition-colors mb-4 flex items-center gap-1">&larr; Back to login</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">Reset Password</h2>
                <p className="text-sm text-slate-400 mt-1">Enter your email to receive a verification code</p>
              </div>
              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@company.com" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Sending OTP...</span></>) : (<><span>Send Verification Code</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          {mode === "otp" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="otp">
              <button onClick={() => { setMode(forgotEmail ? "forgot" : "phone"); setError(""); setSuccess(""); }} className="text-xs text-slate-400 hover:text-white transition-colors mb-4 flex items-center gap-1">&larr; Back</button>
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">Enter Verification Code</h2>
                <p className="text-sm text-slate-400 mt-1">We sent a 6-digit code to <span className="text-white font-medium">{forgotEmail || phone}</span></p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">{success}</div>}
              {previewUrl && (
                <a href={previewUrl} target="_blank" rel="noreferrer" className="mb-4 block p-3 rounded-xl bg-[#C4956A]/10 border border-[#C4956A]/25 text-xs text-[#D4A574] hover:text-white transition-colors">
                  📬 Test email preview — click to open the inbox and read the code
                </a>
              )}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">OTP Code</label>
                  <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter 6-digit OTP" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-center text-xl font-mono tracking-[0.5em] placeholder-slate-600 placeholder:text-sm placeholder:tracking-normal focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all" maxLength={6} required />
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Verifying...</span></>) : (<><span>Verify Code</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
                <button type="button" className="w-full text-xs text-slate-500 hover:text-[#C4956A] transition-colors text-center">Didn&apos;t receive the code? Resend</button>
              </form>
            </div>
          )}

          {mode === "reset" && (
            <div className="glass rounded-2xl p-8 glow-cyan animate-slide-up" key="reset">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-white">Set New Password</h2>
                <p className="text-sm text-slate-400 mt-1">Create a strong password for your account</p>
              </div>
              {success && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">{success}</div>}
              {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>}
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" className="w-full pl-11 pr-12 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required minLength={8} />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C4956A]/50 focus:ring-1 focus:ring-[#C4956A]/20 transition-all text-sm" required minLength={8} />
                  </div>
                </div>
                <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-xl font-semibold text-sm overflow-hidden group disabled:cursor-wait">
                  <div className="absolute inset-0 animate-gradient bg-[length:200%_auto]" style={{ backgroundImage: "linear-gradient(90deg, #8B6247, #C4956A, #D4A574, #C4956A, #8B6247)" }} />
                  <div className="relative flex items-center justify-center gap-2 text-white">
                    {isLoading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /><span>Resetting...</span></>) : (<><span>Reset Password</span><ArrowRight className="w-4 h-4" /></>)}
                  </div>
                </button>
              </form>
            </div>
          )}

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-600 animate-fade-in" style={{ animationDelay: "1.2s", opacity: 0 }}>
            <Shield className="w-3.5 h-3.5" />
            <span>256-bit encryption &middot; SOC 2 Compliant &middot; HIPAA Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
}
