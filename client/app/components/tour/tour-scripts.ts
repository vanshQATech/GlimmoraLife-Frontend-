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

// Lookup table — extend this when you write polished scripts for other roles.
export const TOUR_SCRIPTS: Record<string, TourScript> = {
  "/customer": customerTour,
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
