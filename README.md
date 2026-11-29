# Etthos Platform Monorepo 🚀

<div align="center">

**Enterprise Academic Journal System & Corporate Platform**

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Turborepo](https://img.shields.io/badge/Turborepo-Monorepo-EF4444)](https://turbo.build/repo)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC)](https://tailwindcss.com/)
[![ISSN Compliant](https://img.shields.io/badge/ISSN-Compliant-green)](https://www.issn.org/)

[Quick Start](#quick-start) • [Workspace Structure](#workspace-structure) • [System Architecture](#system-architecture) • [Editorial Workflow](#editorial--peer-review-workflow) • [Security & Storage](#security--storage-architecture) • [Deployment](#deployment--operations)

</div>

---

## Overview

**Etthos** is a production-grade monorepo managed with [Turborepo](https://turbo.build/repo) and [pnpm](https://pnpm.io/). It powers two primary applications sharing database schemas, UI component libraries, and TypeScript/ESLint toolchains:

1. **Etthos Journal System (`apps/journal`) — Port 3000 (`etthosjournal.com`)**:
   An **ISSN India-compliant** academic publishing platform engineered for psychology research. It features an end-to-end double-blind peer-review lifecycle, manuscript submission portal, reviewer invitation system, editorial decision boards, Google Scholar citation indexing, and PDF viewer.
2. **Etthos Landing (`apps/landing`) — Port 3001 (`etthos.com`)**:
   The public corporate and clinical portal featuring mental health programs, psychological consulting, professional training, contact/enquiry routing, and integrated **Razorpay** payment checkout.

---

## Workspace Structure

```text
etthos/
├── apps/
│   ├── journal/               # Academic Journal & Peer-Review Portal (Port 3000)
│   │   ├── scripts/           # DB seeding & workflow verification scripts
│   │   └── src/
│   │       ├── app/           # Next.js App Router (Public routes + API handlers)
│   │       ├── components/    # Journal-specific UI & dashboard views
│   │       ├── lib/           # Mailers (Nodemailer), helpers, validation
│   │       └── server/        # JWT auth, in-memory rate-limiter, DB client
│   └── landing/               # Corporate Website & Services (Port 3001)
│       ├── app/               # Landing pages (counselling, training, consulting)
│       │   └── api/           # Contact, enquiries, and Razorpay payment endpoints
│       └── components/        # Landing page sections & interactive widgets
├── packages/
│   ├── database/              # Shared Prisma schema, client, & Docker Compose
│   │   ├── prisma/            # schema.prisma (PostgreSQL models)
│   │   └── docker-compose.yml # PostgreSQL 16 (Port 5434) + pgAdmin (Port 5051)
│   ├── ui/                    # Shared Radix UI & Tailwind component library
│   ├── assets/                # Shared static brand assets & logos
│   ├── eslint-config/         # Shared ESLint 9 configuration
│   └── typescript-config/     # Shared tsconfig presets (base, nextjs, react)
├── .github/workflows/         # CI/CD pipelines (Turborepo CI & SSH deployment)
├── ecosystem.config.cjs       # PM2 runtime configuration for production
└── turbo.json                 # Turborepo task pipeline definitions
```

---

## Quick Start

### Prerequisites

- **Node.js**: `>=18.0.0` (Recommended: `20.x LTS`)
- **Package Manager**: `pnpm` `>=9.0.0`
- **Container Runtime**: Docker Desktop / Docker Engine (for local PostgreSQL & pgAdmin)

### 1. Clone & Install Dependencies

```bash
git clone <repository-url>
cd etthos
pnpm install
```

### 2. Start Local Database (PostgreSQL + pgAdmin)

The repository provides a pre-configured Docker Compose file running PostgreSQL on port **5434** and pgAdmin on port **5051**:

```bash
docker compose -f packages/database/docker-compose.yml up -d
```

> **Default Local Credentials:**
> - **PostgreSQL**: `postgresql://ritesh:ritesh25@localhost:5434/journal`
> - **pgAdmin**: `http://localhost:5051` (Login: `admin@etthos.com` / `admin`)

### 3. Configure Environment Variables

The monorepo uses workspace-scoped `.env` files. Copy the reference templates:

```bash
# Database package (Prisma CLI & push)
cp .env.example packages/database/.env

# Journal application
cp apps/journal/.env.example apps/journal/.env

# Landing application
cp apps/landing/.env.example apps/landing/.env
```

Ensure the following critical variables are set in `apps/journal/.env`:

| Variable | Description | Default / Requirement |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://ritesh:ritesh25@localhost:5434/journal` |
| `JWT_SECRET` | Cryptographic secret for signing auth tokens | Minimum **32 characters** |
| `APP_URL` | Base application URL | `http://localhost:3000` |
| `EMAIL_USER` / `EMAIL_PASS` | SMTP credentials for transactional emails | Gmail App Password or SMTP provider |
| `SEED_EDITOR_PASSWORD` | Password for seeded editor account | Minimum **12 characters** |
| `SEED_REVIEWER_PASSWORD` | Password for seeded reviewer account | Minimum **12 characters** |

### 4. Provision & Seed Database

Generate the Prisma Client and push the schema directly to PostgreSQL:

```bash
# 1. Generate client and sync schema
pnpm --filter @repo/database db:generate
pnpm --filter @repo/database db:push

# 2. Seed initial users (Editor & Reviewer accounts)
cd apps/journal
pnpm dlx tsx scripts/seed.ts

# 3. (Optional) Seed sample volumes, issues, and articles
pnpm dlx tsx scripts/seed-issues.ts
cd ../..
```

### 5. Launch Development Servers

Start both applications concurrently using Turborepo:

```bash
pnpm dev
```

| Service | URL | Description |
| :--- | :--- | :--- |
| **Journal App** | [http://localhost:3000](http://localhost:3000) | Academic journal portal, author submission, dashboard |
| **Landing App** | [http://localhost:3001](http://localhost:3001) | Corporate site, clinical services, Razorpay gateway |
| **pgAdmin 4** | [http://localhost:5051](http://localhost:5051) | Local database management GUI |

To start a single app independently:
```bash
pnpm dev --filter=journal
# or
pnpm dev --filter=landing
```

---

## System Architecture

```mermaid
flowchart TD
    subgraph Clients["Clients & Edge Traffic"]
        A1["Browser / Researcher"]
        A2["Author / Reviewer / Editor"]
        A3["Google Scholar Crawler"]
        A4["Public Customer"]
    end

    subgraph Monorepo["Turborepo Monorepo"]
        subgraph Apps["apps/"]
            J["apps/journal (Next.js 16 - Port 3000)<br/>• ISSN Compliant Routing<br/>• Double-Blind Review Engine<br/>• PDF Viewer & Citation Tags<br/>• Nodemailer SMTP Dispatches"]
            L["apps/landing (Next.js 16 - Port 3001)<br/>• Corporate Portal & Services<br/>• Counselling & Training Enquiries<br/>• Razorpay Payment Integration"]
        end

        subgraph Packages["packages/"]
            DB["@repo/database<br/>Prisma ORM Client & Schema"]
            UI["@repo/ui<br/>Radix UI Primitives + Tailwind"]
            AS["@etthos/assets<br/>Logos & Media Assets"]
        end
    end

    subgraph Infrastructure["Infrastructure & Persistence"]
        PG[("PostgreSQL 16 Database<br/>Port 5434 Local / Oracle Cloud Prod")]
        FS[("File System Storage<br/>/public/uploads/manuscripts/")]
        SMTP["SMTP Mail Server<br/>Gmail / Custom Transport"]
        RZP["Razorpay API<br/>Payment Verification"]
    end

    A1 -->|Browse Articles & Issues| J
    A2 -->|JWT Auth, Submit, Review, Edit| J
    A3 -->|Index citation_* Meta Tags| J
    A4 -->|Enquiries & Payment Checkout| L

    J --> DB
    L --> DB
    J --> UI
    L --> UI
    J --> AS
    L --> AS

    DB --> PG
    J --> FS
    J --> SMTP
    L --> SMTP
    L --> RZP
```

---

## Editorial & Peer-Review Workflow

The Journal platform implements an academic peer-review state machine compliant with ISSN and COPE standards:

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED: Author uploads manuscript (PDF/DOCX)
    SUBMITTED --> SCREENING: Editor reviews submission & checklist
    SCREENING --> DESK_REJECTED: Does not meet journal scope/quality
    SCREENING --> UNDER_REVIEW: Editor assigns Reviewers (Email invites dispatched)
    
    UNDER_REVIEW --> AWAITING_DECISION: Reviewers accept & submit blind reviews
    
    AWAITING_DECISION --> REVISION_REQUESTED: Editor requests Minor/Major revisions
    REVISION_REQUESTED --> REVISED: Author uploads revised manuscript
    REVISED --> AWAITING_DECISION: Editor reviews revised changes
    
    AWAITING_DECISION --> REJECTED: Final Editorial Rejection
    AWAITING_DECISION --> ACCEPTED: Final Editorial Acceptance
    ACCEPTED --> PUBLISHED: Assigned to Volume/Issue & permanent DOI/slug
    PUBLISHED --> [*]
```

### Role-Based Access Control (RBAC)

The system supports five user roles managed in `packages/database/prisma/schema.prisma`:

- **`AUTHOR`**: Can submit manuscripts (`/submit`), agree to double-blind policies, view submission progress, and upload revisions on `/dashboard`.
- **`REVIEWER`**: Receives invitation alerts, accepts/declines assignments, submits confidential notes and recommendations (`ACCEPT`, `MINOR_REVISIONS`, `MAJOR_REVISIONS`, `REJECT`).
- **`EDITOR`**: Oversees desk screening, assigns peer reviewers, issues editorial decisions, and schedules publication.
- **`ADMIN` / `SUPER_ADMIN`**: Manages journal volumes, issues, editorial board rosters, metadata configurations, and system audit logs.

### Publishing Hierarchy

Data is modeled hierarchically in Prisma:
$$\text{Journal (Singleton)} \longrightarrow \text{Volume (Annual)} \longrightarrow \text{Issue (Periodic)} \longrightarrow \text{Article (Paper)}$$

- **Permanent URLs**: Public access routes follow `/articles/[slug]` and `/issues/[number]`.
- **Scholarly SEO**: Automated injection of Google Scholar metadata tags (`citation_title`, `citation_author`, `citation_publication_date`, `citation_journal_title`, `citation_pdf_url`).
- **Citations**: Automatic formatting for APA, MLA, Chicago, Harvard, IEEE, BibTeX, and RIS.

---

## Security & Storage Architecture

### Authentication & Authorization
- **Mechanism**: Stateless HTTP-only cookie JWT (`token` cookie, signed with HS256 using `JWT_SECRET`).
- **Enforcement**: [apps/journal/src/server/auth.ts](apps/journal/src/server/auth.ts) validates token signature, expiration, issuer (`etthos-journal`), and verifies that the database user record is active.
- **Rate Limiting**: Sliding-window in-memory rate limiter ([apps/journal/src/server/rate-limit.ts](apps/journal/src/server/rate-limit.ts)) safeguarding auth and upload endpoints against abuse.
- **Audit Logging**: Comprehensive tracking through the `AuditLog` model for authentication events, screening decisions, assignments, and publishing actions.

### File Storage (Manuscripts & PDFs)
- **Current Architecture**: Files are uploaded to `/api/uploads/manuscript` and written to local persistent disk storage via Node `fs/promises` ([apps/journal/src/server/storage.ts](apps/journal/src/server/storage.ts)).
- **Directory**: `apps/journal/public/uploads/manuscripts/${year}/${month}/${filename}` (configurable via `UPLOAD_DIR`).
- **File Validation**: Restricted to `.pdf`, `.doc`, `.docx` up to 10MB (`MAX_UPLOAD_MB`).
- **Architectural Note**: Local disk storage operates reliably in standard VM / persistent container environments (e.g., PM2 on Oracle Cloud). If migrating to multi-instance autoscaling or ephemeral serverless (e.g., AWS Lambda / Vercel), this layer must be refactored to an S3/Cloudflare R2 object storage provider.

---

## Verification & Testing

The repository contains automated E2E workflow verifications and Turborepo checks:

```bash
# 1. Run the Journal workflow verification suite (Zod policy & review transitions)
node apps/journal/scripts/verify-workflow.mjs

# 2. Run Turborepo linter across all workspaces
pnpm lint

# 3. Validate TypeScript type contracts across all workspaces
pnpm check-types

# 4. Execute production builds for all applications
pnpm build
```

---

## Deployment & Operations

### Production Environment

The production deployment runs on an **Oracle Cloud Linux VM** managed via **PM2**:

- **CI/CD Pipeline**: GitHub Actions ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) activates on pushes to `main`.
- **Target Host**: Managed via SSH secrets (`JOURNAL_SSH_HOST`, `JOURNAL_SSH_USER`, `JOURNAL_SSH_KEY`, `JOURNAL_DEPLOY_PATH`).
- **Process Manager**: PM2 manages the Next.js production server using [ecosystem.config.cjs](ecosystem.config.cjs):
  ```bash
  pm2 reload ecosystem.config.cjs --update-env
  ```
- **Database Migrations in CI**: The deployment pipeline checks for Prisma migrations; if none are present, it safely synchronizes using `prisma db push` while triggering a database backup snapshot.

---

## Useful Repository Commands

| Command | Action |
| :--- | :--- |
| `pnpm dev` | Starts all applications in watch mode concurrently |
| `pnpm build` | Compiles production assets for all apps and packages |
| `pnpm lint` | Runs ESLint across all monorepo workspaces |
| `pnpm check-types` | Executes TypeScript compiler checks across all workspaces |
| `pnpm format` | Formats TypeScript, JavaScript, and Markdown files using Prettier |
| `pnpm --filter @repo/database db:generate` | Regenerates Prisma Client bindings |
| `pnpm --filter @repo/database db:push` | Pushes the Prisma schema to the database |
| `pnpm dlx tsx apps/journal/scripts/seed.ts` | Seeds admin, editor, and reviewer accounts |

---

<div align="center">
  <b>Built with ❤️ by the Etthos Engineering Team</b>
</div>
