# Case Study: ScopeLock — Scope Creep & Change-Request Tracker

**Role:** Full-Stack Developer (Architecture, Database, API & UI)
**Stack:** Next.js 16 (TypeScript), Neon PostgreSQL, Drizzle ORM, Tigris S3-Compatible Storage, Zod, JWT (`jose` + `bcryptjs`), Tailwind CSS v4
**Cost Target:** \$0/month hosting & storage stack

---

## Problem

Freelancers and boutique agencies lose meaningful revenue to unbilled *"one quick tweak"* requests sent across Slack, WhatsApp, and email. Existing project trackers (Jira, Trello, Asana) manage task checklists, not budget boundaries, proof of scope changes, or formal client sign-off—leading to awkward invoice disputes at the end of a sprint.

## Constraints

- **Zero-cost, portfolio-safe infrastructure:** Must stay awake on free tiers (avoiding platforms that pause idle databases after 7 days) and avoid heavy server-side PDF binaries or paid email/auth SaaS.
- **Serverless body limit:** Vercel Serverless Functions cap incoming request bodies at 4.5 MB, so naive API-proxy file uploads fail on real PDFs and high-res screenshots.
- **Public/private security boundary:** Non-technical clients need to review proof attachments and approve extra costs *without creating an account*, while private workspaces, other projects, and object storage buckets must remain strictly protected.
- **Financial accuracy:** Currency math must never suffer floating-point rounding drift.

## Solution & Stack

I designed and built **ScopeLock**, a focused B2B SaaS tool centered on a strict 4-step workflow: **Lock Baseline → Log Request + Proof → Share Zero-Login Link → Audit & Export**.

- **Relational Schema & Integer-Cent Math:** Modeled 6 normalized PostgreSQL tables in Neon using Drizzle ORM (`users`, `projects`, `scope_items`, `change_requests`, `audit_logs`, `attachments`). Every monetary value is stored in `INTEGER` cents with SQL `CHECK (>= 0)` constraints and computed via integer-hundredths hour scaling.
- **Direct-to-Tigris Presigned Storage:** Instead of storing public URLs or proxying files through Next.js, the database stores only the decoupled `storage_key`. Authenticated freelancers receive a presigned `PUT` URL from the API to upload directly to a private Tigris bucket (enforcing MIME whitelist, 5 MB max, 3 files/request, and a demo-account upload guard). Both private workspace reads and public `/approve/[token]` reads dynamically mint fresh **15-minute presigned `GET` URLs**.
- **Race-Safe Public Approval Portal:** Sharing a request generates a 32-byte cryptographic hex token (`approval_token` indexed via a partial `WHERE approval_token IS NOT NULL` index). Client decisions execute an atomic conditional `UPDATE ... WHERE status = 'pending_approval' AND decided_at IS NULL` and write an immutable UTC `audit_logs` entry—locking the receipt permanently.
- **Zero-Dependency Exports:** Built an RFC-4180 CSV exporter and an invoice-style print-ready PDF view using `@media print` + `window.print()` to keep serverless bundles fast and lightweight.
- **1-Click Demo Experience:** Implemented HS256 HTTP-only JWT cookie auth alongside an idempotent seed script so reviewers can explore 3 populated client projects immediately.

## Result

- **Complete MVP shipped cleanly** across 21 Next.js App Router pages and API handlers with zero TypeScript or ESLint errors and a ~3s production build.
- **Demonstrates production B2B patterns** sought by startups and agencies: relational integrity, public/private token portals, private S3-compatible presigned uploads/downloads, race-safe state transitions, and auditability—all running on a \$0/month stack.
