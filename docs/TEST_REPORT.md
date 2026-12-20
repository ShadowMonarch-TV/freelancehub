# FreelanceHub — Software Test Report (White Box & Black Box)

**Project:** FreelanceHub (*Where Skills Become Opportunities*)  
**Date:** 2026-12-20  
**Environment:** Windows, Node.js `v26.15.1`, Express.js, Prisma `v6.19.3`, **Render PostgreSQL** (`demo_ltue`, TLS enabled), Angular `19`  
**Tools:** Jest, Supertest, Jest Coverage (Istanbul), Angular CLI (`ng build`)  
**Policy Verified:** **100% AI-Free** (`GET /api/v1/health` reports `aiFree: true`)

---

## 1. Executive Summary

| Category | Test Suites | Total Cases | Passed | Failed | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **White Box Testing** (`whitebox.test.js` + scoring/utils) | 1 | 13 | 13 | 0 | **PASS** |
| **Black Box — Auth & Health** (`health-and-auth.test.js`) | 1 | 4 | 4 | 0 | **PASS** |
| **Black Box — Marketplace & Scoring** (`marketplace.test.js`) | 1 | 6 | 6 | 0 | **PASS** |
| **Black Box — Phase 5 Modules** (`phase5.test.js`) | 1 | 7 | 7 | 0 | **PASS** |
| **Black Box — Phases 6–8 Modules** (`phase6-8.test.js`) | 1 | 3 | 3 | 0 | **PASS** |
| **Black Box — E2E Auth, RBAC & Negative** (`blackbox-e2e.test.js`) | 1 | 10 | 10 | 0 | **PASS** *(after DEF-01 fix)* |
| **Frontend Build Verification** (`ng build`) | 1 | 1 | 1 | 0 | **PASS** |
| **Frontend Unit Tests** (`ng test` — Karma/Jasmine) | 3 | 8 | 8 | 0 | **PASS** |
| **Prometheus Monitoring** (`metrics.test.js`) | 1 | 1 | 1 | 0 | **PASS** |
| **Total Automated Backend Cases** | **7** | **44** | **44** | **0** | **100% PASS** |

---

## 2. White Box Testing (Structural / Unit / Branch & Boundary)

Suite: [`backend/tests/whitebox.test.js`](../backend/tests/whitebox.test.js)

White-box testing inspected internal code paths, conditionals, error objects, clamping boundaries, and middleware control flow across utilities, validators, and RBAC guards.

| ID | Target Module | Test Description | Result |
| :--- | :--- | :--- | :---: |
| WB-01 | `utils/scoring.js` | Default empty input returns score `0` and zeroed breakdown | PASS |
| WB-02 | `utils/scoring.js` | Upper boundary caps enforced (`avgRating` max 5, contracts max 100 pts, `onTime` max 1 → total `250`) | PASS |
| WB-03 | `utils/scoring.js` | Negative inputs clamped to `0`; dispute penalty floors total at `0` | PASS |
| WB-04 | `utils/pagination.js` | Negative page clamped to `1`, limit capped at `100`, valid `sortOrder`/`sortBy` preserved | PASS |
| WB-05 | `utils/pagination.js` | Non-numeric/empty query defaults to `{ page: 1, limit: 20, skip: 0, sortBy: 'createdAt', sortOrder: 'desc' }` | PASS |
| WB-06 | `utils/pagination.js` | `buildMeta` computes `totalPages` accurately for `total = 0` (`1`) and `total = 25, limit = 10` (`3`) | PASS |
| WB-07 | `utils/crypto.js` | `hashToken` produces deterministic 64-char SHA-256 hex digest | PASS |
| WB-08 | `utils/crypto.js` | `generateRandomToken(16)` returns unique 32-char hex tokens | PASS |
| WB-09 | `utils/crypto.js` | `generateReferralCode` strips special characters and falls back to `FH-XXXXXX` | PASS |
| WB-10 | `utils/crypto.js` | `toSlug` normalizes casing, spaces, punctuation, and duplicate hyphens | PASS |
| WB-11 | `utils/ApiError.js` | Operational error preserves `statusCode`, `message`, `errors`, `isOperational` | PASS |
| WB-12 | `middleware/auth.js` | `authorize()` RBAC branches: missing user → `401`, wrong role → `403`, allowed role → `next()` | PASS |
| WB-13 | `middleware/validate.js` | Zod coercion passes valid transformed body; invalid body forwards `ApiError(400)` with field path | PASS |

### Code Coverage Summary (Jest / Istanbul)

Captured during the full `--coverage` run:

| Scope | % Statements | % Branches | % Functions | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All Backend Files** | **59.06%** | **24.67%** | **34.56%** | **61.13%** |
| `src/utils/*` (`ApiError`, `ApiResponse`, `asyncHandler`, `crypto`, `pagination`, `scoring`) | **100.00%** | **78.57%** | **100.00%** | **100.00%** |
| `src/validators/*` (`auth`, `profile`, `marketplace`) | **96.15%** | **100.00%** | — | **96.15%** |
| `src/middleware/validate.js` & `rateLimit.js` | **100.00%** | **100.00%** | **100.00%** | **100.00%** |
| `src/routes/auth.routes.js` & `src/routes/index.js` | **100.00%** | **100.00%** | **100.00%** | **100.00%** |
| `src/routes/health.routes.js` | **92.30%** | **50.00%** | **100.00%** | **92.30%** |
| `src/services/auth.service.js` | **74.73%** | **58.69%** | **80.00%** | **75.26%** |
| `src/app.js` | **90.00%** | **50.00%** | **100.00%** | **89.65%** |

*Note:* Lower branch coverage in `src/routes/*.js` (e.g., `contract.routes.js`, `proposal.routes.js`, `payment.routes.js`) is expected because full authenticated write-flow tests for contracts/milestones/Razorpay live checkout require test-mode Razorpay keys and seeded client/freelancer fixture accounts.

---

## 3. Black Box Testing (Functional / Equivalence Partitioning / RBAC / Negative / E2E)

Suites: `health-and-auth.test.js`, `marketplace.test.js`, `phase5.test.js`, `phase6-8.test.js`, [`blackbox-e2e.test.js`](../backend/tests/blackbox-e2e.test.js)

### Key End-to-End & Security Cases (against live Render PostgreSQL)

| ID | Scenario | Expected | Actual | Result |
| :--- | :--- | :---: | :---: | :---: |
| BB-01 | Register valid freelancer (creates user, profile, availability, passport, tokens) | `201`, no `passwordHash` | `201` (9922 ms) | PASS *(after fix)* |
| BB-02 | Register duplicate email | `409` Conflict | `409` (260 ms) | PASS |
| BB-03 | Login with wrong password | `401` Unauthorized | `401` (1690 ms) | PASS |
| BB-04 | Login with valid credentials | `200` + new token pair | `200` (3436 ms) | PASS |
| BB-05 | `GET /api/v1/auth/me` with valid Bearer JWT | `200` + profile & passport | `200` (3460 ms) | PASS |
| BB-06 | `FREELANCER` calls `GET /api/v1/admin/overview` | `403` Forbidden | `403` (708 ms) | PASS |
| BB-07 | `FREELANCER` calls `POST /api/v1/projects` | `403` Forbidden | `403` (925 ms) | PASS |
| BB-08 | Rotate refresh token via `POST /api/v1/auth/refresh` | `200` + new token | `200` (2322 ms) | PASS |
| BB-09 | `POST /api/v1/payments/verify` with fake Razorpay signature | `400` or `503` | `503` (keys unset) | PASS |
| BB-10 | `POST /api/v1/auth/logout` revokes refresh token; reuse denied | `200` then `401` | `200` / `401` | PASS |
| BB-11 | `GET /api/v1/health` returns DB connectivity and AI-free flag | `200`, `aiFree: true` | `200`, `connected` | PASS |
| BB-12 | `POST /api/v1/auth/register` with weak password | `400` + validation errors | `400` | PASS |
| BB-13 | Unknown route returns structured 404 JSON envelope | `404` | `404` | PASS |
| BB-14 | Unauthenticated access to `/trial-tasks`, `/rescue-requests`, `/collaboration/*`, `/referrals/me`, `/admin/overview` | `401` | `401` | PASS |
| BB-15 | Public read endpoints (`/categories`, `/skills`, `/projects`, `/freelancers`, `/challenges`, `/bounties`, `/bounties/leaderboard`, `/skill-exchanges`, `/showcase`, `/community/posts`, `/learning/courses`) | `200` standard envelope | `200` | PASS |
| BB-16 | `GET /api/v1/passports/non-existent-slug` | `404` | `404` | PASS |

All QA test users created during `blackbox-e2e.test.js` (`qa_blackbox_*@freelancehub.local`) are automatically deleted in `afterAll`.

---

## 4. Defects Found & Fixed During Testing

| ID | Severity | Area | Description | Root Cause | Resolution & Re-Test |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **DEF-01** | **High** | `src/services/auth.service.js` | `POST /api/v1/auth/register` failed with HTTP `500` (`Transaction already closed ... 5000 ms, however 5269 ms passed`) against remote Render PostgreSQL. | Prisma's default 5s interactive `$transaction` timeout was too tight for multi-step registration (user + profile + availability + passport + refresh token) over WAN latency. | Added `{ maxWait: 10000, timeout: 15000 }` to `$transaction` in `register()` and `refresh()`. Re-tested `blackbox-e2e.test.js`: **10/10 PASS**. |

### Non-Blocking Warnings & Observations
1. **WARN-01 (`express-rate-limit` deprecation):** Runtime warning suggests using named import `{ rateLimit } = require('express-rate-limit')` before upgrading to the next major version.
2. **WARN-02 (External credentials):** `RAZORPAY_*` and `CLOUDINARY_*` keys are intentionally blank in local `.env`; payment endpoints safely return `503` instead of faking success.
3. **WARN-03 (Security hygiene):** Because the Render PostgreSQL URL was shared during setup, rotate the database password in Render before production launch.
4. **WARN-04 (Latency):** Multi-query tests from local Windows → Render Oregon average ~1–3s per request; latency will drop substantially once the backend is hosted in the same Render region using the **Internal Database URL**.

---

## 5. Recommendations for Next QA Iteration
1. Add seeded client/freelancer E2E integration tests covering full **Project → Proposal → Hire → Contract → Milestone → Review** lifecycle inside Jest.
2. Add **Razorpay Test Mode** keys in a staging environment to test HMAC-SHA256 positive verification and webhook signature rejection.
3. Add **Angular component/service tests** (`ng test`) for `LoginComponent`, `RegisterComponent`, `AuthService`, and `authGuard`.
4. Switch `express-rate-limit` to the named import to eliminate the deprecation warning.
5. Configure GitHub Actions secret `TEST_DATABASE_URL` so CI runs the full backend test suite on every push/PR.
