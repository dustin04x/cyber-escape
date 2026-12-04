# Database

Supabase PostgreSQL, schemas `cyber` (public-ish content + state) and `cyber_private` (secrets/hints/specs). Migrations in `backend/migrations`, forward-only. Role `cyber_api` least-privilege.

## Tables (key)
- `missions(id, slug, title, time_bonus_full_seconds, time_bonus_zero_seconds)`
- `puzzles(id, mission_id, slug, position, category)`
- `sessions(id uuid, mission_id, status, started_at, last_seen_at, completed_at, token_hash bytea, ip_hash bytea)`
- `session_puzzle_progress(session_id, puzzle_id, state, wrong_attempts, revealed_hint_mask, solved_at)`
- `attempts(id, session_id, puzzle_id, submitted_at, correct bool, matched_count int)`
- `scores(session_id pk, total, rating, created_at)`
- `cyber_private.validation_specs(puzzle_id, spec_json jsonb)`
- `cyber_private.hints(puzzle_id, tier, text)`

## Constraints
- FKs with ON DELETE CASCADE from session.
- CHECK states: locked/active/solved.
- Unique (mission_id, position), (session_id, puzzle_id).
- Immutability triggers: scores row immutable after insert; attempts append-only.

## Indexes
- sessions(token_hash) unique; sessions(last_seen_at) for purge.
- session_puzzle_progress(session_id, puzzle_id) pk.
- attempts(session_id, puzzle_id, submitted_at).

## RLS and grants
- RLS enabled on all tables; role `cyber_api` has SELECT/INSERT/UPDATE on needed tables, no DELETE except purge job role.
- `cyber_private` not granted to `cyber_api` for direct SELECT; accessed via SECURITY DEFINER functions or backend with owner connection (decide in implementation). For MVP backend connects as owner for private reads? Prefer function wrappers.

## Migrations
- sqlx migrate; RUN_MIGRATIONS false in prod; explicit job.

## Retention/purge
- Recommended: delete sessions older than 30 days nightly via scheduled SQL; not MVP blocker.
