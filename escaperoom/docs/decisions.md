# Decisions

## ADRs (selected)
- D-005: Phase 0 spike for cookie forwarding; fallback Next Route Handler proxy.
- D-007: Supabase used purely as managed Postgres.
- D-010: Soft timer (no game over); time affects only time bonus.
- D-011: Single Rust instance for MVP; in-memory rate limiter.
- D-012: CSS Modules + custom properties, no Tailwind.
- D-013: React Context + useReducer; no state library.
- D-014: Runtime-checked sqlx queries.
- D-015: Migrations in backend/migrations.

## Assumptions
- A-07: Main app is Next.js App Router; not inspected.
- A-08: Integration by copying feature folder + wrappers.
- Single mission MVP; English UI; same-origin proxy; single Rust instance; Supabase as Postgres.

## Unresolved decisions (label U-xx)
- U-02: Supabase connection mode (direct/session/transaction pooler).
- U-03: Localization strategy (locale columns later).
- U-04: Repo privacy / strip Appendix A before publishing.
- U-05: Shared venue IP rate-limit defaults.
- U-06: Confirm integration approach with AMAN.
- U-10: Font choice.

## Scoring correction
Puzzle minimum 95; total minimum 285 (not 385). Formula: 300 - 10*min(wrong,10) - sum(hint costs); min 95.

## Puzzle 2 objective clarification
Recover plaintext, identify cipher type, extract passphrase. Cipher alias set; passphrase uppercased and non-alphanumerics stripped.

## Implementation estimate assumptions
35-40 dev-hours; 14-18 elapsed with 3 parallel; planning estimate not commitment.
