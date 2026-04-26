# LifeGlimmora — Complete QA Test Documentation

**Document version:** 2.0
**Date:** April 2026
**Audience:** QA testers (no prior knowledge of the system or insurance domain assumed)

> 📖 **How to read this doc:** If you have never seen this system before, start with Section 1 (System Overview) and Section 2 (Glossary). Section 12 (Tester Quick Start) is the fastest path to start clicking around. Sections 8-9 (Test Scenarios + Bug Format) are what you'll use day-to-day.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Glossary — Insurance terms you need to know](#2-glossary)
3. [URLs and Access](#3-urls-and-access)
4. [Tech Stack](#4-tech-stack)
5. [Frontend Details](#5-frontend-details)
6. [Backend Details](#6-backend-details)
7. [API Details](#7-api-details)
8. [Core Features](#8-core-features)
9. [End-to-End Business Flows](#9-end-to-end-business-flows)
10. [Testing Scope](#10-testing-scope)
11. [Test Scenarios & Test Cases](#11-test-scenarios--test-cases)
12. [Bug Reporting Format](#12-bug-reporting-format)
13. [Known Limitations](#13-known-limitations)
14. [Tester Quick Start](#14-tester-quick-start)

---

## 1. System Overview

### What is LifeGlimmora?

LifeGlimmora is a **digital platform that handles the entire lifecycle of a life and health insurance policy** — from the moment a customer starts shopping for insurance, through the multiple expert reviews required to approve their application, all the way to when they file a claim years later for a hospital bill or critical illness.

### Why it exists

Traditional insurance companies move applications between teams using paper forms, scanned PDFs over email, and Excel sheets. This is slow (weeks to issue a policy), error-prone (lost documents, missed deadlines), and impossible to audit (who decided what, when, and why?).

LifeGlimmora gives every person involved in the workflow — the customer, agents, ops staff, medical reviewers, underwriters, managers, admins, regulators — a **dedicated dashboard** with the data and actions relevant to their role. Cases move automatically between roles as they progress, and every action is logged for audit.

### Real-world analogy

Imagine you walk into a bank to take a home loan:
1. A clerk takes your application form.
2. A back-office team verifies your documents (income proof, ID, address).
3. A credit officer evaluates whether you'll repay.
4. A senior manager approves or rejects the loan.
5. Money is disbursed.

Insurance works the same way, except the "credit officer" is replaced by a **medical reviewer** (who looks at your health) and an **underwriter** (who decides if the company should accept the risk of insuring you).

### What the platform does, end to end

```
[1] Customer signs up → buys an insurance plan
[2] Customer fills application → uploads documents
[3] Operations team validates the application is complete
[4] Medical reviewer assesses health risk
[5] Underwriter decides: approve, reject, or refer to manager
[6] If approved → policy is issued → customer can pay premiums
[7] Years later → customer files a claim (hospital bills, death claim, etc.)
[8] Claim reviewer decides: approve / reject / need more info
[9] Approved claim → money paid to customer
```

---

## 2. Glossary

These terms appear throughout the system. Read this once before testing.

| Term | Meaning |
|---|---|
| **Application** | A customer's request for an insurance policy. Goes through ops → medical → underwriter. Has fields like personal info, medical history, plan chosen, documents. |
| **Policy** | An approved application. The active insurance contract between customer and insurer. |
| **Claim** | A customer's request for money under their policy (e.g., hospital bill reimbursement, death benefit). |
| **Premium** | The recurring amount the customer pays (monthly/annually) to keep the policy active. |
| **Cover / Sum Insured** | The maximum amount the insurance will pay out (e.g., ₹10 Lakh, ₹2.5 Crore). |
| **Underwriting** | The process of evaluating risk and deciding whether to issue a policy. |
| **Underwriter (UW)** | The expert who makes the approve/reject decision. |
| **Risk Score** | A number computed from age, BMI, smoking status, pre-existing conditions. Higher = riskier. |
| **Completeness %** | How filled-out the application is (required fields + documents present). |
| **Stage** | The current step in the workflow: `submitted`, `ops_review`, `medical_pending`, `medical_review`, `uw_review`, `approved`, `rejected`, `referred`. |
| **Status** | The customer-facing label: `Pending`, `Approved`, `Rejected`, `Need Info`. |
| **Refer / Referral** | When the underwriter is unsure, they "refer" the case to a manager for final decision. |
| **OTP** | One-Time Password — a 6-digit code sent to your email to verify identity. |
| **Bcrypt** | A password-hashing algorithm. Passwords are never stored as plain text. |
| **JWT** | JSON Web Token — the encrypted ticket the backend issues after login; the frontend includes it in every subsequent API call. |
| **RBAC** | Role-Based Access Control — different users get different permissions based on their role. |
| **Audit Log** | A permanent record of every change made in the system (who, what, when, from where). |
| **Pre-existing condition** | A health condition the customer already has (diabetes, hypertension, etc.) — affects risk score. |
| **Nominee** | The person who receives the money if the policyholder dies. |
| **IRDAI** | Insurance Regulatory and Development Authority of India (the regulator). |

---

## 3. URLs and Access

### Live environment

| Resource | URL | Notes |
|---|---|---|
| **Live application** | https://glimmora-life-inky.vercel.app | The website testers will use |
| **Backend API** | https://glimmora-api-y41k.onrender.com/api | For direct API testing |
| **Swagger UI** | https://glimmora-api-y41k.onrender.com/docs | Interactive API documentation |
| **Health check** | https://glimmora-api-y41k.onrender.com/api/health | Quick "is backend alive?" probe |

### ⚠️ Cold-start behavior

The backend runs on Render's free tier, which **goes to sleep after 15 minutes of inactivity**. The first request after a sleep will take **~50 seconds** to wake up. Subsequent requests are instant.

**What this looks like to the tester:**
- Open the site after a long break → spinner runs for ~50 sec → page loads normally
- All requests after that are fast

**Action for testers:** If the very first action seems "stuck", give it 60 seconds before reporting a bug. After the wake-up, normal performance.

### Test login credentials

The database is seeded with 8 demo users — one per role. Use these to test as different role types.

| Role | Email | Password |
|---|---|---|
| Customer | `customer@glimmora.ai` | `Customer@123` |
| Agent / Broker | `agent@glimmora.ai` | `Agent@123` |
| Operations | `ops@glimmora.ai` | `Ops@123` |
| Medical Reviewer | `medical@glimmora.ai` | `Medical@123` |
| Underwriter | `underwriter@glimmora.ai` | `Underwriter@123` |
| Manager | `manager@glimmora.ai` | `Manager@123` |
| Admin | `admin@glimmora.ai` | `Admin@123` |
| Regulator | `regulator@glimmora.ai` | `Regulator@123` |

**Important:** Email is case-insensitive. Password is **case-sensitive** and must match exactly.

---

## 4. Tech Stack

| Layer | Technology | Why it matters to QA |
|---|---|---|
| Frontend framework | Next.js 16 + React 19 | Modern; some pages render server-side, some client-side |
| Styling | Tailwind CSS 4 | Utility classes; design is consistent |
| Backend framework | NestJS 10 (TypeScript) | Enterprise Node.js framework; Java Spring-like structure |
| ORM | Prisma 5 | Type-safe database layer |
| Database | PostgreSQL on Neon | Serverless cloud Postgres |
| Authentication | JWT + bcrypt + OTP | Standard token-based auth |
| Email | Nodemailer + Ethereal (test) | OTPs go to a test inbox in dev — preview link in response |
| AI | Anthropic Claude API | Optional; medical summaries + chat |
| Frontend hosting | Vercel | Auto-deploys on push to `main` |
| Backend hosting | Render | Auto-deploys on push to `main` |

---

## 5. Frontend Details

### 5.1 Page-by-page reference

#### 🔓 Public pages (no login needed)

| Page | URL | What it shows |
|---|---|---|
| **Login** | `/` | Form for email + password. Also has "Sign Up", "Forgot Password", and (disabled) Google/Microsoft/Phone buttons. |
| **Sign Up** | `/` (toggle) | Multi-step form: choose role → enter name + email + password → fill role-specific fields (DOB, PAN, license, etc.) → click "Create Account" → OTP screen → verify code → account created |
| **Forgot Password** | `/` (toggle) | Enter email → OTP sent → enter code → set new password |

#### 👤 Customer pages

| Page | URL | What it shows / does |
|---|---|---|
| **Dashboard** | `/customer` | Overview tiles: number of active applications, policies, recent activity, quick actions ("Buy Insurance", "File Claim") |
| **Buy Insurance** | `/customer/buy` | Browse 3+ insurance plans with cover, premium, term. Click "Apply" on one. |
| **New Application** | `/customer/apply` | Multi-step form (6 steps): Personal → Medical → Professional → Nominee → Plan → Documents. Submit creates an application. |
| **My Applications** | `/customer/applications` | List of all applications submitted by this customer with status pills. |
| **Application Detail** | `/customer/applications/[id]` | Full case detail: status, stage, history timeline, documents, missing-doc requests (if any), risk score |
| **My Policies** | `/customer/policies` | List of approved/active policies. Click to see policy doc, premium history. |
| **File a Claim** | `/customer/claims/new` | Multi-step claim form: Policy → Type → Claimant info → Incident → Bills → Bank details → Documents → Declaration |
| **My Claims** | `/customer/claims` | List of submitted claims with status |
| **Claim Detail** | `/customer/claims/[id]` | Claim status, documents, history, settlement amount (if approved) |
| **Documents** | `/customer/documents` | Upload personal documents to a vault for re-use across applications |
| **Profile** | `/customer/profile` | Edit personal info (name, DOB, address, PAN) |
| **Payments** | `/customer/payments` | Premium payment history (display-only — no real gateway) |

#### 🤝 Agent / Broker pages

| Page | URL | What it shows / does |
|---|---|---|
| **Dashboard** | `/agent` | Agent overview: pipeline, pending proposals, conversion rate |
| **Proposals** | `/agent/proposals` | Manage prospect proposals (create, edit, convert to application) |
| **Clients** | `/agent/clients` | Customer book — list of clients this agent serves |
| **Partner Exchange** | `/agent/exchange` | API integration status with the insurer's core system (latency, last sync) |

#### ⚙️ Operations pages

| Page | URL | What it shows / does |
|---|---|---|
| **Queue** | `/ops` | Applications waiting for ops validation. Click to pick up. |
| **SLA Tracker** | `/ops/sla` | Per-stage SLA targets and breaches |

#### 🩺 Medical Reviewer pages

| Page | URL | What it shows / does |
|---|---|---|
| **Cases Queue** | `/medical/cases` | Cases awaiting medical review |
| **Case Detail** | `/medical/cases/[id]` | Customer's medical history, AI-generated medical summary (button to regenerate), notes, doc requests, route to underwriter |

#### 🧾 Underwriter pages

| Page | URL | What it shows / does |
|---|---|---|
| **Cases Queue** | `/underwriter/cases` | Cases awaiting underwriting decision |
| **Case Detail** | `/underwriter/cases/[id]` | Risk score, medical summary, AI underwriter copilot, decision buttons (Approve / Reject / Refer to Manager) |

#### 👥 Manager pages

| Page | URL | What it shows / does |
|---|---|---|
| **Workload** | `/manager/workload` | Per-reviewer caseload, decision velocity |
| **Queue** | `/manager/queue` | Org-wide view of all in-flight cases |
| **Exceptions** | `/manager/exceptions` | Cases referred by underwriters — manager decides |

#### 🏛️ Admin pages

| Page | URL | What it shows / does |
|---|---|---|
| **Users** | `/admin/users` | List, create, edit, suspend, delete users; reset password |
| **Access (RBAC)** | `/admin/access` | Role → permission matrix; toggle which roles can access which endpoints |
| **Audit** | `/admin/audit` | Search audit log by actor, action, target, date range |

#### 📋 Regulator pages

| Page | URL | What it shows / does |
|---|---|---|
| **Access** | `/regulator/access` | Read-only view of decisions and audit trail for compliance reporting |

### 5.2 Common UI elements

These appear across many pages — once you learn them, you'll recognise them everywhere.

| Element | What it does |
|---|---|
| **Header (top bar)** | Logo on left; search box, theme toggle (light/dark), notifications bell, user avatar with dropdown (logout) on right |
| **Sidebar (left, on dashboards)** | Role-specific navigation links |
| **PageHeader** | Page title + subtitle + optional action button (e.g., "+ New Application") |
| **StatusPill** | Coloured rounded badge showing application/claim status. Colours: green=Approved, red=Rejected, amber=Under Review, violet=Need Info, cyan=Submitted |
| **ApplicationTimeline** | Horizontal stepper showing progress through workflow stages |
| **AIChat** | Floating chat bubble (bottom-right of dashboard pages) — click to open assistant |
| **Tables** | List views (applications, claims, users) with sortable columns |
| **Modals** | Confirmations, forms, decision panels |

### 5.3 User journey flow (Customer example, step by step)

```
[Browser] Open https://glimmora-life-inky.vercel.app
   ↓
[Login Page] Enter customer@glimmora.ai / Customer@123 → click "Login"
   ↓
[Customer Dashboard] See overview cards
   ↓ click "Buy Insurance"
[Plans Page] See 3 plans → click "Apply" on Health Shield Plus
   ↓
[Application Form Step 1: Personal] Name (prefilled), DOB, gender, mobile, email, PAN
   ↓ Next
[Step 2: Medical] Height, weight, smoker yes/no, alcohol, pre-existing conditions
   ↓ Next
[Step 3: Professional] Occupation, company, annual income
   ↓ Next
[Step 4: Nominee] Nominee name, relationship, DOB, contact
   ↓ Next
[Step 5: Plan] Confirm chosen plan, sum insured, term
   ↓ Next
[Step 6: Documents] Upload ID proof, address proof, medical reports → checkbox declaration → "Submit"
   ↓
[Confirmation] Application ID generated (e.g., APP-2026-0042) → redirected to "My Applications"
   ↓
[My Applications] New application visible with status "Pending"
   ↓ (later, after ops/medical/underwriter review)
[Notification] Status changes to "Approved"
   ↓
[My Policies] Policy now visible
```

---

## 6. Backend Details

### 6.1 Architecture

The backend is a single Node.js service (NestJS) that exposes ~113 REST API endpoints. It connects to a PostgreSQL database (hosted on Neon) and optionally to the Anthropic Claude API for AI features.

```
┌─────────────────────────────────────────────────────┐
│  NestJS Application                                 │
│  ┌────────────────────────────────────────────┐     │
│  │ Controllers (HTTP layer — receive requests)│     │
│  │   ↓                                        │     │
│  │ Services (business logic)                  │     │
│  │   ↓                                        │     │
│  │ Prisma (ORM, type-safe queries)            │     │
│  └────────────────────────────────────────────┘     │
│                       ↓                             │
│              PostgreSQL (Neon)                      │
│                                                     │
│  Cross-cutting concerns:                            │
│  • Helmet (security headers)                        │
│  • Throttler (rate limit: 600/min default,         │
│              5/min on login/OTP)                    │
│  • CORS (allow only Vercel + localhost)             │
│  • JwtAuthGuard (validate Bearer tokens)            │
│  • RolesGuard (check role permissions)              │
│  • AuditInterceptor (log every mutation)            │
└─────────────────────────────────────────────────────┘
```

### 6.2 Modules

A NestJS "module" is a logical grouping of related controllers + services.

| Module | Files | What it owns |
|---|---|---|
| **Auth** | `auth.controller.ts`, `auth.service.ts`, `otp.service.ts`, `mailer.service.ts` | Signup, login, OTP issuance/verification, password reset, JWT issuance, refresh token rotation, logout, current-user (`/me`) |
| **Applications** | `applications.controller.ts`, `applications.service.ts`, `transition.service.ts` | Create/list/get applications. Single PATCH endpoint dispatches to actions: `decide`, `addDocuments`, `advanceStage`, `requestDocument`, `resolveDocument`, `addNote` |
| **Agent** | `agent.controller.ts`, `agent.service.ts` | Agent proposals, customer book, document uploads on behalf of customer |
| **Ops** | `ops.controller.ts`, `ops.service.ts` | Intake queue, validation, route to medical, send back, missing-doc requests, SLA |
| **Medical** | `medical.controller.ts`, `medical.service.ts` | Case queue, AI medical summary generation, doc requests, route to underwriter |
| **Underwriter** | `underwriter.controller.ts`, `underwriter.service.ts` | Case queue, risk score, decision endpoints (approve/reject/refer), decision history |
| **Manager** | `manager.controller.ts`, `manager.service.ts` | Workload, org queue, SLA bottlenecks, reassign, decide referred cases |
| **Admin** | `admin.controller.ts`, `admin.service.ts` | User CRUD, RBAC permission management, audit log search |
| **Plans** | `plans.controller.ts`, `plans.service.ts` | Insurance plan catalog (public list/get; admin create/update/delete) |
| **Claims** | `claims.controller.ts`, `claims.service.ts` | File claim, list, decide, doc requests, notes |
| **AI** | `ai.controller.ts`, `ai.service.ts` | Streaming AI chat (customer + underwriter copilot) |
| **Health** | `health.controller.ts` | Liveness probe + DB latency check |
| **Integrations** | `integrations.module.ts` | External integrations (extensible) |

### 6.3 Database tables (key ones)

| Table | What it stores |
|---|---|
| `User` | All accounts (customer, agent, ops, etc.). Fields: id, email, passwordHash, fullName, role, profile (JSON), emailVerified, status |
| `Application` | Insurance applications. Fields: id, customerId, customerData, medicalData, planSnapshot, status, stage, riskScore, completeness, decidedBy, history |
| `ApplicationDocument` | Uploaded files per application |
| `MissingDocRequest` | Requests for additional documents from any reviewer to customer |
| `StageHistory` | Append-only log of stage transitions per application |
| `UnderwritingDecision` | Append-only log of every decision (approve/reject/refer) with overrides linked |
| `Claim` | Claim records |
| `ClaimDocument` | Files attached to claims |
| `Plan` | Insurance plan catalog |
| `Note` | Notes added by reviewers to applications/claims |
| `AuditLog` | Every mutation: actor, action, target, payload, IP, timestamp |
| `RolePermission` | Maps role → endpoint permissions (RBAC) |
| `RefreshToken` | Issued refresh tokens (bcrypt-hashed); supports rotation + revocation |
| `OtpCode` | Issued OTPs (bcrypt-hashed); 10-min expiry |

### 6.4 Authentication system in detail

**Signup flow:**
1. Frontend POSTs to `/api/auth/forgot-password` with `{email}` → backend generates 6-digit OTP, bcrypt-hashes it, stores in `OtpCode` table with 10-min expiry, emails the code via Ethereal (test SMTP)
2. Frontend shows OTP screen with the Ethereal preview link
3. User clicks link → reads code from Ethereal inbox → enters in form
4. Frontend POSTs to `/api/auth/verify-otp` → backend bcrypt-compares, marks OTP as verified
5. Frontend immediately POSTs to `/api/auth/signup` with `{email, password, fullName, role, profile}` → backend creates `User` row with bcrypt-hashed password, marks `emailVerified=true`, issues JWT access token + refresh token cookie

**Login flow:**
1. Frontend POSTs to `/api/auth/login` with `{email, password}`
2. Backend looks up user by email, bcrypt-compares password
3. If match: returns `{accessToken, user}` and sets `glimmora_refresh` httpOnly cookie
4. If no match: returns 401 `{message: "Invalid credentials"}`

**Authenticated requests:**
- Frontend stores `accessToken` in localStorage
- Every API call includes `Authorization: Bearer <token>` header
- Backend's `JwtAuthGuard` validates the token; `RolesGuard` checks role

**Token expiry:**
- Access token: 15 minutes
- Refresh token: 7 days
- When access token expires, frontend POSTs to `/api/auth/refresh` (cookie sent automatically), backend issues new tokens

**Demo mode:**
- Currently `AUTH_DEMO_MODE=true` on backend so the existing frontend works without sending tokens. This means SOME endpoints accept synthetic users. Real production deploys would set this to false.

### 6.5 Workflow engine

A single `TransitionService` defines the legal transitions:

```
submitted → ops_review (Ops picks up)
ops_review → medical_pending (Ops routes to Medical)
ops_review → submitted   (Ops sends back to customer)
medical_pending → medical_review (Medical picks up)
medical_review → uw_review (Medical routes to Underwriter)
medical_review → ops_review (Medical sends back to Ops)
uw_review → approved (Underwriter approves)
uw_review → rejected (Underwriter rejects)
uw_review → referred (Underwriter refers to Manager)
uw_review → medical_review (Underwriter sends back to Medical)
referred → approved (Manager overrides approve)
referred → rejected (Manager overrides reject)
```

Any attempt to make an illegal transition (e.g., customer trying to skip directly to "approved") is rejected with HTTP 422.

### 6.6 Risk scoring

Deterministic algorithm based on:
- **Age:** older = higher risk
- **BMI:** computed from height + weight; outside 18.5-24.9 = higher risk
- **Smoker:** yes adds significant points
- **Pre-existing conditions:** each adds points (diabetes, hypertension, etc.)

Output: integer score 0-100. Higher = riskier.

---

## 7. API Details

### 7.1 Conventions

- **Base URL:** `https://glimmora-api-y41k.onrender.com`
- **All endpoints prefixed:** `/api`
- **Format:** JSON (request and response)
- **Auth:** `Authorization: Bearer <accessToken>` header (except `@Public()` endpoints)
- **Errors:** `{ "statusCode": 400, "message": "...", "error": "..." }`

### 7.2 Standard status codes

| Code | When | Example |
|---|---|---|
| 200 | OK (read or PATCH succeeded) | GET /applications |
| 201 | Created (POST succeeded) | POST /applications |
| 400 | Bad Request — validation failed | Missing required field |
| 401 | Unauthorized — missing/invalid token | Login required |
| 403 | Forbidden — wrong role | Customer trying to access /admin |
| 404 | Not Found | Application ID doesn't exist |
| 409 | Conflict | Email already registered |
| 422 | Unprocessable | Invalid stage transition |
| 429 | Too Many Requests | Rate limit hit |
| 500 | Internal Server Error | Unexpected backend error |
| 503 | Service Unavailable | AI key missing |

### 7.3 Endpoint catalog with sample requests

> 💡 **Tip:** All endpoints are also documented interactively at https://glimmora-api-y41k.onrender.com/docs — you can try them in the browser.

#### Auth (`/api/auth`)

**POST /api/auth/signup** — Create new account
```json
Request:
POST /api/auth/signup
Content-Type: application/json
{
  "email": "newuser@example.com",
  "password": "Strong@Password1",
  "fullName": "John Doe",
  "role": "customer",
  "profile": {
    "dob": "1990-05-15",
    "phone": "+919876543210",
    "pan": "ABCDE1234F"
  }
}

Response 201:
{
  "ok": true,
  "accessToken": "eyJhbGc...",
  "user": {
    "id": "usr_abc123",
    "email": "newuser@example.com",
    "fullName": "John Doe",
    "role": "customer",
    "emailVerified": true
  }
}

Error 409:
{ "statusCode": 409, "message": "Account already exists for this email" }
```

**POST /api/auth/login**
```json
Request:
POST /api/auth/login
{
  "email": "customer@glimmora.ai",
  "password": "Customer@123"
}

Response 200:
{
  "ok": true,
  "accessToken": "eyJhbGc...",
  "user": { "id": "...", "email": "...", "role": "customer", ... }
}

Error 401:
{ "statusCode": 401, "message": "Invalid credentials" }
```

**POST /api/auth/forgot-password** — Issue OTP
```json
Request: { "email": "user@example.com" }
Response 200:
{
  "ok": true,
  "provider": "ethereal",
  "previewUrl": "https://ethereal.email/message/xxxxx",
  "message": "Test email sent — open the preview URL to read the code."
}
```

**POST /api/auth/verify-otp**
```json
Request: { "email": "user@example.com", "code": "123456" }
Response 200: { "ok": true }
Error 400: { "statusCode": 400, "message": "Invalid or expired OTP" }
```

**POST /api/auth/reset-password**
```json
Request: { "email": "user@example.com", "password": "NewPass@123" }
Response 200: { "ok": true, "message": "Password has been reset" }
```

**GET /api/auth/me** (auth required)
```json
Response 200:
{
  "user": {
    "id": "usr_abc",
    "email": "...",
    "fullName": "...",
    "role": "customer"
  }
}
```

**POST /api/auth/logout** — Revokes refresh token, clears cookie

#### Applications (`/api/applications`)

**GET /api/applications** — List all
```json
Response 200:
[
  {
    "id": "APP-2026-0042",
    "customer": { "id": "...", "name": "John Doe" },
    "plan": { "name": "Health Shield Plus", "cover": "₹10 Lakh" },
    "status": "Pending",
    "stage": "medical_review",
    "riskScore": 42,
    "completeness": 95,
    "createdAt": "2026-04-26T10:30:00Z"
  },
  ...
]
```

**POST /api/applications** — Create new
```json
Request:
{
  "customer": {
    "name": "John Doe",
    "age": 32,
    "email": "...",
    "phone": "...",
    "pan": "ABCDE1234F"
  },
  "medical": {
    "smoker": false,
    "preExisting": [],
    "height": 175,
    "weight": 72
  },
  "plan": { "id": "POL-776521", "name": "Health Shield Plus", "cover": "₹10 Lakh" },
  "documents": [
    { "name": "id_proof.pdf", "size": 234567, "dataUrl": "data:application/pdf;base64,..." }
  ]
}

Response 201:
{
  "id": "APP-2026-0042",
  "status": "Pending",
  "stage": "submitted",
  "riskScore": 18,
  "completeness": 85,
  ...
}
```

**GET /api/applications/:id** — Detail

**PATCH /api/applications/:id** — Action dispatcher
```json
// Decide:
{ "action": "decide", "status": "Approved", "comment": "All clear" }

// Add documents:
{ "action": "addDocuments", "documents": [...] }

// Advance stage:
{ "action": "advanceStage", "stage": "medical_pending", "note": "Routed by ops" }

// Request a missing document:
{ "action": "requestDocument", "label": "Recent blood test", "requestedBy": "medical" }

// Resolve a missing-doc request:
{ "action": "resolveDocument", "reqId": "MDR-123" }

// Add a note:
{ "action": "addNote", "text": "BP slightly elevated", "role": "medical" }
```

#### Plans (`/api/plans`)

**GET /api/plans** — Public, no auth
```json
Response 200:
[
  { "id": "POL-889234", "name": "Term Life Insurance", "cover": "₹2.5 Cr", "premium": 12000, "term": 30 },
  { "id": "POL-776521", "name": "Health Shield Plus", "cover": "₹10 Lakh", "premium": 8500, "term": 1 },
  { "id": "POL-998712", "name": "Critical Illness Cover", "cover": "₹25 Lakh", "premium": 15000, "term": 5 }
]
```

#### Claims (`/api/claims`)

**POST /api/claims** — File new claim
```json
Request:
{
  "policyId": "POL-776521",
  "policyName": "Health Shield Plus",
  "type": "Health / Hospitalization",
  "claimant": {
    "name": "John Doe",
    "email": "...",
    "phone": "...",
    "relationship": "Self"
  },
  "incident": {
    "date": "2026-04-10",
    "place": "Delhi",
    "description": "Hospitalised for appendicitis surgery",
    "hospital": "Apollo",
    "diagnosis": "Acute appendicitis"
  },
  "amountClaimed": 145000,
  "billBreakdown": [
    { "description": "Surgery", "amount": 80000 },
    { "description": "Room", "amount": 35000 },
    { "description": "Medication", "amount": 30000 }
  ],
  "bankDetails": {
    "accountHolderName": "John Doe",
    "accountNumber": "1234567890",
    "ifsc": "HDFC0001234",
    "bankName": "HDFC Bank"
  },
  "declarationAccepted": true,
  "documents": [...]
}

Response 201:
{
  "id": "CLM-2026-0017",
  "status": "Submitted",
  ...
}
```

**PATCH /api/claims/:id** — Decide
```json
{ "action": "decide", "status": "Approved", "comment": "Approved", "amountApproved": 140000 }
{ "action": "decide", "status": "Rejected", "comment": "Hospital not in network" }
{ "action": "decide", "status": "Need Info", "comment": "Please upload original bills" }
```

#### Health (`/api/health`)

**GET /api/health** — No auth
```json
Response 200:
{
  "status": "ok",
  "service": "glimmora-server",
  "version": "0.1.0",
  "uptimeSec": 1234,
  "db": "ok",
  "dbLatencyMs": 90,
  "now": "2026-04-26T15:21:05.427Z"
}
```

#### AI (`/api/ai`) — Streaming responses (text/plain)

**POST /api/ai/chat**
```json
Request:
{
  "messages": [
    { "role": "user", "content": "What's the difference between term and whole life insurance?" }
  ],
  "role": "customer"
}

Response: text/plain stream — chunked text from Claude
(Falls back to 503 if ANTHROPIC_API_KEY not set.)
```

> Full API list: see Swagger at https://glimmora-api-y41k.onrender.com/docs

---

## 8. Core Features

### 8.1 ✅ Working features

- **Authentication**
  - Email + password signup with OTP email verification
  - Email + password login
  - Password reset via OTP
  - JWT access tokens (15 min) + refresh tokens (7 days, httpOnly cookie)
  - 8 demo seed users (one per role)
  - Logout (revokes refresh token)

- **Customer flows**
  - Browse and select insurance plans
  - Submit application with multi-step form
  - Upload documents
  - View own applications and their status
  - File a claim against an approved policy
  - View own claims and history
  - Manage personal profile and document vault

- **Workflow**
  - Application moves automatically through ops → medical → underwriter
  - Each role has dedicated queue and case-detail views
  - Pickup, route forward, send back, request documents at any stage
  - Manager can decide referred cases

- **Decisions**
  - Approve / Reject / Refer to Manager
  - Append-only decision history with override tracking
  - Risk score auto-computed on application submission

- **AI**
  - Customer chat assistant (floating bubble)
  - Underwriter copilot (in case detail)
  - AI-generated medical summary (heuristic fallback if no API key)

- **Admin**
  - User CRUD (create, edit, suspend, delete, reset password)
  - RBAC matrix (assign permissions to roles)
  - Audit log search

- **Operations**
  - SLA targets per stage
  - Bottleneck identification

- **Claims**
  - Multi-step claim form (policy, type, claimant, incident, bills, bank, docs)
  - Reviewer can approve with amount, reject, or request info
  - Customer can upload more docs when info is requested

### 8.2 ❌ Disabled / Not built

- **Google sign-in** — button shows "not available" message
- **Microsoft sign-in** — button shows "not available" message
- **Phone OTP / SMS** — button shows "not available" message
- **Real production SMTP** — currently uses Ethereal test inbox
- **Payment gateway** — premium payment screens are display-only
- **Per-page mobile responsive design** — only login is mobile-optimised; dashboards may have layout issues on phones

---

## 9. End-to-End Business Flows

### Flow A: Happy path — application to policy to claim

#### Phase 1: Customer signs up
1. Customer opens https://glimmora-life-inky.vercel.app
2. Clicks **"Sign Up"**
3. Selects role: **Customer**
4. Fills:
   - Full Name: `Rajesh Kumar`
   - Email: `rajesh.kumar.test@example.com`
   - Password: `Test@Pass123` (8+ chars)
   - Date of Birth: `1990-05-15`
   - Phone: `+919876543210`
   - PAN: `ABCDE1234F`
5. Clicks **"Create Account"**
6. **OTP screen appears** with a "📬 Test email preview" link
7. Customer clicks the link → opens Ethereal inbox in new tab → reads the 6-digit code
8. Enters code, clicks **Verify**
9. ✅ Account created → JWT issued → redirected to `/customer` dashboard

#### Phase 2: Customer applies
10. Customer clicks **"Buy Insurance"** tile
11. Browses 3 plans, clicks **"Apply"** on **Health Shield Plus** (₹10 Lakh)
12. **Step 1 (Personal):** Confirm name, DOB, gender (Male), phone, email, PAN
13. **Step 2 (Medical):** Height 175 cm, Weight 72 kg, Smoker = No, Alcohol = Occasional, Pre-existing = None
14. **Step 3 (Professional):** Occupation: Software Engineer, Company: TechCorp, Annual Income: ₹15 Lakh
15. **Step 4 (Nominee):** Name: Sunita Kumar, Relationship: Spouse, DOB: 1992-08-20
16. **Step 5 (Plan):** Confirm Health Shield Plus, Cover ₹10 Lakh, Premium ₹8,500/yr
17. **Step 6 (Documents):** Upload PAN.pdf, Aadhar.pdf, Recent blood test.pdf
18. Tick declaration → Click **Submit**
19. ✅ Application **APP-2026-0042** created, Status = `Pending`, Stage = `submitted`, Risk Score = 22, Completeness = 95%
20. Redirected to `/customer/applications` — new entry visible at top

#### Phase 3: Operations validates
21. (In a new browser/incognito window) Login as `ops@glimmora.ai` / `Ops@123`
22. Lands on Ops dashboard
23. Sees **APP-2026-0042** in **Queue**
24. Clicks application → opens detail view
25. Reviews: completeness 95%, all required fields present
26. Clicks **"Pickup"** — application now assigned to this ops user
27. Clicks **"Route to Medical"** with note "All docs in order"
28. ✅ Stage = `medical_pending`, audit log entry created

#### Phase 4: Medical reviews
29. Login as `medical@glimmora.ai` / `Medical@123`
30. Sees APP-2026-0042 in Medical Cases queue
31. Opens case → sees customer's medical data
32. Clicks **"Generate Summary"** — AI streams a structured summary of medical info
33. Reviews — no red flags (non-smoker, normal BMI, no pre-existing)
34. Clicks **"Route to Underwriter"** → Stage = `uw_review`

#### Phase 5: Underwriter decides
35. Login as `underwriter@glimmora.ai` / `Underwriter@123`
36. Sees APP-2026-0042 in UW queue
37. Opens case → reviews risk score (22, low), medical summary
38. Optionally invokes AI underwriter copilot with prompt "Should I approve?"
39. Clicks **"Approve"**
40. ✅ Stage = `approved`, Status = `Approved`, decision row created

#### Phase 6: Customer sees approval
41. Customer logs back in
42. Goes to **My Applications** → APP-2026-0042 now shows status **Approved**
43. Goes to **My Policies** — new policy entry visible

#### Phase 7: Customer files a claim (months later)
44. Customer has a hospital incident
45. Goes to **Claims → File New Claim**
46. **Step 1 (Policy):** Select Health Shield Plus
47. **Step 2 (Type):** Health / Hospitalization
48. **Step 3 (Claimant):** Self, name, email, phone (verified via OTP demo)
49. **Step 4 (Incident):** Date, hospital (Apollo), diagnosis, treatment dates, description
50. **Step 5 (Bills):** Surgery ₹80,000, Room ₹35,000, Medication ₹30,000 → Total ₹1,45,000
51. **Step 6 (Bank):** Account holder, number, IFSC (HDFC0001234), bank name
52. **Step 7 (Documents):** Upload discharge summary, hospital bills, prescription
53. **Step 8 (Declaration):** Tick → Submit
54. ✅ Claim **CLM-2026-0017** created, Status = `Submitted`

#### Phase 8: Claims reviewer decides
55. Login as a user with claims permission (admin or dedicated reviewer)
56. Opens claim → reviews documents
57. Decides **Approve** with amount **₹1,40,000** (5K disallowance)
58. ✅ Customer sees claim status `Approved` with settlement amount

---

### Flow B: Refer to Manager and override

Steps 1-34 same as Flow A.

35. UW reviews case → sees risk score 65 (borderline)
36. Clicks **"Refer to Manager"** with comment "Borderline risk, need manager review"
37. Stage = `referred`
38. Manager logs in (`manager@glimmora.ai` / `Manager@123`)
39. Goes to **Exceptions** → sees referred case
40. Reviews UW's notes
41. Clicks **"Approve (Override)"** with comment "Acceptable given recent health checkup"
42. ✅ New decision row with `isOverride=true`, references prior UW decision
43. Both decisions visible in `/api/applications/:id/decisions`

---

### Flow C: Send back to ops mid-review

Steps 1-32 same as Flow A.

33. Medical reviewer notices ID document doesn't match name on application
34. Clicks **"Send back to Ops"** with note "ID mismatch, please verify"
35. Stage reverts to `ops_review`
36. Ops user sees case again, requests corrected ID
37. Customer uploads new ID → status returns to `Pending`
38. Flow resumes from Step 27

---

### Flow D: Need Info loop

10-26 same as Flow A.

27. During ops review, ops notices income proof is missing
28. Clicks **"Request Document"** → label: "Income proof (latest 3 payslips)"
29. Application status = `Need Info`
30. Customer logs in → sees red badge on application → opens detail
31. Sees missing-doc request banner
32. Uploads payslips → request marked resolved
33. Status returns to `Pending`
34. Ops reviews fresh docs → routes to medical → flow continues normally

---

## 10. Testing Scope

### 10.1 In scope

#### Functional testing
- All 8 roles can log in and reach their respective dashboards
- Customer can complete an application end-to-end
- Workflow stages progress correctly through all valid transitions
- Decisions persist and appear in history
- Document upload and retrieval works
- Claims filing and decision flow
- Admin user CRUD and RBAC management
- Audit log captures every mutation

#### API testing
- All ~113 `/api/*` endpoints return correct status codes for the happy path
- Validation rejects bad/missing input with HTTP 400
- Auth-required endpoints return 401 without a valid token
- Role guards return 403 when role lacks permission
- List endpoints support filtering/pagination if implemented

#### Data consistency
- After application creation, completeness % matches uploaded docs
- After approval, policy is reflected in customer's view
- Risk score is deterministic for same input
- Audit log entries created on every mutation
- Decision history is append-only

#### Negative tests
- Wrong password → 401, no leak of which field was wrong
- Email already in use → 409
- Invalid stage transition → 422
- Rate-limit exceeded on login → 429
- Missing required field → 400 with descriptive message
- Cold start delay handled gracefully

#### Authentication & security
- Signup creates user with bcrypt-hashed password
- OTP expires after 10 minutes
- OTP can only be used once
- Access token expires after 15 minutes
- Refresh token rotation works
- Logout actually revokes refresh token
- Suspended user cannot log in

#### UI / UX
- Forms validate client-side before submit
- Loading states show during async actions
- Error messages are visible and clear
- Mobile responsiveness on iPhone Safari (login page only — see limitations)
- Light/dark theme toggle works
- All navigation links lead somewhere valid

### 10.2 Out of scope (do NOT test)
- Real Google/Microsoft OAuth (intentionally disabled)
- Phone OTP / SMS delivery (intentionally disabled)
- Real email delivery to gmail/etc. (Ethereal-only in test mode)
- Payment processing (display-only screens)
- Mobile responsiveness of dashboard pages (known incomplete)
- Accessibility / WCAG compliance
- Load and performance testing
- Penetration testing (separate scope)

---

## 11. Test Scenarios & Test Cases

> **For testers:** Each test case has a unique ID. Fill the **Actual Result** column as you run it. Mark **Pass / Fail / Blocked**. Attach screenshots/HAR files for failures.

### Module A: Authentication

#### TC-AUTH-001 — Sign up new customer (happy path)
| Field | Value |
|---|---|
| Priority | High |
| Pre-condition | None |
| Test Data | Email: `qa.test1@example.com`, Password: `Qa@Pass123`, Role: Customer, DOB: 1995-03-12, Phone: +919876543210, PAN: ABCDE1234F |
| **Steps** | 1. Open https://glimmora-life-inky.vercel.app<br>2. Click "Sign Up"<br>3. Choose "Customer" role<br>4. Fill all fields with test data<br>5. Click "Create Account"<br>6. On OTP screen, click "📬 Test email preview" link<br>7. Read 6-digit code from Ethereal inbox<br>8. Enter code, click "Verify" |
| **Expected** | (a) OTP email preview link shows up<br>(b) Verify succeeds<br>(c) Redirected to `/customer`<br>(d) Customer dashboard loads<br>(e) DB has new user with role=customer |
| **Actual** | _________ |
| **Status** | _________ |

#### TC-AUTH-002 — Login with correct demo credentials
| | |
|---|---|
| Priority | High |
| Test Data | `customer@glimmora.ai` / `Customer@123` |
| Steps | 1. Open login page<br>2. Enter email<br>3. Enter password<br>4. Click "Login" |
| Expected | Status 200, redirected to `/customer`, JWT in localStorage |
| Actual | _________ |

#### TC-AUTH-003 — Login with wrong password
| | |
|---|---|
| Priority | High |
| Test Data | `customer@glimmora.ai` / `wrongpassword` |
| Steps | Same as above with wrong password |
| Expected | Inline error: "Invalid email or password"; no redirect; Network shows POST /api/auth/login → 401 |
| Actual | _________ |

#### TC-AUTH-004 — Login with non-existent email
| | |
|---|---|
| Priority | High |
| Test Data | `nobody.does.not.exist@example.com` / `anything` |
| Expected | Same generic error "Invalid email or password" — must NOT distinguish between "email not found" and "wrong password" (security: prevents account enumeration) |
| Actual | _________ |

#### TC-AUTH-005 — Login with empty fields
| | |
|---|---|
| Priority | Medium |
| Steps | Click Login with both fields empty |
| Expected | Inline error "Please enter valid credentials"; no API call made |
| Actual | _________ |

#### TC-AUTH-006 — Signup with already-existing email
| | |
|---|---|
| Priority | Medium |
| Steps | Try signing up with `customer@glimmora.ai` |
| Expected | After OTP verification, signup call returns 409 "Account already exists for this email" |
| Actual | _________ |

#### TC-AUTH-007 — Signup with weak password
| | |
|---|---|
| Priority | Medium |
| Test Data | Password: `1234` |
| Expected | Form blocks submission with "Password must be at least 8 characters" |
| Actual | _________ |

#### TC-AUTH-008 — Signup with mismatched password confirm
| | |
|---|---|
| Priority | Medium |
| Steps | Enter password `Qa@Pass123`, confirm `Different@123` |
| Expected | Form blocks: "Passwords do not match" |
| Actual | _________ |

#### TC-AUTH-009 — OTP expiry (10 min)
| | |
|---|---|
| Priority | Medium |
| Steps | 1. Trigger forgot-password<br>2. Wait 11 minutes<br>3. Try to verify the now-expired code |
| Expected | Error: "Invalid or expired OTP" |
| Actual | _________ |

#### TC-AUTH-010 — Wrong OTP code
| | |
|---|---|
| Priority | High |
| Steps | Trigger OTP, enter `000000` instead of real code |
| Expected | Error: "Invalid or expired OTP"; OTP screen remains; can retry |
| Actual | _________ |

#### TC-AUTH-011 — OTP can only be used once
| | |
|---|---|
| Priority | Medium |
| Steps | 1. Trigger forgot-password OTP<br>2. Verify with correct code → success<br>3. Try to verify same code again |
| Expected | Second attempt fails (OTP already consumed) |
| Actual | _________ |

#### TC-AUTH-012 — Rate limit on login (5/min)
| | |
|---|---|
| Priority | Medium |
| Steps | Submit wrong password 6 times within 60 seconds |
| Expected | 6th attempt returns 429 Too Many Requests; UI shows error |
| Actual | _________ |

#### TC-AUTH-013 — Google OAuth disabled
| | |
|---|---|
| Priority | Low |
| Steps | Click "Google" button on login page |
| Expected | Error toast/message: "Google sign-in is not available yet — please use email"; **no redirect to dashboard** |
| Actual | _________ |

#### TC-AUTH-014 — Microsoft OAuth disabled
| Same pattern, "Microsoft" button | Same expected as above |
|---|---|
| Actual | _________ |

#### TC-AUTH-015 — Phone login disabled
| | |
|---|---|
| Priority | Low |
| Steps | Click "Phone" → enter phone → submit |
| Expected | Error message "Phone login is not available yet — please sign up with email"; no OTP screen |
| Actual | _________ |

#### TC-AUTH-016 — Forgot password full flow
| | |
|---|---|
| Priority | High |
| Steps | 1. Click "Forgot Password"<br>2. Enter `customer@glimmora.ai`<br>3. Click "Send Code"<br>4. Click preview link, read OTP<br>5. Enter OTP, click Verify<br>6. Enter new password (twice), click "Reset Password"<br>7. Try logging in with new password |
| Expected | All steps succeed; login with new password works |
| Actual | _________ |

#### TC-AUTH-017 — Logout
| | |
|---|---|
| Priority | High |
| Steps | After login, click avatar → "Logout" |
| Expected | Redirected to login page; `auth.accessToken` removed from localStorage; refresh cookie cleared; calling `/api/auth/me` returns 401 |
| Actual | _________ |

#### TC-AUTH-018 — Access token expiry & refresh
| | |
|---|---|
| Priority | Medium |
| Steps | 1. Login<br>2. Wait 16 minutes (token expires)<br>3. Trigger any API call (navigate to applications list) |
| Expected | Frontend silently refreshes token via cookie; user stays logged in; one extra `/api/auth/refresh` call visible in Network |
| Actual | _________ |

---

### Module B: Customer Application Submission

#### TC-APP-001 — Submit application end-to-end
| | |
|---|---|
| Priority | High |
| Pre-condition | Logged in as customer |
| Steps | Follow Flow A Phase 2 (steps 10-19) |
| Expected | Application created with ID `APP-2026-XXXX`, status `Pending`, stage `submitted`, redirected to applications list |
| Actual | _________ |

#### TC-APP-002 — Required fields blocked
| | |
|---|---|
| Priority | High |
| Steps | Try submitting with no DOB |
| Expected | Form blocks with inline "Date of Birth is required" |
| Actual | _________ |

#### TC-APP-003 — PAN format validation
| | |
|---|---|
| Priority | Medium |
| Steps | Enter PAN: `12345`  (invalid format) |
| Expected | Inline error: "Invalid PAN format" |
| Actual | _________ |

#### TC-APP-004 — Document upload size limit
| | |
|---|---|
| Priority | Medium |
| Steps | Try uploading a 15 MB PDF |
| Expected | Error: file too large (limit 10 MB per file) |
| Actual | _________ |

#### TC-APP-005 — Risk score is computed correctly
| | |
|---|---|
| Priority | Medium |
| Steps | Submit two applications: one as 25-yr non-smoker, one as 55-yr smoker with hypertension |
| Expected | 55-yr smoker has significantly higher risk score |
| Actual | _________ |

#### TC-APP-006 — Completeness reflects uploaded docs
| | |
|---|---|
| Priority | Medium |
| Steps | Submit with 1 doc → note completeness; add 3 more docs → reload |
| Expected | Completeness % increases |
| Actual | _________ |

#### TC-APP-007 — View own application detail
| | |
|---|---|
| Priority | High |
| Steps | Click application from list |
| Expected | Detail page shows: ID, status, stage, history timeline, all uploaded docs, missing-doc requests (if any), risk score |
| Actual | _________ |

#### TC-APP-008 — Customer cannot see other customers' applications
| | |
|---|---|
| Priority | High (security) |
| Steps | As customer A, GET /api/applications/{customer-B's-app-id} |
| Expected | 403 Forbidden or 404 Not Found |
| Actual | _________ |

---

### Module C: Workflow (Ops → Medical → Underwriter)

#### TC-WF-001 — Ops picks up
| | |
|---|---|
| Priority | High |
| Pre | Application exists in `submitted` state |
| Steps | Login as ops, click application in queue, click "Pickup" |
| Expected | Application now assigned; "assignedTo" reflects ops user; audit log entry created |
| Actual | _________ |

#### TC-WF-002 — Ops routes to medical
| | |
|---|---|
| Priority | High |
| Steps | After pickup, click "Route to Medical" with note "OK" |
| Expected | Stage = `medical_pending`; case appears in medical queue |
| Actual | _________ |

#### TC-WF-003 — Ops requests missing document
| | |
|---|---|
| Priority | High |
| Steps | Click "Request Document" → label: "Income proof", reason: "missing payslips" → submit |
| Expected | Application status = `Need Info`; customer sees red badge + request on detail page |
| Actual | _________ |

#### TC-WF-004 — Customer uploads requested doc
| | |
|---|---|
| Priority | High |
| Steps | Customer opens application detail, sees missing-doc request, uploads file |
| Expected | Request marked resolved; application status returns to `Pending` |
| Actual | _________ |

#### TC-WF-005 — Medical generates AI summary
| | |
|---|---|
| Priority | High |
| Steps | Medical user opens case, clicks "Generate Summary" |
| Expected | AI streams structured summary; saved to DB; visible on reload. (If `ANTHROPIC_API_KEY` not set: heuristic summary returned instead.) |
| Actual | _________ |

#### TC-WF-006 — Medical routes to underwriter
| Steps | Click "Route to Underwriter" with note |
|---|---|
| Expected | Stage = `uw_review` |
| Actual | _________ |

#### TC-WF-007 — Medical sends back to ops
| | |
|---|---|
| Priority | Medium |
| Steps | Click "Send back to Ops" with note "ID mismatch" |
| Expected | Stage reverts to `ops_review` |
| Actual | _________ |

#### TC-WF-008 — Underwriter approves
| | |
|---|---|
| Priority | High |
| Steps | UW opens case, clicks "Approve" with comment |
| Expected | Stage = `approved`, status = `Approved`, decision row created with `outcome=Approved`; customer sees approval; policy created |
| Actual | _________ |

#### TC-WF-009 — Underwriter rejects
| Steps | UW clicks "Reject" with comment "Risk too high" |
|---|---|
| Expected | Stage = `rejected`, status = `Rejected`, decision row created |
| Actual | _________ |

#### TC-WF-010 — Underwriter refers to manager
| | |
|---|---|
| Priority | High |
| Steps | UW clicks "Refer to Manager" |
| Expected | Stage = `referred`; case appears in `/manager/exceptions` |
| Actual | _________ |

#### TC-WF-011 — Manager overrides decision
| | |
|---|---|
| Priority | High |
| Pre | Case in `referred` state |
| Steps | Manager opens, clicks "Approve" |
| Expected | New decision row with `isOverride=true`, `overridesId=<prior decision id>` |
| Actual | _________ |

#### TC-WF-012 — Invalid stage transition
| | |
|---|---|
| Priority | Medium |
| Steps | Via Swagger, try PATCH /api/applications/:id with `{"action":"advanceStage","stage":"approved"}` directly from `submitted` |
| Expected | 422 Unprocessable: "Invalid stage transition" |
| Actual | _________ |

#### TC-WF-013 — Customer cannot decide own application
| | |
|---|---|
| Priority | High (security) |
| Steps | Customer (with their token) tries PATCH on their own application with action=decide |
| Expected | 403 Forbidden — only underwriter/manager can decide |
| Actual | _________ |

---

### Module D: Claims

#### TC-CLM-001 — File a claim
| | |
|---|---|
| Priority | High |
| Pre | Customer with at least one approved policy |
| Steps | Follow Flow A Phase 7 (steps 44-54) |
| Expected | Claim created with ID `CLM-XXXX`, status `Submitted` |
| Actual | _________ |

#### TC-CLM-002 — Claim with amount > sum insured
| | |
|---|---|
| Priority | Medium |
| Steps | Try claiming ₹15 Lakh against a ₹10 Lakh policy |
| Expected | Form warns / backend rejects with 400 |
| Actual | _________ |

#### TC-CLM-003 — IFSC validation
| | |
|---|---|
| Priority | Medium |
| Steps | Enter IFSC: `ABCD123`  (wrong format) |
| Expected | Inline error: "Invalid IFSC" |
| Actual | _________ |

#### TC-CLM-004 — Reviewer approves with amount
| | |
|---|---|
| Priority | High |
| Steps | Reviewer opens claim, enters approved amount ₹1,40,000, clicks Approve |
| Expected | Status = `Approved`; amount visible to customer; history entry added |
| Actual | _________ |

#### TC-CLM-005 — Reviewer rejects
| Steps | Reviewer clicks Reject with reason "Hospital not in network" |
|---|---|
| Expected | Status = `Rejected`; reason visible to customer |
| Actual | _________ |

#### TC-CLM-006 — Reviewer requests info
| | |
|---|---|
| Priority | High |
| Steps | Click "Need Info" with comment "Original bills required" |
| Expected | Status = `Need Info`; customer sees request banner |
| Actual | _________ |

#### TC-CLM-007 — Customer uploads requested docs to claim
| Steps | From claim detail, upload a file |
|---|---|
| Expected | Doc visible in claim's document list |
| Actual | _________ |

---

### Module E: Admin

#### TC-ADM-001 — Create new user
| | |
|---|---|
| Priority | High |
| Pre | Logged in as admin |
| Steps | Admin → Users → "+ New" → fill form (name, email, role=ops, password) → Save |
| Expected | User appears in list; can log in with given credentials |
| Actual | _________ |

#### TC-ADM-002 — Edit user role
| | |
|---|---|
| Priority | Medium |
| Steps | Edit existing user → change role from ops to medical → Save |
| Expected | User's role updated; on next login, lands on /medical |
| Actual | _________ |

#### TC-ADM-003 — Suspend user
| | |
|---|---|
| Priority | High |
| Steps | Click "Suspend" on a user |
| Expected | Status = SUSPENDED; that user can no longer log in (401) |
| Actual | _________ |

#### TC-ADM-004 — Activate suspended user
| Steps | Click "Activate" on suspended user |
|---|---|
| Expected | Status = ACTIVE; can log in again |
| Actual | _________ |

#### TC-ADM-005 — Delete user
| | |
|---|---|
| Priority | Medium |
| Steps | Click "Delete" → confirm |
| Expected | User removed; gone from list; cannot log in |
| Actual | _________ |

#### TC-ADM-006 — Reset user password
| | |
|---|---|
| Priority | Medium |
| Steps | Click "Reset Password" on a user |
| Expected | New temporary password generated and shown to admin once |
| Actual | _________ |

#### TC-ADM-007 — Audit log search
| | |
|---|---|
| Priority | High |
| Steps | Admin → Audit → search by actor email |
| Expected | All actions by that user displayed with timestamps, IP, action type |
| Actual | _________ |

#### TC-ADM-008 — RBAC permission toggle
| | |
|---|---|
| Priority | High |
| Steps | Admin → Access → toggle off "ops can access /api/medical" |
| Expected | Ops user gets 403 when calling /api/medical |
| Actual | _________ |

---

### Module F: API Direct Testing (use Swagger or Postman)

#### TC-API-001 — Health endpoint
| Steps | GET https://glimmora-api-y41k.onrender.com/api/health |
|---|---|
| Expected | 200, JSON with `status:ok`, `db:ok`, `dbLatencyMs:<number>` |
| Actual | _________ |

#### TC-API-002 — Protected endpoint without token
| Steps | GET /api/auth/me with no Authorization header |
|---|---|
| Expected | 401 Unauthorized |
| Actual | _________ |

#### TC-API-003 — Protected endpoint with invalid token
| Steps | GET /api/auth/me with `Authorization: Bearer fake.token.here` |
|---|---|
| Expected | 401 Unauthorized |
| Actual | _________ |

#### TC-API-004 — Protected endpoint with role mismatch
| | |
|---|---|
| Steps | Login as customer, get token, call GET /api/admin/users with that token |
| Expected | 403 Forbidden |
| Actual | _________ |

#### TC-API-005 — Plans list (public)
| Steps | GET /api/plans (no auth) |
|---|---|
| Expected | 200, array of plans |
| Actual | _________ |

#### TC-API-006 — Validation error (missing field)
| Steps | POST /api/auth/login with body `{"email": "test@test.com"}` (no password) |
|---|---|
| Expected | 400, message indicating password required |
| Actual | _________ |

#### TC-API-007 — Rate limit on login
| Steps | POST /api/auth/login 6 times in a row with wrong password |
|---|---|
| Expected | 6th call returns 429 |
| Actual | _________ |

#### TC-API-008 — Swagger UI accessible
| Steps | Open https://glimmora-api-y41k.onrender.com/docs |
|---|---|
| Expected | Swagger UI loads showing all endpoints; can expand any endpoint and see request/response schema |
| Actual | _________ |

---

### Module G: Mobile / Cross-browser

#### TC-MOB-001 — Login page on iPhone Safari
| | |
|---|---|
| Priority | High |
| Steps | Open the site on iPhone Safari |
| Expected | Login form fits viewport without horizontal scroll; tapping email/password inputs does NOT zoom in (16px font); content not hidden behind notch |
| Actual | _________ |

#### TC-MOB-002 — Customer dashboard on iPhone
| | |
|---|---|
| Priority | Medium |
| Note | Per-page mobile audit not done. Layout issues expected. |
| Steps | Login on iPhone, navigate dashboards |
| Expected | Pages may be cramped or scroll horizontally — known limitation |
| Actual | _________ |

#### TC-MOB-003 — Cold start handled
| | |
|---|---|
| Priority | Medium |
| Steps | Wait 16+ minutes since last activity, then load the site |
| Expected | First request takes ~50 sec but eventually succeeds; no infinite spinner |
| Actual | _________ |

#### TC-MOB-004 — Chrome desktop
| Expected | Full layout works |
|---|---|
| Actual | _________ |

#### TC-MOB-005 — Firefox desktop
| Expected | Full layout works |
|---|---|
| Actual | _________ |

---

## 12. Bug Reporting Format

When you find an issue, file a bug using this exact template. **Complete every section.**

```
═══════════════════════════════════════════
BUG REPORT
═══════════════════════════════════════════

Bug ID:           BUG-####
Module:           [Auth / Application / Workflow / Claims / Admin / API / UI / Mobile]
Severity:         [Blocker / Critical / Major / Minor / Cosmetic]
Priority:         [P0 / P1 / P2 / P3]
Reporter:         [Your name]
Date:             [YYYY-MM-DD HH:MM]
Environment:      Production
Browser/Device:   [e.g. Chrome 130 on Windows 11 / iPhone 15 Safari]

Title:
   <One-sentence summary, e.g., "Login accepts wrong password for customer demo user">

Pre-conditions:
   <What state was the system in before the bug? E.g., "Logged out, on login page">

Steps to Reproduce:
   1.
   2.
   3.

Expected Behaviour:
   <What should have happened?>

Actual Behaviour:
   <What actually happened?>

API Endpoint Affected (if applicable):
   Method:   POST
   Path:     /api/auth/login

   Request payload:
   {
     "email": "...",
     "password": "..."
   }

   Response status:  401

   Response body:
   {
     "statusCode": 401,
     "message": "Invalid credentials"
   }

Console errors / network errors:
   <Paste from DevTools Console + Network tabs>

Screenshots / video:
   <Attach. Screen recording is best for UI flow bugs.>

Reproducibility:
   [Always / Intermittent / Once]

Additional notes:
   <Any other context, related observations, suspected cause>

═══════════════════════════════════════════
```

### Severity definitions

| Severity | Definition | Example |
|---|---|---|
| **Blocker** | System unusable; tester cannot proceed at all | Site won't load; all logins fail |
| **Critical** | Major feature broken; blocks core flows; data loss/corruption | Application submission errors out 100% of the time |
| **Major** | Significant feature impacted; workaround may exist | Cannot upload >2MB files; specific role cannot see their dashboard |
| **Minor** | Small functional issue; no major impact | Tooltip text wrong; sort order incorrect |
| **Cosmetic** | Visual / typo / styling | Misaligned button; wrong color shade |

### Priority definitions

| Priority | Meaning |
|---|---|
| **P0** | Fix immediately (blocker for the demo/release) |
| **P1** | Fix before release |
| **P2** | Fix in a follow-up sprint |
| **P3** | Nice-to-have, defer |

---

## 13. Known Limitations

> ❗ **Do not file these as bugs.** They are known and intentionally unfinished or out of scope for this round.

| # | Limitation | Reason |
|---|---|---|
| 1 | **Per-page mobile responsiveness** for dashboards | Only login page + global iOS Safari fixes done. Customer/agent/ops/medical/UW/manager/admin dashboards may be cramped or scroll horizontally on phones. Full audit pending. |
| 2 | **Google sign-in** | Button visible, intentionally disabled. Real OAuth requires backend implementation (~2 hours work). |
| 3 | **Microsoft sign-in** | Same as Google. |
| 4 | **Phone OTP** | Disabled. Email OTP is the only path. SMS provider integration not built. |
| 5 | **OTP delivery** | Uses Ethereal (test SMTP). Real production SMTP (e.g., SendGrid, Gmail) not configured on Render. Testers must click the "📬 Test email preview" link to retrieve the code. |
| 6 | **`AUTH_DEMO_MODE=true`** on backend | Allows some endpoints to accept synthetic users without strict auth — this is a transitional bridge. Don't test as if production security model. |
| 7 | **AI features** | Require `ANTHROPIC_API_KEY` env var on Render. If not set: medical summary falls back to deterministic heuristic; chat returns 503. |
| 8 | **Cold start (~50s)** | Render free-tier sleeps after 15 min idle. First request after sleep is slow. Subsequent are instant. |
| 9 | **Payment integration** | Premium payment screens are display-only; no real payment gateway. |
| 10 | **Email templates** | Basic HTML for OTP only. No welcome emails, no decision-notification emails. |
| 11 | **Document storage** | Documents stored as base64 data URLs in DB (works but not optimised for large files). No S3/object storage integration yet. |
| 12 | **Notifications** | Bell icon visible but no real notification system; just a UI placeholder. |

---

## 14. Tester Quick Start

### 5-minute onboarding

**Step 1 — Open the site**
- https://glimmora-life-inky.vercel.app

**Step 2 — Log in with a demo account**
- Click "Login" if not already on it
- Email: `customer@glimmora.ai`
- Password: `Customer@123`
- Click "Login"
- ✅ You should see the customer dashboard

**Step 3 — Try the happy-path application flow**
- Click "Buy Insurance"
- Click "Apply" on Health Shield Plus
- Click "Next" through the 6-step form (it's pre-filled enough to submit)
- Click "Submit" on last step
- ✅ Application appears in "My Applications"

**Step 4 — Open a different role to see the workflow**
- In a new browser tab (or incognito to keep separate sessions): log in as `ops@glimmora.ai` / `Ops@123`
- See your application in the queue
- Click "Pickup" → "Route to Medical"
- Open another tab: `medical@glimmora.ai` / `Medical@123`
- See it in medical queue → pickup → route to underwriter
- Open another tab: `underwriter@glimmora.ai` / `Underwriter@123`
- See it → click Approve
- Go back to customer tab: status now shows "Approved" 🎉

**Step 5 — Try the Swagger API directly**
- Open https://glimmora-api-y41k.onrender.com/docs
- Expand any endpoint, click "Try it out", fill request, click "Execute"

**Step 6 — Start running test cases**
- Section 11 has 70+ structured test cases
- Run them in order
- Fill in "Actual" column and Pass/Fail for each
- File bugs using Section 12 template for any failures

### Reference card (print-friendly)

```
URL: https://glimmora-life-inky.vercel.app

Demo logins (all passwords case-sensitive):
  customer@glimmora.ai     / Customer@123
  agent@glimmora.ai        / Agent@123
  ops@glimmora.ai          / Ops@123
  medical@glimmora.ai      / Medical@123
  underwriter@glimmora.ai  / Underwriter@123
  manager@glimmora.ai      / Manager@123
  admin@glimmora.ai        / Admin@123
  regulator@glimmora.ai    / Regulator@123

Backend health:
  https://glimmora-api-y41k.onrender.com/api/health

Swagger:
  https://glimmora-api-y41k.onrender.com/docs

Cold start = ~50s on first request after 15 min idle.
OTP = use the "📬 Test email preview" link on the OTP screen.
```

---

*End of QA Test Documentation v2.0*
*Total: 14 sections, ~70 test cases, sample API requests, glossary, end-to-end flows, bug template.*
