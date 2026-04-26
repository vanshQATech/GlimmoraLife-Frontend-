"use client";

import { useState } from "react";
import { ArrowRight, ArrowLeft, Bot, Shield, CheckCircle2, Calculator, User, Calendar, IndianRupee } from "lucide-react";
import Link from "next/link";

export default function GetQuote() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "Rajesh Kumar",
    age: "42",
    gender: "Male",
    smoker: "No",
    income: "2400000",
    cover: "10000000",
    term: "20",
    product: "Term Life",
  });
  const [showQuote, setShowQuote] = useState(false);

  const handleGetQuote = () => {
    setShowQuote(true);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <Link href="/customer/buy" className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1">
        <ArrowLeft className="w-3 h-3" /> Back to products
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-white">Get Your Quote</h1>
        <p className="text-sm text-slate-400 mt-1">Answer a few questions to get an instant AI-powered quote</p>
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step >= s ? "bg-[#C4956A] text-white" : "bg-white/5 text-slate-500"}`}>
              {step > s ? "✓" : s}
            </div>
            <span className={`text-xs hidden sm:block ${step >= s ? "text-white" : "text-slate-500"}`}>
              {s === 1 ? "Personal" : s === 2 ? "Coverage" : "Quote"}
            </span>
            {s < 3 && <div className={`flex-1 h-px ${step > s ? "bg-[#C4956A]" : "bg-white/10"}`} />}
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl p-6 sm:p-8">
        {/* Step 1: Personal Details */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-white">Personal Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Full Name</label>
                <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Age</label>
                <input type="number" value={formData.age} onChange={(e) => setFormData({ ...formData, age: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Gender</label>
                <select value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all">
                  <option value="Male" className="bg-[#0f172a]">Male</option>
                  <option value="Female" className="bg-[#0f172a]">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Do you smoke?</label>
                <select value={formData.smoker} onChange={(e) => setFormData({ ...formData, smoker: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all">
                  <option value="No" className="bg-[#0f172a]">No</option>
                  <option value="Yes" className="bg-[#0f172a]">Yes</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Annual Income (₹)</label>
                <input type="number" value={formData.income} onChange={(e) => setFormData({ ...formData, income: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all" />
              </div>
            </div>
            <button onClick={() => setStep(2)} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
              Next: Coverage Details <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 2: Coverage */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-base font-semibold text-white">Coverage Details</h2>

            {/* AI suggestion */}
            <div className="p-3.5 rounded-xl bg-[#C4956A]/5 border border-[#C4956A]/10">
              <div className="flex items-start gap-2">
                <Bot className="w-4 h-4 text-[#C4956A] mt-0.5 shrink-0" />
                <p className="text-xs text-slate-300">
                  <strong className="text-white">AI Suggests:</strong> Based on your income of ₹24L/yr, a cover of <strong className="text-[#C4956A]">₹1Cr - ₹2.5Cr</strong> is recommended (10-15x annual income).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Product Type</label>
                <select value={formData.product} onChange={(e) => setFormData({ ...formData, product: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all">
                  <option value="Term Life" className="bg-[#0f172a]">Term Life Insurance</option>
                  <option value="Health" className="bg-[#0f172a]">Health Shield Plus</option>
                  <option value="Critical Illness" className="bg-[#0f172a]">Critical Illness Cover</option>
                  <option value="Personal Accident" className="bg-[#0f172a]">Personal Accident</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Cover Amount (₹)</label>
                <select value={formData.cover} onChange={(e) => setFormData({ ...formData, cover: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all">
                  <option value="5000000" className="bg-[#0f172a]">₹50 Lakh</option>
                  <option value="10000000" className="bg-[#0f172a]">₹1 Crore</option>
                  <option value="25000000" className="bg-[#0f172a]">₹2.5 Crore</option>
                  <option value="50000000" className="bg-[#0f172a]">₹5 Crore</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wider">Policy Term (Years)</label>
                <select value={formData.term} onChange={(e) => setFormData({ ...formData, term: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#C4956A]/50 transition-all">
                  <option value="10" className="bg-[#0f172a]">10 Years</option>
                  <option value="15" className="bg-[#0f172a]">15 Years</option>
                  <option value="20" className="bg-[#0f172a]">20 Years</option>
                  <option value="30" className="bg-[#0f172a]">30 Years</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border border-white/10 text-white text-sm font-medium hover:bg-white/5 transition-all">
                Back
              </button>
              <button onClick={() => { setStep(3); handleGetQuote(); }} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                <Calculator className="w-4 h-4" /> Get My Quote
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Quote Result */}
        {step === 3 && showQuote && (
          <div className="space-y-5 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Your Quote is Ready!</h2>

            <div className="glass rounded-xl p-6 text-left">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-xs text-slate-500">Product</div>
                  <div className="text-sm text-white font-medium">{formData.product} Insurance</div>
                </div>
                <Shield className="w-8 h-8 text-[#C4956A]" />
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><div className="text-[10px] text-slate-500 uppercase">Cover Amount</div><div className="text-lg font-bold text-white">₹{(parseInt(formData.cover) / 10000000).toFixed(1)} Cr</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase">Policy Term</div><div className="text-lg font-bold text-white">{formData.term} Years</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase">Applicant</div><div className="text-sm text-white">{formData.name}, {formData.age}yrs</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase">Smoker</div><div className="text-sm text-white">{formData.smoker}</div></div>
              </div>

              <div className="border-t border-white/5 pt-4">
                <div className="text-xs text-slate-500 mb-1">Your Premium</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white">₹1,850</span>
                  <span className="text-sm text-slate-400">/month</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">or ₹20,200/year (save ₹2,000 with annual payment)</div>
              </div>

              <div className="mt-4 p-3 rounded-lg bg-[#C4956A]/5 border border-[#C4956A]/10">
                <div className="flex items-start gap-2">
                  <Bot className="w-3.5 h-3.5 text-[#C4956A] mt-0.5 shrink-0" />
                  <p className="text-[11px] text-slate-400">
                    <strong className="text-white">AI Note:</strong> This premium is 18% lower than industry average for your profile. You qualify for non-smoker discount. No medical test required for this cover amount.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border border-white/10 text-white text-sm font-medium hover:bg-white/5 transition-all">
                Modify Quote
              </button>
              <Link href="/customer/buy/apply" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                Proceed to Apply <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
