"use client";

import { useEffect, useState } from "react";

/* ─────────────────────────────────────────────
   SCENES — each one is a "video frame" that
   plays for a few seconds then transitions out
   ───────────────────────────────────────────── */

function Scene1_DataFlow({ visible }: { visible: boolean }) {
  const [counts, setCounts] = useState({ policies: 0, claims: 0, agents: 0, stp: 0 });

  useEffect(() => {
    if (!visible) return;
    const duration = 2000;
    const steps = 40;
    const targets = { policies: 2847392, claims: 18429, agents: 10, stp: 87 };
    let step = 0;
    const interval = setInterval(() => {
      step++;
      const progress = Math.min(step / steps, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCounts({
        policies: Math.round(targets.policies * ease),
        claims: Math.round(targets.claims * ease),
        agents: Math.round(targets.agents * ease),
        stp: Math.round(targets.stp * ease),
      });
      if (step >= steps) clearInterval(interval);
    }, duration / steps);
    return () => clearInterval(interval);
  }, [visible]);

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      {/* Title */}
      <div className="text-center mb-8">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Real-Time Intelligence</div>
        <div className="text-2xl font-bold text-white">Enterprise Data Fabric</div>
      </div>

      {/* Animated data flow nodes */}
      <div className="relative w-full max-w-md h-64">
        {/* Center hub */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#C4956A]/20 to-[#8B6247]/20 border border-[#C4956A]/30 flex items-center justify-center backdrop-blur-sm">
            <div className="text-center">
              <div className="text-[8px] text-[#C4956A] uppercase tracking-wider">AGI</div>
              <div className="text-[8px] text-[#C4956A] uppercase tracking-wider">Engine</div>
            </div>
          </div>
          {/* Pulse rings */}
          <div className="absolute inset-0 rounded-2xl border border-[#C4956A]/20 animate-ripple" />
          <div className="absolute inset-0 rounded-2xl border border-[#C4956A]/10 animate-ripple" style={{ animationDelay: "0.7s" }} />
        </div>

        {/* Stat nodes around the center */}
        {[
          { label: "Policies", value: counts.policies.toLocaleString(), x: "10%", y: "15%", delay: "0s" },
          { label: "Claims", value: counts.claims.toLocaleString(), x: "75%", y: "10%", delay: "0.3s" },
          { label: "AGI Agents", value: counts.agents.toString(), x: "5%", y: "75%", delay: "0.6s" },
          { label: "STP Rate", value: `${counts.stp}%`, x: "72%", y: "72%", delay: "0.9s" },
        ].map((node, i) => (
          <div key={node.label} className="absolute" style={{ left: node.x, top: node.y }}>
            <div
              className="glass-light rounded-xl px-4 py-3 min-w-[100px] text-center transition-all duration-700"
              style={{
                animationDelay: node.delay,
                transform: visible ? "translateY(0)" : "translateY(20px)",
                opacity: visible ? 1 : 0,
                transitionDelay: node.delay,
              }}
            >
              <div className="text-lg font-bold text-white">{node.value}</div>
              <div className="text-[9px] text-slate-400 uppercase tracking-wider">{node.label}</div>
            </div>
          </div>
        ))}

        {/* Animated connection lines */}
        <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none" }}>
          <defs>
            <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C4956A" stopOpacity="0" />
              <stop offset="50%" stopColor="#C4956A" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#C4956A" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Data flow lines with animation */}
          {[
            { x1: "22%", y1: "25%", x2: "42%", y2: "45%" },
            { x1: "80%", y1: "22%", x2: "58%", y2: "45%" },
            { x1: "20%", y1: "80%", x2: "42%", y2: "58%" },
            { x1: "78%", y1: "78%", x2: "58%", y2: "58%" },
          ].map((line, i) => (
            <line key={i} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke="url(#lineGrad)" strokeWidth="1" strokeDasharray="4 4">
              <animate attributeName="stroke-dashoffset" from="40" to="0" dur="2s" repeatCount="indefinite" />
            </line>
          ))}
          {/* Moving dots along lines */}
          {[
            { cx: "32%", cy: "35%" },
            { cx: "68%", cy: "33%" },
            { cx: "31%", cy: "68%" },
            { cx: "68%", cy: "68%" },
          ].map((dot, i) => (
            <circle key={i} r="2" fill="#C4956A" opacity="0.6">
              <animateMotion dur={`${2 + i * 0.3}s`} repeatCount="indefinite" path={`M ${parseInt(dot.cx) - 10},${parseInt(dot.cy) - 5} L ${parseInt(dot.cx) + 10},${parseInt(dot.cy) + 5}`} />
            </circle>
          ))}
        </svg>
      </div>
    </div>
  );
}

function Scene2_UnderwritingFlow({ visible }: { visible: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!visible) { setStep(0); return; }
    const timers = [
      setTimeout(() => setStep(1), 400),
      setTimeout(() => setStep(2), 1000),
      setTimeout(() => setStep(3), 1600),
      setTimeout(() => setStep(4), 2200),
      setTimeout(() => setStep(5), 2800),
    ];
    return () => timers.forEach(clearTimeout);
  }, [visible]);

  const stages = [
    { label: "Proposal Intake", icon: "📋", status: step >= 1 },
    { label: "Medical AI Review", icon: "🧠", status: step >= 2 },
    { label: "Risk Scoring", icon: "📊", status: step >= 3 },
    { label: "Fraud Screening", icon: "🛡️", status: step >= 4 },
    { label: "Auto Decision", icon: "✅", status: step >= 5 },
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-8">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Intelligent Automation</div>
        <div className="text-2xl font-bold text-white">Underwriting Pipeline</div>
        <div className="text-xs text-slate-500 mt-1">90% faster with AGI-powered processing</div>
      </div>

      <div className="w-full max-w-sm space-y-3">
        {stages.map((s, i) => (
          <div key={s.label} className="flex items-center gap-4" style={{ transition: "all 0.5s ease", transitionDelay: `${i * 0.15}s`, opacity: visible ? 1 : 0, transform: visible ? "translateX(0)" : "translateX(-30px)" }}>
            {/* Status indicator */}
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-500 ${s.status ? "bg-[#C4956A]/20 border border-[#C4956A]/40 scale-100" : "bg-white/5 border border-white/10 scale-90"}`}>
              <span className="text-lg">{s.icon}</span>
            </div>

            {/* Label + progress */}
            <div className="flex-1">
              <div className={`text-sm font-medium transition-colors duration-300 ${s.status ? "text-white" : "text-slate-500"}`}>{s.label}</div>
              <div className="h-1 mt-1.5 rounded-full bg-white/5 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${s.status ? "bg-gradient-to-r from-[#C4956A] to-[#D4A574]" : ""}`} style={{ width: s.status ? "100%" : "0%", transitionDelay: `${i * 0.2}s` }} />
              </div>
            </div>

            {/* Check */}
            <div className={`text-xs font-medium transition-all duration-300 ${s.status ? "text-emerald-400 opacity-100" : "text-slate-600 opacity-0"}`}>
              Done
            </div>
          </div>
        ))}
      </div>

      {/* Result card */}
      <div className={`mt-6 glass-light rounded-xl px-6 py-3 transition-all duration-700 ${step >= 5 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-xl font-bold text-emerald-400">APPROVED</div>
            <div className="text-[9px] text-slate-500">Standard Rate • 4.2h TAT</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene3_FraudNetwork({ visible }: { visible: boolean }) {
  const [detected, setDetected] = useState(false);

  useEffect(() => {
    if (!visible) { setDetected(false); return; }
    const t = setTimeout(() => setDetected(true), 2000);
    return () => clearTimeout(t);
  }, [visible]);

  const nodes = [
    { x: 50, y: 30, label: "POL-1", color: "#C4956A", size: 18 },
    { x: 20, y: 55, label: "POL-2", color: "#C4956A", size: 16 },
    { x: 80, y: 50, label: "CLM-1", color: "#ef4444", size: 16 },
    { x: 35, y: 80, label: "PRV-1", color: "#8b5cf6", size: 14 },
    { x: 70, y: 78, label: "AGT-1", color: "#06b6d4", size: 14 },
    { x: 50, y: 55, label: "HUB", color: "#ef4444", size: 22 },
    { x: 15, y: 30, label: "ID-1", color: "#f59e0b", size: 14 },
    { x: 85, y: 25, label: "ID-2", color: "#f59e0b", size: 14 },
  ];

  const edges = [
    [0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [0, 6], [2, 7], [1, 3],
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Graph Intelligence</div>
        <div className="text-2xl font-bold text-white">Fraud Network Detection</div>
      </div>

      <div className="relative w-80 h-56">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
          {/* Edges */}
          {edges.map(([from, to], i) => (
            <line
              key={i}
              x1={nodes[from].x}
              y1={nodes[from].y}
              x2={nodes[to].x}
              y2={nodes[to].y}
              stroke={detected ? "#ef444480" : "#ffffff15"}
              strokeWidth="0.5"
              strokeDasharray={detected ? "none" : "2 2"}
              style={{ transition: "all 1s ease" }}
            >
              {!detected && <animate attributeName="stroke-dashoffset" from="20" to="0" dur="3s" repeatCount="indefinite" />}
            </line>
          ))}

          {/* Nodes */}
          {nodes.map((node, i) => (
            <g key={i}>
              <circle
                cx={node.x}
                cy={node.y}
                r={node.size / 4}
                fill={`${node.color}30`}
                stroke={detected ? node.color : `${node.color}40`}
                strokeWidth="0.5"
                style={{ transition: "all 0.8s ease", transitionDelay: `${i * 0.1}s` }}
              >
                {detected && node.label === "HUB" && (
                  <animate attributeName="r" values={`${node.size / 4};${node.size / 3};${node.size / 4}`} dur="1.5s" repeatCount="indefinite" />
                )}
              </circle>
              <text
                x={node.x}
                y={node.y + 1}
                textAnchor="middle"
                fill="white"
                fontSize="2.5"
                fontFamily="monospace"
              >
                {node.label}
              </text>
            </g>
          ))}

          {/* Scanning sweep */}
          {!detected && (
            <circle cx="50" cy="50" r="0" fill="none" stroke="#C4956A" strokeWidth="0.3" opacity="0.3">
              <animate attributeName="r" from="0" to="50" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.5" to="0" dur="2s" repeatCount="indefinite" />
            </circle>
          )}
        </svg>
      </div>

      {/* Detection result */}
      <div className={`mt-4 transition-all duration-700 ${detected ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div className="glass-light rounded-xl px-6 py-3 border border-red-500/20">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
            <div>
              <div className="text-sm font-bold text-red-400">Fraud Ring Detected</div>
              <div className="text-[10px] text-slate-500">7 linked entities • ₹8.2Cr exposure • Provider collusion</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene4_ClaimProcess({ visible }: { visible: boolean }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!visible) { setPhase(0); return; }
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 1900),
      setTimeout(() => setPhase(4), 2600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [visible]);

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-8">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Claims Intelligence</div>
        <div className="text-2xl font-bold text-white">AGI Claim Adjudication</div>
      </div>

      {/* Claim document simulation */}
      <div className="relative w-full max-w-sm">
        {/* Claim card */}
        <div className="glass rounded-xl p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-[#C4956A]">CLM-2241</span>
            <span className="text-[10px] text-slate-500">Health Reimbursement</span>
          </div>
          <div className="text-lg font-bold text-white mb-1">₹3,84,200</div>
          <div className="text-xs text-slate-500">Claimant: Meera Sundaram • Policy: POL-889234</div>
        </div>

        {/* Processing steps */}
        <div className="space-y-2.5">
          {[
            { label: "Document Verification", status: phase >= 1, time: "0.8s" },
            { label: "Medical Evidence Match", status: phase >= 2, time: "1.2s" },
            { label: "Fraud Score Check: 3% ✓", status: phase >= 3, time: "0.4s" },
            { label: "Settlement Recommendation", status: phase >= 4, time: "0.2s" },
          ].map((s, i) => (
            <div key={s.label} className="flex items-center gap-3" style={{ transition: "all 0.5s ease", transitionDelay: `${i * 0.1}s`, opacity: visible ? 1 : 0 }}>
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 transition-all duration-500 ${s.status ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-slate-600"}`}>
                {s.status ? "✓" : (i + 1)}
              </div>
              <div className="flex-1 flex items-center justify-between">
                <span className={`text-xs transition-colors ${s.status ? "text-white" : "text-slate-500"}`}>{s.label}</span>
                <span className={`text-[10px] font-mono transition-all ${s.status ? "text-slate-500 opacity-100" : "opacity-0"}`}>{s.time}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Final result */}
        <div className={`mt-5 glass-light rounded-xl p-4 border border-emerald-500/20 transition-all duration-700 ${phase >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-emerald-400">APPROVED — Full Settlement</div>
              <div className="text-[10px] text-slate-500">Total processing: 2.6 seconds • AI Confidence: 97%</div>
            </div>
            <div className="text-xl font-bold text-white">₹3.84L</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene5_DigitalTwin({ visible }: { visible: boolean }) {
  const [activeRing, setActiveRing] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => setActiveRing((p) => (p + 1) % 4), 800);
    return () => clearInterval(interval);
  }, [visible]);

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Predictive Simulation</div>
        <div className="text-2xl font-bold text-white">Digital Twin Engine</div>
      </div>

      <div className="relative w-64 h-64">
        {/* Concentric rings */}
        {[0, 1, 2, 3].map((ring) => (
          <div
            key={ring}
            className="absolute rounded-full border transition-all duration-500"
            style={{
              inset: `${ring * 28}px`,
              borderColor: activeRing === ring ? "#C4956A40" : "#ffffff08",
              boxShadow: activeRing === ring ? "0 0 30px #C4956A15" : "none",
            }}
          />
        ))}

        {/* Center label */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-3xl font-black text-white">7</div>
            <div className="text-[9px] text-slate-500 uppercase tracking-wider">Twin Types</div>
          </div>
        </div>

        {/* Orbiting labels */}
        {[
          { label: "Customer", angle: 0 },
          { label: "Policy", angle: 51 },
          { label: "Claim", angle: 103 },
          { label: "Risk", angle: 154 },
          { label: "Provider", angle: 206 },
          { label: "Portfolio", angle: 257 },
          { label: "Reinsurance", angle: 309 },
        ].map((item, i) => {
          const radius = 120;
          const rad = (item.angle * Math.PI) / 180;
          const x = 128 + radius * Math.cos(rad);
          const y = 128 + radius * Math.sin(rad);
          return (
            <div
              key={item.label}
              className="absolute glass-light rounded-lg px-2.5 py-1 text-[9px] text-slate-300 font-medium whitespace-nowrap"
              style={{
                left: x,
                top: y,
                transform: "translate(-50%, -50%)",
                opacity: visible ? 1 : 0,
                transition: `all 0.5s ease ${i * 0.1}s`,
              }}
            >
              {item.label}
            </div>
          );
        })}

        {/* Scanning animation */}
        <div className="absolute inset-0 rounded-full overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: `conic-gradient(from ${activeRing * 90}deg, transparent 0deg, #C4956A10 30deg, transparent 60deg)`,
              animation: "spin-slow 8s linear infinite",
            }}
          />
        </div>
      </div>

      <div className="mt-6 text-center">
        <div className="text-xs text-slate-500">Scenario simulation running continuously</div>
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] text-emerald-400 font-medium">LIVE</span>
        </div>
      </div>
    </div>
  );
}

function Scene6_AGIAgents({ visible }: { visible: boolean }) {
  const [activeAgent, setActiveAgent] = useState(-1);

  useEffect(() => {
    if (!visible) { setActiveAgent(-1); return; }
    let i = -1;
    const interval = setInterval(() => {
      i = (i + 1) % 5;
      setActiveAgent(i);
    }, 600);
    return () => clearInterval(interval);
  }, [visible]);

  const agents = [
    { name: "Underwriting Agent", task: "Evaluating proposal risk factors", confidence: 94 },
    { name: "Medical AI Agent", task: "Parsing lab reports and discharge summaries", confidence: 91 },
    { name: "Fraud Agent", task: "Running network analysis on cluster #47", confidence: 88 },
    { name: "Claims Agent", task: "Adjudicating CLM-2239 settlement", confidence: 97 },
    { name: "Compliance Agent", task: "Checking regulatory batch #12", confidence: 96 },
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C4956A]/60 mb-2">Governed Autonomy</div>
        <div className="text-2xl font-bold text-white">Multi-Agent AGI System</div>
      </div>

      <div className="w-full max-w-sm space-y-2.5">
        {agents.map((agent, i) => (
          <div
            key={agent.name}
            className={`glass rounded-xl p-3.5 transition-all duration-500 ${activeAgent === i ? "border-[#C4956A]/30 scale-[1.02]" : "border-white/5 scale-100"}`}
            style={{ opacity: visible ? 1 : 0, transform: visible ? "translateX(0)" : "translateX(-20px)", transition: `all 0.5s ease ${i * 0.1}s` }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full shrink-0 transition-colors duration-300 ${activeAgent === i ? "bg-emerald-400 animate-pulse" : "bg-emerald-400/40"}`} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white">{agent.name}</div>
                <div className={`text-[10px] transition-colors duration-300 truncate ${activeAgent === i ? "text-slate-300" : "text-slate-500"}`}>
                  {agent.task}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-xs font-mono transition-colors duration-300 ${activeAgent === i ? "text-[#C4956A]" : "text-slate-600"}`}>
                  {agent.confidence}%
                </div>
              </div>
            </div>
            {/* Progress bar */}
            <div className="mt-2 h-0.5 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C4956A] to-[#D4A574] transition-all duration-1000"
                style={{ width: activeAgent >= i ? `${agent.confidence}%` : "0%" }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 glass-light rounded-lg px-4 py-2">
        <div className="text-xs text-slate-400 text-center">
          <span className="text-white font-bold">1,847</span> tasks completed today •{" "}
          <span className="text-white font-bold">93.8%</span> avg confidence
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN SHOWCASE COMPONENT
   ───────────────────────────────────────────── */
export default function LoginShowcase() {
  const [currentScene, setCurrentScene] = useState(0);
  const totalScenes = 6;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentScene((prev) => (prev + 1) % totalScenes);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Scene container */}
      <div className="relative w-full h-[480px]">
        <Scene1_DataFlow visible={currentScene === 0} />
        <Scene2_UnderwritingFlow visible={currentScene === 1} />
        <Scene3_FraudNetwork visible={currentScene === 2} />
        <Scene4_ClaimProcess visible={currentScene === 3} />
        <Scene5_DigitalTwin visible={currentScene === 4} />
        <Scene6_AGIAgents visible={currentScene === 5} />
      </div>

      {/* Scene indicators */}
      <div className="flex items-center justify-center gap-3 mt-4">
        {[
          "Data Fabric",
          "Underwriting",
          "Fraud Detection",
          "Claims AI",
          "Digital Twins",
          "AGI Agents",
        ].map((label, i) => (
          <button
            key={label}
            onClick={() => setCurrentScene(i)}
            className="group flex flex-col items-center gap-1.5"
          >
            <div
              className={`h-1 rounded-full transition-all duration-500 ${
                i === currentScene
                  ? "w-10 bg-[#C4956A]"
                  : "w-3 bg-white/10 group-hover:bg-white/20"
              }`}
            />
            <span
              className={`text-[8px] uppercase tracking-wider transition-all duration-300 ${
                i === currentScene ? "text-[#C4956A] opacity-100" : "text-slate-600 opacity-0 group-hover:opacity-100"
              }`}
            >
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
