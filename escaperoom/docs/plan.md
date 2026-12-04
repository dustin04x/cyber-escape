# Plan

## 1. Objective

Deliver a complete, independently runnable Cyber Escape module (Next.js + Rust + Supabase Postgres) satisfying the AMAN Technologies requirements, structured so it can be integrated into the team's main Nuit de l'Info application with minimal restructuring.

AMAN requirements and how they are met:

| AMAN requirement | Met by |
|---|---|
| A Cyber Escape Challenge section in the final main app | Self-contained feature module + route group `/cyber-escape` (architecture §10) |
| One mission with two or three cybersecurity puzzles | Mission `operation-blackout`, 3 puzzles |
| Submit answers and receive validation | `POST /v1/puzzles/{slug}/attempts`, validated server-side |
| Integrated into the main app | Phase 7 integration-readiness review; actual integration is out of scope for this plan |
| 2D/3D and animations are optional bonuses | Light 2D/CSS only; classified Optional |

## 2. Repository status

**No repository was inspected.** No existing contents are assumed. This is a greenfield plan. If a repository already exists, reconcile its layout with architecture §3 before Phase 0 and record differences in `decisions.md`.

## 3. Confirmed vs assumed

**Confirmed (from the brief):**
- C-01 Frontend Next.js + TypeScript; backend Rust; database Supabase PostgreSQL.
- C-02 No mandatory accounts, email, passwords, or profiles; guest sessions only.
- C-03 Three puzzles: digital forensics, cryptography, web security; not multiple-choice quizzes.
- C-04 Backend owns answer validation, progression, and score calculation; answer keys never reach the client.
- C-05 Standalone first, integration later; do not depend on or design around the main app.
- C-06 Three developers: frontend/game, Rust backend/game logic, database/security/QA.
- C-07 Visual identity: indie investigative thriller, retro computing and digital forensics; no generic neon cyberpunk dashboards or unnecessary 3D.
- C-08 Deliverable is documentation only; Kilo CLI implements incrementally.

**Assumptions** (full list with IDs in `decisions.md`): single mission for MVP; English UI; same-origin proxy via Next.js rewrites; single Rust instance for MVP; Supabase used only as managed Postgres; App Router in the future main app.

## 4. Feature classification

| Feature | Class | Notes |
|---|---|---|
| Mission briefing screen | **MVP** | Public `GET /v1/mission`, no session needed |
| Guest session creation ("Enter Mission") | **MVP** | Custom guest sessions, HttpOnly cookie |
| Three-puzzle linear progression | **MVP** | Server-enforced state machine |
| Server-side answer validation | **MVP** | Private validation specs |
| Attempt tracking | **MVP** | Stored per attempt; counted in score |
| Elapsed timer | **MVP** | Counts up from server `started_at`; soft timer (no failure) |
| Hint system, 3 tiers with point costs | **MVP** | Server-delivered, persisted |
| Score calculation | **MVP** | Backend only; exact formula in `game-design.md` §6 |
| Progress persistence and resume after refresh | **MVP** | Cookie + `GET /v1/session` |
| Mission completion and final debrief | **MVP** | `GET /v1/debrief` after completion |
| Restart | **MVP** | `POST /v1/session/restart` abandons old session |
| Evidence notebook (flagged lines summary) | Recommended | Client-side convenience for Puzzle 1 |
| Web login probe simulator (Puzzle 3) | Recommended | Pure string-building simulation, never touches a DB (api-contract §5.9) |
| Performance rating label (e.g. "Lead Investigator") | Recommended | Derived from total score on the server |
| Per-IP and per-session rate limiting | **MVP** | Security requirement |
| Session purge job (old sessions) | Recommended | Simple scheduled `DELETE`; see database §8 |
| Accessibility pass (keyboard, reduced motion, contrast) | Recommended | Tested in Phase 6 |
| Subtle CRT/typing animation, ambient audio | Optional | Must respect `prefers-reduced-motion`; no audio by default |
| 2D illustrated "case desk" scene | Optional | Static SVG/CSS only |
| French localization | Optional | Needs `locale` columns later (U-03) |
| Per-session puzzle variants (randomised values) | Optional | Anti-sharing measure; adds authoring cost |
| Leaderboard | Out of scope | Would need nicknames; conflicts with "no profiles" simplicity |
| Player accounts / OAuth / email | Out of scope | Confirmed exclusion |
| 3D environments | Out of scope | Explicitly discouraged |
| Hard time limit / game over | Out of scope | Soft timer chosen (D-010) |
| Realtime/multiplayer, admin UI | Out of scope | Content is seeded by migrations |
| Separate microservice per feature | Out of scope | One Rust service |

## 5. Repository layout (proposed, greenfield)

```
cyber-escape/
  backend/            # Rust (single crate), migrations/, seeds/
  frontend/           # Next.js app; game lives in src/features/cyber-escape/
  docs/cyber-escape/  # these documents
  docker-compose.yml  # local Postgres (+ optional backend)
  .env.example
```

Details in `architecture.md` §3.

## 6. Team split

| Developer | Owns | Primary documents |
|---|---|---|
| **A: Frontend and game experience** | Next.js app, feature module, puzzle UIs, visual identity, responsive/a11y, frontend tests | game-design, api-contract (consumer) |
| **B: Rust backend and game logic** | Axum API, session lifecycle, validation engine, scoring, hints, backend tests | api-contract (provider), architecture |
| **C: Database, security, QA** | Schema, migrations, seeds, roles/RLS, rate-limit config, threat model, CI, integration and E2E tests | database, security, testing |

**Integration points** (changes need agreement between the named owners):
1. `api-contract.md`: A and B. Frontend develops against a mock (MSW) built from the contract until B delivers each endpoint.
2. `database.md` and seeds: B and C. B's queries depend on table/column names; C owns migrations.
3. Puzzle content and validation specs: A (what the player sees), B (how it is checked), C (secret handling). The content-authoring checklist is in `game-design.md` §8.
4. Cookie/proxy behaviour: A and B (Phase 0 spike).

## 6.1 Effort estimate (assumption, rough)

About 35–40 developer-hours in total, roughly 14–18 hours of elapsed time with three people in parallel. This is a planning estimate, not a commitment. Phases are ordered so a playable vertical slice exists after Phase 3.

## 7. Cut line (if time runs short)

1. Never cut: server-side validation, session security, rate limiting, RLS/grants (Phase 7 security gates).
2. Cut first: Optional items, rating labels, probe simulator, evidence notebook polish.
3. Minimum shippable submission = Phases 0–5 plus the Phase 7 security gates. Phase 6 is polish and can be shortened.

## 8. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Next.js rewrite does not forward `Set-Cookie` as expected on the chosen host | Medium | Phase 0 spike; fallback is a Next.js Route Handler proxy (D-005) |
| Supabase connection mode incompatible with host (IPv6 / pooler prepared statements) | Medium | Phase 0 spike; use session-mode pooler or disable statement cache (U-02) |
| Puzzle content too hard/easy | Medium | Hint tiers, playtest in Phase 6 with someone outside the team |
| Shared venue IP trips per-IP rate limits | Medium | Conservative defaults, config-driven, per-session limits as primary control (U-05) |
| Answer keys leak via public repo | Medium | Keep repo private or strip Appendix A and seed files (U-04) |
| Scope creep on visuals | High | Optional items are explicitly gated behind Phase 6 |
| Late integration surprises | Medium | Integration-readiness rules (architecture §10) enforced from Phase 0 |

## 9. Definition of "MVP complete"

- A new visitor can read the briefing, enter the mission, solve all three puzzles, see a score and debrief, refresh at any point and resume, and restart.
- No answer key, validation spec, unrevealed hint, or locked content is reachable from the browser (verified by automated tests).
- All acceptance criteria tagged MVP in `testing.md` pass.
- Security gates in `security.md` §12 pass.
