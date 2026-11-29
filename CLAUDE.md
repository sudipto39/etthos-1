# CLAUDE.md — Ethos Journal Platform

> This file gives AI coding assistants (Claude, Gemini, etc.) full context about this codebase, the active task, and all decisions made so far. Read this before writing any code.

---

## Project Overview

**Etthos** is a Turborepo + pnpm monorepo with two Next.js 14 (App Router) applications:

| App | URL | Purpose |
|-----|-----|---------|
| `apps/journal` | etthosjournal.com | Academic journal platform — manuscript submission, peer review, publication |
| `apps/landing` | etthos.com | Marketing site for Etthos Institute of Behavioral Research |

**Shared packages:**

| Package | Purpose |
|---------|---------|
| `packages/database` | Prisma schema + PostgreSQL client |
| `packages/ui` | Shared React UI components |
| `packages/assets` | Shared logos / images |
| `packages/eslint-config` | Shared ESLint config |
| `packages/typescript-config` | Shared tsconfig |

---

## Active Task: Manuscript Workflow Redesign

The journal app currently has a 5-stage workflow that is **wrong in a critical way** (reviewer recommendation directly sets final manuscript status). We are implementing the standard 10-stage double-blind academic journal workflow.

See `progress.md` for the current checklist of what is done and what is pending.

---

## Locked Decisions — Do Not Change These

| Policy | Decision |
|--------|----------|
| Review model | **Double-Blind** — author names hidden from reviewers; reviewer names hidden from author at all times |
| Reviewers per paper | **Minimum 2** — manuscript must not advance to `AWAITING_DECISION` until 2 reviews are submitted |
| APC | **Applies; non-refundable** — submission form must require both checkboxes |
| Editorial model | **Single Editor** — no role split between Managing Editor and Section Editor yet |
| Indexing | **Deferred** — no Crossref API, no JATS XML export in this sprint |

---

## Critical Bugs to Fix First (Before Any New Features)

### Bug 1 — Reviewer auto-accepts/rejects manuscripts
**File:** `apps/journal/src/app/api/reviews/route.ts` (lines 173–187)  
**Problem:** When a reviewer submits with `decision: ACCEPT`, the manuscript status is set to `ACCEPTED`. Reviewers should **recommend**; only the **Editor** decides.  
**Fix:** Remove the status update from this file entirely. Instead, count completed reviews — if `completedReviews >= manuscript.targetReviewers (2)`, set status to `AWAITING_DECISION`.

### Bug 2 — Reviewer decline resets manuscript to SUBMITTED
**File:** `apps/journal/src/app/api/review-assignments/[id]/respond/route.ts` (line 66–70)  
**Problem:** If a reviewer declines, the whole manuscript reverts to `SUBMITTED`, losing all other reviewer state.  
**Fix:** Remove the `manuscript.update({ status: 'SUBMITTED' })` block. The editor should simply invite a replacement reviewer.

### Bug 3 — Hard DELETE destroys data
**File:** `apps/journal/src/app/api/manuscripts/[id]/route.ts`  
**Problem:** The DELETE route performs a full cascade delete, destroying reviews, assignments, and audit history.  
**Fix:** Replace with `PATCH /api/manuscripts/[id]/withdraw` that sets `status = 'WITHDRAWN'`.

---

## New Status Flow

```
SUBMITTED
    │
    ├── [Editor: Desk Reject] ──► DESK_REJECTED  (exit)
    │
    └── [Editor: Pass] ──► UNDER_REVIEW
                                 │
                                 ▼  (once 2 reviews submitted)
                          AWAITING_DECISION
                                 │
                    ┌────────────┼─────────────┐
                    ▼            ▼              ▼
                REJECTED    REVISION_       ACCEPTED
                (exit)      REQUESTED           │
                                 │              ▼
                                 ▼          PUBLISHED
                               REVISED
                                 │
                                 └──► (back to UNDER_REVIEW or AWAITING_DECISION)
```

---

## Double-Blind Enforcement Rules

Enforce these in the **dashboard API** (`apps/journal/src/app/api/dashboard/route.ts`):

| Data | Author | Reviewer | Editor |
|------|--------|----------|--------|
| Author name / email | Own only | ❌ Omit | ✅ Full |
| Co-author details | Own only | ❌ Omit | ✅ Full |
| `fileUrl` | Own only | ❌ Omit until assignment = `ACCEPTED` | ✅ Full |
| Reviewer name | ❌ Omit | Own only | ✅ Full |
| Review content (comments to author) | ✅ Anonymized | Own only | ✅ Full |
| Confidential editor notes | ❌ Omit | ❌ Omit | ✅ Full |

---

## Key Files

```
packages/database/prisma/schema.prisma   — All models, enums, relations
apps/journal/src/server/db/prisma.ts     — Shared select/include constants (USER_SELECT, MANUSCRIPT_INCLUDE etc.)
apps/journal/src/server/mail.ts          — Transactional email templates (reviewer assignment, review submission)
apps/journal/src/server/public-mail.ts   — Public-facing emails (submission confirmation)
apps/journal/src/server/audit.ts         — createAuditLog() helper
apps/journal/src/server/auth.ts          — requireAuth() — JWT cookie auth
apps/journal/src/shared/api-client.ts    — Browser-side API fetch wrapper
apps/journal/src/shared/utils.ts         — slugify, fullName, handleRouteError, getErrorMessage
apps/journal/src/app/api/manuscripts/    — Manuscript CRUD + assign + publish routes
apps/journal/src/app/api/reviews/        — Review submission route
apps/journal/src/app/api/review-assignments/ — Reviewer invitation response
apps/journal/src/app/dashboard/page.tsx  — Single-page dashboard for all roles (2026 lines)
apps/journal/src/app/submit/page.tsx     — Author submission form
```

---

## Conventions — Follow These in All Code

- **Auth:** Always call `requireAuth(req)` first; check `user instanceof NextResponse` before proceeding
- **Role guard:** Use `['EDITOR', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)` for editor-level actions
- **Rate limit:** Wrap all mutating routes with `enforceRateLimit()`
- **Audit log:** Call `createAuditLog()` after every significant state change
- **Error handling:** Return `handleRouteError(error)` from all catch blocks
- **Email:** Wrap sends in `trySendEmail()` from `server/mailer.ts` — never let email failure crash a route
- **Prisma:** Use shared constants from `server/db/prisma.ts` (`USER_SELECT`, `REVIEWER_SELECT`, `MANUSCRIPT_INCLUDE`)
- **Validation:** Use Zod schemas at all API boundaries
- **Status literals:** Always use the string literal (`"SUBMITTED"`, `"DESK_REJECTED"`) — Prisma enums are typed strings

---

## New Routes to Create

```
POST /api/manuscripts/[id]/screen
  - Guard: EDITOR/ADMIN/SUPER_ADMIN
  - Body: { action: "PASS" | "DESK_REJECT", reason?: string, screeningNotes?: string }
  - PASS: status → UNDER_REVIEW, audit: MANUSCRIPT_SCREENED
  - DESK_REJECT: status → DESK_REJECTED, save deskRejectReason, email author, audit: MANUSCRIPT_DESK_REJECTED

POST /api/manuscripts/[id]/decision
  - Guard: EDITOR/ADMIN/SUPER_ADMIN
  - Precondition: status must be AWAITING_DECISION
  - Body: { decision: "ACCEPT"|"MINOR_REVISIONS"|"MAJOR_REVISIONS"|"REJECT", decisionNote: string }
  - ACCEPT → ACCEPTED; REJECT → REJECTED; revisions → REVISION_REQUESTED
  - Audit: MANUSCRIPT_DECISION

POST /api/manuscripts/[id]/revise
  - Guard: AUTHOR (only own manuscript)
  - Precondition: status must be REVISION_REQUESTED
  - Body: { fileUrl: string, responseLetter?: string }
  - Appends { fileUrl, responseLetter, submittedAt, round } to revisions JSON array
  - Status → REVISED
  - Audit: MANUSCRIPT_REVISED

PATCH /api/manuscripts/[id]/withdraw
  - Guard: EDITOR/ADMIN for any; AUTHOR for own manuscript if status = SUBMITTED
  - Status → WITHDRAWN
  - Audit: MANUSCRIPT_WITHDRAWN
```

---

## Schema Status

Schema changes have been applied to `packages/database/prisma/schema.prisma`:
- ✅ `Status` enum expanded
- ✅ `AuditAction` enum expanded  
- ✅ `Manuscript` model has new fields

**Next step:** Run `pnpm --filter @repo/database run db:generate` then `pnpm --filter @repo/database run db:push` to apply to the database.

---

## What NOT to Build in This Sprint

- Crossref/DOI API automation
- PubMed / JATS XML export
- Copyediting & Proofs stage
- Separate Managing/Section Editor roles
- APC payment gateway

