"use client";

import { useState, useMemo } from "react";
import {
  Phone,
  FileText,
  Stethoscope,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  ListTodo,
  CalendarDays,
  Bell,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
  StatCard,
  Tabs,
  Badge,
  EmptyState,
  GhostButton,
} from "@/app/components/CustomerUI";

type TaskKind =
  | "call"
  | "document"
  | "medical"
  | "payment"
  | "underwriting"
  | "issuance"
  | "follow_up";

type TaskState = "today" | "overdue" | "upcoming" | "done";

type Task = {
  id: string;
  kind: TaskKind;
  state: TaskState;
  title: string;
  customer: string;
  ref: string;             // policy / proposal / lead id
  dueLabel: string;
  dueRelative: string;
  hint?: string;
};

const KIND_META: Record<TaskKind, { label: string; icon: typeof Phone; color: string; bg: string }> = {
  call:         { label: "Call",          icon: Phone,        color: "#0F6C74", bg: "#E6F2F3" },
  document:     { label: "Document",      icon: FileText,     color: "#B7791F", bg: "#FEF3C7" },
  medical:      { label: "Medical",       icon: Stethoscope,  color: "#5B21B6", bg: "#EDE9FE" },
  payment:      { label: "Payment",       icon: CreditCard,   color: "#C0392B", bg: "#FDECEA" },
  underwriting: { label: "UW Query",      icon: AlertCircle,  color: "#0F6C74", bg: "#E6F2F3" },
  issuance:     { label: "Issuance",      icon: CheckCircle2, color: "#2E7D32", bg: "#E8F5E9" },
  follow_up:    { label: "Follow-up",     icon: Bell,         color: "#374151", bg: "#F3F4F6" },
};

const DEMO_TASKS: Task[] = [
  { id: "T-2412", kind: "call",         state: "today",    title: "Discovery call with Vikram Iyer",            customer: "Vikram Iyer",     ref: "LD-1041",  dueLabel: "Today · 4:00 PM", dueRelative: "in 3h",     hint: "First call — needs analysis script attached" },
  { id: "T-2411", kind: "document",     state: "overdue",  title: "Collect nominee ID proof",                   customer: "Anjali Mehra",    ref: "PROP-CTL-091", dueLabel: "Yesterday",        dueRelative: "1 day late", hint: "Required to release proposal" },
  { id: "T-2410", kind: "medical",      state: "today",    title: "Schedule medical exam",                      customer: "Deepa Krishnan",  ref: "PROP-DEEP-007", dueLabel: "Today · EOD",      dueRelative: "today",     hint: "Slot available · Apollo Sec 56" },
  { id: "T-2409", kind: "payment",      state: "today",    title: "Premium payment reminder",                   customer: "Rajesh Kumar",    ref: "POL-CTL-018", dueLabel: "Today",            dueRelative: "due today", hint: "₹12,400 · NACH failed" },
  { id: "T-2408", kind: "underwriting", state: "today",    title: "Respond to UW query — BMI clarification",    customer: "Karan Singh",     ref: "PROP-KS-012", dueLabel: "Today · 6:00 PM",  dueRelative: "in 5h",     hint: "Underwriter: Aarti M." },
  { id: "T-2407", kind: "follow_up",    state: "today",    title: "Follow up on signed consent",                customer: "Rashmi Pandey",   ref: "LD-1040",  dueLabel: "Today",            dueRelative: "today",     hint: "Sent 2 days ago, no reply" },
  { id: "T-2406", kind: "issuance",     state: "upcoming", title: "Welcome call after issuance",                customer: "Nikita Bhatia",   ref: "POL-NB-441", dueLabel: "Tomorrow · 11 AM", dueRelative: "in 22h",    hint: "Deliver welcome kit + WhatsApp" },
  { id: "T-2405", kind: "document",     state: "overdue",  title: "Re-upload PAN — illegible",                  customer: "Suresh Naik",     ref: "PROP-SN-088", dueLabel: "Apr 22",           dueRelative: "2 days late", hint: "OCR rejected · request re-shoot" },
  { id: "T-2404", kind: "follow_up",    state: "upcoming", title: "Quarterly check-in — cross-sell health",     customer: "Meera Sundaram",  ref: "POL-MS-209", dueLabel: "Apr 30",           dueRelative: "in 6 days", hint: "Term policy 2y · ready for health top-up" },
  { id: "T-2403", kind: "call",         state: "done",     title: "Follow-up call — quote shared",              customer: "Karan Singh",     ref: "LD-1039",  dueLabel: "Apr 22",           dueRelative: "completed", hint: "Customer responsive · upgraded to Wealth" },
];

type FilterTab = TaskState | "all";

export default function TasksPage() {
  const [tab, setTab] = useState<FilterTab>("today");

  const counts = useMemo(() => {
    const c = { all: DEMO_TASKS.length, today: 0, overdue: 0, upcoming: 0, done: 0 };
    DEMO_TASKS.forEach((t) => { c[t.state]++; });
    return c;
  }, []);

  const visible = DEMO_TASKS.filter((t) => tab === "all" || t.state === tab);

  return (
    <div className="space-y-7 animate-fade-in">
      <PageHeader
        title="My Tasks"
        subtitle="Auto-generated from proposals, policies and customer interactions"
        action={
          <GhostButton>
            <CalendarDays className="w-3.5 h-3.5" /> Open calendar
          </GhostButton>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={ListTodo}
          label="Today"
          value={counts.today}
          hint="Calls · documents · medicals"
          tone="blue"
        />
        <StatCard
          icon={AlertCircle}
          label="Overdue"
          value={counts.overdue}
          hint="Action needed now"
          tone="red"
        />
        <StatCard
          icon={Clock}
          label="Upcoming"
          value={counts.upcoming}
          hint="Next 7 days"
          tone="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={counts.done}
          hint="Last 7 days"
          tone="emerald"
          delta={{ value: "+12", direction: "up" }}
        />
      </div>

      {/* Tabs */}
      <Tabs<FilterTab>
        tabs={[
          { id: "today", label: "Today", count: counts.today },
          { id: "overdue", label: "Overdue", count: counts.overdue },
          { id: "upcoming", label: "Upcoming", count: counts.upcoming },
          { id: "done", label: "Done", count: counts.done },
          { id: "all", label: "All", count: counts.all },
        ]}
        active={tab}
        onChange={setTab}
      />

      {/* Task list */}
      <div className={`${cardCls} divide-y divide-slate-100`}>
        {visible.length === 0 && (
          <EmptyState
            icon={Inbox}
            title={tab === "today" ? "No tasks for today" : "No tasks here"}
            subtitle="Anything that lands in your queue will show up automatically."
          />
        )}
        {visible.map((t) => {
          const meta = KIND_META[t.kind];
          const Icon = meta.icon;
          const isOverdue = t.state === "overdue";
          const isDone = t.state === "done";
          return (
            <div key={t.id} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50/60 transition-colors">
              <input
                type="checkbox"
                checked={isDone}
                readOnly
                className="mt-1 w-4 h-4 rounded border-slate-300 text-[#0F6C74] focus:ring-[#0F6C74]"
              />
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: meta.bg, color: meta.color }}
              >
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{meta.label}</span>
                  <span className="text-[11px] text-slate-400 font-mono">{t.id}</span>
                  {isOverdue && <Badge tone="red" dot>{t.dueRelative}</Badge>}
                  {isDone && <Badge tone="green" dot>Completed</Badge>}
                </div>
                <div className={`text-[14px] font-semibold mt-0.5 leading-snug ${isDone ? "text-slate-500 line-through" : "text-slate-900"}`}>
                  {t.title}
                </div>
                <div className="text-[12px] text-slate-600 mt-0.5">
                  <span className="font-medium">{t.customer}</span>
                  <span className="text-slate-400"> · {t.ref}</span>
                </div>
                {t.hint && <div className="text-[11.5px] text-slate-500 mt-1.5">{t.hint}</div>}
              </div>
              <div className="text-right shrink-0 hidden sm:flex flex-col items-end gap-1">
                <div className="text-[12px] font-medium text-slate-700 whitespace-nowrap">{t.dueLabel}</div>
                {!isDone && (
                  <button
                    type="button"
                    className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]"
                  >
                    Start →
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
