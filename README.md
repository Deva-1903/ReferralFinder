# ReferralFinder Pro

A production-ready SaaS application that accelerates job applications for students — especially international students in the USA. Automates job triage, sponsorship estimation, ATS-optimized resume tailoring, outreach drafting, and referrer targeting — all without scraping or automating LinkedIn.

## Hard Constraints

- **No LinkedIn login flows** — never asks for or stores LinkedIn credentials
- **No LinkedIn scraping** — never fetches or parses LinkedIn HTML/DOM server-side
- **No LinkedIn automation** — never auto-clicks Connect, Send, or any LinkedIn actions
- **No email finding** — only uses emails the user imported or from explicitly public pages
- **Truthful AI** — resume tailoring only rephrases existing experience, never fabricates claims

## What It Does

### Module 1 — User + International Profile
Student profile onboarding: school, graduation date, degree level, work authorization (F-1 CPT/OPT, H-1B, etc.), sponsorship requirement, preferred locations/roles, constraints. Stored in DB and used to personalize job ranking and application answers.

### Module 2 — Job Sourcing
Job ingestion via manual URL + JD paste, Greenhouse public API, or Lever API. **Company Watchlist** with daily background checks for new postings and in-app notifications.

### Module 3 — Sponsorship Likelihood Engine
Per-company and per-job Sponsorship Likelihood Score (0–100) with confidence level and reasons. Signals from company H-1B petition history (CSV ingestion), JD classifier (negative/positive signal detection), and user community overrides. UI shows "Likely / Uncertain / Likely No" with evidence.

### Module 4 — Application Pack (One-Click Per Job)
Generates 4 assets per job:
- **Resume Tailor** — keyword recommendations, bullet rewrite suggestions (truthful only), diff view, exportable DOCX
- **ATS Keyword Checklist** — top 15 keywords, missing must-haves, risk flags, match score 0–100
- **Answer Bank** — reusable templates for work auth, "Why company/role?", project stories. Auto-drafted variants per job
- **Outreach Pack** — per referrer: connection note (≤300 chars), after-accept (≤500 chars), follow-up (≤500 chars), cold email. Includes "cringe detector" validator

### Module 5 — Top 5–8 Referrers
Automatic referrer recommendations from imported contacts (LinkedIn CSV, manual), user-provided employee lists, or public company team pages (non-LinkedIn). Heuristic ranking: Recruiter (100) > Hiring Manager (95) > Same Team (80) > Adjacent (60) > Alumni (40). If contacts insufficient, shows Search Actions with targeted LinkedIn/Google links.

### Module 6 — Speed Mode
Send Assist mode: one referrer at a time with big buttons (Copy Note, Open Profile, Mark Status, Next). Keyboard shortcuts: C=copy, O=open, N/P=next/prev, 1–6=status. Auto-reminder rules after status changes.

### Module 7 — Job Triage + Prioritization
Job scoring (0–100): `FitScore × 0.45 + SponsorshipScore × 0.35 + ReferralOpportunityScore × 0.20`. Dashboard sorts by "Best ROI" so students stop applying randomly.

### Module 8 — Tracking + Analytics
Application status tracking (Not Started → Applied → Interview → Offer/Rejected). Referrer outreach tracking. Analytics dashboards: outreach conversion, template effectiveness, time-to-apply.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Database | Prisma 5 + PostgreSQL (Docker Compose) |
| Auth | NextAuth v5 (Google OAuth + Email/Password) |
| AI | OpenAI API (gpt-4o-mini) with provider abstraction |
| Background Jobs | Inngest |
| Testing | Vitest (78 unit tests) + Playwright (E2E) |
| Validation | Zod |

## File Tree

```
├── docker-compose.yml              # Postgres + Inngest dev servers
├── prisma/
│   ├── schema.prisma               # 15+ models (User, Job, Referrer, Company, etc.)
│   ├── seed.ts                     # Demo data seeder
│   └── migrations/                 # PostgreSQL migrations
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout (SessionProvider + Toaster)
│   │   ├── page.tsx                # Landing page
│   │   ├── globals.css             # Tailwind + shadcn theme
│   │   ├── auth/
│   │   │   ├── signin/page.tsx     # Sign-in (Google OAuth + email/password)
│   │   │   └── register/page.tsx   # Registration
│   │   ├── dashboard/page.tsx      # Job list sorted by ROI + quick actions
│   │   ├── profile/page.tsx        # Student profile + resume + highlights
│   │   ├── jobs/
│   │   │   ├── new/page.tsx        # Job intake + JD paste + AI extract
│   │   │   └── [id]/page.tsx       # Job detail (7 tabs)
│   │   ├── contacts/page.tsx       # Contacts management + CSV import
│   │   ├── analytics/page.tsx      # Analytics dashboards
│   │   ├── settings/page.tsx       # Settings, data export/delete
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── [...nextauth]/route.ts  # NextAuth handler
│   │       │   └── register/route.ts       # Email/password registration
│   │       ├── ai/
│   │       │   ├── extract-job/route.ts    # AI job field extraction
│   │       │   ├── generate-pack/route.ts  # AI application pack
│   │       │   └── generate-outreach/route.ts  # AI outreach messages
│   │       ├── jobs/
│   │       │   ├── route.ts                # POST/GET jobs
│   │       │   └── [id]/route.ts           # GET/PATCH/DELETE job
│   │       ├── contacts/import/route.ts    # CSV import
│   │       ├── referrers/
│   │       │   ├── recommend/route.ts      # GET recommend referrers
│   │       │   ├── bulk/route.ts           # POST bulk add referrers
│   │       │   └── [id]/route.ts           # PATCH referrer status
│   │       ├── outreach/[id]/route.ts      # PATCH edit outreach
│   │       ├── profile/
│   │       │   ├── route.ts                # GET/POST student profile
│   │       │   └── resume/route.ts         # POST upload resume
│   │       ├── sponsorship/ingest/route.ts # POST sponsorship CSV
│   │       ├── search-actions/route.ts     # GET search links
│   │       ├── reminders/run/route.ts      # POST trigger reminders
│   │       └── inngest/route.ts            # Inngest webhook
│   ├── components/
│   │   ├── navbar.tsx              # Top navigation bar
│   │   ├── status-badge.tsx        # Status badge component
│   │   ├── job-tabs/
│   │   │   ├── overview-tab.tsx    # Scores, sponsorship card, checklist
│   │   │   ├── pack-tab.tsx        # Resume tailor + ATS + answer bank
│   │   │   ├── discover-tab.tsx    # Search actions + referrer discovery
│   │   │   ├── referrers-tab.tsx   # Top 5–8 referrers + badges
│   │   │   ├── outreach-tab.tsx    # Generate/edit/copy messages
│   │   │   ├── speed-mode-tab.tsx  # Send assist with keyboard shortcuts
│   │   │   └── track-tab.tsx       # Status boards + reminders
│   │   └── ui/                     # 24 shadcn/ui components
│   ├── lib/
│   │   ├── auth.ts                 # NextAuth config (Google + Credentials)
│   │   ├── auth-helpers.ts         # getCurrentUser helper
│   │   ├── prisma.ts               # Prisma client singleton
│   │   ├── session-provider.tsx    # React session context
│   │   ├── normalize.ts           # Company name normalization
│   │   ├── sponsorship.ts         # Sponsorship likelihood engine
│   │   ├── ranking.ts             # Referrer ranking heuristics
│   │   ├── job-scoring.ts         # Job triage scoring (ROI)
│   │   ├── search-actions.ts      # LinkedIn/Google search URL generation
│   │   ├── csv-import.ts          # CSV parsing for contacts/sponsorship
│   │   ├── utils.ts               # shadcn cn() utility
│   │   ├── ai/
│   │   │   ├── provider.ts        # OpenAI abstraction layer
│   │   │   ├── extract-job.ts     # AI job extraction prompts
│   │   │   ├── generate-pack.ts   # AI pack generation
│   │   │   └── generate-outreach.ts  # AI outreach generation
│   │   └── inngest/
│   │       ├── client.ts          # Inngest client setup
│   │       └── functions.ts       # Background job definitions
│   └── __tests__/
│       ├── normalize.test.ts      # 17 tests — company name normalization
│       ├── sponsorship.test.ts    # 15 tests — sponsorship signal detection + scoring
│       ├── ranking.test.ts        # 14 tests — referrer ranking heuristics
│       ├── job-scoring.test.ts    # 5 tests — job triage ROI scoring
│       ├── note-length.test.ts    # 12 tests — outreach message length guardrails
│       ├── search-actions.test.ts # 10 tests — search URL generation + encoding
│       └── pack-validation.test.ts # 5 tests — no fabricated claims validation
├── vitest.config.ts
├── package.json
├── tsconfig.json
└── next.config.ts
```

## Setup

### Prerequisites

- **Node.js** ≥ 18
- **Docker** (for PostgreSQL)
- **OpenAI API Key** ([platform.openai.com](https://platform.openai.com))
- **Google OAuth credentials** (optional — for Google sign-in)

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL

```bash
docker compose up -d postgres
```

This starts PostgreSQL on port 5432 with:
- Database: `referralfinder`
- User: `referral`
- Password: `referral_dev`

### 3. Configure Environment

Create a `.env` file in the project root:

```bash
# Database
DATABASE_URL="postgresql://referral:referral_dev@localhost:5432/referralfinder?schema=public"

# NextAuth
NEXTAUTH_SECRET="generate-a-random-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth (optional — for Google sign-in)
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# OpenAI
OPENAI_API_KEY="sk-your-openai-api-key"

# Inngest (for background jobs — optional for dev)
INNGEST_SIGNING_KEY=""
INNGEST_EVENT_KEY=""
```

Generate a NextAuth secret:
```bash
openssl rand -base64 32
```

### 4. Initialize Database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed demo data
npm run seed
```

### 5. Run Tests

```bash
npm test
```

All 78 tests should pass across 7 test suites.

### 6. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Demo login:** `demo@referralfinder.dev` / `password123`

### (Optional) Start Inngest Dev Server

For background jobs (watchlist checks, auto-pack generation):

```bash
docker compose up -d inngest
```

The Inngest dev UI is available at [http://localhost:8288](http://localhost:8288).

## Keyboard Shortcuts (Speed Mode)

| Key | Action |
|-----|--------|
| `C` | Copy the most relevant note to clipboard |
| `O` | Open the referrer's LinkedIn profile |
| `N` | Next referrer |
| `P` | Previous referrer |
| `1` | Set status: Not Contacted |
| `2` | Set status: Requested |
| `3` | Set status: Accepted |
| `4` | Set status: Replied |
| `5` | Set status: Referred |
| `6` | Set status: Rejected |

## Database Models

| Model | Description |
|-------|-------------|
| `User` | Auth user (email/password or Google OAuth) |
| `StudentProfile` | 1:1 with User — school, degree, work auth, preferences |
| `ResumeBase` | Uploaded resume text + parsed bullets |
| `ResumeVersion` | Per-job tailored resume with diff metadata |
| `Company` | Normalized company with sponsorship summary |
| `SponsorshipEvidence` | Company/year/count petition records |
| `CompanyWatchlist` | User → Company watchlist for daily checks |
| `Job` | Source, URL, raw JD, extracted fields, scores |
| `Application` | Per-job application status tracking |
| `Contact` | Imported contacts (CSV, manual) |
| `Referrer` | Per-job referrer with rank, badges, status |
| `OutreachMessage` | Per-referrer messages (4 types) |
| `AnswerBank` | Reusable answer templates + variants |
| `JobPack` | Pack readiness flags + ATS data |
| `ReminderTask` | Scheduled follow-up reminders |

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register with email/password |
| POST | `/api/auth/[...nextauth]` | NextAuth handler |
| GET/POST | `/api/profile` | Get/update student profile |
| POST | `/api/profile/resume` | Upload base resume |
| POST | `/api/ai/extract-job` | AI extract fields from JD text |
| POST/GET | `/api/jobs` | Create/list jobs |
| GET/PATCH/DELETE | `/api/jobs/[id]` | Job CRUD |
| POST | `/api/ai/generate-pack` | Generate application pack |
| POST | `/api/contacts/import` | Import contacts from CSV |
| GET | `/api/referrers/recommend` | Recommend referrers for job |
| POST | `/api/referrers/bulk` | Bulk add referrers |
| PATCH | `/api/referrers/[id]` | Update referrer status |
| POST | `/api/ai/generate-outreach` | Generate outreach messages |
| PATCH | `/api/outreach/[id]` | Edit outreach message |
| POST | `/api/sponsorship/ingest` | Ingest sponsorship CSV data |
| GET | `/api/search-actions` | Generate search action links |
| POST | `/api/reminders/run` | Trigger reminder checks |
| POST | `/api/inngest` | Inngest webhook handler |

## Tests

78 unit tests across 7 suites:

| Suite | Tests | Coverage |
|-------|-------|----------|
| `normalize.test.ts` | 17 | Company name normalization, suffix removal, matching |
| `sponsorship.test.ts` | 15 | JD signal detection, score computation, clamping |
| `ranking.test.ts` | 14 | Referrer classification, badge generation, scoring |
| `job-scoring.test.ts` | 5 | ROI score ordering, component weights |
| `note-length.test.ts` | 12 | Message length guardrails (≤300/500 chars) |
| `search-actions.test.ts` | 10 | URL generation, encoding, type coverage |
| `pack-validation.test.ts` | 5 | No fabricated claims validation |

```bash
npm test          # Run all tests
npm run test:watch  # Watch mode
```

## Guardrails

- **"No LinkedIn automation. You stay in control."** — clear banner on all pages
- AI endpoints are rate-limited
- Input validation with Zod on all API routes
- No secrets stored in localStorage
- Users can export/delete all their data from Settings
- Resume tailoring refuses to create claims not supported by user's resume
- Outreach "cringe detector" flags messages that are too long, generic, or desperate
