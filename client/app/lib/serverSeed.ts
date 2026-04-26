// Server-only seed data for initial application list.
import type { Application } from "./applicationsStore";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

export function buildSeedApps(): Application[] {
  const now = Date.now();
  return [
    // 1. MEDICAL REVIEW — HIGH RISK cardiac+diabetes, SLA breach, contradictions
    {
      id: "APP-MED01",
      createdAt: now - 6 * DAY,
      updatedAt: now - 2 * HOUR,
      customer: { name: "Rahul Sharma", age: 52, email: "rahul.sharma@example.com", phone: "+91 98200 44331", occupation: "Business Owner" },
      medical: { height: "170", weight: "94", smoker: true, preExisting: "Cardiac arrhythmia, Type 2 Diabetes" },
      plan: { name: "Elite Term Cover", cover: "₹2 Crore", premium: "₹48,500/yr" },
      documents: [],
      status: "Pending",
      riskScore: 86,
      history: [
        { at: now - 6 * DAY, text: "Application submitted" },
        { at: now - 5 * DAY, text: "Ops review complete" },
        { at: now - 5 * DAY + HOUR, text: "Routed to medical review" },
      ],
      stage: "medical_review",
      stageHistory: [
        { at: now - 6 * DAY, stage: "submitted", by: "Rahul Sharma", note: "Application submitted" },
        { at: now - 5 * DAY, stage: "ops_review", by: "Ops", note: "Validation complete" },
        { at: now - 5 * DAY + HOUR, stage: "medical_review", by: "Ops", note: "High-risk routing — needs medical review" },
      ],
      missingDocs: [
        { id: "REQ-MED01A", label: "ECG + stress test report", requestedBy: "medical", requestedByName: "Medical Reviewer", requestedAt: now - 3 * DAY, reason: "Cardiac history — required before decisioning" },
        { id: "REQ-MED01B", label: "HbA1c (within 3 months)", requestedBy: "medical", requestedByName: "Medical Reviewer", requestedAt: now - 3 * DAY, reason: "Diabetes declared" },
      ],
      notes: [],
    },

    // 2. MEDICAL REVIEW — CONTRADICTION: non-smoker declared + COPD history
    {
      id: "APP-MED02",
      createdAt: now - 3 * DAY,
      updatedAt: now - 5 * HOUR,
      customer: { name: "Sunita Kapoor", age: 46, email: "sunita.k@example.com", phone: "+91 99887 55441", occupation: "Teacher" },
      medical: { height: "162", weight: "71", smoker: false, preExisting: "COPD (mild)" },
      plan: { name: "Term Life Insurance", cover: "₹50 Lakh", premium: "₹14,200/yr" },
      documents: [
        { name: "medical_report_sunita.pdf", size: 182_400, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 2 * DAY, docType: "Medical", verified: true },
        { name: "aadhaar_front.jpg", size: 94_200, dataUrl: "data:image/jpeg;base64,", uploadedAt: now - 2 * DAY, docType: "ID Proof", verified: true },
      ],
      status: "Pending",
      riskScore: 62,
      history: [
        { at: now - 3 * DAY, text: "Application submitted" },
        { at: now - 2 * DAY, text: "Ops review complete" },
        { at: now - 2 * DAY + 2 * HOUR, text: "Routed to medical review" },
      ],
      stage: "medical_review",
      stageHistory: [
        { at: now - 3 * DAY, stage: "submitted", by: "Sunita Kapoor" },
        { at: now - 2 * DAY, stage: "ops_review", by: "Ops" },
        { at: now - 2 * DAY + 2 * HOUR, stage: "medical_review", by: "Ops", note: "Possible non-disclosure flagged" },
      ],
      missingDocs: [],
      notes: [],
    },

    // 3. MEDICAL PENDING — High BMI + no docs + diabetes declared
    {
      id: "APP-MED03",
      createdAt: now - 2 * DAY,
      updatedAt: now - 18 * HOUR,
      customer: { name: "Vikram Iyer", age: 38, email: "vikram.iyer@example.com", phone: "+91 98109 22114", occupation: "Marketing Manager" },
      medical: { height: "175", weight: "112", smoker: false, preExisting: "Type 2 Diabetes" },
      plan: { name: "Health Shield Plus", cover: "₹25 Lakh", premium: "₹12,800/yr" },
      documents: [
        { name: "pan_front.jpg", size: 78_400, dataUrl: "data:image/jpeg;base64,", uploadedAt: now - 2 * DAY, docType: "ID Proof", verified: true },
      ],
      status: "Pending",
      riskScore: 58,
      history: [
        { at: now - 2 * DAY, text: "Application submitted" },
        { at: now - 1 * DAY - 6 * HOUR, text: "Ops review complete" },
        { at: now - 18 * HOUR, text: "Assigned to medical review" },
      ],
      stage: "medical_pending",
      stageHistory: [
        { at: now - 2 * DAY, stage: "submitted", by: "Vikram Iyer" },
        { at: now - 1 * DAY - 6 * HOUR, stage: "ops_review", by: "Ops" },
        { at: now - 18 * HOUR, stage: "medical_pending", by: "Ops", note: "Awaiting medical reviewer assignment" },
      ],
      missingDocs: [
        { id: "REQ-MED03A", label: "HbA1c report (within 3 months)", requestedBy: "medical", requestedByName: "Medical Reviewer", requestedAt: now - 10 * HOUR, reason: "Required for diabetic applicants" },
      ],
      notes: [],
    },

    // 4. MEDICAL REVIEW — LOW RISK young, clean profile, READY FOR UNDERWRITING
    {
      id: "APP-MED04",
      createdAt: now - 1 * DAY,
      updatedAt: now - 3 * HOUR,
      customer: { name: "Neha Verma", age: 29, email: "neha.v@example.com", phone: "+91 98700 11223", occupation: "Software Engineer" },
      medical: { height: "165", weight: "59", smoker: false, preExisting: "None" },
      plan: { name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹5,940/yr" },
      documents: [
        { name: "aadhaar_neha.pdf", size: 98_600, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 1 * DAY, docType: "ID Proof", verified: true },
        { name: "salary_slip.pdf", size: 124_300, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 1 * DAY, docType: "Income Proof", verified: true },
        { name: "health_checkup_2025.pdf", size: 298_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 20 * HOUR, docType: "Medical", verified: true },
      ],
      status: "Pending",
      riskScore: 16,
      history: [
        { at: now - 1 * DAY, text: "Application submitted" },
        { at: now - 20 * HOUR, text: "All documents uploaded" },
        { at: now - 10 * HOUR, text: "Ops review complete" },
        { at: now - 3 * HOUR, text: "Routed to medical review" },
      ],
      stage: "medical_review",
      stageHistory: [
        { at: now - 1 * DAY, stage: "submitted", by: "Neha Verma" },
        { at: now - 10 * HOUR, stage: "ops_review", by: "Ops" },
        { at: now - 3 * HOUR, stage: "medical_review", by: "Ops", note: "Routine review — low risk" },
      ],
      missingDocs: [],
      notes: [],
    },

    // 5. MEDICAL PENDING — Senior applicant, smoker, SLA nearly breached
    {
      id: "APP-MED05",
      createdAt: now - 4 * DAY,
      updatedAt: now - 2 * DAY - 6 * HOUR,
      customer: { name: "Arvind Malhotra", age: 62, email: "arvind.m@example.com", phone: "+91 99123 44567", occupation: "Retired Consultant" },
      medical: { height: "168", weight: "78", smoker: true, preExisting: "Hypertension" },
      plan: { name: "Senior Citizen Plan", cover: "₹15 Lakh", premium: "₹28,400/yr" },
      documents: [
        { name: "id_arvind.jpg", size: 86_400, dataUrl: "data:image/jpeg;base64,", uploadedAt: now - 4 * DAY, docType: "ID Proof", verified: true },
      ],
      status: "Pending",
      riskScore: 72,
      history: [
        { at: now - 4 * DAY, text: "Application submitted" },
        { at: now - 2 * DAY - 12 * HOUR, text: "Ops review complete" },
        { at: now - 2 * DAY - 6 * HOUR, text: "Assigned to medical review" },
      ],
      stage: "medical_pending",
      stageHistory: [
        { at: now - 4 * DAY, stage: "submitted", by: "Arvind Malhotra" },
        { at: now - 2 * DAY - 12 * HOUR, stage: "ops_review", by: "Ops" },
        { at: now - 2 * DAY - 6 * HOUR, stage: "medical_pending", by: "Ops", note: "Senior applicant — full checkup required" },
      ],
      missingDocs: [
        { id: "REQ-MED05A", label: "Full health checkup (senior)", requestedBy: "medical", requestedByName: "Medical Reviewer", requestedAt: now - 2 * DAY, reason: "Required for applicants 60+" },
        { id: "REQ-MED05B", label: "Pulmonary function test", requestedBy: "medical", requestedByName: "Medical Reviewer", requestedAt: now - 2 * DAY, reason: "Smoker — required screening" },
      ],
      notes: [],
    },

    // 6. MEDICAL REVIEW — Young chronic (age anomaly)
    {
      id: "APP-MED06",
      createdAt: now - 2 * DAY - 4 * HOUR,
      updatedAt: now - 8 * HOUR,
      customer: { name: "Aman Khanna", age: 26, email: "aman.k@example.com", phone: "+91 98800 22334", occupation: "Startup Founder" },
      medical: { height: "180", weight: "82", smoker: false, preExisting: "Rheumatoid arthritis" },
      plan: { name: "Health Shield Plus", cover: "₹20 Lakh", premium: "₹9,400/yr" },
      documents: [
        { name: "rheumatology_report.pdf", size: 204_500, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 1 * DAY, docType: "Medical", verified: false, verificationNote: "Pending OCR confidence check" },
        { name: "aadhaar.pdf", size: 102_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 2 * DAY, docType: "ID Proof", verified: true },
      ],
      status: "Pending",
      riskScore: 48,
      history: [
        { at: now - 2 * DAY - 4 * HOUR, text: "Application submitted" },
        { at: now - 1 * DAY - 2 * HOUR, text: "Ops review complete" },
        { at: now - 8 * HOUR, text: "Routed to medical review" },
      ],
      stage: "medical_review",
      stageHistory: [
        { at: now - 2 * DAY - 4 * HOUR, stage: "submitted", by: "Aman Khanna" },
        { at: now - 1 * DAY - 2 * HOUR, stage: "ops_review", by: "Ops" },
        { at: now - 8 * HOUR, stage: "medical_review", by: "Ops", note: "Young applicant with chronic condition — needs verification" },
      ],
      missingDocs: [],
      notes: [],
    },

    // 7. MEDICAL REVIEW — Fraud indicator: clean declaration but high risk
    {
      id: "APP-MED07",
      createdAt: now - 1 * DAY - 8 * HOUR,
      updatedAt: now - 4 * HOUR,
      customer: { name: "Deepak Rao", age: 44, email: "deepak.r@example.com", phone: "+91 98200 99887", occupation: "Restaurateur" },
      medical: { height: "172", weight: "98", smoker: true, preExisting: "None" },
      plan: { name: "Term Life Insurance", cover: "₹75 Lakh", premium: "₹18,200/yr" },
      documents: [
        { name: "id_deepak.pdf", size: 92_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 1 * DAY, docType: "ID Proof", verified: true },
      ],
      status: "Pending",
      riskScore: 78,
      history: [
        { at: now - 1 * DAY - 8 * HOUR, text: "Application submitted" },
        { at: now - 10 * HOUR, text: "Ops review complete" },
        { at: now - 4 * HOUR, text: "Routed to medical review — flagged" },
      ],
      stage: "medical_review",
      stageHistory: [
        { at: now - 1 * DAY - 8 * HOUR, stage: "submitted", by: "Deepak Rao" },
        { at: now - 10 * HOUR, stage: "ops_review", by: "Ops" },
        { at: now - 4 * HOUR, stage: "medical_review", by: "Ops", note: "Risk anomaly — no declaration but high computed risk" },
      ],
      missingDocs: [],
      notes: [{ at: now - 3 * HOUR, by: "Ops", role: "ops", text: "BMI indicates obesity — please verify declaration of no conditions." }],
    },

    // 8. UW REVIEW — Clean low-risk case ready for approval
    {
      id: "APP-UW01",
      createdAt: now - 3 * DAY,
      updatedAt: now - 4 * HOUR,
      customer: { name: "Meera Joshi", age: 34, email: "meera.j@example.com", phone: "+91 98765 11223", occupation: "Data Scientist" },
      medical: { height: "168", weight: "62", smoker: false, preExisting: "None" },
      professional: { occupation: "Data Scientist", annualIncome: "₹24 Lakh / yr" },
      nominee: { name: "Ramesh Joshi", relationship: "Spouse", age: "36", phone: "+91 98765 99887" },
      plan: { name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹6,400/yr" },
      documents: [
        { name: "aadhaar_meera.pdf", size: 102_400, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 3 * DAY, docType: "ID Proof", verified: true },
        { name: "salary_slip_march.pdf", size: 156_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 3 * DAY, docType: "Income Proof", verified: true },
        { name: "health_checkup_2025.pdf", size: 312_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 2 * DAY, docType: "Medical", verified: true },
      ],
      status: "Pending",
      riskScore: 18,
      history: [
        { at: now - 3 * DAY, text: "Application submitted" },
        { at: now - 2 * DAY, text: "Ops review complete" },
        { at: now - 1 * DAY, text: "Medical review complete" },
        { at: now - 4 * HOUR, text: "Routed to underwriting" },
      ],
      stage: "uw_review",
      stageHistory: [
        { at: now - 3 * DAY, stage: "submitted", by: "Meera Joshi" },
        { at: now - 2 * DAY, stage: "ops_review", by: "Ops" },
        { at: now - 1 * DAY, stage: "medical_review", by: "Medical" },
        { at: now - 4 * HOUR, stage: "uw_review", by: "Medical Reviewer", note: "Clean profile — recommend standard acceptance" },
      ],
      missingDocs: [],
      notes: [
        { at: now - 4 * HOUR, by: "Medical Reviewer", role: "medical", text: "34-year-old non-smoker, BMI 22, no pre-existing conditions. Health checkup shows all parameters within normal range. Recommendation: Accept Standard — no loading required." },
      ],
    },

    // 9. UW REVIEW — High-risk with medical loading recommendation
    {
      id: "APP-UW02",
      createdAt: now - 5 * DAY,
      updatedAt: now - 8 * HOUR,
      customer: { name: "Rakesh Singh", age: 49, email: "rakesh.s@example.com", phone: "+91 98765 44556", occupation: "Logistics Director" },
      medical: { height: "172", weight: "88", smoker: true, preExisting: "Hypertension (controlled)" },
      professional: { occupation: "Logistics Director", annualIncome: "₹48 Lakh / yr" },
      nominee: { name: "Sushma Singh", relationship: "Spouse", age: "46", phone: "+91 98765 77889" },
      plan: { name: "Elite Term Cover", cover: "₹1.5 Crore", premium: "₹38,200/yr" },
      documents: [
        { name: "pan_rakesh.pdf", size: 88_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 5 * DAY, docType: "ID Proof", verified: true },
        { name: "itr_fy24.pdf", size: 342_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 5 * DAY, docType: "Income Proof", verified: true },
        { name: "medical_report_rakesh.pdf", size: 445_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 4 * DAY, docType: "Medical", verified: true },
        { name: "bp_log_3months.pdf", size: 128_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 3 * DAY, docType: "Medical", verified: true },
      ],
      status: "Pending",
      riskScore: 68,
      history: [
        { at: now - 5 * DAY, text: "Application submitted" },
        { at: now - 4 * DAY, text: "Ops review complete" },
        { at: now - 2 * DAY, text: "Medical review complete" },
        { at: now - 8 * HOUR, text: "Routed to underwriting" },
      ],
      stage: "uw_review",
      stageHistory: [
        { at: now - 5 * DAY, stage: "submitted", by: "Rakesh Singh" },
        { at: now - 4 * DAY, stage: "ops_review", by: "Ops" },
        { at: now - 2 * DAY, stage: "medical_review", by: "Medical" },
        { at: now - 8 * HOUR, stage: "uw_review", by: "Medical Reviewer", note: "Controlled hypertension, smoker. Recommend: Accept with 40-50% loading." },
      ],
      missingDocs: [],
      notes: [
        { at: now - 8 * HOUR, by: "Medical Reviewer", role: "medical", text: "49-year-old smoker with well-controlled hypertension on Amlodipine 5mg OD. BP log shows consistent 130/85 readings. Lipid profile borderline. Recommendation: Accept with 40% loading — smoking + mild dyslipidemia." },
      ],
    },

    // 10. UW REVIEW — Decline candidate, very high risk
    {
      id: "APP-UW03",
      createdAt: now - 7 * DAY,
      updatedAt: now - 16 * HOUR,
      customer: { name: "Bharat Patel", age: 58, email: "bharat.p@example.com", phone: "+91 98000 22113", occupation: "Business Owner" },
      medical: { height: "170", weight: "102", smoker: true, preExisting: "Type 2 Diabetes, Cardiac event (2022), Hypertension" },
      professional: { occupation: "Business Owner", annualIncome: "₹65 Lakh / yr" },
      nominee: { name: "Neeta Patel", relationship: "Spouse", age: "54", phone: "+91 98000 33221" },
      plan: { name: "Elite Term Cover", cover: "₹2 Crore", premium: "₹62,000/yr" },
      documents: [
        { name: "aadhaar_bharat.pdf", size: 98_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 7 * DAY, docType: "ID Proof", verified: true },
        { name: "itr_fy24.pdf", size: 380_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 7 * DAY, docType: "Income Proof", verified: true },
        { name: "cardiac_report_2022.pdf", size: 512_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 6 * DAY, docType: "Medical", verified: true },
        { name: "hba1c_recent.pdf", size: 96_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 5 * DAY, docType: "Medical", verified: true },
      ],
      status: "Pending",
      riskScore: 88,
      history: [
        { at: now - 7 * DAY, text: "Application submitted" },
        { at: now - 5 * DAY, text: "Ops review complete" },
        { at: now - 2 * DAY, text: "Medical review complete" },
        { at: now - 16 * HOUR, text: "Routed to underwriting" },
      ],
      stage: "uw_review",
      stageHistory: [
        { at: now - 7 * DAY, stage: "submitted", by: "Bharat Patel" },
        { at: now - 5 * DAY, stage: "ops_review", by: "Ops" },
        { at: now - 2 * DAY, stage: "medical_review", by: "Medical" },
        { at: now - 16 * HOUR, stage: "uw_review", by: "Medical Reviewer", note: "Multiple risk factors. Recommend decline." },
      ],
      missingDocs: [],
      notes: [
        { at: now - 16 * HOUR, by: "Medical Reviewer", role: "medical", text: "58-year-old active smoker with T2 Diabetes (HbA1c 8.2%), prior cardiac event 2022, and uncontrolled hypertension. BMI 35.3. Multiple compounding risk factors with suboptimal glycaemic control. Recommendation: Decline. If accepted, would need 100%+ loading which exceeds plan limits." },
      ],
    },

    // 11. Already-approved historic case (for decision history)
    {
      id: "APP-EK56T",
      createdAt: now - 8 * DAY,
      updatedAt: now - 6 * DAY,
      customer: { name: "Kavita Joshi", age: 31, email: "kavita.j@example.com", phone: "+91 98199 77665", occupation: "Product Designer" },
      medical: { height: "162", weight: "55", smoker: false, preExisting: "None" },
      plan: { name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹5,880/yr" },
      documents: [
        { name: "aadhaar.pdf", size: 98_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 7 * DAY, docType: "ID Proof", verified: true },
        { name: "salary.pdf", size: 124_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 7 * DAY, docType: "Income Proof", verified: true },
        { name: "medical_checkup.pdf", size: 276_000, dataUrl: "data:application/pdf;base64,", uploadedAt: now - 7 * DAY, docType: "Medical", verified: true },
      ],
      status: "Approved",
      riskScore: 14,
      underwriterComment: "Standard acceptance. Welcome aboard!",
      decidedBy: "Underwriter",
      decidedAt: now - 6 * DAY,
      history: [
        { at: now - 8 * DAY, text: "Application submitted" },
        { at: now - 6 * DAY, text: "Underwriter → Approved: Standard acceptance. Welcome aboard!" },
      ],
      stage: "approved",
      stageHistory: [
        { at: now - 8 * DAY, stage: "submitted", by: "Kavita Joshi" },
        { at: now - 7 * DAY, stage: "ops_review", by: "Ops" },
        { at: now - 7 * DAY + HOUR, stage: "medical_review", by: "Medical" },
        { at: now - 6 * DAY - 2 * HOUR, stage: "uw_review", by: "Underwriter" },
        { at: now - 6 * DAY, stage: "approved", by: "Underwriter" },
      ],
      missingDocs: [],
      notes: [],
    },

    // Retain a few non-medical cases for other roles
    {
      id: "APP-AX12K",
      createdAt: now - 2 * HOUR,
      updatedAt: now - 2 * HOUR,
      customer: { name: "Priya Mehta", age: 28, email: "priya.mehta@example.com", phone: "+91 98200 11223", occupation: "Software Engineer" },
      medical: { height: "165", weight: "58", smoker: false, preExisting: "None" },
      plan: { name: "Health Shield Plus", cover: "₹10 Lakh", premium: "₹7,800/yr" },
      documents: [],
      status: "Pending",
      riskScore: 18,
      history: [{ at: now - 2 * HOUR, text: "Application submitted" }],
      stage: "submitted",
      stageHistory: [{ at: now - 2 * HOUR, stage: "submitted", by: "Priya Mehta", note: "Application submitted" }],
      missingDocs: [],
      notes: [],
    },
    {
      id: "APP-CM83P",
      createdAt: now - 1 * DAY - 3 * HOUR,
      updatedAt: now - 6 * HOUR,
      customer: { name: "Anita Desai", age: 41, email: "anita.d@example.com", phone: "+91 99887 66554", occupation: "Teacher" },
      medical: { height: "160", weight: "72", smoker: false, preExisting: "Mild asthma" },
      plan: { name: "Critical Illness Cover", cover: "₹25 Lakh", premium: "₹4,200/yr" },
      documents: [],
      status: "Need Info",
      riskScore: 46,
      underwriterComment: "Please upload recent pulmonary function test report.",
      decidedBy: "Underwriter",
      decidedAt: now - 6 * HOUR,
      history: [
        { at: now - 1 * DAY - 3 * HOUR, text: "Application submitted" },
        { at: now - 6 * HOUR, text: "Underwriter → Need Info: Please upload recent pulmonary function test report." },
      ],
      stage: "ops_review",
      stageHistory: [
        { at: now - 1 * DAY - 3 * HOUR, stage: "submitted", by: "Anita Desai" },
        { at: now - 12 * HOUR, stage: "ops_review", by: "Ops" },
      ],
      missingDocs: [],
      notes: [],
    },
  ];
}
