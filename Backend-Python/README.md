# GlimmoraLife — FastAPI Backend (Python port)

Python/FastAPI port of the original NestJS backend at [`server/`](../server/). Same Postgres schema, same API surface (every route lives under `/api`), same response shapes — so the existing Next.js frontend at [`client/`](../client/) can point at this server unchanged.

## Stack

| Layer | NestJS (original) | FastAPI (this port) |
|---|---|---|
| HTTP framework | NestJS + Express | FastAPI + Uvicorn |
| ORM | Prisma | SQLAlchemy 2.x |
| Migrations | `prisma migrate` | Alembic |
| Validation | class-validator + class-transformer | Pydantic v2 |
| Auth | `@nestjs/jwt` + Passport JWT | `python-jose` + custom dependency |
| Password hashing | `bcryptjs` | `bcrypt` |
| Email (OTP) | `nodemailer` | `smtplib` (stdlib) |
| AI providers | `fetch` to Anthropic + Groq | `httpx` (async) |
| API docs | `@nestjs/swagger` at `/docs` | FastAPI's built-in Swagger at `/docs` |

## Project layout

```
Backend-Python/
├── alembic.ini
├── alembic/
│   ├── env.py
│   └── versions/
├── requirements.txt
├── .env.example
└── app/
    ├── main.py             # FastAPI bootstrap
    ├── config.py           # Pydantic Settings (env vars)
    ├── db.py               # SQLAlchemy engine + Session
    ├── enums.py            # all Prisma enums
    ├── models.py           # all SQLAlchemy models
    ├── exceptions.py       # global exception handlers (→ { error: "..." })
    ├── common/             # auth deps, audit logger, ids, time helpers
    ├── auth/               # signup / login / OTP / JWT / mailer
    ├── applications/       # workflow core (decide, advance, doc requests, ...)
    ├── claims/             # claims lifecycle
    ├── plans/              # plan catalog
    ├── agent/              # broker proposals + clients
    ├── ops/                # intake validation, queue, routing
    ├── medical/            # medical reviewer + AI-or-heuristic summary
    ├── underwriter/        # UW queue, risk summary, decisions
    ├── manager/            # workload, SLA, assignments, manager overrides
    ├── admin/              # users, RBAC matrix, audit log search
    ├── ai/                 # streaming chat / assistant / underwriter copilot
    ├── integrations/       # Anthropic + Groq HTTP clients
    └── health/             # /api/health
```

## Setup

```bash
cd Glimmora-Life/Backend-Python
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
# Fill in DATABASE_URL, JWT_*, SMTP_* (optional), GROQ_API_KEY (optional), ANTHROPIC_API_KEY (optional)
```

## Database

The SQLAlchemy models in [`app/models.py`](app/models.py) mirror [`server/prisma/schema.prisma`](../server/prisma/schema.prisma) **table-for-table**, including PascalCase table names (`User`, `Application`, etc.) so the same Postgres database the NestJS server uses today is binary-compatible with this port.

Two ways to set up the schema:

1. **Reuse the existing Prisma-managed database.** No migration needed — the Python server connects to the same DB.
2. **Fresh database.** Generate an initial Alembic migration:
   ```bash
   alembic revision --autogenerate -m "initial schema"
   alembic upgrade head
   ```

## Running

```bash
python -m app.main
# or
uvicorn app.main:app --reload --port 3001
```

- API root: `http://localhost:3001/api`
- Swagger UI: `http://localhost:3001/docs`
- OpenAPI JSON: `http://localhost:3001/openapi.json`
- Health: `GET /api/health`

## Auth modes

`AUTH_DEMO_MODE=true` (default) lets unauthenticated requests through with a synthetic `demo-user` attached, just like the NestJS version. Once you flip it to `false`, every protected route requires a `Authorization: Bearer <token>` header. JWTs are issued by `POST /api/auth/login` and `POST /api/auth/signup`. Refresh tokens are stored as bcrypt hashes and returned via an HTTP-only cookie at the `/api/auth` path.

## AI providers

The streaming AI endpoint `POST /api/ai/assistant` works with either Groq (preferred — free, fast) or Anthropic. Set one of:

- `GROQ_API_KEY` → uses Llama 3.3 70B via Groq's OpenAI-compatible API
- `ANTHROPIC_API_KEY` → uses Claude Haiku 4.5

If neither key is set, the endpoint responds with `503 Service Unavailable`. The medical-summary generator likewise tries Anthropic first and falls back to a deterministic heuristic.

The legacy `/api/ai/chat` and `/api/ai/underwriter` routes from the original NestJS server were retired during the port — both use-cases (customer chat, underwriter copilot) are now served by `/assistant`, with role dispatch handled internally based on the caller's JWT role (handover doc §15).

## Differences from the NestJS port

A few things diverged for ergonomic reasons; the API shape was held constant.

| | NestJS | FastAPI |
|---|---|---|
| **Audit logging** | `@Audit(...)` decorator + global `AuditInterceptor` | `write_audit(...)` called from each router after a successful mutation |
| **OTP delivery in dev** | Ethereal test inbox with preview URLs | Logged to stdout (`provider: "log"`) — set real SMTP for prod |
| **Throttling** | `@nestjs/throttler` global guard | Skipped — wire `slowapi` if you need per-route limits |
| **`PartialType(CreatePlanDto)`** | NestJS Swagger helper | Hand-written `UpdatePlanIn` schema |
| **Stage/status string ↔ enum mapping** | TypeScript discriminated union | Python `Enum` + serializer maps (e.g. `Need_Info` ↔ `"Need Info"`) |

## Endpoint inventory

Every NestJS route is preserved. Quick map:

| Tag | Path prefix | Source module |
|---|---|---|
| health | `/api/health` | [`app/health/`](app/health/) |
| auth | `/api/auth` | [`app/auth/`](app/auth/) |
| applications | `/api/applications` | [`app/applications/`](app/applications/) |
| agent | `/api/agent` | [`app/agent/`](app/agent/) |
| ops | `/api/ops` | [`app/ops/`](app/ops/) |
| medical | `/api/medical` | [`app/medical/`](app/medical/) |
| underwriter | `/api/underwriter` | [`app/underwriter/`](app/underwriter/) |
| manager | `/api/manager` | [`app/manager/`](app/manager/) |
| admin | `/api/admin` | [`app/admin/`](app/admin/) |
| plans | `/api/plans` | [`app/plans/`](app/plans/) |
| ai | `/api/ai` | [`app/ai/`](app/ai/) |
| claims | `/api/claims` | [`app/claims/`](app/claims/) |

Open `/docs` after starting the server for the full list with try-it-out support.
