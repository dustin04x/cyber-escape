# Implementation Roadmap

Phases 0-7. One phase at a time; DoD must pass before next.

- Phase 0: Spike cookie forwarding through Next rewrite; DB connection mode; repo scaffold; env/config.
- Phase 1: DB schema + migrations + seeds (content + private specs/hints).
- Phase 2: Rust session lifecycle + mission endpoint + middleware (rate limits, origin, headers).
- Phase 3: Puzzle 1 vertical slice (content, attempt, validation, progression).
- Phase 4: Puzzles 2 and 3 + hints + scoring + completion transaction.
- Phase 5: Frontend full flow (briefing, mission shell, debrief, resume/restart, MSW).
- Phase 6: Polish, accessibility, animations (optional), playtest.
- Phase 7: Integration-readiness review + security gates + E2E against host.

Integration explicit phase: Phase 7 includes copy feature folder + wrappers, add rewrite and CYBER_API_URL, nav entry, run E2E against main app host (assumption A-08; confirm with AMAN U-06). Actual integration out of scope for this plan.

Ownership: A frontend/game, B Rust backend/logic, C DB/security/QA. Effort estimate assumptions: ~35-40 dev-hours total, ~14-18 elapsed with 3 parallel; planning estimate not commitment. Playable vertical slice after Phase 3.
