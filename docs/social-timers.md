# CubePace Social Timers — Engineering Notes

> **Read this document before modifying Google login, Supabase sync, public timers, profiles, RLS policies, rate limits, or future race features.**

## Feature summary

CubePace started as a local-first speedcubing timer. Solves live in browser IndexedDB and guest mode does not require an account. The social-timers feature adds:

- Google login via Supabase Auth
- Per-user cloud solve sync when signed in
- Opt-in public timer profiles (private by default)
- A signed-in Community view showing public profiles and their event stats/history
- Database-enforced rate limiting and Row Level Security

Anonymous users never write or read social tables. Guest timing remains local-only.

## Auth and configuration

### Required public configuration

```text
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase anon/public/publishable key>
```

- Local development: `apps/web/.env.local`
- GitHub deployment: repository Variables with the same names
- Docker: passed as build arguments in `apps/web/Dockerfile` and `.github/workflows/deploy.yml`

The anon key is public client configuration. Never put the Supabase service-role/secret key in `NEXT_PUBLIC_*` or in the browser.

If the values are missing, `isSupabaseConfigured` is false and the login/community UI is hidden.

### Google OAuth / Supabase setup

1. Create a Web application OAuth client in Google Cloud Console.
2. Authorized JavaScript origins:
   - `http://localhost:3000`
   - `https://cubepace.com`
   - `https://www.cubepace.com`
   - `https://cubepace-web-rg3ra4fera-as.a.run.app`
3. Authorized redirect URI:
   - `https://<project-ref>.supabase.co/auth/v1/callback`
4. Supabase Dashboard → Authentication → Providers → Google:
   - Enable Google
   - Add Client ID and Client Secret
5. Supabase Authentication → URL Configuration:
   - Site URL: `https://cubepace.com`
   - Redirect URLs: app origins with `/**`
6. Use the Supabase anon/public key for `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### Auth flow

- `apps/web/lib/supabase.ts` creates the browser Supabase client with PKCE.
- `apps/web/components/AuthProvider.tsx` owns:
  - Session restoration via `getSession()`
  - `onAuthStateChange` subscription
  - `signInWithGoogle()` using `signInWithOAuth({ provider: "google" })` and `redirectTo: window.location.origin`
  - `signOut()`
  - Profile upsert with display name and avatar metadata
- `apps/web/components/AuthMenu.tsx` renders:
  - “Sign in with Google” button
  - Account menu (`<details>`) with avatar, name, email, and sign out
- Email is shown only in the user's own account menu; it is not stored in `profiles`.

## Database schema

Migrations live in `supabase/migrations/`. Apply them in order on new environments.

### `profiles`

| Column | Notes |
| --- | --- |
| `id` | `uuid` primary key, references `auth.users(id)` on delete cascade |
| `display_name` | Google display name |
| `avatar_url` | Google avatar URL |
| `is_public` | Private by default (`false`); opt-in sharing |
| `created_at`, `updated_at` | timestamps |

RLS is enabled:

- `SELECT`: authenticated users can see public profiles or their own profile
- `INSERT`: user ID must equal `auth.uid()`
- `UPDATE`: user ID must equal `auth.uid()`
- No anonymous policies

Table grants are handled by `20261231_authenticated_grants.sql`: `authenticated` gets `SELECT/INSERT/UPDATE/DELETE`, `service_role` gets table access, and `anon` is explicitly revoked. RLS alone is not enough if table privileges are missing — missing grants surface as `permission denied for table profiles`.

### `cloud_solves`

| Column | Notes |
| --- | --- |
| `id` | local solve ID |
| `user_id` | `auth.users` UUID |
| `event` | CubeEvent ID |
| `scramble` | scramble string |
| `time_ms` | integer milliseconds |
| `penalty` | `none`, `+2`, or `dnf` |
| `created_at` | original solve timestamp |
| `uploaded_at` | server insert timestamp for rate limiting |
| primary key | `(user_id, id)` |

RLS is enabled:

- `SELECT`: own solves or solves belonging to a public profile
- `INSERT` / `UPDATE` / `DELETE`: only rows where `user_id = auth.uid()`
- No anonymous policies

### Cloud solve retention and plans

`20261231_cloud_solve_limits.sql` adds:

- `user_plans` table: `user_id`, `tier` (`free`/`pro`), `max_solves_per_event` (default `500`)
- RLS on `user_plans`: authenticated users can read only their own plan; writes are service-role-only
- Index `cloud_solves_user_event_created_idx` on `(user_id, event, created_at desc)`
- `cloud_solves_retention_limit` after-insert trigger that keeps only the latest `max_solves_per_event` solve rows per user/event using a per-user/event advisory lock
- Free default: 500 solves per event (aligned with local IndexedDB cap)
- Paid plans can raise `max_solves_per_event`; update `user_plans` only from trusted server/service-role code (Stripe webhook etc.)

Cloud fetch in `cloudSync.ts` now paginates through all of a user's rows (up to 20,000) instead of a single global 2,000-row limit. Community viewer fetches only the selected event (up to 500 rows) when selecting a profile or changing event.

### Rate limiting

`20261231_rate_limits.sql` adds:

- `uploaded_at` and `(user_id, uploaded_at)` index
- `enforce_cloud_solve_insert_rate_limit()` trigger function
- Before-insert trigger `cloud_solves_insert_rate_limit`
- Limit: **120 solve inserts per user per minute**
- Uses `pg_advisory_xact_lock` per user to avoid concurrent count races
- Solves older than 5 minutes at upload time are treated as backlog and exempt from the fresh-write count
- Raises Postgres error code `P0001` with message “Cloud sync rate limit exceeded…”

If changing limits, update the migration and document the new value here.

## Sync behavior

### Local-first storage

- `apps/web/lib/solveStore.ts` persists solves in IndexedDB (`cubetimer` DB, `solves` store).
- Guest users keep using IndexedDB only.
- `MAX_SOLVES_PER_EVENT` is 500.
- `replaceSolves()` replaces the local store after cloud sync.

### On sign-in

When `supabase` and `user.id` are available, `Timer.tsx`:

1. Loads local IndexedDB solves.
2. Upserts them to `cloud_solves` with composite conflict `user_id,id`.
3. Fetches all cloud solves newest-first using 1,000-row pagination (up to 20,000).
4. Replaces local state and IndexedDB with the fetched cloud list.
5. Falls back to local solves if sync fails.

Cloud retention is enforced server-side after insert (500 per event by default). Local IndexedDB still caps each event at 500; paid-tier local caps will need to be raised alongside cloud plan limits.

### Mutations while signed in

- New solve: writes local IndexedDB, uploads/upserts to `cloud_solves`
- Penalty change (`+2` / DNF): updates local and upserts cloud row
- Delete solve: deletes local row and cloud row for current user
- Session reset: clears local event and deletes all cloud rows for current user/event

Cloud errors are intentionally non-blocking so timing continues offline; local data remains authoritative until a later sync.

### Known sync limitations

- No realtime subscription for own solves yet
- No offline deletion/penalty queue; failed mutations retry only via local state on next login sync
- Cloud is not merged field-by-field; local upsert wins on ID conflicts
- Logging out does not clear local IndexedDB cache
- Concurrent edits from multiple devices are last-write-ish, not CRDT/conflict-aware

## Community timers UI

`apps/web/components/CommunityTimers.tsx`

- Hidden entirely when Supabase is not configured
- Signed out: shows a login prompt only
- Signed in:
  - “Share my timer publicly” checkbox updates `profiles.is_public`
  - Lists public profiles via RLS (`is_public = true`)
  - Selecting a profile fetches up to 500 solves for that user
  - Event dropdown defaults to 3x3
  - Shows Best, Ao5, Ao12, solve count, and latest 20 solves
- Viewer login is required by both UI and RLS
- Public profile rows do not include email addresses
- No anonymous public-link route exists yet

## Files map

- `apps/web/lib/supabase.ts` — browser Supabase client/env config
- `apps/web/components/AuthProvider.tsx` — auth context and session lifecycle
- `apps/web/components/AuthMenu.tsx` — login button and account dropdown
- `apps/web/lib/cloudSync.ts` — cloud row mapping, upsert/fetch/delete helpers
- `apps/web/lib/solveStore.ts` — IndexedDB persistence and replacement
- `apps/web/components/Timer.tsx` — local timer plus signed-in sync hooks
- `apps/web/components/CommunityTimers.tsx` — public profiles and selected timer view
- `apps/web/app/page.tsx` — wraps page in `AuthProvider` and renders Community section
- `supabase/migrations/20261231_social_timers.sql` — tables, indexes, RLS
- `supabase/migrations/20261231_rate_limits.sql` — upload timestamp and rate-limit trigger
- `supabase/migrations/20261231_authenticated_grants.sql` — authenticated table grants and anon revokes
- `supabase/migrations/20261231_feedback.sql` — feedback table, RLS, grants, rate limit
- `supabase/migrations/20261231_feedback_min_length.sql` — allow short feedback messages
- `supabase/migrations/20261231_cloud_solve_limits.sql` — user plans, per-event retention trigger, compound index
- `apps/web/components/FeedbackForm.tsx` — signed-in in-app feedback form
- `README.md` — setup and feature documentation
- `docs/social-timers.md` — this document

## Feedback form

`/support` includes `FeedbackForm.tsx` backed by `public.feedback`.

- Requires Google login; anonymous feedback inserts are denied
- Categories: `feedback`, `bug`, `feature`
- Message length: 1–4000 characters
- Rate limit: 5 submissions per user per 10 minutes via `feedback_rate_limit` trigger
- RLS: authenticated users can insert/read only their own feedback
- Table grants: `authenticated` has `SELECT, INSERT`; `anon` revoked; `service_role` has all
- `AuthProvider` is mounted in the root layout so support/share pages can use auth
- `support@cubepace.com` remains available as a fallback contact

## Future race feature (not implemented yet)

Planned tables:

- `races`: `id`, `host_user_id`, `event`, `scramble`, `room_code`, `status`, `expires_at`, `created_at`
- `race_participants`: `race_id`, `user_id`, `joined_at`
- `race_attempts`: `race_id`, `user_id`, `time_ms`, `penalty`, `submitted_at`

Design constraints:

- All race create/join/submit actions require Google login
- Host creates race with one shared scramble; participants use the same scramble
- Use Supabase Realtime Presence/Broadcast for live room updates
- Host/participant actions should use RPC functions with auth checks and rate limits
- Rate-limit race creates/joins/submissions separately from `cloud_solves`
- Never expose emails or private profile data
- Use room codes/short links that still require sign-in to join

## Setup checklist for a fresh environment

1. Configure Supabase Google OAuth provider and redirect URLs.
2. Apply migrations in order:
   ```bash
   psql "$DATABASE_URL" \
     -f supabase/migrations/20261231_social_timers.sql \
     -f supabase/migrations/20261231_rate_limits.sql \
     -f supabase/migrations/20261231_authenticated_grants.sql \
     -f supabase/migrations/20261231_feedback.sql \
     -f supabase/migrations/20261231_feedback_min_length.sql \
     -f supabase/migrations/20261231_cloud_solve_limits.sql
   ```
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` locally and to GitHub Variables.
4. Rebuild/redeploy so Docker build receives the public Supabase values.
5. Verify:
   - `yarn typecheck`
   - Production Docker build
   - Sign in with Google
   - Add a solve and confirm `cloud_solves` row appears
   - Toggle public sharing and view profile from another signed-in account
   - Confirm anonymous Supabase access fails via RLS

## Rules for AI agents

1. Read this document before changing social-timer code or SQL.
2. Keep all social tables authenticated-only unless a deliberate public-link design is approved.
3. Never expose service-role keys or emails in client/public tables.
4. Keep migrations idempotent and update this document when schema, rate limits, or sync semantics change.
5. Run `yarn typecheck` and a Docker build after web changes; verify SQL migrations against Supabase.
