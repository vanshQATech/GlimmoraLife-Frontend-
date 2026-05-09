// Per-role tour scripts. Keyed by basePath. Each step targets a nav item
// by its `href` (matched in the rendered sidebar) — RoleTour falls back to
// the nav item's `label` + a templated description if no script exists.

export type TourStepScript = {
  href: string;          // matches NavItem.href so RoleTour can find the DOM node
  title: string;         // big heading on the card
  audience: string;      // "Who this is for" line
  description: string;   // body text + voice script
};

export type TourScript = {
  intro: string;         // spoken on welcome modal
  outro: string;         // spoken at end
  steps: TourStepScript[];
};

const customerTour: TourScript = {
  intro:
    "Welcome to GlimmoraLife. I'm your guided assistant. In about a minute, I'll show you every feature on your dashboard, what it does, and when to use it.",
  outro:
    "That's everything. You can replay this tour anytime by clicking the Tour button in the top header. Welcome aboard.",
  steps: [
    {
      href: "/customer",
      title: "Dashboard",
      audience: "For: every policyholder",
      description:
        "Your home screen. It shows your active policies, applications in progress, recent documents, and any actions waiting on you — all at a glance.",
    },
    {
      href: "/customer/buy",
      title: "Buy Insurance",
      audience: "For: anyone shopping for cover",
      description:
        "Browse our life, health, and critical-illness plans. Each card shows the cover amount, premium, eligible age range, and who the plan suits best.",
    },
    {
      href: "/customer/apply",
      title: "New Application",
      audience: "For: customers ready to apply",
      description:
        "A guided wizard that walks you through KYC, medical questions, nominee details, and document uploads. Your progress saves automatically at every step.",
    },
    {
      href: "/customer/applications",
      title: "My Applications",
      audience: "For: tracking ongoing applications",
      description:
        "See every application you've submitted, what stage it's in — submitted, ops review, medical review, or underwriting — and the SLA clock for each.",
    },
    {
      href: "/customer/policies",
      title: "My Policies",
      audience: "For: active policyholders",
      description:
        "All your in-force policies live here. View certificates, premium schedules, nominee details, and renewal dates.",
    },
    {
      href: "/customer/claims",
      title: "Claims",
      audience: "For: filing and tracking claims",
      description:
        "File a new claim, upload supporting documents, and track decisions. Every status change is timestamped and explained — no black box.",
    },
    {
      href: "/customer/payments",
      title: "Payments",
      audience: "For: managing premiums",
      description:
        "Pay due premiums, set up autopay, and download payment receipts for tax filing. Outstanding amounts are flagged in the sidebar.",
    },
    {
      href: "/customer/documents",
      title: "Documents",
      audience: "For: keeping your KYC current",
      description:
        "Your central document vault — PAN, Aadhaar, medical reports, nominee IDs. Upload once and reuse across applications.",
    },
    {
      href: "/customer/status",
      title: "Status Tracker",
      audience: "For: real-time application progress",
      description:
        "A visual timeline of every case, with each stage transition timestamped. You'll always know exactly who's working on your file.",
    },
    {
      href: "/customer/notifications",
      title: "Notifications",
      audience: "For: never missing an update",
      description:
        "Document requests, decision alerts, premium reminders, policy anniversaries — everything that needs your attention shows up here first.",
    },
    {
      href: "/customer/support",
      title: "Support",
      audience: "For: when you need a human",
      description:
        "Open a support ticket, chat with our AI assistant, or call us directly. Average response time is under fifteen minutes during business hours.",
    },
  ],
};

const agentTour: TourScript = {
  intro:
    "Welcome to your advisor workspace. Let me walk you through every tool you have for selling, onboarding, and servicing your clients.",
  outro:
    "That's the full advisor toolkit. Replay anytime from the Tour button in the header.",
  steps: [
    {
      href: "/agent",
      title: "Dashboard",
      audience: "For: every advisor",
      description:
        "Your command center. See proposals you're working on, clients waiting on documents, your pipeline value, and conversion rates — all in one view.",
    },
    {
      href: "/agent/leads",
      title: "Leads",
      audience: "For: lead qualification and follow-up",
      description:
        "Capture every prospect from any source — website, referral, campaign, or walk-in. Move them through stages from New to Contacted, Qualified, Proposal Sent, Won, or Lost — and never lose a follow-up.",
    },
    {
      href: "/agent/proposals/new",
      title: "New Proposal",
      audience: "For: starting a fresh quote",
      description:
        "Build a personalized proposal in under three minutes. Pick a plan, pre-fill customer details, attach supporting documents, and send it for e-signature.",
    },
    {
      href: "/agent/proposals",
      title: "My Proposals",
      audience: "For: managing your pipeline",
      description:
        "Every proposal you've created — Draft, Sent, Accepted, or Declined. Filter by status, search by client, and re-send updated quotes in one click.",
    },
    {
      href: "/agent/tasks",
      title: "My Tasks",
      audience: "For: today's worklist",
      description:
        "Auto-generated tasks the system queues up for you — discovery calls, document collection, medical scheduling, payment reminders, underwriter queries. Sorted by Today, Overdue, and Upcoming so nothing falls through.",
    },
    {
      href: "/agent/clients",
      title: "Client Portfolio",
      audience: "For: relationship management",
      description:
        "Your full book of business. See lifetime premium per client, renewal dates coming up, and any open service requests that need a follow-up call.",
    },
    {
      href: "/agent/ai-sales",
      title: "AI Sales",
      audience: "For: smarter cross-sell and upsell",
      description:
        "Our AI scans your client base and surfaces who's a strong fit for which next plan, with a suggested talking script. Built to make every call count.",
    },
    {
      href: "/agent/renewals",
      title: "Renewals",
      audience: "For: keeping policies in force",
      description:
        "Every policy due for renewal, scored by lapse risk. Send bulk reminders, track which ones are at-risk or already lapsed, and reactivate before they're gone for good. Persistency is your second income.",
    },
    {
      href: "/agent/missing-docs",
      title: "Missing Documents",
      audience: "For: unblocking stuck applications",
      description:
        "When ops or medical request a document from your customer, it shows up here. Forward the request, upload on their behalf, and watch the case move forward.",
    },
    {
      href: "/agent/documents",
      title: "Documents",
      audience: "For: your shared client document library",
      description:
        "All documents you've collected, organized by client and case. Reuse a verified PAN or Aadhaar on a follow-up application without asking the customer again.",
    },
    {
      href: "/agent/partner",
      title: "Partner Dashboard",
      audience: "For: brokerages and partner agencies",
      description:
        "Aggregated view across your team or sub-agents. Track team conversion, leaderboards, and partner-level commission splits.",
    },
    {
      href: "/agent/exchange",
      title: "Partner Exchange",
      audience: "For: lead and case sharing",
      description:
        "Refer a case to another agent when it's outside your specialty, or accept inbound referrals. Every referral is tracked with a clear commission split.",
    },
    {
      href: "/agent/commission",
      title: "Commission",
      audience: "For: tracking what you've earned",
      description:
        "Real-time commission ledger — issued, pending, paid out, and clawed back. Download month-end statements for filings.",
    },
    {
      href: "/agent/notifications",
      title: "Notifications",
      audience: "For: every alert that needs your eyes",
      description:
        "Decision updates, missing-doc requests, renewal reminders, commission credits — everything actionable lands here first.",
    },
  ],
};

const opsTour: TourScript = {
  intro:
    "Welcome to the operations workspace. You're the gatekeeper between submission and underwriting. Let me show you every tool you have to keep cases moving.",
  outro:
    "That's the ops toolkit. Replay anytime from the Tour button in the header.",
  steps: [
    {
      href: "/ops",
      title: "Dashboard",
      audience: "For: every ops coordinator",
      description:
        "Live view of cases waiting at your desk, SLA breaches, validation pass rates, and routing accuracy. Your morning standup screen.",
    },
    {
      href: "/ops/validation",
      title: "Intake Validation",
      audience: "For: first-touch quality control",
      description:
        "Our differentiator. As soon as a customer submits, the system runs completeness and consistency checks and flags issues — before the case ever hits an underwriter's desk.",
    },
    {
      href: "/ops/queue",
      title: "Work Queue",
      audience: "For: picking up your next case",
      description:
        "Every application that's ready for ops review, sorted by SLA urgency. Pick one up and the case is locked to you until you route it forward.",
    },
    {
      href: "/ops/routing",
      title: "Case Routing",
      audience: "For: sending cases to the right desk",
      description:
        "Decide whether a case goes to medical review, straight to underwriting, or back to the customer for missing info. Every routing action is auditable.",
    },
    {
      href: "/ops/documents",
      title: "Document Checklist",
      audience: "For: verifying paperwork is complete",
      description:
        "Per-product checklist of mandatory documents. The system marks each as Verified, Missing, or Disputed so nothing slips through.",
    },
    {
      href: "/ops/sla",
      title: "SLA Monitor",
      audience: "For: keeping promises to customers",
      description:
        "Real-time SLA clocks for every stage. See cases at risk before they breach, with one-click escalation to the manager pool.",
    },
    {
      href: "/ops/exceptions",
      title: "Exceptions",
      audience: "For: handling cases that don't fit the rules",
      description:
        "Outliers — duplicate submissions, fraud flags, plan-eligibility mismatches. Resolve them here or escalate with a reasoned note.",
    },
    {
      href: "/ops/missing-info",
      title: "Missing Info Requests",
      audience: "For: getting documents from customers",
      description:
        "Send a structured missing-document request to the customer or their agent. The reply comes back here with the document attached and the case auto-resumes.",
    },
  ],
};

const medicalTour: TourScript = {
  intro:
    "Welcome to the medical reviewer workspace. You decide whether the medical evidence supports the customer's declarations. Let me show you the tools.",
  outro:
    "That's the medical workspace. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/medical",
      title: "Dashboard",
      audience: "For: every medical reviewer",
      description:
        "Cases assigned to you, high-risk flags from automated screening, and your average review time. Built for clinical focus, not data entry.",
    },
    {
      href: "/medical/cases",
      title: "Review Queue",
      audience: "For: picking up your next case",
      description:
        "Every case ready for medical review, sorted by risk score and SLA. Lab reports, prescriptions, and prior history are pre-loaded so you can start reading immediately.",
    },
    {
      href: "/medical/contradictions",
      title: "Contradictions",
      audience: "For: catching what humans miss",
      description:
        "Our AI cross-references the customer's declarations against their uploaded medical history and flags inconsistencies — undeclared conditions, conflicting dates, suppressed prescriptions.",
    },
    {
      href: "/medical/summary",
      title: "Medical Summary",
      audience: "For: a clinical case-at-a-glance",
      description:
        "An AI-generated summary of every case: chronology of conditions, current medications, risk factors, and outstanding evidence. Edit the draft, sign it off, and it goes to the underwriter.",
    },
    {
      href: "/medical/timeline",
      title: "Medical Chronology",
      audience: "For: understanding the patient's history",
      description:
        "Every medical event from the customer's records, plotted on a timeline. Spot patterns — repeat hospitalizations, recent diagnoses, gaps in records.",
    },
    {
      href: "/medical/ocr",
      title: "OCR Viewer",
      audience: "For: reading scanned reports",
      description:
        "Side-by-side viewer for scanned medical documents and our OCR-extracted text. Click any extracted value to jump to that line in the original scan.",
    },
    {
      href: "/medical/risk-flags",
      title: "Risk Alerts",
      audience: "For: cases that need a senior eye",
      description:
        "Cases flagged by automated risk screening — high BMI, abnormal lab values, undisclosed surgeries. Review and either clear the flag or escalate.",
    },
  ],
};

const underwriterTour: TourScript = {
  intro:
    "Welcome to the underwriter command center. You make the final call. Let me show you every tool you have to make it well.",
  outro:
    "That's the underwriter toolkit. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/underwriter",
      title: "Command Center",
      audience: "For: every senior underwriter",
      description:
        "Today's queue, your decision rate, average TAT, and an AI-suggested order to work cases in based on risk and SLA pressure.",
    },
    {
      href: "/underwriter/cases",
      title: "Case Queue",
      audience: "For: picking up your next decision",
      description:
        "Every case ready for an underwriting decision. Filter by risk band, plan, ops handler, or SLA breach. Pick one up and the case is locked to you.",
    },
    {
      href: "/underwriter/decision",
      title: "Decision Center",
      audience: "For: making the actual call",
      description:
        "The core action surface. Approve, decline, refer, or request more evidence — with a mandatory reasoned note that becomes part of the audit record.",
    },
    {
      href: "/underwriter/risk",
      title: "Risk Scoring",
      audience: "For: understanding the why behind the score",
      description:
        "Per-case risk score with feature-level explanations — which factors drove the score up, which drove it down. Override the recommendation when your judgement says otherwise.",
    },
    {
      href: "/underwriter/evidence",
      title: "Evidence Panel",
      audience: "For: deep-diving into the case file",
      description:
        "Every document, note, and stage transition for a single case in one viewer. Compare the customer's declaration against the medical evidence side by side.",
    },
    {
      href: "/underwriter/history",
      title: "Decision History",
      audience: "For: your personal track record",
      description:
        "Every decision you've made, with outcomes — approvals that stuck, declines later overturned by manager, claims later filed. Built for self-review and audit.",
    },
  ],
};

const managerTour: TourScript = {
  intro:
    "Welcome to the manager control tower. You see the whole pool. Let me show you how to keep your team unblocked and your SLAs green.",
  outro:
    "That's the manager toolkit. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/manager",
      title: "Control Tower",
      audience: "For: every underwriting manager",
      description:
        "Live pool view — open cases by stage, SLA breaches, today's decisions, exception backlog. Built for the morning huddle.",
    },
    {
      href: "/manager/workload",
      title: "Team Workload",
      audience: "For: balancing the team",
      description:
        "Heatmap of who's overloaded, who's underutilized, and who's about to burn an SLA. Drag-drop to reassign cases between underwriters.",
    },
    {
      href: "/manager/queue",
      title: "Case Reassignment",
      audience: "For: surgical case moves",
      description:
        "Pick a single case and reassign it to a specific underwriter — with a note explaining why. Every reassignment is logged in the audit trail.",
    },
    {
      href: "/manager/sla",
      title: "TAT / SLA Monitor",
      audience: "For: pool-level SLA health",
      description:
        "Aggregated SLA compliance across every stage. Drill into bottlenecks — where cases are stalling and which handlers are involved.",
    },
    {
      href: "/manager/exceptions",
      title: "Exceptions & Escalations",
      audience: "For: cases that need your call",
      description:
        "Cases referred up by underwriters, exception requests, and override approvals. Decide approve, decline, or kick back with guidance.",
    },
    {
      href: "/manager/reports",
      title: "Performance Analytics",
      audience: "For: monthly business review",
      description:
        "Pool-wide metrics — TAT trends, approval rates by plan, decline reasons, NPS. Export-ready for your monthly review with leadership.",
    },
  ],
};

const adminTour: TourScript = {
  intro:
    "Welcome to the platform admin console. You configure how the entire workflow runs. Let me show you every control surface.",
  outro:
    "That's the admin toolkit. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/admin",
      title: "Platform Overview",
      audience: "For: every platform admin",
      description:
        "Real-time platform health — active users, daily decisions, integration latencies, audit-event volume. Spot anomalies before they become incidents.",
    },
    {
      href: "/admin/users",
      title: "Users & Roles",
      audience: "For: onboarding and offboarding staff",
      description:
        "Create, suspend, and reactivate users across every role — agents, ops, medical, underwriters, managers. Reset passwords and reassign their open cases in one place.",
    },
    {
      href: "/admin/permissions",
      title: "Permissions",
      audience: "For: fine-grained role control",
      description:
        "Per-role permission matrix — what each role can read, edit, decide, or approve. Tighten or relax rules without redeploying code.",
    },
    {
      href: "/admin/products",
      title: "Products & Plans",
      audience: "For: managing what we sell",
      description:
        "Create new plans, update premiums, change eligibility ranges, retire older products. Versioned so live policies stay tied to the plan version they were sold under.",
    },
    {
      href: "/admin/rules",
      title: "Rules Engine",
      audience: "For: tuning the auto-decision logic",
      description:
        "The core of how cases get scored and routed. Edit risk thresholds, SLA windows, and routing rules with full version history and a dry-run preview.",
    },
    {
      href: "/admin/audit",
      title: "Audit Log",
      audience: "For: regulatory traceability",
      description:
        "Every mutation in the platform — who did what, when, on which case, and why. Tamper-evident and exportable for regulator review.",
    },
    {
      href: "/admin/compliance",
      title: "Compliance",
      audience: "For: staying ahead of regulators",
      description:
        "IRDAI report templates, anti-fraud checks, sanction-list screening, and data-retention controls. Ship every report in one click.",
    },
    {
      href: "/admin/integrations",
      title: "Integrations",
      audience: "For: connecting external systems",
      description:
        "Manage API connections — payment gateways, KYC providers, AI services, hospital networks. Test, rotate keys, and see uptime per integration.",
    },
    {
      href: "/admin/access",
      title: "Access Review",
      audience: "For: quarterly security review",
      description:
        "Periodic certification — review who has access to what, recertify what's still needed, revoke what's not. Required by most enterprise security frameworks.",
    },
  ],
};

const regulatorTour: TourScript = {
  intro:
    "Welcome to the regulator console. Read-only by design. Let me show you the trace tools.",
  outro:
    "That's the regulator toolkit. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/regulator",
      title: "Console",
      audience: "For: every audit and compliance officer",
      description:
        "High-level overview — decisions in the period, override rate, exception backlog. Pivot into any case for full trace.",
    },
    {
      href: "/regulator/decisions",
      title: "Decision Trace",
      audience: "For: how a single decision was made",
      description:
        "Pick any decision and see the entire chain — who handled it, what evidence drove the score, what the underwriter wrote. Built for IRDAI audits.",
    },
    {
      href: "/regulator/evidence",
      title: "Evidence Packs",
      audience: "For: bundled artifacts per case",
      description:
        "Download a tamper-evident ZIP with every document, note, and decision artifact for a case. Includes signed timestamps for legal admissibility.",
    },
    {
      href: "/regulator/reports",
      title: "Reports",
      audience: "For: periodic regulator submissions",
      description:
        "IRDAI-format reports — claim ratios, decline reasons, SLA compliance, fraud incidents. Generate, sign, and submit in one workflow.",
    },
    {
      href: "/regulator/overrides",
      title: "Override Monitor",
      audience: "For: cases where humans overrode the system",
      description:
        "Every time a manager or underwriter overrode the rule-based recommendation. Look for patterns of bias, undertraining, or process drift.",
    },
    {
      href: "/regulator/access",
      title: "Access Audit",
      audience: "For: who saw what",
      description:
        "Read-trail across the platform — which staff member opened which customer record, when, and from where. Required for personal-data audit.",
    },
  ],
};

const bankTour: TourScript = {
  intro:
    "Welcome to the bank-partner console. This is where you reconcile premium collections and disbursements with our policy book.",
  outro:
    "That's the partner console. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/bank",
      title: "Dashboard",
      audience: "For: every bank-partner ops user",
      description:
        "Today's premium collections, pending disbursements, settlement clock, and reconciliation status. Built for treasury teams and partner-bank ops.",
    },
  ],
};

const hospitalTour: TourScript = {
  intro:
    "Welcome to the hospital partner workspace. Upload medical evidence and support claim verification — no faxing required.",
  outro:
    "That's the hospital workspace. Replay anytime from the Tour button.",
  steps: [
    {
      href: "/hospital",
      title: "Dashboard",
      audience: "For: every hospital admin",
      description:
        "Open document requests from claims, recent uploads, and verification status across patients you've treated. Your single inbox for insurance work.",
    },
    {
      href: "/hospital/reports",
      title: "Upload Reports",
      audience: "For: sending medical evidence to insurers",
      description:
        "Drag-drop discharge summaries, lab reports, and prescriptions. The system OCRs them and links each to the right patient and claim automatically.",
    },
    {
      href: "/hospital/claims",
      title: "Claim Support",
      audience: "For: responding to claim verifications",
      description:
        "When an underwriter or claims handler asks you to confirm a treatment, the request lands here with patient context. Confirm, deny, or add a note in one click.",
    },
  ],
};

// Lookup table — extend this when you write polished scripts for new portals.
export const TOUR_SCRIPTS: Record<string, TourScript> = {
  "/customer": customerTour,
  "/agent": agentTour,
  "/ops": opsTour,
  "/medical": medicalTour,
  "/underwriter": underwriterTour,
  "/manager": managerTour,
  "/admin": adminTour,
  "/regulator": regulatorTour,
  "/bank": bankTour,
  "/hospital": hospitalTour,
};

// Generic fallback — used when the role doesn't have a hand-written script.
// Builds an introduction from the role name and one step per primary nav item.
export function buildFallbackTour(
  roleName: string,
  navLabels: { href: string; label: string }[],
): TourScript {
  return {
    intro: `Welcome to GlimmoraLife. I'm your ${roleName} guide. Let me show you the modules in your workspace and what each one does.`,
    outro: "That's the quick tour. Replay it anytime from the Tour button in the header.",
    steps: navLabels.map((n) => ({
      href: n.href,
      title: n.label,
      audience: `For: ${roleName.toLowerCase()}s`,
      description: `The ${n.label} module. Click it from the sidebar anytime to open the full workspace.`,
    })),
  };
}
