# ScopeLock

> **Scope Creep & Change-Request Tracker for Freelancers & Boutique Agencies**

Turn casual *"one quick tweak"* requests into proof-backed, timestamped client approvals and accurate integer-cent billing summaries.

- **Live Demo:** `<your-vercel-url>` (Click **Try Live Demo (1-Click)** — no signup required)
- **Case Study:** [docs/case-study.md](./docs/case-study.md)

---

## The Problem

Freelancers and small agencies routinely lose revenue when out-of-scope requests arrive over chat or email. Project trackers like Jira or Trello track *tasks*—not budget boundaries, formal client sign-off, or supporting proof of what changed.

## Key Features

- **1-Click Demo Workspace:** Instant pre-seeded agency account (`demo@scopelock.dev`) with 3 realistic client projects so reviewers never see an empty screen.
- **Baseline Scope & Change-Request Tracker:** Lock original deliverables, log incoming requests as `in_scope` or `out_of_scope`, and auto-calculate extra cost (`estimated_hours × hourly_rate_cents`).
- **Live Budget Impact Dashboard:** Real-time KPI cards and distribution bar comparing **Original Budget**, **Approved Extras**, **Pending Exposure**, and **Updated Project Total**.
- **Public Client Approval Portal (`/approve/[token]`):** Mobile-first, zero-login link where clients compare the baseline scope vs. the requested change, review proof attachments, and click **Approve Extra Cost** or **Defer to Phase 2**. Once decided, the receipt locks atomically.
- **Private Proof Attachments (Tigris Object Storage):** Direct browser-to-Tigris presigned `PUT` uploads (bypassing Vercel's 4.5 MB serverless body limit) with MIME/size validation (`png`/`jpeg`/`webp`/`pdf`, 5 MB max, 3 files/request) and dynamically generated 15-minute presigned `GET` URLs. Demo accounts are upload-guarded to protect free-tier storage.
- **Immutable Audit Trail:** Every creation, link share, and client decision records `actor_type`, `actor_name`, `action`, `note`, and UTC timestamp.
- **1-Click Billing Exports:** RFC-4180 CSV download and a clean print-ready PDF Billing Summary (`/projects/[id]/summary` via `@media print`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework & API** | Next.js 16 (App Router, TypeScript), `proxy.ts` route protection |
| **Database & ORM** | Neon PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM |
| **Object Storage** | Tigris (S3-compatible) via `@aws-sdk/client-s3` & `@aws-sdk/s3-request-presigner` |
| **Validation** | Zod DTO schemas shared across API boundaries & UI |
| **Auth** | HS256 JWT HTTP-only cookies (`jose` + `bcryptjs`) |
| **UI & Styling** | Tailwind CSS v4, shadcn/ui, `lucide-react` |

---

## Architecture Highlights

### Direct-to-Tigris Presigned Upload Flow
1. Browser calls `POST /api/change-requests/[id]/attachments/presign` (ownership, demo guard, 3-file cap, MIME & 5 MB check).
2. API returns a short-lived presigned `PUT` URL and decoupled `storage_key` (`projects/{projectId}/{uuid}.{ext}`).
3. Browser `PUT`s the file directly to Tigris—zero Vercel payload limit hit.
4. Browser calls `POST /api/change-requests/[id]/attachments` to persist metadata in PostgreSQL.
5. `GET` endpoints (including public `/approve/[token]`) mint fresh **15-minute presigned `GET` URLs** on the fly—buckets stay 100% private.

### Financial Integrity & Race Safety
- **Integer cents only:** All monetary values (`original_budget_cents`, `hourly_rate_cents`, `extra_cost_cents`) are stored as `INTEGER` with `CHECK (>= 0)` constraints—zero floating-point rounding drift.
- **Atomic approval lock:** `POST /api/public/approve/[token]` uses a conditional `UPDATE ... WHERE status = 'pending_approval' AND decided_at IS NULL` to prevent double-submit race conditions over stateless HTTP.

---

## Database Schema (6 Tables)

Defined in [src/db/schema.ts](./src/db/schema.ts) and [drizzle/0000_short_sway.sql](./drizzle/0000_short_sway.sql):

1. `users` — workspace owners
2. `projects` — client projects, baseline budget & hourly rate (integer cents)
3. `scope_items` — original agreed deliverables checklist
4. `change_requests` — incoming asks, cost delta, status lifecycle & `approval_token` (with partial index)
5. `audit_logs` — immutable decision timeline
6. `attachments` — proof metadata storing decoupled `storage_key`

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Fill in DATABASE_URL, JWT_SECRET, and Tigris credentials

# 3. Push schema & seed demo workspace
npm run db:push
npm run db:seed

# 4. Run dev server
npm run dev
```

### Required Environment Variables

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="32-plus-char-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

STORAGE_ENDPOINT="https://t3.storage.dev"
STORAGE_REGION="auto"
STORAGE_BUCKET="scopelock-attachments"
STORAGE_ACCESS_KEY_ID="..."
STORAGE_SECRET_ACCESS_KEY="..."
```

> **Tigris CORS:** Configure your bucket CORS policy to allow `PUT` and `GET` requests from `http://localhost:3000` and your production Vercel URL, with `Content-Type` in allowed headers.

---

## Scripts

- `npm run dev` — start local dev server
- `npm run build` — production build check
- `npm run lint` — ESLint check
- `npm run db:generate` — generate Drizzle SQL migrations
- `npm run db:push` — push schema to Neon PostgreSQL
- `npm run db:seed` — seed demo workspace (pass `-- --reset` to re-seed)
