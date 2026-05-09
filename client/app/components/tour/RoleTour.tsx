"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Volume2, VolumeX, X, ChevronRight, ChevronLeft, Sparkles, Play } from "lucide-react";
import { TOUR_SCRIPTS, buildFallbackTour, type TourScript } from "./tour-scripts";

type Rect = { top: number; left: number; width: number; height: number };

interface RoleTourProps {
  basePath: string;
  roleName: string;
  navItems: { href: string; label: string }[];
}

const PADDING = 8;          // breathing room around highlighted element
const FALLBACK_MS = 5500;   // auto-advance window when voice unavailable

export default function RoleTour({ basePath, roleName, navItems }: RoleTourProps) {
  const storageKey = `glimmora.tour.${basePath}.done`;

  const [showWelcome, setShowWelcome] = useState(false);
  const [active, setActive] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rect, setRect] = useState<Rect | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Choose a script: hand-written if available, else build one from nav items.
  const script: TourScript = useMemo(
    () => TOUR_SCRIPTS[basePath] ?? buildFallbackTour(roleName, navItems),
    [basePath, roleName, navItems],
  );

  const totalSteps = script.steps.length;
  const currentStep = script.steps[stepIdx];

  // Show welcome modal on first visit, unless previously dismissed.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (!localStorage.getItem(storageKey)) {
        // Tiny delay so the dashboard paints first.
        const t = setTimeout(() => setShowWelcome(true), 800);
        return () => clearTimeout(t);
      }
    } catch {
      /* localStorage may be unavailable in some embeds — ignore. */
    }
  }, [storageKey]);

  // Cancel any pending speech / timers when the component unmounts.
  useEffect(
    () => () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {/* noop */}
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    },
    [],
  );

  // Listen for an external "replay" trigger from the header button.
  useEffect(() => {
    const handler = () => {
      setStepIdx(0);
      setShowWelcome(true);
    };
    window.addEventListener("glimmora:replay-tour", handler);
    return () => window.removeEventListener("glimmora:replay-tour", handler);
  }, []);

  // Compute the spotlight rect for the current step. Re-runs when the
  // step changes, on resize, or on scroll.
  useEffect(() => {
    if (!active || !currentStep) return;
    const compute = () => {
      const target = document.querySelector<HTMLElement>(
        `[data-tour-item="${currentStep.href}"]`,
      );
      if (!target) {
        setRect(null);
        return;
      }
      const r = target.getBoundingClientRect();
      setRect({
        top: r.top - PADDING,
        left: r.left - PADDING,
        width: r.width + PADDING * 2,
        height: r.height + PADDING * 2,
      });
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    };
    compute();
    const onResize = () => compute();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [active, currentStep]);

  const speak = useCallback(
    (text: string, onEnd: () => void) => {
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
        autoAdvanceTimer.current = null;
      }
      const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
      if (muted || !synth) {
        // No voice — fall back to a fixed display window.
        autoAdvanceTimer.current = setTimeout(onEnd, FALLBACK_MS);
        return;
      }
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.02;
        u.pitch = 1.0;
        u.volume = 1.0;
        // Pick a pleasant English voice if available.
        const voices = synth.getVoices();
        const preferred =
          voices.find((v) => /Google.*US English/i.test(v.name)) ||
          voices.find((v) => /Samantha|Microsoft Aria|Microsoft Zira/i.test(v.name)) ||
          voices.find((v) => /en-US/i.test(v.lang)) ||
          voices.find((v) => /^en/i.test(v.lang));
        if (preferred) u.voice = preferred;
        u.onend = () => {
          autoAdvanceTimer.current = setTimeout(onEnd, 600);
        };
        u.onerror = () => {
          autoAdvanceTimer.current = setTimeout(onEnd, 1200);
        };
        utteranceRef.current = u;
        synth.speak(u);
      } catch {
        autoAdvanceTimer.current = setTimeout(onEnd, FALLBACK_MS);
      }
    },
    [muted],
  );

  const finish = useCallback(() => {
    try {
      window.speechSynthesis?.cancel();
    } catch {/* noop */}
    if (autoAdvanceTimer.current) {
      clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    try {
      localStorage.setItem(storageKey, new Date().toISOString());
    } catch {/* noop */}
    setActive(false);
    setShowWelcome(false);
    setStepIdx(0);
  }, [storageKey]);

  const next = useCallback(() => {
    if (stepIdx >= totalSteps - 1) {
      // Last step → speak outro then finish.
      speak(script.outro, finish);
      return;
    }
    setStepIdx((i) => i + 1);
  }, [stepIdx, totalSteps, script.outro, speak, finish]);

  const prev = useCallback(() => {
    setStepIdx((i) => Math.max(0, i - 1));
  }, []);

  // Speak each step as it becomes active. We also depend on `muted` so that
  // toggling mute mid-step cancels the running utterance immediately and
  // re-enters with the new mode (silent + auto-advance vs. voice + auto-advance).
  useEffect(() => {
    if (!active || !currentStep) return;
    const text = `${currentStep.title}. ${currentStep.audience}. ${currentStep.description}`;
    speak(text, next);
    return () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {/* noop */}
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
        autoAdvanceTimer.current = null;
      }
    };
    // We deliberately don't depend on `next` to avoid re-running on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stepIdx, muted]);

  const startTour = () => {
    setShowWelcome(false);
    setStepIdx(0);
    setActive(true);
    // Speak intro then move to first step.
    speak(script.intro, () => {
      // Intro finished — first step's own speak will now fire via the effect.
    });
  };

  // ─── render ───────────────────────────────────────────────────────────────

  // Position the info card next to (or below) the spotlight.
  const cardStyle = useMemo(() => {
    if (!rect) return { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
    const cardW = 360;
    const margin = 16;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const placeRight = rect.left + rect.width + margin + cardW < vw;
    if (placeRight) {
      return { left: rect.left + rect.width + margin, top: rect.top };
    }
    // Place below
    return { left: Math.max(margin, rect.left), top: rect.top + rect.height + margin };
  }, [rect]);

  return (
    <>
      {/* Welcome modal */}
      {showWelcome && !active && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-[440px] max-w-[92vw] bg-white rounded-2xl shadow-2xl ring-1 ring-slate-200 p-7 animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#138a91] to-[#0F6C74] flex items-center justify-center shadow-md shadow-teal-900/30">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-[15px] font-bold text-slate-900 tracking-tight">Welcome to GlimmoraLife</div>
                <div className="text-[12px] text-slate-500">Quick guided tour, ~1 minute</div>
              </div>
            </div>
            <p className="text-[13.5px] text-slate-700 leading-relaxed mb-5">
              I&apos;ll walk you through every module on your {roleName} dashboard, explain what each one
              does, and who it&apos;s for — with voice narration. You can mute, skip, or replay anytime.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startTour}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#8B5CF6] hover:to-[#0F6C74] transition-all"
              >
                <Play className="w-3.5 h-3.5" /> Start tour
              </button>
              <button
                type="button"
                onClick={finish}
                className="px-4 py-2.5 rounded-lg text-[13px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spotlight overlay + card */}
      {active && (
        <>
          {/* Dim everything except the spotlight rect using a huge inset shadow. */}
          {rect && (
            <div
              className="fixed pointer-events-none z-[90] rounded-xl"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                boxShadow: "0 0 0 9999px rgba(8, 15, 30, 0.72)",
                transition: "top 0.4s cubic-bezier(0.4,0,0.2,1), left 0.4s cubic-bezier(0.4,0,0.2,1), width 0.4s cubic-bezier(0.4,0,0.2,1), height 0.4s cubic-bezier(0.4,0,0.2,1)",
              }}
            />
          )}
          {rect && (
            <div
              className="fixed pointer-events-none z-[91] rounded-xl"
              style={{
                top: rect.top - 2,
                left: rect.left - 2,
                width: rect.width + 4,
                height: rect.height + 4,
                border: "2px solid rgba(15, 108, 116, 0.92)",
                boxShadow: "0 0 24px rgba(15, 108, 116, 0.55)",
                transition: "top 0.4s cubic-bezier(0.4,0,0.2,1), left 0.4s cubic-bezier(0.4,0,0.2,1), width 0.4s cubic-bezier(0.4,0,0.2,1), height 0.4s cubic-bezier(0.4,0,0.2,1)",
              }}
            />
          )}
          {/* If no target found (shouldn't normally happen), still dim the screen. */}
          {!rect && (
            <div className="fixed inset-0 z-[90] bg-black/70 pointer-events-none" />
          )}

          {/* Floating card */}
          <div
            className="fixed z-[95] w-[360px] max-w-[92vw] bg-white rounded-2xl shadow-2xl ring-1 ring-slate-200 p-5 animate-slide-up"
            style={cardStyle}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#0F6C74]">
                Step {stepIdx + 1} of {totalSteps}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    // Immediate audio cut — don't wait for the effect cleanup.
                    try {
                      window.speechSynthesis?.cancel();
                    } catch {/* noop */}
                    if (autoAdvanceTimer.current) {
                      clearTimeout(autoAdvanceTimer.current);
                      autoAdvanceTimer.current = null;
                    }
                    setMuted((m) => !m);
                  }}
                  className={`p-1.5 rounded-md transition-colors ${muted ? "text-[#0F6C74] bg-[#E6F2F3] hover:bg-[#D2EAEC]" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`}
                  title={muted ? "Voice muted — click to unmute" : "Mute voice"}
                  aria-label={muted ? "Unmute voice" : "Mute voice"}
                  aria-pressed={muted}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={finish}
                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  title="Skip tour"
                  aria-label="Skip tour"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {currentStep && (
              <>
                <h3 className="text-[18px] font-bold text-slate-900 tracking-tight mb-1">
                  {currentStep.title}
                </h3>
                <div className="text-[11px] font-semibold text-[#0F6C74] uppercase tracking-wider mb-3">
                  {currentStep.audience}
                </div>
                <p className="text-[13.5px] text-slate-700 leading-relaxed mb-5">
                  {currentStep.description}
                </p>
              </>
            )}
            {/* Progress bar */}
            <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-gradient-to-r from-[#138a91] to-[#0F6C74] transition-all duration-500"
                style={{ width: `${((stepIdx + 1) / totalSteps) * 100}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                disabled={stepIdx === 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-[12px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                type="button"
                onClick={next}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-[12px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#8B5CF6] hover:to-[#0F6C74] transition-all"
              >
                {stepIdx >= totalSteps - 1 ? "Finish" : "Next"} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
