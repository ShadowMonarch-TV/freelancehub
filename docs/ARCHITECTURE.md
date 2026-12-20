# FreelanceHub — System Architecture

> **Tagline:** Where Skills Become Opportunities  
> **Policy:** 100% AI-Free Platform — All discovery, ranking, evaluation, scoring, and moderation use deterministic SQL queries, explicit filters, transparent rule-based scoring, and human review.

---

## 1. Architectural Overview

FreelanceHub follows a modular **three-tier client-server architecture**:

```text
[ Angular SPA (Vercel) ]
        │  HTTPS REST (/api/v1/*) + WebSocket (Socket.IO)
        ▼
[ Node.js + Express API & Socket.IO Server (Render) ]
        │  Prisma ORM (parameterized SQL)
        ├───────────────────► [ PostgreSQL (Render PostgreSQL) ]
        ├───────────────────► [ Cloudinary (Signed uploads / media & docs) ]
        ├───────────────────► [ Razorpay (Test mode orders, verify, webhooks) ]
        └───────────────────► [ Prometheus /metrics -> Grafana (Planned) ]
```

### Core Architectural Principles
1. **Strict Separation of Concerns:** Frontend handles presentation, client-side validation, and state; Backend handles business rules, authorization, payment verification, and persistence; PostgreSQL enforces relational integrity.
2. **Zero AI Guarantee:** No LLM, ML, embeddings, AI matching, AI proposal drafting, AI price estimation, AI resume parsing, AI interview systems, or AI chatbots anywhere in the codebase.
3. **Database-Backed Truth:** Every dashboard card, leaderboard, notification, and table is backed by real PostgreSQL tables via Prisma ORM.
4. **Defense-in-Depth Security:** bcrypt password hashing, signed JWT access/refresh tokens, RBAC middleware, resource ownership checks, Zod/Joi request validation, rate limiting, Helmet headers, strict CORS, and signed Cloudinary access for private files.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Angular CLI, TypeScript, Tailwind CSS, Angular Material, Angular Router (lazy routes), Reactive Forms, RxJS |
| **Backend** | Node.js, Express.js, REST API (`/api/v1`), Socket.IO |
| **Database** | PostgreSQL, Prisma ORM, Prisma Migrations |
| **Auth & Security** | JWT (short-lived access token + refresh rotation), bcrypt, Helmet, CORS allowlist, `express-rate-limit` |
| **Media & Storage** | Cloudinary (images, portfolios, PDFs, project deliverables, rescue archives) |
| **Payments** | Razorpay (Test Mode first) — server-side order creation, HMAC-SHA256 verification, webhook signature validation |
| **Testing** | Jest, Supertest, Angular testing utilities (Jasmine/Karma or Vitest), Postman collections |
| **DevOps** | Git (`main`, `develop`, `feature/*`), GitHub Actions CI, Docker & Docker Compose, Vercel (FE), Render (BE + DB) |
| **Observability** | Structured request/error logging, health endpoint (`/api/v1/health`), Prometheus metrics plan + Grafana dashboards |

---

## 3. Repository Structure

```text
freelancehub/
├── .github/
│   └── workflows/              # CI pipeline (lint, test, build, prisma validate)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Normalized PostgreSQL schema
│   │   ├── migrations/         # Prisma migrations
│   │   └── seed.js             # Deterministic seed data for local dev
│   ├── src/
│   │   ├── config/             # env, logger, cors, cloudinary, razorpay
│   │   ├── controllers/        # HTTP request/response orchestration
│   │   ├── middleware/         # auth, rbac, validate, errorHandler, rateLimit, upload
│   │   ├── prisma/             # Prisma client singleton
│   │   ├── routes/             # /api/v1/* route modules
│   │   ├── services/           # Business logic & transactions
│   │   ├── sockets/            # Socket.IO auth, chat, presence, collaboration events
│   │   ├── utils/              # ApiError, ApiResponse, pagination, scoring rules, hash
│   │   ├── validators/         # Zod request schemas
│   │   ├── app.js              # Express app configuration
│   │   └── server.js           # HTTP + Socket.IO server entrypoint
│   ├── tests/                  # Jest + Supertest integration & unit tests
│   └── .env.example
├── frontend/
│   └── src/app/
│       ├── core/               # Shell layouts, navbar, sidebar, theme service
│       ├── shared/             # Reusable UI components, tables, badges, modals, pipes
│       ├── features/           # Lazy-loaded feature domains
│       │   ├── auth/
│       │   ├── home/
│       │   ├── marketplace/
│       │   ├── client/
│       │   ├── freelancer/
│       │   ├── admin/
│       │   ├── talent-arena/
│       │   ├── bounty-board/
│       │   ├── collaboration/
│       │   ├── passport/
│       │   ├── learning/
│       │   ├── community/
│       │   ├── showcase/
│       │   ├── project-rescue/
│       │   ├── skill-exchange/
│       │   └── referrals/
│       ├── guards/             # authGuard, roleGuard, guestGuard
│       ├── interceptors/       # authInterceptor, errorInterceptor, loadingInterceptor
│       ├── models/             # TypeScript interfaces & DTOs
│       └── services/           # Typed API & Socket.IO services
├── docs/                       # Architecture, ER diagram, UI navigation, checklist
├── infra/
│   ├── prometheus/             # Planned scrape config
│   └── grafana/                # Planned dashboard definitions
├── .env.example
└── .gitignore
```

---

## 4. API Design Conventions

- **Base URL:** `/api/v1`
- **Success Envelope:**
  ```json
  {
    "success": true,
    "message": "Projects retrieved successfully",
    "data": [],
    "meta": { "page": 1, "limit": 20, "total": 142, "totalPages": 8 }
  }
  ```
- **Error Envelope:**
  ```json
  {
    "success": false,
    "message": "Validation failed",
    "errors": [{ "field": "budgetMax", "message": "Must be >= budgetMin" }],
    "requestId": "req_..."
  }
  ```
- **Query Params:** `?page=1&limit=20&search=...&sortBy=createdAt&sortOrder=desc&categoryId=...&skillIds=...&minBudget=...&maxBudget=...`

### Planned Route Modules (`/api/v1/...`)
- `/auth` — Register, login, logout, refresh, forgot/reset password, `/me`
- `/users`, `/clients`, `/freelancers` — Profiles, skills, portfolio, availability, search/filter
- `/categories`, `/skills` — Taxonomy CRUD (Admin write, public read)
- `/projects`, `/proposals`, `/saved-projects` — Marketplace CRUD, shortlisting, hiring (transactional)
- `/contracts`, `/milestones` — Contract lifecycle, deliverables, revisions, approval
- `/payments`, `/invoices`, `/transactions`, `/disputes` — Razorpay orders, verification, webhooks, refunds
- `/conversations`, `/messages`, `/notifications`, `/files` — Real-time collaboration & private file access
- `/challenges` (Talent Arena) — Competitions, submissions, manual judging, rule-based results, leaderboards
- `/trial-tasks` (Try Before Hire) — Paid trial creation, invitations, submissions, approvals
- `/passports` — Public Freelancer Passport by slug + QR data
- `/bounties` — Bounty posting, applications, assignments, submissions, rewards, leaderboard
- `/rescue-requests` — Project Rescue intake, milestone transfer, replacement hiring
- `/skill-exchanges` — Non-monetary skill swaps, requests, status, mutual reviews
- `/reputation` — Reviews, transparent rule-based leaderboard scores, rising freelancer ranking
- `/community` — Posts, comments, likes, reports
- `/learning` — Courses, modules, progress, assessments, certificates
- `/showcase` — Public completed projects, screenshots, likes, comments
- `/referrals` — Referral codes, tracking, history, reward statuses
- `/admin` — Moderation, disputes, analytics reports, activity logs, platform settings

---

## 5. Deterministic Rule-Based Scoring (Zero AI)

All rankings are transparent, auditable, and reproducible:
- **Freelancer Reputation Score:**
  - `weightedAverageRating * 20` (0–100)
  - `+ completedContracts * 5` (capped at 100)
  - `+ onTimeMilestoneRate * 50` (0–50)
  - `+ verifiedChallengesWon * 15`
  - `+ completedBounties * 8`
  - `+ completedCourses * 5`
  - `- resolvedDisputesAgainst * 20`
- **Weekly / Monthly Leaderboard:** Computed strictly from `leaderboard_scores` records within the calendar window.
- **Rising Freelancer Ranking:** Accounts created within the last 90 days sorted by `(completedTasks * 10) + (avgRating * 12) + (approvedTrials * 8)`.

---

## 6. Payment Integration Rules (Razorpay Test Mode)

1. Client initiates payment → backend validates ownership and creates a Razorpay Order (`amount` in paise) → stores `PENDING` record in `payments` and `transactions`.
2. Frontend opens Razorpay Checkout with `order_id` and public `key_id`.
3. Payment completion sends `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` to backend → backend verifies HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET` inside a Prisma `$transaction`.
4. Webhook endpoint (`/api/v1/payments/webhook`) validates `x-razorpay-signature` using raw body + `RAZORPAY_WEBHOOK_SECRET` for idempotent confirmation/failure/refund updates.
5. Frontend responses alone **never** mark a payment as `PAID`.
6. **Compliance note:** FreelanceHub does **not** claim to operate regulated escrow or hold customer funds; it tracks milestone, trial, and bounty payment orders directly via the payment gateway.

---

## 7. Security & Access Control

- Passwords hashed with `bcrypt` (cost factor 12).
- Short-lived JWT access tokens + hashed refresh tokens stored server-side for logout/revocation.
- RBAC middleware (`ADMIN`, `CLIENT`, `FREELANCER`) + per-resource ownership validation.
- Strict CORS allowlist, Helmet security headers, `express-rate-limit` on auth & write endpoints.
- Prisma ORM prevents SQL injection via parameterized queries.
- Upload validation (MIME type whitelist, max size limits) before Cloudinary storage.
- Private files (contracts, rescue docs, submissions) returned via authorized backend endpoints / signed URLs.

---

## 8. Deployment & Monitoring Plan

- **Frontend:** Deployed to Vercel with environment-specific API base URL.
- **Backend:** Deployed to Render Web Service (Docker container) with health check `/api/v1/health`.
- **Database:** Render PostgreSQL managed instance with automated Prisma migrations (`prisma migrate deploy`).
- **Git Strategy:** `main` (production), `develop` (integration), `feature/<module>` branches.
- **CI (GitHub Actions):** Dependency install → Prisma validate → lint → Jest/Supertest → Angular build.
- **Monitoring (Planned):** Structured JSON logs (Pino/Winston), error tracking hooks, Prometheus `/metrics` endpoint, Grafana dashboards for latency, error rate, active sockets, and DB pool health.
