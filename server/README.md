# GlimmoraLife Server

NestJS + Prisma + PostgreSQL backend for the GlimmoraLife frontend.

## Stack

- **NestJS 10** — modular controllers, guards, interceptors
- **Prisma 5** — type-safe ORM
- **PostgreSQL** — Neon or Supabase (cloud) recommended
- **JWT auth** — access + refresh token rotation
- **Swagger** — interactive API docs at `/docs`

## Quick start

### 1. Provision a cloud Postgres database

**Option A — Neon** (free tier, serverless):
1. Sign up at https://neon.tech
2. Create a project; pick a region near your users
3. From the dashboard, copy the **pooled** connection string (it looks like
   `postgresql://USER:PASS@ep-xyz-pooler.region.aws.neon.tech/dbname?sslmode=require`)

**Option B — Supabase** (free tier):
1. Sign up at https://supabase.com, create a project
2. Project Settings → Database → Connection string (URI mode)
3. Copy the string and replace `[YOUR-PASSWORD]`

### 2. Configure the server

```bash
cd server
cp .env.example .env
# edit .env, paste the DATABASE_URL from step 1
# generate a long random string for JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
```

### 3. Install + migrate

```bash
npm install
npx prisma migrate dev --name init
npm run db:seed       # optional — inserts demo users + plans + apps
```

### 4. Run

```bash
npm run start:dev
```

- API: http://localhost:3001/api
- Swagger UI: http://localhost:3001/docs
- Prisma Studio (DB browser): `npm run prisma:studio`

## Connecting the existing frontend

The frontend (`../GlimmoraLife`) calls `/api/*` on its own origin. To point it at this backend during development, add to `GlimmoraLife/next.config.ts`:

```ts
async rewrites() {
  return [{ source: '/api/:path*', destination: 'http://localhost:3001/api/:path*' }];
}
```

The existing `app/api/*` Next.js routes will then be shadowed by the rewrite. No frontend code changes required — request/response shapes are byte-compatible.

## Auth modes

- **`AUTH_DEMO_MODE=true`** (default in dev): unauthenticated requests are accepted and treated as a synthetic `demo@glimmora.ai` user with role `customer`. This lets the existing frontend (which doesn't yet send JWTs) keep working.
- **`AUTH_DEMO_MODE=false`** (recommended for staging/prod): all routes except `@Public()` require a valid Bearer token.

When the frontend is updated to call `POST /api/auth/login` and attach the returned `accessToken`, flip the env var off.

## What's in this scaffold

- ✅ Project setup, TypeScript, Swagger
- ✅ Postgres + Prisma schema (users, plans, applications, documents, notes, stage history, missing-doc requests, OTP, audit log)
- ✅ Migrations + seed
- ✅ Auth module: signup, login, refresh, logout, me, forgot-password, verify-otp, reset-password
- ✅ Applications module: list, create, get, patch (decide / addDocuments / advanceStage / requestDocument / resolveDocument / addNote)
- ✅ Audit interceptor (logs every mutation)
- ✅ Global validation, exception filter, helmet, CORS, throttler

## Next phases

- Plans module (CRUD)
- AI module (`/api/ai/chat`, `/api/ai/underwriter` — Anthropic Claude streaming)
- Claims module (replaces frontend localStorage)
- Redis + BullMQ for async jobs
- S3 for document storage (replaces base64 dataUrl)
- OCR + voice
