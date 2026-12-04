# PGlite (in-process Postgres for tests)

Project-local skill, written by Franky on 2026-12-01 with `add-tech-skill`. Candidate for the shared `skills/` folder.

## Purpose

Run the real migrations on a real Postgres engine inside the test process, with no network, no account and no container.

## When to Use

Tests of migrations, grants, Row Level Security, `security definer` functions and the data layer.

## Inputs

`supabase/migrations/*.sql`, `supabase/seed.sql`.

## Workflow

1. `import { PGlite } from '@electric-sql/pglite'`, `new PGlite()` for a fresh in-memory database, `db.exec(sql)` for scripts, `db.query(sql, params)` for rows.
2. Create the stand-in roles before the migrations: `anon`, `authenticated` (nologin) and `service_role` (nologin, `bypassrls`). Mimic Supabase's default grants first (`alter default privileges in schema public grant all on tables to anon, authenticated, service_role`, same for functions) so the migration's revokes are really tested.
3. Act as a role with `set role anon` ... `reset role`. Always `reset role` in a `finally`.
4. A role with `bypassrls` still needs table grants. Test that too.
5. One connection runs one statement at a time, so a concurrency test here shows the statement is correct when interleaved, not that Postgres row locks work across connections.
6. Run test files that use it with `// @vitest-environment node`.

## Required Context

Verified on 2026-12-01 with PGlite 0.6.1 in this repository: roles, `set role`, grants, row level security policies and `security definer` all behave as in Postgres (`permission denied for table`, error code 42501; policy filtering).

## Outputs

`tests/server/*.test.ts` using a helper that builds the stand-in Supabase database.

## Validation

A table without a grant gives 42501 to the role. A table with a grant and an RLS policy filters rows.

## Boundaries

- Not Supabase. PostgREST, Auth, Realtime, the `supabase_realtime` publication, extensions and the platform's own roles are not there. Say so wherever the tests are described.
- pgTAP tests, if any, cannot run here.

## Escalation

If a migration needs something PGlite lacks, keep the test for the rest and list the gap.
