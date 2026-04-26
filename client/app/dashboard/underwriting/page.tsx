"use client";

import Link from "next/link";
import {
  FileCheck,
  Search,
  Filter,
  Plus,
  ArrowUpRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Eye,
  Brain,
  Zap,
  Inbox,
} from "lucide-react";
import { useApplications, AppStatus } from "@/app/lib/applicationsStore";
import UnderwriterAI from "@/app/components/UnderwriterAI";

const liveStatusStyles: Record<AppStatus, string> = {
  Pending: "text-amber-400 bg-amber-400/10",
  Approved: "text-emerald-400 bg-emerald-400/10",
  Rejected: "text-red-400 bg-red-400/10",
  "Need Info": "text-cyan-400 bg-cyan-400/10",
};

const proposals = [
  { id: "UW-8834", applicant: "Rajesh Kumar", age: 42, product: "Term Life - ₹2.5Cr", tier: "Complex", status: "In Review", risk: 72, assigned: "Dr. Mehra", time: "12m ago" },
  { id: "UW-8833", applicant: "Priya Mehta", age: 28, product: "Health Shield - ₹10L", tier: "Simple", status: "Auto-Approved", risk: 18, assigned: "System", time: "28m ago" },
  { id: "UW-8832", applicant: "Anil Sharma", age: 55, product: "Whole Life - ₹1Cr", tier: "Complex", status: "Medical Pending", risk: 64, assigned: "Dr. Singh", time: "1h ago" },
  { id: "UW-8831", applicant: "Sunita Devi", age: 35, product: "ULIP - ₹50L", tier: "Medium", status: "Financial Review", risk: 41, assigned: "Vikram R.", time: "2h ago" },
  { id: "UW-8830", applicant: "Mohan Das", age: 48, product: "Critical Illness - ₹25L", tier: "Complex", status: "Referred to RI", risk: 78, assigned: "RI Team", time: "3h ago" },
  { id: "UW-8829", applicant: "Kavita Joshi", age: 31, product: "Term Life - ₹1Cr", tier: "Simple", status: "Auto-Approved", risk: 12, assigned: "System", time: "3.5h ago" },
  { id: "UW-8828", applicant: "Ramesh Gupta", age: 60, product: "Pension Plan - ₹75L", tier: "Complex", status: "Declined", risk: 89, assigned: "Sr. UW", time: "4h ago" },
];

const statusStyles: Record<string, string> = {
  "In Review": "text-cyan-400 bg-cyan-400/10",
  "Auto-Approved": "text-emerald-400 bg-emerald-400/10",
  "Medical Pending": "text-amber-400 bg-amber-400/10",
  "Financial Review": "text-violet-400 bg-violet-400/10",
  "Referred to RI": "text-blue-400 bg-blue-400/10",
  Declined: "text-red-400 bg-red-400/10",
};

function getRiskColor(risk: number) {
  if (risk < 30) return "text-emerald-400";
  if (risk < 60) return "text-amber-400";
  return "text-red-400";
}

function getRiskBar(risk: number) {
  if (risk < 30) return "bg-emerald-500";
  if (risk < 60) return "bg-amber-500";
  return "bg-red-500";
}

export default function UnderwritingPage() {
  const liveApps = useApplications();
  return (
    <div className="space-y-6 animate-fade-in">
      <UnderwriterAI apps={liveApps} />

      {/* Live Customer Submissions */}
      <div className="glass rounded-xl overflow-hidden border border-cyan-500/10">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Live Customer Submissions</h2>
            <span className="text-[9px] text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded-full">{liveApps.length}</span>
          </div>
          <span className="text-[10px] text-slate-500">Real-time from customer portal</span>
        </div>
        {liveApps.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No live submissions yet. Have a customer submit an application from the customer portal.
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {liveApps.map((a) => (
              <Link
                key={a.id}
                href={`/dashboard/underwriting/${a.id}`}
                className="block px-5 py-4 hover:bg-white/[0.02] cursor-pointer transition-all"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="text-xs font-mono text-cyan-300">{a.id}</div>
                    <div>
                      <div className="text-sm text-white">{a.customer.name}</div>
                      <div className="text-[10px] text-slate-500">
                        Age {a.customer.age} · {a.plan.name} · {a.plan.cover}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${a.riskScore < 30 ? "bg-emerald-500" : a.riskScore < 60 ? "bg-amber-500" : "bg-red-500"}`}
                          style={{ width: `${a.riskScore}%` }}
                        />
                      </div>
                      <span className={`text-xs font-mono ${a.riskScore < 30 ? "text-emerald-400" : a.riskScore < 60 ? "text-amber-400" : "text-red-400"}`}>
                        {a.riskScore}
                      </span>
                    </div>
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${liveStatusStyles[a.status]}`}>
                      {a.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Underwriting Command Center</h1>
          <p className="text-sm text-slate-400 mt-1">AGI-powered risk assessment and decision engine</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" />
          New Proposal
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Proposals", value: "1,247", sub: "This month", icon: FileCheck, color: "cyan" },
          { label: "Auto-Approved (STP)", value: "87.3%", sub: "+3.1% from last month", icon: Zap, color: "emerald" },
          { label: "Avg TAT", value: "4.2h", sub: "Target: < 8h", icon: Clock, color: "violet" },
          { label: "Pending Review", value: "89", sub: "12 critical", icon: AlertTriangle, color: "amber" },
          { label: "AI Confidence", value: "94.2%", sub: "Model v2.4", icon: Brain, color: "blue" },
        ].map((s) => (
          <div key={s.label} className="stat-card glass rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg bg-${s.color}-500/10`}>
                <s.icon className={`w-4 h-4 text-${s.color}-400`} />
              </div>
            </div>
            <div className="text-xl font-bold text-white">{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
            <div className="text-[10px] text-slate-600 mt-1">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Decision Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {[
          { label: "Accept Standard", count: 847, pct: "67.8%", color: "emerald", icon: CheckCircle2 },
          { label: "Accept with Loading", count: 156, pct: "12.5%", color: "cyan", icon: TrendingUp },
          { label: "Referred", count: 189, pct: "15.2%", color: "amber", icon: AlertTriangle },
          { label: "Declined", count: 55, pct: "4.4%", color: "red", icon: XCircle },
        ].map((d) => (
          <div key={d.label} className="glass rounded-xl p-4 flex items-center gap-4">
            <div className={`p-2.5 rounded-lg bg-${d.color}-500/10`}>
              <d.icon className={`w-5 h-5 text-${d.color}-400`} />
            </div>
            <div className="flex-1">
              <div className="text-lg font-bold text-white">{d.count}</div>
              <div className="text-xs text-slate-400">{d.label}</div>
            </div>
            <div className={`text-sm font-semibold text-${d.color}-400`}>{d.pct}</div>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            placeholder="Search proposals by ID, applicant, product..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all"
          />
        </div>
        <div className="flex gap-2">
          {["All", "Pending", "Auto-STP", "Referred", "Declined"].map((f) => (
            <button
              key={f}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                f === "All" ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20" : "text-slate-400 hover:text-white hover:bg-white/5 border border-white/5"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Proposals Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Case ID</th>
                <th className="px-5 py-3 font-medium">Applicant</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Tier</th>
                <th className="px-5 py-3 font-medium">Risk Score</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Assigned</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => (
                <tr key={p.id} className="border-t border-white/5 cursor-pointer hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{p.id}</td>
                  <td className="px-5 py-3.5">
                    <div className="text-sm text-white">{p.applicant}</div>
                    <div className="text-xs text-slate-500">Age {p.age}</div>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{p.product}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-medium ${p.tier === "Simple" ? "text-emerald-400" : p.tier === "Medium" ? "text-amber-400" : "text-red-400"}`}>
                      {p.tier}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div className={`h-full rounded-full ${getRiskBar(p.risk)} progress-bar`} style={{ width: `${p.risk}%` }} />
                      </div>
                      <span className={`text-xs font-mono ${getRiskColor(p.risk)}`}>{p.risk}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[p.status]}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-slate-400">{p.assigned}</td>
                  <td className="px-5 py-3.5">
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-cyan-400 transition-all">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
