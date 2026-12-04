# OPERATION: BLACKOUT — Cyber Escape Challenge

## What this project is

**OPERATION: BLACKOUT** is a standalone cybersecurity escape-room game built for La Nuit de l'Info and the AMAN Technologies challenge. The player takes the role of an incident responder investigating a breach at a fictional shipping company called Veridian Maritime Logistics (VML).

Through three progressive puzzles — **digital forensics**, **cryptography**, and **incident response** — the player reconstructs an attacker's kill chain: reconnaissance → targeted password guessing → successful login → malicious note left for a partner → SQL injection → total system blackout.

The game is designed as an independent project that can later be dropped into the team's main Next.js application as a self-contained feature module.

---

## Story premise

At 03:12 on 14 March, VML's berth-scheduling system goes dark: cranes idle, containers are misrouted. Case file **VML-0314** lands on your desk. You are the incident responder.

The narrative arc unfolds across three linked puzzles where each puzzle's result feeds into the next:

1. **Breach Trail** — How did they get in? Find the attacker in the authentication logs.
2. **The Intercepted Note** — The forensic image of the compromised account holds an encoded note the attacker left for a partner. Decode it.
3. **Stop the Countdown** — The note names an obsolete NEXA-OS machine. Enter its terminal, contain Z3R0, remove persistence, and disarm the payload before twelve minutes expire.
4. **Debrief** — The full kill chain, what failed at VML, and what would have stopped it.

---

## The three puzzles

### Puzzle 1 — Breach Trail (Digital Forensics)
**Slug:** `breach-trail` | **Category:** Forensics | **Position:** 1

The player reads a ~320-line SSH authentication log (`auth.log` style) rendered as a terminal viewer. They must identify:
- The attacker's IP address
- The account that was compromised
- The log line number of the attacker's first successful login

Tools include a substring text filter (like `grep`), line flagging into a notebook, and jumping to flagged lines. The player must reason from the data — there are no automatic "top offenders" analytics.

**Answer fields:** `attacker_ip` (IPv4), `compromised_account` (text), `first_access_line` (integer line number).

### Puzzle 2 — The Intercepted Note (Cryptography)
**Slug:** `intercepted-note` | **Category:** Cryptography | **Position:** 2

In the compromised account's cache directory, the player finds a file the attacker left for a partner. It looks like noise. The player must recover the plaintext message, identify the cipher type, and extract the passphrase.

The screen provides a **cipher bench** with generic utilities: Base64 decoder, Caesar/shift tool, Vigenère decrypt with key input, letter-frequency histogram, and repeated-fragment finder. Tools transform text only and know nothing about the answer — players may also use external tools.

**Answer fields:** `cipher` (cipher method alias), `passphrase` (recovered passphrase).

### Puzzle 3 — Stop the Countdown (Incident Response)
**Slug:** `stop-the-countdown` | **Category:** Incident Response | **Position:** 3

The decoded note redirects the analyst to an obsolete NEXA-OS machine where Z3R0 has armed a self-destruct payload and left a terminal open. The player must investigate the intrusion, contain the attacker, terminate the payload, remove cron persistence, and recover the personal disarm code.

The interface is a simulated terminal with:
- A 12-minute authoritative countdown
- A scrolling output log
- Stage indicators and telemetry
- A Z3R0 communications panel
- A hint command system

Commands like `ps`, `crontab -l`, `cat`, and `kill` simulate a real terminal investigation. No host commands or submitted SQL are ever executed — it is a deterministic simulation owned by the backend.

---

## Game mechanics

| Mechanic | Rule |
|----------|------|
| **Session** | Guest session created on "Enter Mission"; server-side record identified by an HttpOnly cookie token (no player accounts) |
| **Progression** | Strictly linear: puzzle 1 → 2 → 3. Puzzle n+1 is locked until puzzle n is solved |
| **Attempts** | Unlimited; each wrong attempt costs points. Pacing: ≥ 2s between attempts; 30s cooldown after every 5th wrong attempt on a puzzle |
| **Hints** | Three tiers per puzzle (tier 1 = 15pts, tier 2 = 30pts, tier 3 = 60pts), revealed in order, idempotent per tier |
| **Timer** | Soft timer counting up from session start; affects only the time bonus, no game over |
| **Scoring** | Server-authoritative. Puzzle points = 300 − 10×min(wrong_attempts,10) − sum(hint costs). Time bonus up to 100pts. Total range 285–1000 |
| **Rating** | ≥850 Lead Investigator; ≥650 Senior Analyst; ≥450 Analyst; otherwise Trainee |
| **Completion** | Solving puzzle 3 computes the final score in one server transaction and unlocks the debrief |

---

## Screens and navigation

| Screen | Route | Description |
|--------|-------|-------------|
| Briefing | `/cyber-escape` | Story, rules, puzzle list, "Enter Mission" button |
| Boot | `/cyber-escape/boot` | CRT-style power-on boot sequence with authorization lines |
| Mission shell | `/cyber-escape/mission` | HUD (case ID, elapsed time, puzzle progress), active puzzle, notebook, answer sheet, hint drawer |
| Breach Trail | `/cyber-escape/mission/breach-trail` | Forensic log viewer with filter and flagging |
| Intercepted Note | `/cyber-escape/mission/intercepted-note` | Evidence reader and cipher bench |
| Stop the Countdown | `/cyber-escape/mission/stop-the-countdown` | Simulated terminal with countdown, output log, stage indicators |
| Debrief | `/cyber-escape/debrief` | Final score breakdown, rating, kill-chain recap, per-puzzle remediation, "Replay" |

---

## Technical architecture

### Stack
- **Frontend:** Next.js 14.2.5, React 18.3.1, TypeScript, CSS Modules
- **Backend:** Rust + Axum web framework, Tokio async runtime
- **Database:** PostgreSQL (via Supabase, managed); SQLx for queries and migrations
- **Fonts:** Self-hosted open fonts via `next/font/google` (Voltaire, Gudea, Fira Code)

### Communication
JSON over HTTPS, same-origin. The browser calls `/api/cyber/v1/...`; Next.js rewrites these to the Rust service at `/v1/...`. The session cookie (`ce_session` in dev, `__Secure-ce_session` in prod) is HttpOnly, scoped to the proxy path, and cannot be read by JavaScript.

### API endpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | `/v1/mission` | Mission info + public puzzle list |
| POST | `/v1/sessions` | Create or resume a guest session |
| GET | `/v1/session` | Current session state |
| POST | `/v1/session/restart` | Abandon current session and start fresh |
| GET | `/v1/puzzles/{slug}` | Puzzle content (if unlocked) |
| POST | `/v1/puzzles/{slug}/attempts` | Submit an attempt |
| POST | `/v1/puzzles/{slug}/hints` | Reveal a hint tier |
| GET | `/v1/debrief` | Final debrief (after completion only) |
| GET | `/v1/health` | Health check |

### Security design
- No player accounts, email, passwords, or profiles
- Answer validation, progression, hints, and scoring all happen server-side
- The browser never receives answer keys, validation specs, unrevealed hints, or locked puzzle content
- Rate limiting per session (attempt pacing, hint limits, command pacing)
- Origin checks on state-changing requests
- All SQL uses bind parameters; no string-built SQL
- Vulnerable code shown in Puzzle 3 is text evidence only, never executed

### Frontend module boundary
All game-specific code lives in `frontend/src/features/cyber-escape/`. Pages are thin wrappers so the module can be copied into another Next.js app. No global CSS, no dependency on root layout or providers — the module brings its own context provider and scopes all styles under its own containers.

---

## Visual and UX direction

An indie investigative thriller built on retro computing and digital forensics — not a dashboard.

- **Metaphor:** A physical case file on a desk next to an old workstation terminal. Evidence is shown as artefacts (printouts, terminal sessions, source listings), not widgets.
- **Palette:** Warm paper and ink neutrals for case files; dark terminal panes with amber text; muted red for rejected/inconsistent states.
- **Type:** Monospace for evidence and terminal panes; humanist sans for UI text. Self-hosted open fonts.
- **Motion:** Stamp-in on results, line-by-line terminal reveals. All motion respects `prefers-reduced-motion`.
- **Accessibility:** Keyboard-operable interactions, `aria-live` validation feedback, WCAG AA contrast.
- **Layout:** Desktop two-pane (evidence left, case notebook right); below 768px the answer sheet becomes a bottom sheet.

---

## Development status

The project has been implemented end-to-end:
- Frontend: all 7 screens built, typecheck and production build pass (12/12 static pages)
- Backend: all 66 Rust tests pass; in-memory repository fallback works without a database configured
- Frontend-to-backend connectivity verified through the Next.js proxy (port 3100 → backend port 8090)

No live database is required for development — the backend falls back to in-memory session and puzzle repositories when `DATABASE_URL` is not set.

---

## Who this is for

- **Players:** Anyone interested in cybersecurity, digital forensics, or escape-room style puzzle games
- **Educators:** A teaching tool covering authentication log analysis, encoding vs encryption, polyalphabetic ciphers, Linux persistence, and why personal information should not seed credentials
- **Developers:** A reference architecture for a secure, self-contained game module that integrates into a larger Next.js application

---

*Fictional entities. All IP addresses, organisations, and names are reserved documentation ranges or fictional. No real systems or people are targeted.*