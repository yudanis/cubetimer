# CubePace

A local-first Rubik's Cube speedcubing timer for 2x2 through 7x7, built as a monitored application for the HealOps self-healing MVP.

## Features

- WCA event selector: 2x2, 3x3, 3x3 OH, 3x3 BLD, 3x3 MBLD, 4x4, 4x4 BLD, 5x5, 5x5 BLD, 6x6, 7x7, Clock, Megaminx, Pyraminx, Skewb, Square-1, and FTO
- 3x3 MBLD generates two numbered 3x3 scrambles per attempt
- WCA-style scrambles using the same move notation sets as TNoodle-WCA-1.2.3
- Mobile-friendly compact event combobox and responsive layout
- Hold-to-ready timer: hold Space — or press and hold the timer on touch devices — for 300ms until green, then release to start; press Space or tap to stop
- Session statistics per event: best time, Ao5, Ao12, and solve count
- Progress graph per event with solve times, rolling Ao5, and PB progression
- Copy current scramble or any history solve scramble to the clipboard
- Share a result page with time, scramble, and PB status through the Web Share API, with clipboard fallback
- Practice page at `/practice` with Cross, F2L, OLL, and PLL modes and per-case stats/history
- Feedback & support page at `/support` with signed-in in-app feedback form, email contact, and FAQ
- Google sign-in via Supabase Auth with account menu
- Per-user cloud solve sync when signed in, plus opt-in public timers with per-user stats and history
- Installable PWA with offline support after the first online visit (cached app shell, scripts, and styles)
- Per-event history with `+2`, DNF, copy scramble, and delete controls
- Per-event session reset
- Local-first persistence in IndexedDB with automatic migration from legacy `localStorage` data
- Rolling retention of the latest 500 solves per event to keep practice data lightweight
- NestJS API foundation with health, solve persistence, Prisma, PostgreSQL, and Sentry instrumentation

## Tech Stack

- **Web:** Next.js 14, React 18, TypeScript
- **API:** NestJS 10, Prisma 5, PostgreSQL 16
- **Shared:** `@cubetimer/shared` workspace for event metadata, scramble generation, timing, statistics, and progress series
- **Monitoring:** Sentry for web and API, with a development-only test error endpoint
- **Package manager:** Yarn workspaces

## Project Structure

```text
cubetimer/
├── apps/
│   ├── api/                  # NestJS API
│   └── web/                  # Next.js timer UI
├── packages/
│   └── shared/               # Shared types, scrambles, and stats helpers
├── prisma/                   # PostgreSQL schema and migrations
├── docker-compose.yml        # PostgreSQL on port 5433
├── .env.example              # Required environment variables
└── package.json              # Workspace scripts
```

## Prerequisites

- Node.js 20 or newer (the repo includes `.nvmrc` for Node 24)
- Yarn 1.x
- Docker, or a local PostgreSQL instance

## Getting Started

1. Install dependencies:

```bash
yarn install
```

2. Create the environment file:

```bash
cp .env.example .env
```

3. Start PostgreSQL:

```bash
yarn db:up
```

4. Generate the Prisma client and apply migrations:

```bash
yarn prisma:generate
yarn prisma:migrate
```

5. Start the API and web app in separate terminals:

```bash
yarn dev:api
```

```bash
yarn dev:web
```

Open `http://localhost:3000` for the timer. The API listens on `http://localhost:4001`.

## Environment Variables

Core values live in `.env`:

```bash
PORT=4001
DATABASE_URL=postgresql://cubetimer:cubetimer@localhost:5433/cubetimer?schema=public
NEXT_PUBLIC_API_URL=http://localhost:4001
ENABLE_TEST_ERRORS=true
```

Sentry is optional. Configure `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, and `SENTRY_RELEASE` for the API, and the corresponding `NEXT_PUBLIC_SENTRY_*` values in `apps/web/.env.local` for the web app.

Never commit `.env` files or real secrets.

## Scramble Generation

CubePace generates WCA-style random-move scrambles for the supported events:

| Event | Scramble Length | Allowed Moves |
| --- | ---: | --- |
| 2x2 | 11 | Outer `R/U/F` |
| 3x3, 3x3 OH, 3x3 BLD | 20 | Outer `R/U/F/L/D/B` |
| 3x3 MBLD | 2 × 20 | Two numbered 3x3 scrambles |
| 4x4, 4x4 BLD | 40 | Outer all faces; 2-layer wide `Rw/Uw/Fw` |
| 5x5, 5x5 BLD | 60 | Outer all faces; 2-layer wide all faces |
| 6x6 | 80 | Outer all faces; 2-layer wide all faces; 3-layer wide `3Rw/3Uw/3Fw` |
| 7x7 | 100 | Outer all faces; 2-layer wide all faces; 3-layer wide all faces |
| Clock | 14 turns | `U/R/D/L/ALL/UR/DR/DL/UL`, `x y2` flip |
| Megaminx | 7 × 11 | `R++/R--`, `D++/D--`, line-ending `U/U'` |
| Pyraminx | 8 + tips | `U/L/R/B` with tips `u/l/r/b` |
| Skewb | 11 | `U/L/R/B` |
| Square-1 | 12 | `(top, bottom) /` turns |
| FTO | 28 | `U/D/F/B/L/R/BL/BR` |

This follows TNoodle-style notation and move sets, with random-move generation rather than TNoodle's random-state algorithms. For 4x4–7x7, generated scrambles are rejected and retried when any face's center would be at least two-thirds solved. Variant events reuse the same scramble rules as their base puzzle.

## Practice Modes

Open `/practice` from the topbar **Practice** link. Practice solves are stored separately per practice case (preserving the main WCA timer stats).

| Mode | What it provides |
| --- | --- |
| Cross | Fresh 3x3 scramble; time solving the cross |
| F2L | Basic right/left insert, front-right pair, and corner-in-slot cases |
| OLL | Sune, Anti-Sune, T shape, and Double Sune cases |
| PLL | T-perm, Y-perm, Ua-perm, and Ub-perm cases |

For F2L/OLL/PLL cases, the practice scramble is generated from the inverse of the case's solution algorithm, so applying the algorithm solves the cube. Each case has its own event ID, PB/Ao5/Ao12, history, and progress chart. Practice solves also sync for signed-in users; community public timers remain focused on WCA events.

## SEO & Google Search

The web app includes technical SEO:

- Canonical site URL defaults to `https://cubepace.com` (`NEXT_PUBLIC_SITE_URL` can override it at build time)
- Root metadata: title template, description, keywords, canonical, Open Graph, Twitter cards
- `public/og-image.png` (1200x630 social preview)
- JSON-LD `WebApplication` structured data
- `app/robots.ts` → `/robots.txt` with sitemap URL
- `app/sitemap.ts` → `/sitemap.xml` for `/`, `/practice`, and `/support`
- Shared result pages are `noindex, nofollow`

To appear in Google search:

1. Make sure `https://cubepace.com` is actually pointed at the app (custom domain mapping/DNS active over HTTPS)
2. Open Google Search Console → add a **Domain** property for `cubepace.com`
3. Verify via the DNS TXT record provided by Search Console
4. Submit the sitemap: `https://cubepace.com/sitemap.xml`
5. Use URL Inspection → Request indexing for `/`, `/practice`, and `/support`
6. Wait for Google to crawl and index; rankings still depend on content quality, relevance, and backlinks

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `GET` | `/solves?sessionId=...` | List recent solves, optionally filtered by session |
| `POST` | `/solves` | Create a solve (`scramble`, `timeMs`, `penalty`, `sessionId`) |
| `GET` | `/debug/error` | Trigger a demo error when `ENABLE_TEST_ERRORS=true` |

The timer stores solves locally in IndexedDB, with a rolling 500-solve limit per event. The API and Prisma schema remain available for future server-side persistence or explicit sync.

## Scripts

Run scripts from the repository root:

| Command | Description |
| --- | --- |
| `yarn dev:web` | Start Next.js web app on port 3000 |
| `yarn dev:api` | Start NestJS API with watch mode on port 4001 |
| `yarn build` | Build web and API for production |
| `yarn typecheck` | Typecheck web and API |
| `yarn prisma:generate` | Generate the Prisma client |
| `yarn prisma:migrate` | Run Prisma migrations in development |
| `yarn db:up` | Start PostgreSQL with Docker Compose |
| `yarn db:down` | Stop PostgreSQL |

## Deploying to Cloud Run

Infrastructure lives in `infra/terraform/`. The stack uses:

- Cloud Run for the web app and API in `asia-southeast1` (Singapore)
- Artifact Registry for Docker images in `asia-southeast2` (Jakarta)
- Secret Manager for the external Postgres `DATABASE_URL`
- GitHub Actions + Workload Identity Federation for deployment on pushes to `main`
- GCS for Terraform remote state
- A Cloud Run job (`cubepace-migrate`) to run Prisma migrations

### 1. Prerequisites

Enable billing on the GCP project, install Terraform, and create the Terraform state bucket once:

```bash
brew install hashicorp/tap/terraform

gcloud storage buckets create gs://cubepace-tfstate \
  --project=cubepace \
  --location=asia-southeast2 \
  --uniform-bucket-level-access

gcloud storage buckets update gs://cubepace-tfstate --versioning
```

If the bucket name is unavailable, choose another globally unique name and update both `tf_state_bucket` and the backend in `infra/terraform/versions.tf`.

### 2. Create the database secret

Create a free Postgres database on Neon or Supabase, then store its connection string in Secret Manager:

```bash
gcloud services enable secretmanager.googleapis.com --project=cubepace

gcloud secrets create cubepace-database-url \
  --project=cubepace \
  --replication-policy=automatic

printf '%s' 'postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require' \
  | gcloud secrets versions add cubepace-database-url \
      --project=cubepace \
      --data-file=-
```

### 3. Bootstrap infrastructure

```bash
cd infra/terraform
terraform init
terraform apply -var="manage_workloads=false"
```

The first apply creates APIs, Artifact Registry, service accounts, Secret Manager access, the deployment service account, and Workload Identity Federation. `manage_workloads=false` defers the Cloud Run services until the first images are pushed.

Configure these GitHub Actions repository **Variables** (Settings → Secrets and variables → Actions → Variables) from the Terraform outputs:

```bash
terraform output -raw github_workload_identity_provider
terraform output -raw github_deployer_service_account
```

- `GCP_WORKLOAD_IDENTITY_PROVIDER`
- `GCP_DEPLOYER_SERVICE_ACCOUNT`

### 4. Deploy on merge to `main`

Merge a change to `main`; `.github/workflows/deploy.yml` then:

1. Builds and pushes the web and API images to Artifact Registry
2. Applies Terraform with the new image tags
3. Executes the Prisma migration job

The API is private by default (`api_public = false`). To expose it publicly, set `api_public = true` in `variables.tf`.

## Google Login (Supabase Auth)

The account button appears when these public values are present at build time:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
```

1. In Google Cloud Console → **APIs & Services → Credentials**, create a **Web application** OAuth client.
2. Set Authorized JavaScript origins:
   - `http://localhost:3000`
   - `https://cubepace.com`
   - `https://www.cubepace.com`
   - `https://cubepace-web-rg3ra4fera-as.a.run.app`
3. Set Authorized redirect URI to your Supabase callback:
   - `https://<project-ref>.supabase.co/auth/v1/callback`
4. In Supabase Dashboard → **Authentication → Providers → Google**, enable Google and paste the client ID and secret.
5. In Supabase **Authentication → URL Configuration**, set Site URL to `https://cubepace.com` and add the app URLs above to Redirect URLs.
6. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `apps/web/.env.local` for local development and as GitHub repository **Variables** for deployment, then redeploy.

If the values are not configured, the sign-in button is hidden and the app remains a local guest timer.

## Cloud Sync & Public Timers

See [`docs/social-timers.md`](docs/social-timers.md) for the full architecture, RLS policies, sync semantics, rate limits, and future race design.

Apply the database migration once in Supabase:

```bash
psql "$DATABASE_URL" \
  -f supabase/migrations/20261231_social_timers.sql \
  -f supabase/migrations/20261231_rate_limits.sql \
  -f supabase/migrations/20261231_authenticated_grants.sql \
  -f supabase/migrations/20261231_feedback.sql \
  -f supabase/migrations/20261231_feedback_min_length.sql \
  -f supabase/migrations/20261231_cloud_solve_limits.sql
```

Or paste all migration files into the Supabase SQL Editor in order.

When a user signs in with Google:

- Local solves are uploaded and merged into the user's `cloud_solves` rows
- New solves, penalties, deletes, and session resets sync to Supabase
- A private `profiles` row is created with display name and avatar only
- The account menu toggles **Share my timer publicly** (off by default)
- Signed-in users can view public profiles, their best/Ao5/Ao12, and solve history

Row Level Security ensures users can only modify their own solves and profiles, and all social tables are authenticated-only (no anonymous access). Public profiles are private by default and only shown after opt-in. Cloud solve inserts are rate-limited to 120 per user per minute, while older backlog uploads are exempt. Each user retains the latest 500 cloud solves per event by default; this is enforced in Postgres and can be raised per user through the service-role-managed `user_plans` table. Viewer login is required for the community list; email addresses are not stored in public profiles.

### Feedback form

The `/support` page includes a signed-in feedback form stored in Supabase `feedback` table. It requires Google login to prevent anonymous spam, allows 5 submissions per user per 10 minutes, and supports general feedback, bug reports, and feature requests. Email `support@cubepace.com` remains available as a fallback.

## HealOps / Sentry Monitoring

Both apps initialize Sentry when a DSN is configured. The API exposes `GET /debug/error` so HealOps demos can generate a real server error; it is disabled unless `ENABLE_TEST_ERRORS=true`.

## License

No license has been added yet.
