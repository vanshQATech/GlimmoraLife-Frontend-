"use client";

import { useState } from "react";
import {
  User,
  Package,
  Users,
  ShieldCheck,
  ClipboardCheck,
  ChevronRight,
  ChevronLeft,
  Check,
  Fingerprint,
  Phone,
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const steps = [
  { label: "KYC Verification", icon: Fingerprint },
  { label: "Personal Details", icon: User },
  { label: "Product Selection", icon: Package },
  { label: "Nominee Details", icon: Users },
  { label: "Declarations", icon: ShieldCheck },
  { label: "Review & Submit", icon: ClipboardCheck },
];

interface FormData {
  aadhaarNumber: string;
  aadhaarVerified: boolean;
  aadhaarLinkedPhone: string;
  aadhaarHolderName: string;
  panNumber: string;
  panVerified: boolean;
  panName: string;
  mobileNumber: string;
  mobileVerified: boolean;
  fullName: string;
  dob: string;
  gender: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  productType: string;
  sumAssured: string;
  policyTerm: string;
  premiumFrequency: string;
  nomineeName: string;
  nomineeRelationship: string;
  nomineeDob: string;
  nomineeContact: string;
  healthDeclaration: boolean;
  incomeDeclaration: boolean;
  termsAcceptance: boolean;
}

const initialFormData: FormData = {
  aadhaarNumber: "",
  aadhaarVerified: false,
  aadhaarLinkedPhone: "",
  aadhaarHolderName: "",
  panNumber: "",
  panVerified: false,
  panName: "",
  mobileNumber: "",
  mobileVerified: false,
  fullName: "",
  dob: "",
  gender: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pinCode: "",
  productType: "",
  sumAssured: "",
  policyTerm: "",
  premiumFrequency: "",
  nomineeName: "",
  nomineeRelationship: "",
  nomineeDob: "",
  nomineeContact: "",
  healthDeclaration: false,
  incomeDeclaration: false,
  termsAcceptance: false,
};

type KycStage = "aadhaar_input" | "aadhaar_otp" | "pan_input" | "mobile_input" | "mobile_otp" | "kyc_done";

const AADHAAR_HOLDER_NAMES = [
  "Rahul Sharma",
  "Priya Patel",
  "Amit Kumar",
  "Sneha Reddy",
  "Vikram Singh",
  "Anjali Gupta",
  "Rohan Mehta",
  "Kavya Iyer",
  "Arjun Desai",
  "Neha Kapoor",
];

const lookupAadhaarHolder = (digits: string) => {
  const idx = parseInt(digits.slice(-1), 10);
  return AADHAAR_HOLDER_NAMES[Number.isFinite(idx) ? idx : 0];
};

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const inputClass =
  "w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40 transition-colors";
const selectClass =
  "w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C4956A]/40 transition-colors appearance-none";
const labelClass = "block text-xs text-slate-500 mb-1.5 font-medium";

export default function NewApplicationPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<FormData>(initialFormData);

  // KYC verification state
  const [kycStage, setKycStage] = useState<KycStage>("aadhaar_input");
  const [aadhaarOtp, setAadhaarOtp] = useState("");
  const [generatedAadhaarOtp, setGeneratedAadhaarOtp] = useState("");
  const [mobileOtp, setMobileOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [kycError, setKycError] = useState("");
  const [otpSentMessage, setOtpSentMessage] = useState("");
  const [aadhaarOtpTimer, setAadhaarOtpTimer] = useState(0);
  const [mobileOtpTimer, setMobileOtpTimer] = useState(0);

  const update = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const canGoNext = () => {
    if (currentStep === 0) {
      return formData.aadhaarVerified && formData.panVerified && formData.mobileVerified;
    }
    return true;
  };

  const next = () => {
    if (!canGoNext()) return;
    setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
  };
  const prev = () => setCurrentStep((s) => Math.max(s - 1, 0));

  // Start countdown timer
  const startTimer = (setter: React.Dispatch<React.SetStateAction<number>>) => {
    setter(30);
    const interval = setInterval(() => {
      setter((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Format Aadhaar: XXXX XXXX XXXX
  const formatAadhaar = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  };

  // Format PAN: ABCDE1234F
  const formatPan = (value: string) => {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  };

  // Aadhaar: Send OTP
  const handleAadhaarSendOtp = () => {
    setKycError("");
    const digits = formData.aadhaarNumber.replace(/\D/g, "");
    if (digits.length !== 12) {
      setKycError("Please enter a valid 12-digit Aadhaar number");
      return;
    }
    setIsVerifying(true);
    // Simulate OTP send - in production this calls UIDAI API
    setTimeout(() => {
      const maskedPhone = "XXXXXX" + digits.slice(-4);
      const otp = generateOtp();
      setGeneratedAadhaarOtp(otp);
      setFormData((prev) => ({ ...prev, aadhaarLinkedPhone: maskedPhone }));
      setOtpSentMessage(`OTP sent to phone number linked with Aadhaar (${maskedPhone}) — Demo OTP: ${otp}`);
      setKycStage("aadhaar_otp");
      setIsVerifying(false);
      startTimer(setAadhaarOtpTimer);
    }, 1500);
  };

  // Aadhaar: Verify OTP
  const handleAadhaarVerifyOtp = () => {
    setKycError("");
    if (aadhaarOtp.length !== 6) {
      setKycError("Please enter a valid 6-digit OTP");
      return;
    }
    if (aadhaarOtp !== generatedAadhaarOtp) {
      setKycError("Incorrect OTP. Please check and try again.");
      return;
    }
    setIsVerifying(true);
    // Simulate OTP verification
    setTimeout(() => {
      const digits = formData.aadhaarNumber.replace(/\D/g, "");
      const holderName = lookupAadhaarHolder(digits);
      setFormData((prev) => ({
        ...prev,
        aadhaarVerified: true,
        aadhaarHolderName: holderName,
        fullName: prev.fullName || holderName,
      }));
      setOtpSentMessage("");
      setKycStage("pan_input");
      setIsVerifying(false);
      setAadhaarOtp("");
      setGeneratedAadhaarOtp("");
    }, 1500);
  };

  // PAN: Verify
  const handlePanVerify = () => {
    setKycError("");
    const pan = formData.panNumber;
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pan)) {
      setKycError("Please enter a valid PAN number (e.g., ABCDE1234F)");
      return;
    }
    setIsVerifying(true);
    // Simulate PAN verification
    setTimeout(() => {
      setFormData((prev) => ({ ...prev, panVerified: true }));
      setKycStage("mobile_input");
      setIsVerifying(false);
    }, 1500);
  };

  // Mobile: Send OTP
  const handleMobileSendOtp = () => {
    setKycError("");
    const digits = formData.mobileNumber.replace(/\D/g, "");
    if (digits.length !== 10) {
      setKycError("Please enter a valid 10-digit mobile number");
      return;
    }
    setIsVerifying(true);
    setTimeout(() => {
      setOtpSentMessage(`OTP sent to +91 ${formData.mobileNumber}`);
      setKycStage("mobile_otp");
      setIsVerifying(false);
      startTimer(setMobileOtpTimer);
    }, 1500);
  };

  // Mobile: Verify OTP
  const handleMobileVerifyOtp = () => {
    setKycError("");
    if (mobileOtp.length !== 6) {
      setKycError("Please enter a valid 6-digit OTP");
      return;
    }
    setIsVerifying(true);
    setTimeout(() => {
      setFormData((prev) => ({
        ...prev,
        mobileVerified: true,
        phone: prev.mobileNumber,
      }));
      setOtpSentMessage("");
      setKycStage("kyc_done");
      setIsVerifying(false);
      setMobileOtp("");
    }, 1500);
  };

  // Resend OTP handlers
  const handleResendAadhaarOtp = () => {
    if (aadhaarOtpTimer > 0) return;
    setAadhaarOtp("");
    setKycError("");
    setIsVerifying(true);
    setTimeout(() => {
      const otp = generateOtp();
      setGeneratedAadhaarOtp(otp);
      setOtpSentMessage(`OTP re-sent to phone linked with Aadhaar (${formData.aadhaarLinkedPhone}) — Demo OTP: ${otp}`);
      setIsVerifying(false);
      startTimer(setAadhaarOtpTimer);
    }, 1000);
  };

  const handleResendMobileOtp = () => {
    if (mobileOtpTimer > 0) return;
    setMobileOtp("");
    setKycError("");
    setIsVerifying(true);
    setTimeout(() => {
      setOtpSentMessage(`OTP re-sent to +91 ${formData.mobileNumber}`);
      setIsVerifying(false);
      startTimer(setMobileOtpTimer);
    }, 1000);
  };

  const handleSubmit = () => {
    alert("Application submitted successfully!");
    setFormData(initialFormData);
    setCurrentStep(0);
    setKycStage("aadhaar_input");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#C4956A]/10 to-transparent rounded-full blur-3xl" />
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-900">New Application</h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete KYC verification and all steps to submit your insurance application
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5">
        <div className="flex items-center justify-between">
          {steps.map((step, i) => {
            const Icon = step.icon;
            const isActive = i === currentStep;
            const isComplete = i < currentStep;
            return (
              <div key={step.label} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      isComplete
                        ? "bg-gradient-to-br from-[#D4A574] to-[#8B6247] shadow-md shadow-[#C4956A]/30"
                        : isActive
                        ? "bg-[#C4956A]/20 border-2 border-[#C4956A]"
                        : "bg-slate-50 border border-slate-200"
                    }`}
                  >
                    {isComplete ? (
                      <Check className="w-4 h-4 text-slate-900" />
                    ) : (
                      <Icon className={`w-4 h-4 ${isActive ? "text-[#C4956A]" : "text-slate-500"}`} />
                    )}
                  </div>
                  <span className={`text-[10px] mt-2 font-medium text-center ${isActive ? "text-[#C4956A]" : isComplete ? "text-slate-700" : "text-slate-500"}`}>
                    {step.label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-2 rounded-full transition-colors ${i < currentStep ? "bg-gradient-to-r from-[#D4A574] to-[#8B6247]" : "bg-slate-100"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Content */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-6">
        {/* Step 0: KYC Verification */}
        {currentStep === 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-1">KYC Verification</h2>
              <p className="text-xs text-slate-500">Verify your identity with Aadhaar, PAN, and Mobile number before proceeding</p>
            </div>

            {/* KYC Progress Indicators */}
            <div className="grid grid-cols-3 gap-3">
              <div className={`rounded-xl p-4 border transition-all ${formData.aadhaarVerified ? "border-emerald-500/30 bg-emerald-500/5" : kycStage === "aadhaar_input" || kycStage === "aadhaar_otp" ? "border-[#C4956A]/30 bg-[#C4956A]/5" : "border-slate-200 bg-slate-50"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {formData.aadhaarVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Fingerprint className="w-4 h-4 text-[#C4956A]" />}
                  <span className="text-xs font-semibold text-slate-900">Aadhaar</span>
                </div>
                <span className={`text-[10px] font-medium ${formData.aadhaarVerified ? "text-emerald-400" : "text-slate-500"}`}>
                  {formData.aadhaarVerified ? "Verified" : kycStage === "aadhaar_otp" ? "OTP Sent" : "Pending"}
                </span>
              </div>
              <div className={`rounded-xl p-4 border transition-all ${formData.panVerified ? "border-emerald-500/30 bg-emerald-500/5" : kycStage === "pan_input" ? "border-[#C4956A]/30 bg-[#C4956A]/5" : "border-slate-200 bg-slate-50"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {formData.panVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <CreditCard className="w-4 h-4 text-slate-500" />}
                  <span className="text-xs font-semibold text-slate-900">PAN Card</span>
                </div>
                <span className={`text-[10px] font-medium ${formData.panVerified ? "text-emerald-400" : "text-slate-500"}`}>
                  {formData.panVerified ? "Verified" : "Pending"}
                </span>
              </div>
              <div className={`rounded-xl p-4 border transition-all ${formData.mobileVerified ? "border-emerald-500/30 bg-emerald-500/5" : kycStage === "mobile_input" || kycStage === "mobile_otp" ? "border-[#C4956A]/30 bg-[#C4956A]/5" : "border-slate-200 bg-slate-50"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {formData.mobileVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Phone className="w-4 h-4 text-slate-500" />}
                  <span className="text-xs font-semibold text-slate-900">Mobile</span>
                </div>
                <span className={`text-[10px] font-medium ${formData.mobileVerified ? "text-emerald-400" : "text-slate-500"}`}>
                  {formData.mobileVerified ? "Verified" : kycStage === "mobile_otp" ? "OTP Sent" : "Pending"}
                </span>
              </div>
            </div>

            {/* Error / Success Messages */}
            {kycError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-xs text-red-400">{kycError}</span>
              </div>
            )}
            {otpSentMessage && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs text-emerald-400">{otpSentMessage}</span>
              </div>
            )}

            {/* ──── AADHAAR INPUT ──── */}
            {kycStage === "aadhaar_input" && (
              <div className="rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] flex items-center justify-center">
                    <Fingerprint className="w-5 h-5 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Aadhaar Verification</h3>
                    <p className="text-[11px] text-slate-500">Enter your 12-digit Aadhaar number. OTP will be sent to the linked mobile number.</p>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Aadhaar Number</label>
                  <input
                    type="text"
                    value={formData.aadhaarNumber}
                    onChange={(e) => update("aadhaarNumber", formatAadhaar(e.target.value))}
                    placeholder="XXXX XXXX XXXX"
                    maxLength={14}
                    className={`${inputClass} text-lg font-mono tracking-wider`}
                  />
                  <p className="text-[10px] text-slate-500 mt-1">An OTP will be sent to the mobile number registered with your Aadhaar</p>
                </div>

                <button
                  onClick={handleAadhaarSendOtp}
                  disabled={isVerifying || formData.aadhaarNumber.replace(/\D/g, "").length !== 12}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
                  {isVerifying ? "Sending OTP..." : "Send OTP to Linked Mobile"}
                </button>
              </div>
            )}

            {/* ──── AADHAAR OTP VERIFICATION ──── */}
            {kycStage === "aadhaar_otp" && (
              <div className="rounded-xl border border-[#C4956A]/20 bg-[#C4956A]/5 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] flex items-center justify-center">
                    <Fingerprint className="w-5 h-5 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Aadhaar OTP Verification</h3>
                    <p className="text-[11px] text-slate-500">
                      Enter the 6-digit OTP sent to {formData.aadhaarLinkedPhone}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <Fingerprint className="w-4 h-4 text-[#C4956A]" />
                  <span className="text-xs text-slate-700 font-mono">{formData.aadhaarNumber}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto" />
                </div>

                <div>
                  <label className={labelClass}>Enter OTP</label>
                  <input
                    type="text"
                    value={aadhaarOtp}
                    onChange={(e) => setAadhaarOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    className={`${inputClass} text-center text-xl font-mono tracking-[0.5em]`}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={handleResendAadhaarOtp}
                    disabled={aadhaarOtpTimer > 0}
                    className={`text-xs transition-colors ${aadhaarOtpTimer > 0 ? "text-slate-500 cursor-not-allowed" : "text-[#C4956A] hover:text-[#D4A574]"}`}
                  >
                    {aadhaarOtpTimer > 0 ? `Resend OTP in ${aadhaarOtpTimer}s` : "Resend OTP"}
                  </button>

                  <button
                    onClick={handleAadhaarVerifyOtp}
                    disabled={isVerifying || aadhaarOtp.length !== 6}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    {isVerifying ? "Verifying..." : "Verify Aadhaar OTP"}
                  </button>
                </div>

                <button
                  onClick={() => { setKycStage("aadhaar_input"); setAadhaarOtp(""); setOtpSentMessage(""); setKycError(""); }}
                  className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
                >
                  &larr; Change Aadhaar number
                </button>
              </div>
            )}

            {/* ──── PAN INPUT ──── */}
            {kycStage === "pan_input" && (
              <div className="rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">PAN Card Verification</h3>
                    <p className="text-[11px] text-slate-500">Enter your 10-character PAN number for identity verification</p>
                  </div>
                </div>

                {/* Show Aadhaar verified badge */}
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs text-emerald-300">Aadhaar verified: {formData.aadhaarHolderName} ({formData.aadhaarNumber})</span>
                </div>

                <div>
                  <label className={labelClass}>PAN Number</label>
                  <input
                    type="text"
                    value={formData.panNumber}
                    onChange={(e) => update("panNumber", formatPan(e.target.value))}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    className={`${inputClass} text-lg font-mono tracking-wider uppercase`}
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Format: 5 letters, 4 digits, 1 letter (e.g., ABCDE1234F)</p>
                </div>

                <button
                  onClick={handlePanVerify}
                  disabled={isVerifying || formData.panNumber.length !== 10}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  {isVerifying ? "Verifying PAN..." : "Verify PAN"}
                </button>
              </div>
            )}

            {/* ──── MOBILE INPUT ──── */}
            {kycStage === "mobile_input" && (
              <div className="rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] flex items-center justify-center">
                    <Phone className="w-5 h-5 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Mobile Number Verification</h3>
                    <p className="text-[11px] text-slate-500">Enter your mobile number. An OTP will be sent for verification.</p>
                  </div>
                </div>

                {/* Show verified badges */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs text-emerald-300">Aadhaar verified: {formData.aadhaarHolderName} ({formData.aadhaarNumber})</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs text-emerald-300">PAN verified: {formData.panNumber}</span>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Mobile Number</label>
                  <div className="flex gap-2">
                    <div className="flex items-center px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500">
                      +91
                    </div>
                    <input
                      type="tel"
                      value={formData.mobileNumber}
                      onChange={(e) => update("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="Enter 10-digit mobile number"
                      maxLength={10}
                      className={`${inputClass} flex-1 font-mono`}
                    />
                  </div>
                </div>

                <button
                  onClick={handleMobileSendOtp}
                  disabled={isVerifying || formData.mobileNumber.replace(/\D/g, "").length !== 10}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
                  {isVerifying ? "Sending OTP..." : "Send OTP"}
                </button>
              </div>
            )}

            {/* ──── MOBILE OTP VERIFICATION ──── */}
            {kycStage === "mobile_otp" && (
              <div className="rounded-xl border border-[#C4956A]/20 bg-[#C4956A]/5 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] flex items-center justify-center">
                    <Phone className="w-5 h-5 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Mobile OTP Verification</h3>
                    <p className="text-[11px] text-slate-500">
                      Enter the 6-digit OTP sent to +91 {formData.mobileNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <Phone className="w-4 h-4 text-[#C4956A]" />
                  <span className="text-xs text-slate-700 font-mono">+91 {formData.mobileNumber}</span>
                </div>

                <div>
                  <label className={labelClass}>Enter OTP</label>
                  <input
                    type="text"
                    value={mobileOtp}
                    onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    className={`${inputClass} text-center text-xl font-mono tracking-[0.5em]`}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={handleResendMobileOtp}
                    disabled={mobileOtpTimer > 0}
                    className={`text-xs transition-colors ${mobileOtpTimer > 0 ? "text-slate-500 cursor-not-allowed" : "text-[#C4956A] hover:text-[#D4A574]"}`}
                  >
                    {mobileOtpTimer > 0 ? `Resend OTP in ${mobileOtpTimer}s` : "Resend OTP"}
                  </button>

                  <button
                    onClick={handleMobileVerifyOtp}
                    disabled={isVerifying || mobileOtp.length !== 6}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    {isVerifying ? "Verifying..." : "Verify Mobile OTP"}
                  </button>
                </div>

                <button
                  onClick={() => { setKycStage("mobile_input"); setMobileOtp(""); setOtpSentMessage(""); setKycError(""); }}
                  className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
                >
                  &larr; Change mobile number
                </button>
              </div>
            )}

            {/* ──── KYC COMPLETE ──── */}
            {kycStage === "kyc_done" && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-slate-900" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">KYC Verification Complete</h3>
                    <p className="text-xs text-emerald-300">All documents have been verified successfully</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2">
                      <Fingerprint className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs text-slate-700">Aadhaar</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-900">{formData.aadhaarHolderName}</span>
                      <span className="text-xs text-slate-500 font-mono">{formData.aadhaarNumber}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs text-slate-700">PAN Card</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-900 font-mono">{formData.panNumber}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs text-slate-700">Mobile</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-900 font-mono">+91 {formData.mobileNumber}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500">Click &quot;Next&quot; to proceed with your application details.</p>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Personal Details */}
        {currentStep === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Personal Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Full Name</label>
                <input type="text" value={formData.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder="Enter your full name" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input type="date" value={formData.dob} onChange={(e) => update("dob", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Gender</label>
                <select value={formData.gender} onChange={(e) => update("gender", e.target.value)} className={selectClass}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input type="email" value={formData.email} onChange={(e) => update("email", e.target.value)} placeholder="Enter your email" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <div className="flex items-center gap-2">
                  <input type="tel" value={formData.phone} readOnly className={`${inputClass} bg-slate-50 text-slate-500`} />
                  {formData.mobileVerified && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">Phone auto-filled from KYC verification</p>
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Address</label>
                <input type="text" value={formData.address} onChange={(e) => update("address", e.target.value)} placeholder="Enter your address" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>City</label>
                <input type="text" value={formData.city} onChange={(e) => update("city", e.target.value)} placeholder="Enter city" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>State</label>
                <input type="text" value={formData.state} onChange={(e) => update("state", e.target.value)} placeholder="Enter state" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>PIN Code</label>
                <input type="text" value={formData.pinCode} onChange={(e) => update("pinCode", e.target.value)} placeholder="Enter PIN code" className={inputClass} />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Product Selection */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Product Selection</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Product Type</label>
                <select value={formData.productType} onChange={(e) => update("productType", e.target.value)} className={selectClass}>
                  <option value="">Select Product</option>
                  <option value="Term Life">Term Life</option>
                  <option value="Whole Life">Whole Life</option>
                  <option value="Endowment">Endowment</option>
                  <option value="ULIP">ULIP</option>
                  <option value="Health">Health</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Sum Assured</label>
                <input type="text" value={formData.sumAssured} onChange={(e) => update("sumAssured", e.target.value)} placeholder="Enter sum assured" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Policy Term</label>
                <select value={formData.policyTerm} onChange={(e) => update("policyTerm", e.target.value)} className={selectClass}>
                  <option value="">Select Term</option>
                  <option value="5 Years">5 Years</option>
                  <option value="10 Years">10 Years</option>
                  <option value="15 Years">15 Years</option>
                  <option value="20 Years">20 Years</option>
                  <option value="25 Years">25 Years</option>
                  <option value="30 Years">30 Years</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Premium Frequency</label>
                <select value={formData.premiumFrequency} onChange={(e) => update("premiumFrequency", e.target.value)} className={selectClass}>
                  <option value="">Select Frequency</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Half-Yearly">Half-Yearly</option>
                  <option value="Annually">Annually</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Nominee Details */}
        {currentStep === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Nominee Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Nominee Name</label>
                <input type="text" value={formData.nomineeName} onChange={(e) => update("nomineeName", e.target.value)} placeholder="Enter nominee name" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Relationship</label>
                <select value={formData.nomineeRelationship} onChange={(e) => update("nomineeRelationship", e.target.value)} className={selectClass}>
                  <option value="">Select Relationship</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Parent">Parent</option>
                  <option value="Child">Child</option>
                  <option value="Sibling">Sibling</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input type="date" value={formData.nomineeDob} onChange={(e) => update("nomineeDob", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Contact Number</label>
                <input type="tel" value={formData.nomineeContact} onChange={(e) => update("nomineeContact", e.target.value)} placeholder="Enter contact number" className={inputClass} />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Declarations & Consent */}
        {currentStep === 4 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Declarations & Consent</h2>
            <div className="space-y-4">
              <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 hover:border-[#C4956A]/20 transition-colors cursor-pointer">
                <input type="checkbox" checked={formData.healthDeclaration} onChange={(e) => update("healthDeclaration", e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-slate-200 bg-slate-50 accent-[#C4956A]" />
                <div>
                  <p className="text-sm text-slate-900 font-medium">Health Declaration</p>
                  <p className="text-xs text-slate-500 mt-1">I declare that I am in good health and have disclosed all pre-existing medical conditions, treatments, and hospitalizations to the best of my knowledge.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 hover:border-[#C4956A]/20 transition-colors cursor-pointer">
                <input type="checkbox" checked={formData.incomeDeclaration} onChange={(e) => update("incomeDeclaration", e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-slate-200 bg-slate-50 accent-[#C4956A]" />
                <div>
                  <p className="text-sm text-slate-900 font-medium">Income Declaration</p>
                  <p className="text-xs text-slate-500 mt-1">I confirm that my annual income details provided are accurate and I understand the premium obligations associated with this policy.</p>
                </div>
              </label>
              <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 hover:border-[#C4956A]/20 transition-colors cursor-pointer">
                <input type="checkbox" checked={formData.termsAcceptance} onChange={(e) => update("termsAcceptance", e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-slate-200 bg-slate-50 accent-[#C4956A]" />
                <div>
                  <p className="text-sm text-slate-900 font-medium">Terms & Conditions</p>
                  <p className="text-xs text-slate-500 mt-1">I have read and agree to the terms and conditions, privacy policy, and understand that providing false information may lead to claim rejection.</p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {currentStep === 5 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Review & Submit</h2>
            <p className="text-sm text-slate-500 mb-6">Please review all the information below before submitting your application.</p>

            {/* KYC Verification Review */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-emerald-500/10 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> KYC Verification
                </h3>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Aadhaar Number</div>
                  <div className="text-sm text-slate-900 mt-0.5 font-mono flex items-center gap-2">{formData.aadhaarNumber} <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /></div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">PAN Number</div>
                  <div className="text-sm text-slate-900 mt-0.5 font-mono flex items-center gap-2">{formData.panNumber} <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /></div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Mobile Number</div>
                  <div className="text-sm text-slate-900 mt-0.5 font-mono flex items-center gap-2">+91 {formData.mobileNumber} <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /></div>
                </div>
              </div>
            </div>

            {/* Personal Details Review */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-[#C4956A] uppercase tracking-wider">Personal Details</h3>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Full Name", value: formData.fullName },
                  { label: "Date of Birth", value: formData.dob },
                  { label: "Gender", value: formData.gender },
                  { label: "Email", value: formData.email },
                  { label: "Phone", value: formData.phone },
                  { label: "Address", value: formData.address },
                  { label: "City", value: formData.city },
                  { label: "State", value: formData.state },
                  { label: "PIN Code", value: formData.pinCode },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">{item.label}</div>
                    <div className="text-sm text-slate-900 mt-0.5">{item.value || "--"}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Product Selection Review */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-[#C4956A] uppercase tracking-wider">Product Selection</h3>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Product Type", value: formData.productType },
                  { label: "Sum Assured", value: formData.sumAssured },
                  { label: "Policy Term", value: formData.policyTerm },
                  { label: "Premium Frequency", value: formData.premiumFrequency },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">{item.label}</div>
                    <div className="text-sm text-slate-900 mt-0.5">{item.value || "--"}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Nominee Details Review */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-[#C4956A] uppercase tracking-wider">Nominee Details</h3>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Nominee Name", value: formData.nomineeName },
                  { label: "Relationship", value: formData.nomineeRelationship },
                  { label: "Date of Birth", value: formData.nomineeDob },
                  { label: "Contact Number", value: formData.nomineeContact },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">{item.label}</div>
                    <div className="text-sm text-slate-900 mt-0.5">{item.value || "--"}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Declarations Review */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-[#C4956A] uppercase tracking-wider">Declarations</h3>
              </div>
              <div className="p-5 space-y-3">
                {[
                  { label: "Health Declaration", accepted: formData.healthDeclaration },
                  { label: "Income Declaration", accepted: formData.incomeDeclaration },
                  { label: "Terms & Conditions", accepted: formData.termsAcceptance },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-sm">
                    {item.accepted ? <Check className="w-4 h-4 text-emerald-400" /> : <div className="w-4 h-4 rounded-full border border-red-400/50" />}
                    <span className={item.accepted ? "text-slate-900" : "text-red-400"}>{item.label}</span>
                    <span className={`text-xs ${item.accepted ? "text-emerald-400" : "text-red-400"}`}>{item.accepted ? "Accepted" : "Not accepted"}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8 pt-5 border-t border-slate-100">
          <button
            onClick={prev}
            disabled={currentStep === 0}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              currentStep === 0 ? "text-slate-400 cursor-not-allowed" : "text-slate-700 border border-slate-200 hover:ring-2 hover:ring-[#C4956A]/30 hover:text-slate-900"
            }`}
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {currentStep < steps.length - 1 ? (
            <button
              onClick={next}
              disabled={!canGoNext()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-opacity ${
                canGoNext()
                  ? "bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-slate-900 hover:opacity-90"
                  : "bg-slate-700 text-slate-500 cursor-not-allowed"
              }`}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Check className="w-4 h-4" /> Submit Application
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
