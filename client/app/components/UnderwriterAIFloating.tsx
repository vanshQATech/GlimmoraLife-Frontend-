"use client";

import { useState, useRef, useEffect } from "react";
import { Brain, X, Send, Sparkles, Minimize2, Maximize2 } from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";
import { answerUnderwriter, AppDetailCard } from "./UnderwriterAI";

interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  time: string;
  typing?: boolean;
  appIds?: string[];
}

function timestamp() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export default function UnderwriterAIFloating() {
  const apps = useApplications();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "ai",
      text: "Hi! I'm **Underwriter AI**. I help you triage and decide faster.\n\nTry asking:\n• Show today's applications\n• Show high risk cases\n• Show pending > 2 days\n• Summarize APP-XXXXX\n\nEvery result is clickable — expand to see full details and approve/reject inline.",
      time: "",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    setMessages((prev) => prev.map((m) => (m.id === "welcome" ? { ...m, time: timestamp() } : m)));
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      time: timestamp(),
    };
    const aiId = `ai-${Date.now()}`;
    const typingMsg: Message = {
      id: aiId,
      role: "ai",
      text: "",
      time: "",
      typing: true,
    };

    setMessages((prev) => [...prev, userMsg, typingMsg]);
    setInput("");

    // Always compute the rule-based reply for its appIds (clickable cards)
    const ruleBased = answerUnderwriter(text, apps);

    // Build conversation history for Claude (exclude welcome + typing)
    const history = messages
      .filter((m) => !m.typing && m.id !== "welcome")
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text }));
    history.push({ role: "user", content: text });

    // Migrated from the deprecated /api/ai/underwriter to the unified
    // /api/ai/assistant endpoint. The backend reads the live application book
    // when role="underwriter", so the body shape mirrors AIChat.tsx.
    let userEmail: string | undefined;
    try {
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem("auth.user");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.email) userEmail = parsed.email;
        }
      }
    } catch {}

    const accessToken = typeof window !== "undefined" ? window.localStorage.getItem("auth.accessToken") : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ messages: history, role: "underwriter", userEmail }),
      });
      if (!res.ok || !res.body) throw new Error("ai api error");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? { ...m, text: "", time: timestamp(), typing: false, appIds: ruleBased.appIds }
            : m
        )
      );

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((prev) => prev.map((m) => (m.id === aiId ? { ...m, text: acc } : m)));
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? { ...m, text: ruleBased.text, time: timestamp(), typing: false, appIds: ruleBased.appIds }
            : m
        )
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const quickActions = [
    "Show today's applications",
    "Show high risk cases",
    "Show pending > 2 days",
    "Show all",
  ];

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 group"
          title="Ask Underwriter AI"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 animate-ping opacity-20" />
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center shadow-lg shadow-cyan-500/30 group-hover:scale-110 transition-all">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-[#030712]">
              <Sparkles className="w-2.5 h-2.5 text-white" />
            </div>
          </div>
          <div className="absolute bottom-full right-0 mb-3 bg-[#0a0f1e] border border-white/10 rounded-xl px-4 py-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <span className="text-xs text-white font-medium">Ask Underwriter AI</span>
          </div>
        </button>
      )}

      {open && (
        <div
          className={`fixed z-50 flex flex-col bg-[#0a0f1e] border border-cyan-500/20 shadow-2xl shadow-black/60 transition-all duration-300 ${
            expanded
              ? "inset-4 rounded-2xl"
              : "bottom-6 right-6 w-[560px] h-[760px] max-h-[90vh] max-w-[95vw] rounded-2xl"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0a0f1e]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  Underwriter AI
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                </div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online — {mounted ? apps.length : 0} live case(s)
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setExpanded((v) => !v)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => {
              const resultApps: Application[] = msg.appIds
                ? (msg.appIds.map((id) => apps.find((a) => a.id === id)).filter(Boolean) as Application[])
                : [];
              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "ai" && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 flex items-center justify-center mr-2 mt-1 shrink-0">
                      <Brain className="w-3.5 h-3.5 text-cyan-400" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-cyan-500 to-violet-500 rounded-2xl rounded-br-md px-4 py-2.5"
                        : "bg-white/5 rounded-2xl rounded-bl-md px-4 py-2.5 border border-white/5"
                    }`}
                  >
                    {msg.typing ? (
                      <div className="flex items-center gap-1.5 py-1">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    ) : (
                      <>
                        <p className={`text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "text-white" : "text-slate-300"}`}>
                          {msg.text.split("**").map((part, i) =>
                            i % 2 === 1 ? (
                              <strong key={i} className="text-white font-semibold">{part}</strong>
                            ) : (
                              <span key={i}>{part}</span>
                            )
                          )}
                        </p>
                        {resultApps.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {resultApps.map((a) => (
                              <AppDetailCard key={a.id} app={a} />
                            ))}
                          </div>
                        )}
                        <div className={`text-[10px] mt-1 ${msg.role === "user" ? "text-white/50 text-right" : "text-slate-600"}`}>
                          {msg.time}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick actions */}
          {messages.length <= 1 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {quickActions.map((action) => (
                <button
                  key={action}
                  onClick={() => sendMessage(action)}
                  className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-400 hover:text-white hover:border-cyan-500/30 hover:bg-cyan-500/5"
                >
                  {action}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div className="px-4 py-3 border-t border-white/5 shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Underwriter AI anything..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/10"
                />
              </div>
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim()}
                className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-1 mt-2">
              <Sparkles className="w-2.5 h-2.5 text-cyan-400/40" />
              <span className="text-[9px] text-slate-600">Powered by GlimmoraAI — Underwriting Assistant</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
