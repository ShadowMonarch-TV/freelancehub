# Deployment Guide — FreelanceHub

## 1. Database — Render PostgreSQL
Already provisioned. See [RENDER_POSTGRES_SETUP.md](RENDER_POSTGRES_SETUP.md).
Use the **Internal Database URL** for the Render Web Service backend, and the **External Database URL** (with `?sslmode=require`) for local migrations.

## 2. Backend — Render Web Service (Docker)
1. Push the repository to GitHub (`main` branch).
2. In Render Dashboard → **New +** → **Web Service**.
3. Select the repository and set:
   - **Root Directory:** `backend`
   - **Runtime:** Docker
   - **Health Check Path:** `/api/v1/health`
4. Configure Environment Variables (never commit `.env`):
   - `NODE_ENV=production`
   - `PORT=5000`
   - `API_VERSION=v1`
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`
   - `DATABASE_URL=<Render Internal Database URL>`
   - `JWT_ACCESS_SECRET=<64+ char random secret>`
   - `JWT_REFRESH_SECRET=<different 64+ char random secret>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
5. Deploy! The container runs `npx prisma db push && node src/server.js`.

## 3. Frontend — Vercel
1. In Vercel → **Add New Project** → import the GitHub repo.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Angular
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist/frontend/browser`
3. Update `frontend/src/environments/environment.prod.ts` with your Render backend URL (`https://<your-render-service>.onrender.com/api/v1`).
4. Deploy and copy the resulting Vercel URL into the backend's `CLIENT_ORIGIN` env var.

## 4. Monitoring Plan (Prometheus & Grafana)
- Expose a `/metrics` endpoint using `prom-client` (HTTP duration histogram, request count, active Socket.IO connections, DB status).
- Scrape `/metrics` from Prometheus (`infra/prometheus/prometheus.yml`) and visualize in Grafana dashboards.
