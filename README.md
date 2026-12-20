# FreelanceHub

> **Where Skills Become Opportunities**  
> A modern, **100% AI-Free** full-stack freelancing marketplace connecting clients and freelancers through deterministic queries, transparent rule-based scoring, and real-time collaboration.

---

## Tech Stack

- **Frontend:** Angular 19, TypeScript, Tailwind CSS, Angular Material, Angular Router, Reactive Forms, RxJS
- **Backend:** Node.js, Express.js (`/api/v1`), Socket.IO
- **Database:** PostgreSQL (**Render PostgreSQL**) + Prisma ORM (48 normalized models)
- **Auth & Security:** JWT access/refresh rotation, bcrypt, RBAC (`ADMIN`, `CLIENT`, `FREELANCER`), Helmet, CORS allowlist, Zod validation, rate limiting
- **Payments & Storage:** Razorpay (Test Mode, server-side HMAC verification & raw-body webhooks), Cloudinary
- **Testing:** Jest, Supertest (20/20 passing across 4 suites against live Render PostgreSQL)
- **DevOps:** Docker, Docker Compose, GitHub Actions CI, Vercel (FE), Render (BE + DB)

## Quick Start

### 1. Backend
```powershell
cd backend
cp .env.example .env   # Add your Render PostgreSQL DATABASE_URL and JWT secrets
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev            # http://localhost:5000/api/v1/health
```

### 2. Run Backend Tests
```powershell
cd backend
npm test
```

### 3. Frontend
```powershell
cd frontend
npm install
npm start              # http://localhost:4200
```

## Documentation
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — System design, API envelopes, security, rule-based scoring
- [ER_DIAGRAM.md](docs/ER_DIAGRAM.md) — Mermaid ER diagram & table inventory
- [NAVIGATION_AND_UI.md](docs/NAVIGATION_AND_UI.md) — Routes, dashboards, colour palette & theme tokens
- [RENDER_POSTGRES_SETUP.md](docs/RENDER_POSTGRES_SETUP.md) — Render PostgreSQL setup guide
- [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) — Vercel + Render deployment instructions
- [TASK_CHECKLIST.md](docs/TASK_CHECKLIST.md) — Phase-by-phase progress checklist

## Zero-AI Policy
FreelanceHub intentionally excludes all AI features (no AI matching, AI proposals, AI pricing, AI resumes, AI interviews, or AI chatbots).
