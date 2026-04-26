# LifeGlimmora — Complete System Overview

**A unified life and health insurance workflow platform**

*Document version: 1.0 · April 2026*

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Problem We Solve](#2-the-problem-we-solve)
3. [What LifeGlimmora Is](#3-what-lifeglimmora-is)
4. [Who Uses the System — The 8 Roles](#4-who-uses-the-system)
5. [Complete Feature List](#5-complete-feature-list)
6. [End-to-End Business Flow](#6-end-to-end-business-flow)
7. [System Architecture](#7-system-architecture)
8. [How Components Connect](#8-how-components-connect)
9. [Technology Stack](#9-technology-stack)
10. [Security and Authentication](#10-security-and-authentication)
11. [AI Capabilities](#11-ai-capabilities)
12. [Data Model — Key Entities](#12-data-model)
13. [API Layer](#13-api-layer)
14. [Audit, Compliance, and Traceability](#14-audit-compliance-and-traceability)
15. [Deployment Architecture](#15-deployment-architecture)
16. [Live URLs and Access](#16-live-urls-and-access)
17. [Roadmap and Future Work](#17-roadmap-and-future-work)

---

## 1. Executive Summary

**LifeGlimmora is a digital platform that handles the entire lifecycle of a life and health insurance policy** — from the moment a customer starts shopping, through the multiple expert reviews required to issue a policy, all the way to claim settlement years later.

It replaces the slow, paper-based, email-driven workflows used by traditional insurers with a **single source of truth**: every actor in the chain (customer, agent, ops staff, medical reviewer, underwriter, manager, admin, regulator) gets a dedicated dashboard, and cases move automatically between them as they progress. Every action is logged, auditable, and reportable.

### One-line pitch
*"From policy purchase to claim payout, on a single platform — with built-in AI, audit, and compliance."*

### What's included today
- **8 user roles** with role-specific dashboards
- **End-to-end application workflow** (submit → ops → medical → underwriter → approve)
- **Complete claims lifecycle** (file → review → settle)
- **AI-powered medical summaries and underwriter copilot** (Anthropic Claude)
- **Real authentication** with email + password + OTP
- **Append-only audit trail** of every decision
- **REST API** with ~113 endpoints, fully documented (Swagger/OpenAPI)
- **Live deployment** on Vercel (frontend) and Render (backend)

---

## 2. The Problem We Solve

### How insurance works today (the old way)

A typical life insurance application in India today involves:

```
Customer fills paper application
        ↓
Agent collects documents (physical copies)
        ↓
Documents scanned and emailed to back office
        ↓
Ops team checks completeness in Excel sheet
        ↓
Files passed via email to medical team
        ↓
Doctor manually reviews medical history (PDFs)
        ↓
Underwriter receives summary in another email
        ↓
Decision recorded in legacy mainframe
        ↓
Customer notified via SMS or postal mail
        ↓
Policy document mailed/emailed to customer
```

### The pain points

| Problem | Impact |
|---|---|
| **Slow turnaround** | Average policy issuance: 2-4 weeks |
| **Lost documents** | 15-20% of applications need re-submission |
| **No traceability** | Hard to answer: "Why was this case rejected?" or "Who decided?" |
| **Customer in the dark** | No live status; customer keeps calling agent |
| **Manual handoffs** | Files sit in inboxes for days before someone picks them up |
| **No data for decisions** | Risk patterns, decision velocity, bottlenecks invisible |
| **Compliance burden** | Audit trail scattered across email + Excel |
| **Repeated work** | Same customer info re-entered at multiple stages |

---

## 3. What LifeGlimmora Is

### The solution

LifeGlimmora is a **single web application** (with companion API) that replaces all the email/Excel/paper handoffs with a unified workflow engine. Every actor in the insurance value chain logs into the same platform and sees only what's relevant to them.

### Core principles

1. **Single source of truth** — one application record, accessed by all roles, never duplicated.
2. **Workflow as code** — legal stage transitions defined once; system enforces them.
3. **Audit by default** — every mutation logged automatically, no opt-in needed.
4. **AI assistance** — medical summaries, decision rationales, customer chat all built in.
5. **API-first** — every UI feature has a REST endpoint; integration with insurer's core system is straightforward.
6. **Mobile-aware** — built with responsive design (login + global iOS Safari fixes done; per-page audit pending).

### What "end-to-end" means here

```
Pre-purchase            Application                  Decision                  Policy life            Claims
─────────────────       ─────────────────────        ──────────────            ────────────────       ──────────────────────
Browse plans      →     Submit application    →     Ops validates     →      Policy issued    →     File claim
Compare cover           Upload documents             Medical reviews                                  Reviewer decides
Get quote               System scores risk           Underwriter decides                              Settlement
                        Track in real-time           Manager overrides                                Customer paid
                                                     (if needed)
```

---

## 4. Who Uses the System — The 8 Roles

Every actor in insurance has a dedicated dashboard tailored to what they do.

### 4.1 Customer 👤

**Who:** The person buying insurance for themselves or family.

**What they do on the platform:**
- Browse insurance plans (term life, health, critical illness)
- Submit applications via a multi-step form
- Upload documents (ID, address, medical reports)
- Track application status in real-time
- View their active policies
- File claims when needed (hospital bills, death claim, etc.)
- Manage their personal profile and document vault

**Pages:**
Dashboard, Buy Insurance, New Application, My Applications, My Policies, Claims (file + view), Documents, Profile, Payments

### 4.2 Agent / Broker 🤝

**Who:** Insurance intermediary who sells policies on commission.

**What they do:**
- Create proposals for prospective customers
- Manage their client book
- Track conversion rate and pipeline
- Upload documents on behalf of customers
- Monitor partner integration (insurer's core system)

**Pages:**
Dashboard, Proposals, Clients, Partner Exchange

### 4.3 Operations ⚙️

**Who:** Back-office team that does the first level of validation on every application.

**What they do:**
- Pick up new applications from queue
- Verify required documents are present
- Request missing documents from customer
- Route validated applications to medical team
- Send back incomplete applications
- Monitor SLA breaches

**Pages:**
Queue, SLA Tracker, Application detail (pickup, route, send-back, request documents)

### 4.4 Medical Reviewer 🩺

**Who:** Medically-trained reviewer who assesses health risk.

**What they do:**
- Review customer's medical history
- Generate AI-powered medical summaries (heuristic fallback if no AI key)
- Add medical notes
- Request additional medical reports if needed
- Route to underwriter or send back to ops

**Pages:**
Cases Queue, Case Detail (AI summary, notes, doc requests)

### 4.5 Underwriter (UW) 🧾

**Who:** Risk-decision expert who decides whether to issue the policy.

**What they do:**
- Review risk score and medical summary
- Use AI underwriter copilot for analysis
- Decide: Approve / Reject / Refer to Manager
- Add decision comments
- View decision history

**Pages:**
Cases Queue, Case Detail (risk, AI copilot, decision panel)

### 4.6 Manager 👥

**Who:** Senior decision-maker who supervises the team and handles complex cases.

**What they do:**
- Monitor workload across all reviewers
- View org-wide queue and SLA bottlenecks
- Decide on cases referred by underwriters (override authority)
- Reassign cases between reviewers

**Pages:**
Workload, Queue, Exceptions

### 4.7 Admin 🏛️

**Who:** Insurance company administrator.

**What they do:**
- Manage all user accounts (CRUD)
- Suspend / activate users
- Reset passwords
- Configure RBAC permissions (what roles can access what)
- Search audit logs

**Pages:**
Users, Access (RBAC), Audit

### 4.8 Regulator 📋

**Who:** External compliance / audit body (e.g., IRDAI representative).

**What they do:**
- Read-only access to decision history
- Review audit trail for compliance reports
- Verify decision traceability

**Pages:**
Access (read-only audit + decisions)

---

## 5. Complete Feature List

### 5.1 Customer-facing features

| Feature | Description |
|---|---|
| **Plan browsing** | Display insurance plans with cover, premium, term details |
| **Multi-step application** | 6-step wizard collecting personal, medical, professional, nominee, plan, document data |
| **Document vault** | Upload and re-use documents across applications |
| **Real-time status tracking** | See exactly which stage your application is at, with timeline |
| **Missing-document handling** | Get notified when ops/medical needs more docs; upload directly |
| **Policy view** | All active policies with documents, premium history |
| **Claim filing** | Multi-step claim form with claimant, incident, bills, bank details, documents |
| **Claim tracking** | Live status, settlement amount visible after approval |
| **Personal profile** | Edit personal info, manage documents |
| **AI chat assistant** | Floating bubble for asking insurance questions |

### 5.2 Workflow features

| Feature | Description |
|---|---|
| **Pickup queue** | Each role has a list of pending cases |
| **Stage transitions** | Automated movement: submitted → ops → medical → underwriter |
| **Send-back capability** | Any role can return a case to a previous stage with a reason |
| **Document requests** | Reviewers can ask customer for additional docs at any stage |
| **Auto risk scoring** | Risk computed from age, BMI, smoker status, pre-existing conditions |
| **Completeness scoring** | Percentage of required fields and documents present |
| **Stage history** | Append-only log of every transition with timestamp and actor |

### 5.3 Decision features

| Feature | Description |
|---|---|
| **Approve / Reject / Refer** | Underwriter has 3 decision options |
| **Manager override** | Manager can decide referred cases, with override flag |
| **Decision history** | Append-only — every decision logged, including overrides linked to original |
| **Decision rationale** | Optional comment captured with every decision |
| **AI copilot** | Underwriter can chat with AI for analysis support |

### 5.4 Claims features

| Feature | Description |
|---|---|
| **Multi-claim type support** | Health, Critical Illness, Death, Accident, Other |
| **Bill breakdown** | Itemised bill entry (description + amount per row) |
| **Bank details capture** | Bank name, account holder, account number, IFSC |
| **Document attachments** | Per-claim documents (discharge summary, bills, prescriptions) |
| **Reviewer decisions** | Approve (with amount), Reject, Need Info |
| **Reviewer notes** | Internal notes on claim |
| **Customer doc upload** | Customer can upload docs when reviewer requests |

### 5.5 Admin features

| Feature | Description |
|---|---|
| **User CRUD** | Create, edit, suspend, activate, delete users |
| **Password reset** | Generate new temp password for any user |
| **RBAC matrix** | Assign granular endpoint permissions to roles |
| **Audit log search** | Filter by actor, action, target, date range, IP |
| **Audit log export** | (Future) Export to CSV for compliance reporting |

### 5.6 AI features

| Feature | Description |
|---|---|
| **Medical summary generation** | AI reads customer's medical data, produces structured summary |
| **Underwriter copilot** | Chat interface for risk analysis, decision rationale draft |
| **Customer chat assistant** | Floating bubble; answers policy/claim questions |
| **Heuristic fallback** | Works even without AI API key (deterministic summary) |

### 5.7 Authentication features

| Feature | Description |
|---|---|
| **Email + password signup** | With OTP email verification (10-min validity) |
| **Email + password login** | Bcrypt password validation |
| **JWT access tokens** | 15-min validity, included in every API request |
| **Refresh tokens** | 7-day validity, rotated on use, httpOnly cookie |
| **Password reset** | Via OTP-based flow |
| **Logout** | Revokes refresh token in DB |
| **Demo seed users** | 8 pre-created users (one per role) for testing |

### 5.8 System features

| Feature | Description |
|---|---|
| **Health endpoint** | Liveness + database latency probe |
| **Rate limiting** | 600 req/min default, 5/min on login/OTP (brute-force protection) |
| **CORS** | Configurable allow-list of frontend origins |
| **Helmet** | HTTP security headers (XSS, clickjacking, etc.) |
| **Light + dark theme** | User-toggleable, persisted |
| **Mobile viewport** | Login + global iOS Safari support |
| **Swagger UI** | Interactive API documentation at `/docs` |

---

## 6. End-to-End Business Flow

### 6.1 The complete journey, visualised

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CUSTOMER JOURNEY                             │
└─────────────────────────────────────────────────────────────────────┘

  [Browser]                                                 [Backend]
     │                                                         │
     ├── Visit website ────────────────────────────────────────►│
     │                                                         │
     ├── Sign up (email, password, OTP) ───────────────────────►│
     │                                                  Create user
     │                                              Bcrypt password
     │                                                Issue JWT
     │◄──────────────────── Account created, logged in ────────┤
     │                                                         │
     ├── Browse plans ────────────────────────────────────────►│
     │◄──────────────────── Plan list ─────────────────────────┤
     │                                                         │
     ├── Submit application (6-step form) ─────────────────────►│
     │                                          Create Application
     │                                          Compute risk score
     │                                          Compute completeness
     │                                          Stage = submitted
     │                                          Audit log entry
     │◄──────────────────── Application ID ────────────────────┤

┌─────────────────────────────────────────────────────────────────────┐
│                       OPERATIONS PHASE                              │
└─────────────────────────────────────────────────────────────────────┘
     │                                                         │
  [Ops user]                                                   │
     ├── See application in queue ────────────────────────────►│
     │                                                         │
     ├── Pickup ──────────────────────────────────────────────►│
     │                                            assignedTo = ops
     │                                              Audit entry
     │                                                         │
     ├── Route to Medical ────────────────────────────────────►│
     │                                       TransitionService:
     │                                  ops_review → medical_pending
     │                                            StageHistory entry
     │                                                         │
     │  (or: Request missing document)                         │
     │                                       Status = Need Info
     │                                       Customer notified

┌─────────────────────────────────────────────────────────────────────┐
│                        MEDICAL PHASE                                │
└─────────────────────────────────────────────────────────────────────┘
     │                                                         │
  [Medical user]                                               │
     ├── See case in queue ──────────────────────────────────►│
     ├── Pickup ────────────────────────────────────────────►│
     │                                                         │
     ├── Generate AI Summary ───────────────────────────────►│
     │                                          Anthropic API call
     │◄────────── Streaming summary text ────────────────────┤
     │                                          Save to DB
     │                                                         │
     ├── Add notes ─────────────────────────────────────────►│
     ├── Route to Underwriter ──────────────────────────────►│
     │                                  medical_review → uw_review

┌─────────────────────────────────────────────────────────────────────┐
│                      UNDERWRITER PHASE                              │
└─────────────────────────────────────────────────────────────────────┘
     │                                                         │
  [UW user]                                                    │
     ├── Review risk score, medical summary ────────────────►│
     ├── Optionally chat with AI copilot ───────────────────►│
     │◄────────── Streaming AI analysis ────────────────────┤
     │                                                         │
     ├── Decide: Approve ──────────────────────────────────►│
     │                                  uw_review → approved
     │                                  Status = Approved
     │                                  UnderwritingDecision row
     │                                  Policy generated
     │                                                         │
     │  (or: Reject / Refer to Manager)                       │

┌─────────────────────────────────────────────────────────────────────┐
│                      CUSTOMER NOTIFICATION                          │
└─────────────────────────────────────────────────────────────────────┘
     │                                                         │
  [Customer]                                                   │
     ├── Open My Applications ─────────────────────────────►│
     │◄──────── Status: Approved ─────────────────────────────┤
     │                                                         │
     ├── Open My Policies ─────────────────────────────────►│
     │◄──────── New policy visible ───────────────────────────┤

┌─────────────────────────────────────────────────────────────────────┐
│                      CLAIMS PHASE (LATER)                           │
└─────────────────────────────────────────────────────────────────────┘
     │                                                         │
  [Customer]                                                   │
     ├── File New Claim (multi-step) ──────────────────────►│
     │                                          Create Claim row
     │                                          Status = Submitted
     │◄──────── Claim ID ─────────────────────────────────────┤
     │                                                         │
  [Claims reviewer]                                            │
     ├── Open claim, review docs ──────────────────────────►│
     ├── Decide: Approve with amount ──────────────────────►│
     │                                          Status = Approved
     │                                          amountApproved set
     │                                                         │
  [Customer]                                                   │
     │◄──────── Sees settlement amount ───────────────────────┤
     └─────────────────── Money credited to bank ─────────────┘
```

### 6.2 Stage state machine

```
    submitted
        │
        │ ops picks up
        ▼
    ops_review
        │
        ├── ops sends back ──► submitted
        └── ops routes ──► medical_pending
                              │
                              │ medical picks up
                              ▼
                          medical_review
                              │
                              ├── medical sends back ──► ops_review
                              └── medical routes ──► uw_review
                                                       │
                                                       │ UW decides
                          ┌────────────────────────────┼────────────────────────────┐
                          ▼                            ▼                            ▼
                      approved                     rejected                     referred
                                                                                    │
                                                                                    │ manager decides
                                                                          ┌─────────┴─────────┐
                                                                          ▼                   ▼
                                                                      approved             rejected
```

---

## 7. System Architecture

### 7.1 High-level architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│                     USER (Browser / Mobile)                      │
│                                                                  │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTPS
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│                       VERCEL (Frontend)                          │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Next.js 16 application                                    │ │
│  │  • React 19 components                                     │ │
│  │  • Tailwind CSS 4 styling                                  │ │
│  │  • Per-role dashboards                                     │ │
│  │  • Multi-step forms                                        │ │
│  │  • Built-in /api/* rewrites → Render                       │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTPS (proxied via Next.js rewrites)
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│                       RENDER (Backend)                           │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  NestJS 10 application                                     │ │
│  │                                                            │ │
│  │  ┌──────────────────────────────────────────────────────┐ │ │
│  │  │ Cross-cutting middleware                             │ │ │
│  │  │  • Helmet (security headers)                         │ │ │
│  │  │  • CORS                                              │ │ │
│  │  │  • Rate limiter (Throttler)                          │ │ │
│  │  │  • JWT auth guard                                    │ │ │
│  │  │  • Roles guard (RBAC)                                │ │ │
│  │  │  • Audit interceptor                                 │ │ │
│  │  └──────────────────────────────────────────────────────┘ │ │
│  │                                                            │ │
│  │  Modules:                                                  │ │
│  │  • Auth      • Applications  • Agent     • Ops             │ │
│  │  • Medical   • Underwriter   • Manager   • Admin           │ │
│  │  • Plans     • Claims        • AI        • Health          │ │
│  │                                                            │ │
│  │  ┌──────────────────────────────────────────────────────┐ │ │
│  │  │ Prisma ORM (type-safe DB queries)                    │ │ │
│  │  └──────────────────────────────────────────────────────┘ │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
└──────────┬─────────────────────────────────┬─────────────────────┘
           │                                 │
           │                                 │ HTTPS
           ▼                                 ▼
┌──────────────────────────┐    ┌────────────────────────────────┐
│                          │    │                                │
│     NEON (Database)      │    │   ANTHROPIC API (Optional)     │
│                          │    │                                │
│   • PostgreSQL 15        │    │   • Claude Haiku model         │
│   • 14+ tables           │    │   • Streaming chat completions │
│   • Audit log            │    │   • Used for medical summary,  │
│   • Decision history     │    │     UW copilot, customer chat  │
│   • Pgbouncer pooler     │    │                                │
│                          │    │                                │
└──────────────────────────┘    └────────────────────────────────┘
```

### 7.2 Frontend architecture

```
client/
├── app/
│   ├── page.tsx                  ← Login / Signup / OTP / Forgot password
│   ├── layout.tsx                ← Root layout, ThemeProvider, viewport meta
│   ├── globals.css               ← Tailwind + iOS Safari fixes
│   │
│   ├── customer/                 ← Customer dashboard + sub-pages
│   │   ├── page.tsx              (dashboard)
│   │   ├── buy/page.tsx          (browse plans)
│   │   ├── apply/page.tsx        (multi-step application)
│   │   ├── applications/         (list + detail)
│   │   ├── policies/             (active policies)
│   │   ├── claims/               (file + list + detail)
│   │   ├── documents/            (vault)
│   │   ├── profile/              (edit profile)
│   │   └── payments/             (premium history)
│   │
│   ├── agent/                    ← Agent dashboard + pages
│   ├── ops/                      ← Operations dashboard
│   ├── medical/                  ← Medical reviewer dashboard
│   ├── underwriter/              ← Underwriter dashboard
│   ├── manager/                  ← Manager dashboard
│   ├── admin/                    ← Admin dashboard
│   ├── regulator/                ← Regulator (read-only)
│   │
│   ├── components/               ← Shared UI components
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── AIChat.tsx
│   │   ├── ApplicationTimeline.tsx
│   │   ├── ClaimProgressTracker.tsx
│   │   └── ...
│   │
│   └── lib/                      ← Client-side data stores
│       ├── applicationsStore.ts
│       ├── claimsStore.ts
│       └── ...
│
├── next.config.ts                ← Rewrites: /api/* → Render backend
└── package.json
```

### 7.3 Backend architecture

```
server/
├── src/
│   ├── main.ts                   ← Bootstrap, helmet, CORS, Swagger
│   ├── app.module.ts             ← Root module, throttler, global guards
│   │
│   ├── auth/                     ← Auth module
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── otp.service.ts
│   │   └── mailer.service.ts
│   │
│   ├── applications/             ← Application workflow
│   │   ├── applications.controller.ts
│   │   ├── applications.service.ts
│   │   ├── transition.service.ts ← Workflow state machine
│   │   ├── risk-score.ts         ← Risk algorithm
│   │   └── completeness.ts       ← Completeness algorithm
│   │
│   ├── agent/                    ← Agent module
│   ├── ops/                      ← Ops module
│   ├── medical/                  ← Medical module (with AI)
│   ├── underwriter/              ← Underwriter module
│   ├── manager/                  ← Manager module
│   ├── admin/                    ← Admin module
│   ├── plans/                    ← Plans catalog
│   ├── claims/                   ← Claims module
│   ├── ai/                       ← AI streaming module
│   ├── health/                   ← Health check
│   ├── integrations/             ← External integrations (extensible)
│   │
│   └── common/
│       ├── prisma/               ← Database service
│       ├── guards/               ← JwtAuthGuard, RolesGuard
│       ├── interceptors/         ← AuditInterceptor
│       ├── decorators/           ← @Public, @Roles, @CurrentUser
│       ├── filters/              ← Global exception filter
│       └── utils/                ← ID generators, helpers
│
├── prisma/
│   ├── schema.prisma             ← Database schema (14+ tables)
│   └── seed.ts                   ← Seed script (creates demo users)
│
├── scripts/
│   └── smoke-all.mjs             ← End-to-end API smoke test
│
└── package.json
```

---

## 8. How Components Connect

### 8.1 Frontend ↔ Backend communication

```
┌─────────────┐                                 ┌─────────────┐
│             │                                 │             │
│   Browser   │                                 │   Render    │
│             │                                 │  (NestJS)   │
└──────┬──────┘                                 └──────▲──────┘
       │                                               │
       │  GET /customer/applications                   │
       ▼                                               │
┌─────────────────────────────────┐                   │
│                                 │                   │
│   Vercel Edge                   │                   │
│   (Next.js server)              │                   │
│                                 │                   │
│   1. Run Next.js page render    │                   │
│   2. If page calls fetch()      │                   │
│      to /api/applications       │                   │
│      → next.config.ts rewrite   │                   │
│      forwards to Render         │───────────────────┘
│                                 │   POST /api/auth/login
│   3. SSR response sent to       │   Authorization: Bearer <jwt>
│      browser                    │
│                                 │
└─────────────────────────────────┘

Net result:
  - Browser thinks all API calls go to glimmora-life-inky.vercel.app
  - Vercel proxies them to glimmora-api-y41k.onrender.com
  - No CORS issues from browser perspective
  - Backend allows only Vercel + localhost via FRONTEND_ORIGIN env var
```

### 8.2 Authentication flow

```
[Login]                                                [Backend]              [Database]
   │                                                       │                        │
   ├── POST /api/auth/login {email, password} ────────────►│                        │
   │                                                       ├── findUnique(email) ──►│
   │                                                       │◄─── User row ──────────┤
   │                                                       │                        │
   │                                              bcrypt.compare(password, hash)    │
   │                                                       │                        │
   │                                              jwt.sign({sub, email, role}, ...) │
   │                                                       │                        │
   │                                              Generate refresh token            │
   │                                              Store bcrypt-hashed in DB ───────►│
   │                                                                                │
   │  Response 200:                                        │                        │
   │  Set-Cookie: glimmora_refresh=...; HttpOnly           │                        │
   │  Body: { accessToken, user }                          │                        │
   │◄──────────────────────────────────────────────────────┤                        │
   │                                                       │                        │
   │  localStorage.setItem('auth.accessToken', ...)        │                        │
   │                                                       │                        │
   ├── (subsequent calls)                                  │                        │
   │  GET /api/applications                                │                        │
   │  Authorization: Bearer <accessToken>                  │                        │
   │  Cookie: glimmora_refresh=...                         │                        │
   │                                              ────────►│                        │
   │                                              JwtAuthGuard validates            │
   │                                              RolesGuard checks role            │
   │                                              AuditInterceptor logs (mutations) │
   │                                                       │                        │
```

### 8.3 Workflow transition flow

```
[Ops User]                                  [Backend]                    [Database]
   │                                            │                              │
   ├── PATCH /api/applications/:id ─────────────►│                              │
   │   { action: "advanceStage",                │                              │
   │     stage: "medical_pending" }             │                              │
   │                                            │                              │
   │                                  TransitionService.validate()             │
   │                                            │                              │
   │                                  Is "ops_review → medical_pending"        │
   │                                  legal? Yes.                              │
   │                                            │                              │
   │                                  Is the user's role "ops"? Yes.           │
   │                                            │                              │
   │                                  prisma.application.update():             │
   │                                            ├── stage = medical_pending ──►│
   │                                            ├── stageHistory.create() ────►│
   │                                            └── history (JSON) appended ──►│
   │                                            │                              │
   │                                  AuditInterceptor:                        │
   │                                            └── auditLog.create(...) ─────►│
   │                                            │                              │
   │  Response 200                              │                              │
   │  { id, stage: "medical_pending", ... }     │                              │
   │◄───────────────────────────────────────────┤                              │
```

### 8.4 AI streaming flow

```
[UW User]                                   [Backend]                  [Anthropic API]
   │                                            │                            │
   ├── POST /api/ai/underwriter ────────────────►│                            │
   │   { messages: [...] }                      │                            │
   │                                            │                            │
   │                                  ai.service.underwriterStream():        │
   │                                            ├── Build prompt with case   │
   │                                            │   context from DB          │
   │                                            │                            │
   │                                            ├── Stream from Claude ─────►│
   │                                            │                            │
   │                                            │◄─── SSE chunks ────────────┤
   │                                            │                            │
   │  text/plain stream                         │                            │
   │  "Based on the risk score..."              │                            │
   │  "...the recommendation is..."             │                            │
   │  "...approve with conditions."             │                            │
   │◄───────────────────────────────────────────┤                            │
   │                                            │                            │
   │  Render incremental in chat UI             │                            │
```

---

## 9. Technology Stack

### 9.1 Why these choices

| Layer | Technology | Why |
|---|---|---|
| **Frontend framework** | Next.js 16 | Modern React framework with SSR, edge runtime, file-based routing; integrates seamlessly with Vercel |
| **UI library** | React 19 | Industry standard; mature ecosystem |
| **Styling** | Tailwind CSS 4 | Utility-first; consistent design system; fast iteration |
| **Backend framework** | NestJS 10 | Enterprise-grade Node.js; structured (modules + services + controllers); built-in DI, validation, guards, interceptors |
| **ORM** | Prisma 5 | Type-safe queries; auto-generated client; excellent dev experience |
| **Database** | PostgreSQL (Neon) | Industry standard; ACID; Neon adds serverless scaling and pgbouncer pooling |
| **Auth** | JWT + bcrypt | Battle-tested; stateless tokens; refresh-token rotation for security |
| **Email** | Nodemailer + Ethereal | Ethereal provides test inbox in dev; swap to SendGrid/SMTP for prod |
| **AI** | Anthropic Claude | High-quality structured reasoning; streaming responses |
| **API docs** | Swagger / OpenAPI 3.0 | Auto-generated from NestJS decorators; interactive UI |
| **Frontend hosting** | Vercel | Zero-config Next.js deployment; auto-deploy on git push |
| **Backend hosting** | Render | Simple Node.js hosting; free tier; easy env var management |
| **Source control** | Git + GitHub | Standard |
| **CI/CD** | Vercel + Render auto-deploy | Push to `main` → both rebuild automatically |

### 9.2 Versions

```
Frontend:
  Node.js     20+
  Next.js     16.2.3
  React       19.2.4
  TypeScript  5.x
  Tailwind    4.x

Backend:
  Node.js              20+
  NestJS               10.4.x
  Prisma               5.22.0
  PostgreSQL (Neon)    15+
  TypeScript           5.5.4
```

---

## 10. Security and Authentication

### 10.1 Password security

- Passwords are **never stored as plain text**
- Bcrypt hashing with salt rounds = 10
- Minimum length: 8 characters (frontend validation)
- No maximum length (bcrypt handles arbitrary input)

### 10.2 Token model

| Token | Purpose | Lifetime | Storage |
|---|---|---|---|
| **Access Token (JWT)** | Authenticate every API request | 15 minutes | Browser localStorage |
| **Refresh Token** | Obtain new access tokens | 7 days | HttpOnly cookie + bcrypt-hashed in DB |
| **OTP Code** | Email verification | 10 minutes | Bcrypt-hashed in DB |

### 10.3 Refresh token rotation

When the frontend uses a refresh token to get a new access token:
1. Backend marks the old refresh token as revoked (`revokedAt = now`)
2. Issues a new refresh token in the same family
3. Returns new access token + new refresh cookie

This ensures any leaked refresh token becomes invalid as soon as a new one is issued.

### 10.4 Rate limiting

| Endpoint group | Limit |
|---|---|
| Default (everything else) | 600 req/min/IP |
| Login + OTP | 5 req/min/IP (brute-force prevention) |

### 10.5 RBAC (Role-Based Access Control)

- Each endpoint optionally has a `@Roles('admin', 'manager')` decorator
- `RolesGuard` validates the JWT's role claim against the decorator
- 403 returned if mismatch
- Granular permissions stored in `RolePermission` table — admins can change them at runtime

### 10.6 HTTP security headers (Helmet)

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Strict-Transport-Security` | `max-age=15552000` |
| `X-XSS-Protection` | `0` (modern browsers don't need this) |

### 10.7 CORS

- Whitelist of allowed origins set via `FRONTEND_ORIGIN` env var
- Currently: `https://glimmora-life-inky.vercel.app, http://localhost:3000`
- Credentials (cookies) allowed only for whitelisted origins

### 10.8 Audit trail

- Every POST / PATCH / DELETE is automatically logged via `AuditInterceptor`
- Captured: actor user ID, action, target entity, payload, IP, user agent, timestamp
- Stored in append-only `AuditLog` table
- Queryable via admin UI or `/api/admin/audit` endpoint

---

## 11. AI Capabilities

### 11.1 What AI is used for

| Use case | Description | Endpoint |
|---|---|---|
| **Customer chat** | Conversational assistant in the app for customer questions | `POST /api/ai/chat` (streaming) |
| **Underwriter copilot** | Risk analysis and decision rationale support | `POST /api/ai/underwriter` (streaming) |
| **Medical summary** | Auto-generate structured summary of customer's medical history | `POST /api/medical/cases/:id/summary` |

### 11.2 How it works

- Backend uses the official `@anthropic-ai/sdk`
- Model: `claude-haiku-4-5` (fast, cost-effective)
- All AI responses are **streamed** as `text/plain` (chunked)
- Frontend uses `res.body.getReader()` to render incrementally

### 11.3 Heuristic fallback

If `ANTHROPIC_API_KEY` is not configured on the backend:
- Medical summary endpoint falls back to a deterministic heuristic-based summary (uses BMI, age, conditions to produce structured text)
- AI chat returns 503 Service Unavailable with a clear error message

### 11.4 Future AI use cases (not yet built)

- Fraud detection scoring on claims
- OCR + structured extraction from uploaded documents
- Anomaly detection on application patterns
- Suggested next-best-action for ops/medical/UW

---

## 12. Data Model

### 12.1 Key entities

| Table | Purpose | Key fields |
|---|---|---|
| **User** | All accounts across all roles | id, email, passwordHash, fullName, role, profile (JSON), emailVerified, status |
| **Application** | Insurance applications | id, customerId, customerData, medicalData, planSnapshot, status, stage, riskScore, completeness, decidedBy, history |
| **ApplicationDocument** | Uploaded files per application | id, applicationId, name, size, dataUrl, uploadedAt |
| **MissingDocRequest** | Doc requests from reviewers to customer | id, applicationId, label, requestedByRole, reason, resolvedAt |
| **StageHistory** | Append-only stage transitions | id, applicationId, stage, byName, note, createdAt |
| **UnderwritingDecision** | Append-only decisions | id, applicationId, outcome, comment, decidedByRole, isOverride, overridesId |
| **Note** | Reviewer notes on applications/claims | id, byUserId, byName, role, text, createdAt |
| **Plan** | Insurance plan catalog | id, name, cover, premium, term, description |
| **Claim** | Filed claims | id, policyId, claimantData, type, status, amountClaimed, amountApproved |
| **ClaimDocument** | Files attached to claims | id, claimId, name, size, dataUrl |
| **AuditLog** | All mutations | id, actorUserId, action, target, payload (JSON), ip, userAgent, createdAt |
| **RolePermission** | RBAC matrix | id, role, resource, allowed |
| **RefreshToken** | Issued refresh tokens (hashed) | id, userId, tokenHash, family, expiresAt, revokedAt |
| **OtpCode** | Issued OTPs (hashed) | id, email, codeHash, expiresAt, consumedAt, verifiedAt |

### 12.2 Key enums

```
Role:        customer, agent, ops, medical, underwriter, manager, admin, regulator
AppStatus:   Pending, Approved, Rejected, Need_Info
CaseStage:   submitted, ops_review, medical_pending, medical_review, uw_review,
             approved, rejected, referred
ClaimType:   Death, Critical_Illness, Health (Health/Hospitalization),
             Accident, Other
ClaimStatus: Submitted, Under_Review, Approved, Rejected, Need_Info
DecisionOutcome: Approved, Rejected, Pending, Need_Info
UserStatus:  ACTIVE, SUSPENDED, DELETED
```

---

## 13. API Layer

### 13.1 Numbers

- **~113 endpoints** across **12 modules**
- All under base path `/api`
- Documented at: https://glimmora-api-y41k.onrender.com/docs

### 13.2 Endpoint groups

| Group | Endpoints | Examples |
|---|---|---|
| `/api/auth` | 8 | login, signup, OTP, refresh, logout, me |
| `/api/applications` | 5 | list, get, create, patch (multi-action), decisions |
| `/api/agent` | 8 | proposals (CRUD), clients, documents |
| `/api/ops` | 12 | queue, validate, pickup, route, send-back, missing-docs, SLA |
| `/api/medical` | 12 | cases, pickup, summary, notes, doc-requests, route |
| `/api/underwriter` | 12 | cases, risk, decisions, notes, request-info |
| `/api/manager` | 11 | workload, queue, exceptions, assignments, override decisions |
| `/api/admin` | 16 | user CRUD, suspend/activate/reset, RBAC, audit |
| `/api/plans` | 5 | list, get, create, update, delete |
| `/api/claims` | 5 | list, get, create, decide, doc-requests |
| `/api/ai` | 2 | chat (streaming), underwriter (streaming) |
| `/api/health` | 1 | liveness + DB latency |

### 13.3 Standard response shapes

**Success (read):**
```json
{ "id": "...", "field1": "value1", ... }
```

**Success (create):**
```json
{ "id": "...", "...": "..." }
```
HTTP 201 Created

**Error:**
```json
{
  "statusCode": 400,
  "message": "Validation failed: email must be a valid email",
  "error": "Bad Request"
}
```

---

## 14. Audit, Compliance, and Traceability

### 14.1 What gets logged

Every POST, PATCH, and DELETE request is automatically logged with:

| Field | What |
|---|---|
| `actorUserId` | Which user did the action |
| `action` | E.g., "create application", "approve underwriting decision" |
| `target` | The entity affected (table + ID) |
| `payload` | The request body (sensitive fields redacted) |
| `ip` | Source IP address |
| `userAgent` | Browser / client info |
| `createdAt` | Timestamp (UTC) |

### 14.2 Why this matters

- **Regulatory compliance** — IRDAI mandates audit trails for insurance decisions
- **Dispute resolution** — "Why was my application rejected?" → exact decision history available
- **Internal investigations** — "Who suspended this user?" → audit log answers
- **Anomaly detection** — Patterns of unusual activity surfaced

### 14.3 Decision history

Beyond the generic audit log, every underwriting decision is stored in a dedicated `UnderwritingDecision` table:
- Append-only — decisions are never updated or deleted
- Override tracking — manager overrides reference the original UW decision
- Full reviewer info — name, role, ID, timestamp

---

## 15. Deployment Architecture

### 15.1 Hosting

| Component | Provider | Region | Tier |
|---|---|---|---|
| Frontend | Vercel | Mumbai (bom1) | Hobby (free) |
| Backend | Render | Ohio (US East) | Free |
| Database | Neon | US East 1 | Free serverless |
| Email (test) | Ethereal | Global | Free |
| AI | Anthropic | US | Pay-as-you-go |

### 15.2 Deployment flow

```
Developer pushes to main branch on GitHub
         │
         ├── Vercel webhook triggered
         │   └── Builds Next.js → deploys to Vercel CDN (~3 min)
         │
         └── Render webhook triggered
             └── Builds NestJS → deploys to Render service (~5 min)
```

Both auto-deploy on every push to `main`. No manual steps required.

### 15.3 Environment variables

**Vercel (frontend):**
- `BACKEND_URL` — Render API base URL

**Render (backend):**
- `DATABASE_URL` — Neon Postgres connection string
- `JWT_ACCESS_SECRET` — JWT signing key (access)
- `JWT_REFRESH_SECRET` — JWT signing key (refresh)
- `AUTH_DEMO_MODE` — true/false (demo bypass for dev)
- `ANTHROPIC_API_KEY` — Anthropic API key (optional)
- `FRONTEND_ORIGIN` — comma-separated CORS allow-list
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — production email (optional, falls back to Ethereal)

### 15.4 Cold-start consideration

Render's free tier puts the service to sleep after 15 minutes of no traffic. The first request after a sleep takes ~50 seconds to wake up. **All subsequent requests are instant.**

In production, this would be eliminated by upgrading to Render's Starter plan ($7/mo).

---

## 16. Live URLs and Access

### 16.1 Production URLs

| Resource | URL |
|---|---|
| **Live application** | https://glimmora-life-inky.vercel.app |
| **Backend API** | https://glimmora-api-y41k.onrender.com/api |
| **Swagger documentation** | https://glimmora-api-y41k.onrender.com/docs |
| **Health check** | https://glimmora-api-y41k.onrender.com/api/health |
| **GitHub repo** | https://github.com/vanshQATech/Glimmora-Life |

### 16.2 Demo logins

```
customer@glimmora.ai     / Customer@123
agent@glimmora.ai        / Agent@123
ops@glimmora.ai          / Ops@123
medical@glimmora.ai      / Medical@123
underwriter@glimmora.ai  / Underwriter@123
manager@glimmora.ai      / Manager@123
admin@glimmora.ai        / Admin@123
regulator@glimmora.ai    / Regulator@123
```

(Passwords are case-sensitive.)

---

## 17. Roadmap and Future Work

### 17.1 Built and live ✅

- 8-role authentication and dashboards
- Full application workflow (submit → ops → medical → UW → approve)
- Claims lifecycle (file → decide → settle)
- AI medical summary, UW copilot, customer chat
- Append-only decision history with override tracking
- Audit log on every mutation
- Admin user CRUD + RBAC
- ~113 REST endpoints with Swagger
- Live deployment on Vercel + Render
- Mobile viewport + iOS Safari support (login page)

### 17.2 Disabled but planned ⏳

| Feature | Effort | Notes |
|---|---|---|
| Google OAuth sign-in | ~2 hours | Backend Passport.js Google strategy + Google Cloud OAuth setup |
| Microsoft OAuth sign-in | ~2 hours | Same pattern as Google |
| Phone OTP / SMS | ~3 hours | Integrate Twilio or MSG91 |
| Production SMTP | ~30 min | Configure SendGrid / Gmail SMTP env vars |

### 17.3 Future features 🚀

| Feature | Description |
|---|---|
| **Per-page mobile responsiveness** | Audit and fix every dashboard for phone screens |
| **Payment gateway** | Razorpay / Stripe integration for premium payments |
| **Document OCR** | Auto-extract data from uploaded ID/medical documents |
| **Fraud detection** | AI-driven scoring of unusual claim patterns |
| **Notification system** | Real email + push notifications for status changes |
| **Multi-language support** | Hindi, English, regional languages |
| **Customer mobile app** | Native iOS + Android apps |
| **Insurer back-office integration** | Sync to legacy core insurance systems |
| **Analytics dashboards** | Decision velocity, approval rates, agent performance |
| **WhatsApp claim filing** | File claims via WhatsApp chat |

### 17.4 Production hardening 🔒

When ready for real customers:
- Disable `AUTH_DEMO_MODE` (currently true for tester convenience)
- Upgrade Render to Starter plan (eliminates cold start)
- Move documents from base64-in-DB to S3 / object storage
- Configure production SMTP for OTP delivery
- Add Sentry / DataDog for error tracking and observability
- Add CI tests (unit + integration + e2e) before deploy
- Custom domain (e.g., `app.glimmora.ai`) with SSL
- Penetration test
- Security audit (OWASP top 10)
- WCAG accessibility audit

---

## Conclusion

LifeGlimmora is a **production-architected insurance workflow platform** that's live, functional, and ready for testing today. It demonstrates a complete end-to-end implementation: from customer signup all the way through policy issuance and claim settlement, with the audit trail, RBAC, and AI capabilities expected of a modern insurance system.

The system is designed to **scale horizontally** (stateless backend, serverless DB, edge frontend) and **integrate cleanly** with existing insurer infrastructure via its REST API.

For questions about this document or the system, contact the development team.

---

*End of Document — LifeGlimmora System Overview v1.0*
