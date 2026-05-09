"use client";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role:
    | "Admin"
    | "Underwriting Manager"
    | "Senior Underwriter"
    | "Underwriter"
    | "Medical Reviewer"
    | "Ops Reviewer"
    | "Agent"
    | "Support";
  department: "Admin" | "Underwriting" | "Medical" | "Operations" | "Sales" | "Support";
  status: "Active" | "Suspended" | "Invited";
  lastActive: string;
  mfa: boolean;
  createdAt: number;
};

const NOW = Date.now();
const DAY = 24 * 3600_000;

export const ADMIN_USERS: AdminUser[] = [
  { id: "u-admin-01", name: "Kavi Rao", email: "kavi@glimmora.ai", role: "Admin", department: "Admin", status: "Active", lastActive: "now", mfa: true, createdAt: NOW - 120 * DAY },
  { id: "u-admin-02", name: "Sanjay Menon", email: "sanjay.m@glimmora.ai", role: "Admin", department: "Admin", status: "Active", lastActive: "2h ago", mfa: true, createdAt: NOW - 90 * DAY },

  { id: "u-mgr-01", name: "Deepa Bhatia", email: "deepa.b@glimmora.ai", role: "Underwriting Manager", department: "Underwriting", status: "Active", lastActive: "5m ago", mfa: true, createdAt: NOW - 180 * DAY },

  { id: "uw-priya", name: "Priya Nair", email: "priya.n@glimmora.ai", role: "Senior Underwriter", department: "Underwriting", status: "Active", lastActive: "12m ago", mfa: true, createdAt: NOW - 300 * DAY },
  { id: "uw-rahul", name: "Rahul Kumar", email: "rahul.k@glimmora.ai", role: "Senior Underwriter", department: "Underwriting", status: "Active", lastActive: "1h ago", mfa: true, createdAt: NOW - 250 * DAY },
  { id: "uw-anjali", name: "Anjali Desai", email: "anjali.d@glimmora.ai", role: "Underwriter", department: "Underwriting", status: "Active", lastActive: "30m ago", mfa: false, createdAt: NOW - 150 * DAY },
  { id: "uw-vikas", name: "Vikas Rao", email: "vikas.r@glimmora.ai", role: "Underwriter", department: "Underwriting", status: "Active", lastActive: "3h ago", mfa: true, createdAt: NOW - 210 * DAY },
  { id: "uw-manish", name: "Manish Shah", email: "manish.s@glimmora.ai", role: "Underwriter", department: "Underwriting", status: "Active", lastActive: "4h ago", mfa: false, createdAt: NOW - 60 * DAY },

  { id: "med-01", name: "Dr. Arjun Iyer", email: "arjun.i@glimmora.ai", role: "Medical Reviewer", department: "Medical", status: "Active", lastActive: "20m ago", mfa: true, createdAt: NOW - 200 * DAY },
  { id: "med-02", name: "Dr. Sonia Kaur", email: "sonia.k@glimmora.ai", role: "Medical Reviewer", department: "Medical", status: "Active", lastActive: "1h ago", mfa: true, createdAt: NOW - 170 * DAY },

  { id: "ops-01", name: "Rohit Patel", email: "rohit.p@glimmora.ai", role: "Ops Reviewer", department: "Operations", status: "Active", lastActive: "8m ago", mfa: true, createdAt: NOW - 140 * DAY },
  { id: "ops-02", name: "Meenal Gupta", email: "meenal.g@glimmora.ai", role: "Ops Reviewer", department: "Operations", status: "Active", lastActive: "45m ago", mfa: false, createdAt: NOW - 110 * DAY },

  { id: "agt-01", name: "Nikhil Sharma", email: "nikhil.s@glimmora.ai", role: "Agent", department: "Sales", status: "Active", lastActive: "10m ago", mfa: false, createdAt: NOW - 80 * DAY },
  { id: "agt-02", name: "Shreya Pillai", email: "shreya.p@glimmora.ai", role: "Agent", department: "Sales", status: "Active", lastActive: "2h ago", mfa: true, createdAt: NOW - 100 * DAY },
  { id: "agt-03", name: "Aditya Bansal", email: "aditya.b@glimmora.ai", role: "Agent", department: "Sales", status: "Invited", lastActive: "—", mfa: false, createdAt: NOW - 5 * DAY },

  { id: "sup-01", name: "Ravi Shankar", email: "ravi.s@glimmora.ai", role: "Support", department: "Support", status: "Active", lastActive: "15m ago", mfa: true, createdAt: NOW - 130 * DAY },
  { id: "sup-02", name: "Farah Khan", email: "farah.k@glimmora.ai", role: "Support", department: "Support", status: "Suspended", lastActive: "7d ago", mfa: false, createdAt: NOW - 90 * DAY },
];

export type Permission = {
  id: string;
  role: AdminUser["role"];
  module: string;
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
};

export const PERMISSIONS: Permission[] = [
  { id: "p1", role: "Admin", module: "All modules", canView: true, canEdit: true, canApprove: true },
  { id: "p2", role: "Underwriting Manager", module: "Cases / Workload / Reassign / Exceptions", canView: true, canEdit: true, canApprove: true },
  { id: "p3", role: "Senior Underwriter", module: "Cases / Decisions (up to ₹5 Cr)", canView: true, canEdit: true, canApprove: true },
  { id: "p4", role: "Underwriter", module: "Cases / Decisions (up to ₹1 Cr)", canView: true, canEdit: true, canApprove: true },
  { id: "p5", role: "Medical Reviewer", module: "Medical Cases / Summary / Chronology", canView: true, canEdit: true, canApprove: false },
  { id: "p6", role: "Ops Reviewer", module: "Intake / Validation / Routing", canView: true, canEdit: true, canApprove: false },
  { id: "p7", role: "Agent", module: "Own customers / proposals / documents", canView: true, canEdit: true, canApprove: false },
  { id: "p8", role: "Support", module: "Customer view-only", canView: true, canEdit: false, canApprove: false },
];

export type UwRule = {
  id: string;
  name: string;
  description: string;
  trigger: string;
  action: "auto-decline" | "auto-refer" | "loading" | "flag" | "route";
  value?: string;
  active: boolean;
  updatedAt: number;
};

export const UW_RULES: UwRule[] = [
  {
    id: "r1",
    name: "Auto-decline: extreme risk",
    description: "Reject applications where risk score is ≥ 85.",
    trigger: "risk_score >= 85",
    action: "auto-decline",
    active: true,
    updatedAt: NOW - 30 * DAY,
  },
  {
    id: "r2",
    name: "Senior-only: high risk",
    description: "Cases with risk ≥ 70 must be decided by Senior Underwriter or above.",
    trigger: "risk_score >= 70",
    action: "auto-refer",
    active: true,
    updatedAt: NOW - 20 * DAY,
  },
  {
    id: "r3",
    name: "Standard loading for smokers (high cover)",
    description: "Apply +25% loading when smoker = true and cover ≥ ₹50 L.",
    trigger: "smoker = yes AND cover >= 50L",
    action: "loading",
    value: "+25%",
    active: true,
    updatedAt: NOW - 14 * DAY,
  },
  {
    id: "r4",
    name: "Medical evidence mandatory",
    description: "Require medical report upload when pre-existing condition declared.",
    trigger: "pre_existing != none",
    action: "flag",
    active: true,
    updatedAt: NOW - 42 * DAY,
  },
  {
    id: "r5",
    name: "Route to Medical for senior applicants",
    description: "Applicants aged 50+ must route through Medical review.",
    trigger: "age >= 50",
    action: "route",
    value: "Medical Review",
    active: true,
    updatedAt: NOW - 7 * DAY,
  },
  {
    id: "r6",
    name: "Fraud flag: clean declaration, high risk",
    description: "Flag when pre_existing = none but risk ≥ 75.",
    trigger: "pre_existing = none AND risk_score >= 75",
    action: "flag",
    active: true,
    updatedAt: NOW - 3 * DAY,
  },
  {
    id: "r7",
    name: "Legacy: under-age loading",
    description: "Old rule — no longer used.",
    trigger: "age < 21",
    action: "loading",
    value: "+5%",
    active: false,
    updatedAt: NOW - 180 * DAY,
  },
];

export type Integration = {
  id: string;
  name: string;
  category: "OCR" | "Payment" | "KYC" | "Hospital Network" | "Messaging" | "Analytics";
  status: "connected" | "degraded" | "down" | "not-connected";
  lastSync: string;
  latencyMs?: number;
  owner: string;
};

export const INTEGRATIONS: Integration[] = [
  { id: "i1", name: "AWS Textract OCR", category: "OCR", status: "connected", lastSync: "2m ago", latencyMs: 420, owner: "Platform" },
  { id: "i2", name: "UIDAI Aadhaar e-KYC", category: "KYC", status: "connected", lastSync: "8m ago", latencyMs: 620, owner: "KYC Team" },
  { id: "i3", name: "NSDL PAN Verify", category: "KYC", status: "degraded", lastSync: "18m ago", latencyMs: 1200, owner: "KYC Team" },
  { id: "i4", name: "Razorpay Premium Collection", category: "Payment", status: "connected", lastSync: "just now", latencyMs: 240, owner: "Finance" },
  { id: "i5", name: "HDFC Net Banking", category: "Payment", status: "connected", lastSync: "4m ago", latencyMs: 380, owner: "Finance" },
  { id: "i6", name: "Apollo Hospital Network", category: "Hospital Network", status: "connected", lastSync: "12m ago", latencyMs: 540, owner: "Claims" },
  { id: "i7", name: "Max Healthcare Network", category: "Hospital Network", status: "down", lastSync: "2h ago", owner: "Claims" },
  { id: "i8", name: "Twilio SMS", category: "Messaging", status: "connected", lastSync: "1m ago", latencyMs: 180, owner: "CX" },
  { id: "i9", name: "SendGrid Email", category: "Messaging", status: "connected", lastSync: "6m ago", latencyMs: 260, owner: "CX" },
  { id: "i10", name: "PostHog Analytics", category: "Analytics", status: "connected", lastSync: "30s ago", latencyMs: 150, owner: "Platform" },
];

export type ComplianceItem = {
  id: string;
  requirement: string;
  regulator: "IRDAI" | "RBI" | "GDPR" | "Internal";
  status: "compliant" | "at-risk" | "overdue";
  lastAudit: string;
  owner: string;
};

export const COMPLIANCE_ITEMS: ComplianceItem[] = [
  { id: "c1", requirement: "IRDAI turnaround time (TAT) reporting — quarterly", regulator: "IRDAI", status: "compliant", lastAudit: "12 days ago", owner: "Compliance" },
  { id: "c2", requirement: "Claim settlement ratio ≥ 95%", regulator: "IRDAI", status: "compliant", lastAudit: "30 days ago", owner: "Claims" },
  { id: "c3", requirement: "Customer data retention policy (7 yrs)", regulator: "IRDAI", status: "compliant", lastAudit: "2 months ago", owner: "Data" },
  { id: "c4", requirement: "KYC verification for every applicant", regulator: "IRDAI", status: "compliant", lastAudit: "1 week ago", owner: "KYC" },
  { id: "c5", requirement: "Grievance resolution within 14 days", regulator: "IRDAI", status: "at-risk", lastAudit: "4 days ago", owner: "CX" },
  { id: "c6", requirement: "PII encryption at rest (AES-256)", regulator: "GDPR", status: "compliant", lastAudit: "3 weeks ago", owner: "Security" },
  { id: "c7", requirement: "Right to erasure request SLA (30 days)", regulator: "GDPR", status: "compliant", lastAudit: "1 month ago", owner: "Data" },
  { id: "c8", requirement: "Annual security audit", regulator: "Internal", status: "overdue", lastAudit: "11 months ago", owner: "Security" },
];
