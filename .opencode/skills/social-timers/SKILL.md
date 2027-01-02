---
name: cubetimer-social-timers
description: Use when working on CubePace Google login, Supabase Auth, solve cloud sync, public profiles/timers, feedback form, RLS, rate limits, or future race features. MUST read cubetimer/docs/social-timers.md before making changes.
license: MIT
metadata:
  project: cubetimer
  docs: docs/social-timers.md
---

# CubePace Social Timers

## Mandatory first step

Before editing any file or SQL related to Google login, Supabase Auth, `profiles`, `cloud_solves`, RLS, rate limits, public timers, or races, read:

`/Users/yudanis/Tutorial/AI/Heal Ops/cubetimer/docs/social-timers.md`

Do not implement social-timer changes from assumptions or old context. The doc is the source of truth for schema, policies, sync behavior, and limitations.

## Working rules

- Keep `profiles` and `cloud_solves` authenticated-only unless a documented public-link design is approved.
- Never add a Supabase service-role/secret key to browser code or `NEXT_PUBLIC_*`.
- Do not store email addresses in public profile tables.
- Keep SQL migrations idempotent; apply and verify them against Supabase.
- Update `docs/social-timers.md` when changing schema, sync semantics, rate limits, or UI behavior.
- Verify web changes with `yarn typecheck` and a production Docker build using Supabase build args.
- Follow the existing `AuthProvider`, `CommunityTimers`, `cloudSync`, and `solveStore` architecture rather than duplicating auth clients.

## Key files

- `cubetimer/docs/social-timers.md`
- `cubetimer/supabase/migrations/`
- `cubetimer/apps/web/lib/supabase.ts`
- `cubetimer/apps/web/components/AuthProvider.tsx`
- `cubetimer/apps/web/components/AuthMenu.tsx`
- `cubetimer/apps/web/components/CommunityTimers.tsx`
- `cubetimer/apps/web/lib/cloudSync.ts`
- `cubetimer/apps/web/lib/solveStore.ts`
- `cubetimer/apps/web/components/Timer.tsx`
- `cubetimer/apps/web/components/FeedbackForm.tsx`
- `cubetimer/supabase/migrations/20261231_feedback.sql`
- `cubetimer/supabase/migrations/20261231_cloud_solve_limits.sql`
