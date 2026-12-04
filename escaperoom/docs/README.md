# Cyber Escape Challenge — OPERATION: BLACKOUT

**Status:** Planning blueprint v1 (2026-12-03). Documentation only: no application code exists yet.
**Audience:** the three-developer team, and Kilo CLI as the incremental implementer.

## What this is

A standalone, independently runnable cybersecurity escape-room game for La Nuit de l'Info and the AMAN Technologies challenge. The player is an incident responder investigating a compromised fictional shipping company (Veridian Maritime Logistics) through three progressive puzzles: digital forensics, cryptography, web security. There are no player accounts; every player gets a guest session.

It is built as its own project first and integrated into the team's main Nuit de l'Info application later. The main application was **not** inspected and nothing is assumed about it beyond "it is a Next.js application" (see assumption A-07 in `decisions.md`).

## Document map

| File | Read it for |
|---|---|
| `plan.md` | Scope, confirmed vs assumed, feature classification (MVP / recommended / optional / out), team split, risks, cut line |
| `architecture.md` | Components, repo layout, dependency justification, session lifecycle, config, integration-readiness |
| `game-design.md` | Narrative, visual direction, the three puzzles, hints, scoring, debrief (**contains answer keys: see spoiler note**) |
| `database.md` | PostgreSQL schema, constraints, indexes, RLS and grants, migration strategy |
| `api-contract.md` | Every Rust endpoint: schemas, errors, rate limits. The frontend/backend integration point |
| `security.md` | Threat model, controls, secret management, logging rules |
| `testing.md` | Test layers, tooling, acceptance criteria |
| `implementation-roadmap.md` | Phases 0–7 with tasks, files, tests, verification, definition of done, per-developer ownership |
| `decisions.md` | Decision log (ADRs), assumptions, unresolved decisions |

## Reading order

1. `plan.md`, then `decisions.md` (what is fixed, what is not).
2. `architecture.md`, `database.md`, `api-contract.md` (the technical contract).
3. `game-design.md`, `security.md`, `testing.md`.
4. `implementation-roadmap.md` (what to build, in order).

## Rules for implementers (including Kilo CLI)

1. Implement **one roadmap phase at a time**; do not start a phase before the previous Definition of Done is met.
2. `api-contract.md` is the single source of truth for the HTTP interface. Change it first, then the code, and record the change in `decisions.md`.
3. The backend owns answer validation, progression, hints, and scoring. The browser never receives answer keys, validation specs, unrevealed hints, or locked puzzle content.
4. Do not add player accounts, email, passwords, or profiles.
5. Do not add dependencies that are not listed in `architecture.md` §4 without adding a justification entry to `decisions.md`.
6. Game infrastructure must be secure even though puzzle content simulates vulnerable systems: the vulnerable login code in Puzzle 3 is **text evidence only**, never executed.
7. Keep everything under the feature boundary described in `architecture.md` §10 so later integration stays cheap.

## Spoiler and secrecy note

`game-design.md` Appendix A contains the answer keys. Treat that file like source code for secrets: keep the repository private until after the event, or remove Appendix A before publishing (open decision U-04).

## Glossary

- **Guest session:** server-side record identified by a random token held in an HttpOnly cookie. Not an account.
- **Evidence:** public puzzle material (log lines, files, code) that the API serves once a puzzle is unlocked.
- **Validation spec:** private JSON describing how a puzzle's answers are checked. Never leaves the backend.
- **Position:** 1, 2, 3, the order of puzzles in the mission.
