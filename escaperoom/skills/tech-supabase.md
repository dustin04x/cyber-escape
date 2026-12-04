# Supabase (Postgres, Row Level Security, API keys)

Project-local skill, written by Franky on 2026-12-01 with `add-tech-skill`. Candidate for the shared `skills/` folder.

## Purpose

Use Supabase Postgres as a small shared store (counters, moderated items, spend caps, flags) for an anonymous site, with the browser read-only and every write behind a server route.

## When to Use

Any migration, policy, server data module or browser read in this build.

## Inputs

- `docs/design.md` of the design folder, section "Shared memory on Supabase".
- `supabase/migrations/*.sql`, `supabase/seed.sql`.

## Workflow

1. Enable Row Level Security on every table in an exposed schema. With a publishable key and no policy, nothing is readable.
2. Revoke the default grants, then grant back only what a role needs. On existing projects new tables in `public` start with all privileges for `anon`, `authenticated` and `service_role`, and adding a policy does not take them back. A missing grant fails with error `42501` before any policy runs.
3. Write one policy per operation and name the roles with `to`. Here the browser only gets `select`.
4. Functions that write are `security definer` with `set search_path = ''` and schema-qualified names. Revoke `execute` from `public`, `anon` and `authenticated`, grant it to `service_role` only. A `security definer` function in an exposed schema is callable over the Data API by whoever holds execute.
5. Keys. Publishable key (`sb_publishable_...`) maps to `anon`, is safe in the browser. Secret key (`sb_secret_...`) maps to `service_role`, bypasses RLS, never in a browser, never with the browser prefix (`NEXT_PUBLIC_` here). Legacy `anon` and `service_role` JWT keys still work and are planned for deprecation in early 2027. Read the new name first and fall back to the old.
6. Variable names from the docs: browser `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; server `SUPABASE_URL`, `SUPABASE_SECRET_KEY`. Send keys in the `apikey` header (they are not JWTs).
7. Use the Supabase client over HTTPS from serverless functions (no connection pool to manage). `auth: { persistSession: false, autoRefreshToken: false }` on the server.
8. A secret key used from a browser User-Agent is rejected with 401 by Supabase. Do not try.
9. Atomic counters are one statement (`insert ... on conflict do update ... where count < cap returning`), never read-then-write.
10. Free projects pause after about a week of low activity. Say so to the owner.

## Required Context

- API keys: https://supabase.com/docs/guides/api/api-keys (checked 2026-12-01)
- Row Level Security and default grants: https://supabase.com/docs/guides/database/postgres/row-level-security (checked 2026-12-01)
- Migrations and seed: https://supabase.com/docs/guides/local-development/database-migrations
- Securing the Data API and RPC exposure: https://supabase.com/docs/guides/api/securing-your-api (not read in full, check before relying on RPC defaults)

## Outputs

Migrations, seed, a bundled `supabase/bundle.sql`, a server data module, tests.

## Validation

- Every table has RLS enabled (catalog query).
- As a stand-in `anon`: reads return only what the policy allows, every write fails.
- Server-only functions fail for `anon` and `authenticated`, pass for `service_role`.
- No secret name in the built client files.

## Boundaries

- Tests use an in-process Postgres with stand-in roles. They prove policy logic, not Supabase's own role setup, Realtime or PostgREST.
- No accounts, no Supabase Auth (not even anonymous sign-ins), no Storage, no identifiers.
- Never create or read a real `.env`.

## Escalation

If Supabase renames keys again, or the RPC exposure defaults differ from what is written here, follow the current docs and tell the owner.
