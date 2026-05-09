"use client";

import type { Application } from "./applicationsStore";
import type { Claim } from "./claimsStore";

const SEED_KEY = "glimmora_applications_v1";
const SEED_FLAG = "glimmora_seeded_v3";
const CLAIMS_KEY = "glimmora_claims_v1";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

function build(): Application[] {
  const now = Date.now();

  const apps: Application[] = [
    // 1. TODAY — Pending, low risk, young non-smoker
    {
      id: "APP-AX12K",
      createdAt: now - 2 * HOUR,
      updatedAt: now - 2 * HOUR,
      customer: {
        name: "Priya Mehta",
        age: 28,
        email: "priya.mehta@example.com",
        phone: "+91 98200 11223",
        occupation: "Software Engineer",
      },
      medical: { height: "165", weight: "58", smoker: false, preExisting: "None" },
      plan: { name: "Health Shield Plus", cover: "₹10 Lakh", premium: "₹7,800/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 184320, dataUrl: "#", uploadedAt: now - 2 * HOUR },
        { name: "PAN.pdf", size: 92160, dataUrl: "#", uploadedAt: now - 2 * HOUR },
      ],
      status: "Pending",
      riskScore: 18,
      history: [{ at: now - 2 * HOUR, text: "Application submitted" }],
    },

    // 2. TODAY — Pending, HIGH risk, older smoker with pre-existing
    {
      id: "APP-BN47Q",
      createdAt: now - 5 * HOUR,
      updatedAt: now - 5 * HOUR,
      customer: {
        name: "Rajesh Kumar",
        age: 54,
        email: "rajesh.k@example.com",
        phone: "+91 98765 43210",
        occupation: "Business Owner",
      },
      medical: { height: "172", weight: "92", smoker: true, preExisting: "Hypertension, Type 2 Diabetes" },
      plan: { name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹22,400/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 201216, dataUrl: "#", uploadedAt: now - 5 * HOUR },
        { name: "Medical_Report.pdf", size: 512000, dataUrl: "#", uploadedAt: now - 5 * HOUR },
        { name: "ITR_2024.pdf", size: 384000, dataUrl: "#", uploadedAt: now - 5 * HOUR },
      ],
      status: "Pending",
      riskScore: 78,
      history: [{ at: now - 5 * HOUR, text: "Application submitted" }],
    },

    // 3. 1 day ago — Need Info, medium risk
    {
      id: "APP-CM83P",
      createdAt: now - 1 * DAY - 3 * HOUR,
      updatedAt: now - 6 * HOUR,
      customer: {
        name: "Anita Desai",
        age: 41,
        email: "anita.d@example.com",
        phone: "+91 99887 66554",
        occupation: "Teacher",
      },
      medical: { height: "160", weight: "72", smoker: false, preExisting: "Mild asthma" },
      plan: { name: "Critical Illness Cover", cover: "₹25 Lakh", premium: "₹4,200/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 176128, dataUrl: "#", uploadedAt: now - 1 * DAY - 3 * HOUR },
      ],
      status: "Need Info",
      riskScore: 46,
      underwriterComment: "Please upload recent pulmonary function test report.",
      decidedBy: "Underwriter",
      decidedAt: now - 6 * HOUR,
      history: [
        { at: now - 1 * DAY - 3 * HOUR, text: "Application submitted" },
        { at: now - 6 * HOUR, text: "Underwriter → Need Info: Please upload recent pulmonary function test report." },
      ],
    },

    // 4. 3 days ago — STALE Pending, HIGH risk (shows on Need Attention + High Risk cards)
    {
      id: "APP-DR19Z",
      createdAt: now - 3 * DAY - 4 * HOUR,
      updatedAt: now - 3 * DAY - 4 * HOUR,
      customer: {
        name: "Mohan Das",
        age: 58,
        email: "mohan.das@example.com",
        phone: "+91 97654 33221",
        occupation: "Retired Banker",
      },
      medical: { height: "168", weight: "88", smoker: true, preExisting: "Cardiac arrhythmia, high cholesterol" },
      plan: { name: "Elite Term Cover", cover: "₹2 Crore", premium: "₹42,000/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 194560, dataUrl: "#", uploadedAt: now - 3 * DAY - 4 * HOUR },
        { name: "ECG_Report.pdf", size: 768000, dataUrl: "#", uploadedAt: now - 3 * DAY - 4 * HOUR },
        { name: "Lipid_Profile.pdf", size: 256000, dataUrl: "#", uploadedAt: now - 3 * DAY - 4 * HOUR },
      ],
      status: "Pending",
      riskScore: 84,
      history: [{ at: now - 3 * DAY - 4 * HOUR, text: "Application submitted" }],
    },

    // 5. 5 days ago — Approved, low risk
    {
      id: "APP-EK56T",
      createdAt: now - 5 * DAY,
      updatedAt: now - 4 * DAY,
      customer: {
        name: "Kavita Joshi",
        age: 31,
        email: "kavita.j@example.com",
        phone: "+91 98199 77665",
        occupation: "Product Designer",
      },
      medical: { height: "162", weight: "55", smoker: false, preExisting: "None" },
      plan: { name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹5,880/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 180224, dataUrl: "#", uploadedAt: now - 5 * DAY },
        { name: "PAN.pdf", size: 94208, dataUrl: "#", uploadedAt: now - 5 * DAY },
        { name: "Salary_Slip.pdf", size: 128000, dataUrl: "#", uploadedAt: now - 5 * DAY },
      ],
      status: "Approved",
      riskScore: 14,
      underwriterComment: "Standard acceptance. Welcome aboard!",
      decidedBy: "Underwriter",
      decidedAt: now - 4 * DAY,
      history: [
        { at: now - 5 * DAY, text: "Application submitted" },
        { at: now - 4 * DAY, text: "Underwriter → Approved: Standard acceptance. Welcome aboard!" },
      ],
    },

    // 6. 2 days ago — Rejected, high risk
    {
      id: "APP-FH92W",
      createdAt: now - 2 * DAY - 6 * HOUR,
      updatedAt: now - 1 * DAY - 2 * HOUR,
      customer: {
        name: "Ramesh Gupta",
        age: 62,
        email: "ramesh.g@example.com",
        phone: "+91 99112 23344",
        occupation: "Retired",
      },
      medical: { height: "170", weight: "95", smoker: true, preExisting: "Coronary artery disease, stroke history" },
      plan: { name: "Critical Illness Cover", cover: "₹50 Lakh", premium: "₹38,000/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 188416, dataUrl: "#", uploadedAt: now - 2 * DAY - 6 * HOUR },
        { name: "Angiography_Report.pdf", size: 921600, dataUrl: "#", uploadedAt: now - 2 * DAY - 6 * HOUR },
      ],
      status: "Rejected",
      riskScore: 91,
      underwriterComment: "Declined due to significant pre-existing cardiovascular history.",
      decidedBy: "Underwriter",
      decidedAt: now - 1 * DAY - 2 * HOUR,
      history: [
        { at: now - 2 * DAY - 6 * HOUR, text: "Application submitted" },
        { at: now - 1 * DAY - 2 * HOUR, text: "Underwriter → Rejected: Declined due to significant pre-existing cardiovascular history." },
      ],
    },

    // 7. TODAY — Pending, medium risk, accident plan
    {
      id: "APP-GP27M",
      createdAt: now - 45 * 60 * 1000,
      updatedAt: now - 45 * 60 * 1000,
      customer: {
        name: "Vikram Singh",
        age: 36,
        email: "vikram.s@example.com",
        phone: "+91 98700 66554",
        occupation: "Logistics Manager",
      },
      medical: { height: "178", weight: "82", smoker: false, preExisting: "None" },
      plan: { name: "Personal Accident", cover: "₹50 Lakh", premium: "₹1,800/yr" },
      documents: [
        { name: "Aadhaar.pdf", size: 172032, dataUrl: "#", uploadedAt: now - 45 * 60 * 1000 },
        { name: "Driving_License.pdf", size: 145408, dataUrl: "#", uploadedAt: now - 45 * 60 * 1000 },
      ],
      status: "Pending",
      riskScore: 32,
      history: [{ at: now - 45 * 60 * 1000, text: "Application submitted" }],
    },
  ];

  return apps;
}

function buildClaims(): Claim[] {
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  return [
    {
      id: "CLM-8F21Q",
      createdAt: now - 2 * DAY,
      updatedAt: now - 2 * DAY,
      policyId: "POL-776521",
      policyName: "Health Shield Plus",
      type: "Health / Hospitalization",
      claimant: { name: "Rajesh Kumar", email: "rajesh.k@example.com", phone: "+91 98765 43210", relationship: "Self" },
      incident: {
        date: new Date(now - 5 * DAY).toISOString().slice(0, 10),
        place: "Mumbai",
        hospital: "Kokilaben Dhirubhai Ambani Hospital",
        diagnosis: "Acute appendicitis — laparoscopic appendectomy",
        treatmentFrom: new Date(now - 5 * DAY).toISOString().slice(0, 10),
        treatmentTo: new Date(now - 3 * DAY).toISOString().slice(0, 10),
        description: "Admitted with severe abdominal pain. Surgery performed on day of admission. Discharged after 2 days.",
      },
      amountClaimed: 384000,
      documents: [
        { name: "Discharge_Summary.pdf", size: 420000, dataUrl: "#", uploadedAt: now - 2 * DAY, verified: true },
        { name: "Final_Bill.pdf", size: 280000, dataUrl: "#", uploadedAt: now - 2 * DAY, verified: true },
        { name: "Lab_Reports.pdf", size: 620000, dataUrl: "#", uploadedAt: now - 2 * DAY, verified: true },
        { name: "Payment_Receipts.pdf", size: 190000, dataUrl: "#", uploadedAt: now - 2 * DAY, verified: true },
      ],
      status: "Under Review",
      history: [
        { at: now - 2 * DAY, text: "Claim submitted to insurance company" },
        { at: now - 1 * DAY, text: "Documents verified — moved to review" },
      ],
    },
    {
      id: "CLM-3M89L",
      createdAt: now - 10 * DAY,
      updatedAt: now - 8 * DAY,
      policyId: "POL-889234",
      policyName: "Term Life Insurance",
      type: "Critical Illness",
      claimant: { name: "Anita Desai", email: "anita.d@example.com", phone: "+91 99887 66554", relationship: "Spouse" },
      incident: {
        date: new Date(now - 20 * DAY).toISOString().slice(0, 10),
        place: "Pune",
        hospital: "Ruby Hall Clinic",
        diagnosis: "Breast cancer (Stage II) — confirmed biopsy",
        description: "Biopsy confirmed malignancy. Treatment plan includes surgery + chemotherapy.",
      },
      amountClaimed: 1500000,
      amountApproved: 1500000,
      documents: [
        { name: "Biopsy_Report.pdf", size: 512000, dataUrl: "#", uploadedAt: now - 10 * DAY, verified: true },
        { name: "Oncologist_Letter.pdf", size: 180000, dataUrl: "#", uploadedAt: now - 10 * DAY, verified: true },
        { name: "Hospital_Records.pdf", size: 740000, dataUrl: "#", uploadedAt: now - 10 * DAY, verified: true },
      ],
      status: "Approved",
      reviewerComment: "Standard CI lump-sum settlement. Full sum insured approved.",
      decidedBy: "Claims Officer",
      decidedAt: now - 8 * DAY,
      history: [
        { at: now - 10 * DAY, text: "Claim submitted to insurance company" },
        { at: now - 9 * DAY, text: "Documents verified" },
        { at: now - 8 * DAY, text: "Claims Officer → Approved: Standard CI lump-sum settlement." },
      ],
    },
    {
      id: "CLM-2W14K",
      createdAt: now - 1 * DAY,
      updatedAt: now - 1 * DAY,
      policyId: "POL-889234",
      policyName: "Term Life Insurance",
      type: "Accident",
      claimant: { name: "Priya Mehta", email: "priya.mehta@example.com", phone: "+91 98200 11223", relationship: "Nominee" },
      incident: {
        date: new Date(now - 3 * DAY).toISOString().slice(0, 10),
        place: "Bangalore",
        hospital: "Manipal Hospital",
        diagnosis: "Multiple fractures — road accident",
        description: "Two-wheeler collision with truck. Broken right leg and left arm. Currently in ICU.",
      },
      amountClaimed: 650000,
      documents: [
        { name: "FIR.pdf", size: 320000, dataUrl: "#", uploadedAt: now - 1 * DAY, verified: true },
        { name: "Medical_Report.pdf", size: 480000, dataUrl: "#", uploadedAt: now - 1 * DAY, verified: true },
      ],
      status: "Need Info",
      reviewerComment: "Please upload the disability assessment certificate and final discharge summary.",
      decidedBy: "Claims Officer",
      decidedAt: now - 12 * 60 * 60 * 1000,
      history: [
        { at: now - 1 * DAY, text: "Claim submitted to insurance company" },
        { at: now - 12 * 60 * 60 * 1000, text: "Claims Officer → Need Info: Please upload the disability assessment certificate and final discharge summary." },
      ],
    },
  ];
}

export function seedIfEmpty() {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(SEED_FLAG)) return;

    // Applications are seeded server-side in app/lib/db.ts — skip client seed.

    // Claims (still client-side)
    const existingClaims = localStorage.getItem(CLAIMS_KEY);
    const claims = existingClaims ? JSON.parse(existingClaims) : [];
    if (Array.isArray(claims) && claims.length === 0) {
      localStorage.setItem(CLAIMS_KEY, JSON.stringify(buildClaims()));
      window.dispatchEvent(new CustomEvent("glimmora:claims-changed"));
    }

    localStorage.setItem(SEED_FLAG, "1");
  } catch {
    // ignore
  }
}

export function resetAndReseed() {
  if (typeof window === "undefined") return;
  localStorage.setItem(SEED_KEY, JSON.stringify(build()));
  localStorage.setItem(SEED_FLAG, "1");
  window.dispatchEvent(new CustomEvent("glimmora:apps-changed"));
}
