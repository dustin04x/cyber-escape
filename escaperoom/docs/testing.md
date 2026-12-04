# Testing

Layers:
- Rust unit: domain validation, scoring, normalizers (pure, no DB) with proptest.
- Rust integration: API endpoints against test Postgres (sqlx), session lifecycle, locking/concurrency.
- Frontend unit/component: Vitest + RTL, zod schemas, reducers.
- E2E: Playwright against full stack; resume/restart; no secret leakage via network inspection; axe-core a11y.
- Security tests: cookie flags, rate limits, origin check, RLS.

Acceptance (MVP): new visitor can read briefing, enter, solve all 3, see score+debrief, refresh/resume, restart. No answer key/spec/unrevealed hint/locked content reachable from browser (automated). Security gates pass.
