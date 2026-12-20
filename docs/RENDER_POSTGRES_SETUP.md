# Render PostgreSQL Setup — FreelanceHub

FreelanceHub uses **Render PostgreSQL** as its primary production and staging database with **Prisma ORM**.

## 1. Create a Render PostgreSQL Instance
1. Sign in to [Render](https://dashboard.render.com/).
2. Click **New +** → **PostgreSQL**.
3. Configure:
   - **Name:** `freelancehub-db`
   - **Database:** `freelancehub_db`
   - **User:** `freelancehub`
   - **Region:** Closest to your Render Web Service backend
   - **PostgreSQL Version:** 16 (recommended)
   - **Plan:** Free (for initial dev/testing) or Starter/Standard (for production)
4. Click **Create Database**.

## 2. Configure Connection String
From the database's **Connect** panel:
- **From Render Backend (same region):** use the **Internal Database URL** (no public egress latency).
- **From Local Machine (Prisma CLI / migrations / Studio):** use the **External Database URL** and append `?sslmode=require`:
  ```env
  DATABASE_URL=postgresql://USER:PASSWORD@HOST/freelancehub_db?sslmode=require
  ```
Save this in `backend/.env` (never commit `.env` to Git).

## 3. Validate, Migrate & Verify
From `backend/`:
```powershell
npm install
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init
```
For production deployment on Render, run:
```bash
npx prisma migrate deploy
```
