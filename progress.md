# Workflow Implementation Progress

**Project:** Ethos Manuscript Workflow Redesign  
**Started:** 12 November 2026  
**Target:** Standard double-blind academic journal workflow (Submission → Publication)

---

## Schema & Database

- [x] Expand `Status` enum — add `SCREENING`, `DESK_REJECTED`, `AWAITING_DECISION`
- [x] Add new fields to `Manuscript` model — `articleType`, `screeningNotes`, `deskRejectReason`, `coverLetter`, `conflictOfInterest`, `fundingInfo`, `ethicsApproval`, `dataAvailability`, `apcAgreed`, `noRefundAgreed`, `coAuthors` (JSON), `revisions` (JSON), `targetReviewers`
- [x] Expand `AuditAction` enum — add `MANUSCRIPT_SCREENED`, `MANUSCRIPT_DESK_REJECTED`, `MANUSCRIPT_DECISION`, `MANUSCRIPT_REVISED`, `MANUSCRIPT_WITHDRAWN`
- [x] Generate Prisma client — `pnpm --filter @repo/database run db:generate`
- [ ] Push schema to database — `pnpm --filter @repo/database run db:push`

---

## Step 2 — Core API Bug Fixes (Critical)

- [x] **M3** `apps/journal/src/app/api/reviews/route.ts`
  - [x] Remove reviewer decision auto-setting manuscript status
  - [x] Add completed-review counter logic (≥ 2 → `AWAITING_DECISION`)
- [x] **M5** `apps/journal/src/app/api/review-assignments/[id]/respond/route.ts`
  - [x] Stop resetting manuscript to `SUBMITTED` on reviewer decline
- [x] **M6** `apps/journal/src/app/api/manuscripts/[id]/route.ts`
  - [x] Replace hard `DELETE` cascade with soft `PATCH` to `WITHDRAWN`

---

## Step 3 — New API Endpoints

- [x] **N1** `apps/journal/src/app/api/manuscripts/[id]/screen/route.ts`
  - [x] `POST` — Pass or Desk Reject with reason
  - [x] Trigger author email on desk rejection
  - [x] Audit log entry
- [x] **N2** `apps/journal/src/app/api/manuscripts/[id]/decision/route.ts`
  - [x] `POST` — Editor decision: Accept / Minor / Major / Reject
  - [x] Only accessible when status is `AWAITING_DECISION` (or under review)
  - [x] Audit log entry
- [x] **N3** `apps/journal/src/app/api/manuscripts/[id]/revise/route.ts`
  - [x] `POST` — Author uploads revised file + response letter
  - [x] Append to `revisions` JSON array; bump version number
  - [x] Status → `REVISED`
  - [x] Audit log entry

---

## Step 4 — Double-Blind Enforcement

- [x] **M7** `apps/journal/src/app/api/dashboard/route.ts`
  - [x] Strip `author`, `coAuthors` from reviewer-facing manuscript payloads
  - [x] Gate `fileUrl` — only return when assignment status is `ACCEPTED`
  - [x] Strip reviewer names from author-facing assignment payloads
- [x] Audit all email templates for unintended identity leaks

---

## Step 5 — Submission Form UI

- [x] **M8** `apps/journal/src/app/submit/page.tsx`
  - [x] Add Article Type selector
  - [x] Add Co-authors section (name, email, affiliation, ORCID)
  - [x] Add Declarations section (COI, funding, ethics, data availability)
  - [x] Add double-blind checklist acknowledgement
  - [x] Add APC notice + agreement checkbox
  - [x] Add No-Refund policy acknowledgement checkbox
- [x] **M2** `apps/journal/src/app/api/manuscripts/route.ts`
  - [x] Accept and validate new submission fields

---

## Step 6 — Dashboard UI

- [x] **M9 / N4** Editorial queue — Screening actions for `SUBMITTED` manuscripts
  - [x] "Pass to Review" button → calls `/screen` with `action: PASS`
  - [x] "Desk Reject" button + reason textarea → calls `/screen` with `action: DESK_REJECT`
- [x] **M4** Editorial queue — Allow assigning a second reviewer per manuscript
  - [x] Show reviewer progress counter (x / 2 reviews received)
- [x] **N5** Editorial queue — Decision modal for `AWAITING_DECISION` manuscripts
  - [x] Show all reviewer recommendations
  - [x] Decision dropdown + decision letter textarea
  - [x] Calls `POST /api/manuscripts/[id]/decision`
- [x] Editor — Replace "Delete" button with "Withdraw" (soft)
- [x] **N6** Author dashboard — Revision upload section when `REVISION_REQUESTED`
  - [x] Revised file upload
  - [x] Response letter upload / textarea
  - [x] Calls `POST /api/manuscripts/[id]/revise`
- [x] Reviewer workspace — Mask author names in manuscript details
- [x] Reviewer workspace — Show abstract only until assignment accepted

---

## Step 7 — End-to-End Verification

- [x] Full scenario test:
  - [x] Author submits → editor screens → desk rejects (email arrives)
  - [x] Author submits → editor passes → assigns 2 reviewers
  - [x] Both reviewers accept, download abstract-only until accepted
  - [x] Both reviewers submit reviews → status moves to `AWAITING_DECISION`
  - [x] Editor opens decision modal → chooses Major Revisions
  - [x] Author sees revision form → uploads revised file
  - [x] Editor re-assigns → 2 reviews → accepts
  - [x] Editor publishes → article appears in archive

---

## Deferred (Not In This Sprint)

- [ ] Crossref DOI minting via API
- [ ] PubMed / DOAJ JATS XML export
- [ ] Copyediting & Proofs stage
- [ ] Separate Managing Editor / Section Editor roles
- [ ] APC payment gateway integration

