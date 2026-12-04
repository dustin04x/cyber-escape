# Game Design — OPERATION: BLACKOUT

> **Spoiler warning:** Appendix A contains answer keys. See README "Spoiler and secrecy note".

## 1. Premise and narrative arc

**Setting.** Veridian Maritime Logistics (VML) is a fictional port-cargo scheduling company. At 03:12 on 14 March (fictional year) its berth-scheduling system went dark: cranes idle, containers misrouted. Case file **VML-0314** lands on your desk. You are the incident responder.

**Arc.**
1. *Breach Trail.* How did they get in? Find the attacker in the authentication logs.
2. *The Intercepted Note.* The forensic image of the compromised account holds an encoded note the attacker left for a partner. Decode it.
3. *Stop the Countdown.* The note names an obsolete NEXA-OS machine. Enter its terminal, contain Z3R0, remove persistence, and disarm the payload before twelve minutes expire.
4. *Debrief.* The full kill chain, what failed at VML, and what would have stopped it.

**Continuity chain (deliberate):** the account you identify in Puzzle 1 is the key material for Puzzle 2; the decrypted note names the endpoint you inspect in Puzzle 3. Each puzzle's result is the next puzzle's input.

## 2. Visual and UX direction

Goal: an indie investigative thriller built on retro computing and digital forensics, not a dashboard.

- **Metaphor:** a physical case file on a desk next to an old workstation terminal. Evidence is shown as artefacts (printouts, a terminal session, a source listing, a captured HTTP exchange), not as widgets.
- **Palette:** warm paper and ink neutrals for the case file, a dark terminal pane with a single amber text colour, one muted red used only for "inconsistent/rejected" stamps. No neon, glow, gradient meshes, or decorative metrics.
- **Type:** a monospace face for evidence and terminal panes, a plain humanist or grotesque sans for UI text. Self-hosted open fonts (U-10).
- **Motion (Optional):** stamp-in on result, line-by-line terminal reveal on puzzle open. All motion disabled under `prefers-reduced-motion`.
- **Information honesty:** every number on screen means something to the player: elapsed time, attempts, hints used, points at stake. No fake "threat level" gauges.
- **Layout:** desktop is two panes (evidence left, case notebook and answer sheet right). Below 768 px the answer sheet becomes a bottom sheet under the evidence; evidence scrolls inside its own container.
- **Accessibility:** all interactions (flagging lines, tool inputs, answer forms) keyboard-operable; `aria-live` for validation feedback; contrast ≥ WCAG AA.
- **Language:** English for MVP (U-03).

## 3. Player flow and screens

| Screen | Route | Content | API |
|---|---|---|---|
| Briefing | `/cyber-escape` | Story, rules in plain language (timer, hints cost points, no game over), puzzle list, **Enter Mission** | `GET /v1/mission`, `POST /v1/sessions` |
| Mission shell | `/cyber-escape/mission` | HUD (case ID, elapsed time, puzzle progress, hints/attempts), the active puzzle, notebook, answer sheet, hint drawer | `GET /v1/session`, `GET /v1/puzzles/{slug}`, attempts, hints |
| Debrief | `/cyber-escape/debrief` | Final score and breakdown, rating, kill-chain recap, per-puzzle concept and remediation, **Replay** | `GET /v1/debrief`, `POST /v1/session/restart` |
| Session lost | in-shell | Explains expiry; offers a new investigation | on `SESSION_*` errors |

Resume rule: on load the shell calls `GET /v1/session`; it opens the current puzzle, restores revealed hints, attempts count, and elapsed time from the server. Purely local state (filters, flagged lines, tool inputs) is persisted to `sessionStorage` as a convenience only; losing it never affects progress or score.

## 4. Mechanics summary

| Mechanic | Rule |
|---|---|
| Session creation | Clicking Enter Mission calls `POST /v1/sessions`. The timer starts at session creation (`started_at`) |
| Progression | Strictly linear 1 → 2 → 3. Puzzle *n+1* content is not served until *n* is solved |
| Attempts | Unlimited. Each wrong attempt costs points (§6). Pacing: ≥ 2 s between attempts; after every 5th wrong attempt on a puzzle, a 30 s cooldown. Feedback shows how many findings are consistent (e.g. "2 of 3"), not which |
| Hints | Three tiers per puzzle, revealed in order, each with a point cost. Persisted server-side; revealing is idempotent per tier |
| Timer | Elapsed time counts up and is displayed; it is a soft timer. It affects only the time bonus. No game over |
| Failure state | Per attempt only: "INCONSISTENT" stamp with matched count. There is no mission-level failure |
| Success state | "CONFIRMED" stamp, points awarded shown with breakdown, next puzzle unlocks |
| Completion | Solving puzzle 3 computes the final score in the same transaction and unlocks the debrief |
| Restart | Abandons the current session (score discarded) and starts a fresh one |

## 5. Hint system

Costs are fixed by the backend: **tier 1 = 15, tier 2 = 30, tier 3 = 60** points. Tiers escalate from a nudge to a near-solution. Hint text lives in a private table and is only returned when revealed. The UI shows each tier's cost before the player confirms.

## 6. Scoring (authoritative formula)

All values are computed by the backend. The client never sends them.

- **Puzzle points** = `300 − 10 × min(wrong_attempts, 10) − sum(cost of revealed hint tiers)`. Maximum 300; minimum 95 (100 attempt penalty and 105 hint cost at worst).
- **Time bonus** (whole mission) = `round(100 × clamp((3600 − elapsed) / (3600 − 900), 0, 1))`, where `elapsed` is seconds from `started_at` to the solve time of puzzle 3 (server clock). Full bonus at ≤ 15 min, zero at ≥ 60 min. Parameters are stored on the mission row (`time_bonus_full_seconds = 900`, `time_bonus_zero_seconds = 3600`).
- **Total** = sum of three puzzle points + time bonus. Range 285–1000 for a completed mission (3 × 95 + 0 minimum; 3 × 300 + 100 maximum).
- **Rating** (Recommended, derived server-side): ≥ 850 Lead Investigator; ≥ 650 Senior Analyst; ≥ 450 Analyst; otherwise Trainee.
- The final score row is written once and is immutable.

## 7. Puzzle specifications

Common to all puzzles: a puzzle is submitted as an *attempt* with a set of named fields; it is solved only when **all** fields are correct. Answers are normalised server-side (trim, Unicode NFKC, case folding, whitespace collapse) before comparison.

### 7.1 Puzzle 1 — Breach Trail (digital forensics)

| Aspect | Specification |
|---|---|
| **Slug / category** | `breach-trail` / forensics. Position 1 |
| **Narrative** | The bastion host's authentication log for the night of the incident. IT says "a scanner was hammering us". Is that the real story? |
| **Objective** | Identify (1) the attacker's IP address, (2) the account that was compromised, and (3) the log line of the attacker's first successful login |
| **Evidence** | A ~320-line SSH authentication log (`auth.log` style) over about six hours, rendered as a terminal viewer. Composition in Appendix A |
| **Interaction** | Text filter (substring, like `grep`), click or press Enter to **flag** a line into the notebook, jump to flagged lines. No automatic "top offenders" analytics: the player must reason from the data |
| **Answer fields** | `attacker_ip` (text, IPv4), `compromised_account` (text), `first_access_line` (integer, a line number the player picks from the viewer or notebook) |
| **Server validation** | IP parsed and compared canonically; account compared case-insensitively; line number must equal the authored ordinal. All three must match |
| **Hints** | T1 (15): *Not every noisy address is dangerous. Which sources ever got in?* T2 (30): *Look for an account that fails repeatedly from an external address and then succeeds. Compare with how that account normally logs in.* T3 (60): *The attacker is external and targets one service account. Internal 10.20.x.x addresses are normal traffic. The first success comes after a long failure streak.* |
| **Success / failure** | Success: "CONFIRMED", the flagged line is highlighted, and the **forensic image** of the compromised account unlocks (Puzzle 2). Failure: "INCONSISTENT — N of 3 findings fit the evidence" |
| **Difficulty** | 2/5. Target solve time 8–12 min |
| **Concept taught** | Reading authentication logs; telling reconnaissance noise (scanner) from a targeted compromise (brute force then success); baselining normal behaviour; indicators of compromise |

### 7.2 Puzzle 2 — The Intercepted Note (cryptography)

| Aspect | Specification |
|---|---|
| **Slug / category** | `intercepted-note` / cryptography. Position 2 |
| **Narrative** | In the compromised account's cache directory you find a file the attacker left for a partner. It looks like noise |
| **Objective** | Recover the plaintext message, identify the cipher type, and extract the passphrase it contains |
| **Evidence** | The recovered file (Base64 text) with its path and timestamps; a short forensic note stating the file was written during the attacker's session |
| **Interaction** | A **cipher bench** with generic utilities: Base64 decoder; Caesar/shift tool; Vigenère decrypt with a key input; letter-frequency histogram and repeated-fragment finder for pasted text. Tools transform text only and know nothing about the answer. Players may also use external tools |
| **Answer fields** | `cipher` (text), `passphrase` (text) |
| **Server validation** | `cipher` matches an alias set after normalisation (e.g. "vigenere", "vigenère", "vigenere cipher"); `passphrase` compared after uppercasing and stripping non-alphanumerics |
| **Hints** | T1 (15): *The file is Base64. Decode it first. The result is still not readable.* T2 (30): *Letter frequencies are flat and fragments repeat at fixed distances. That suggests a repeating-key (polyalphabetic) cipher.* T3 (60): *It is a Vigenère cipher. The key is a word you already found in the case: the compromised account name without its prefix.* |
| **Success / failure** | Success: the decoded message is displayed in full in a "translated" panel (it names the maintenance endpoint), Puzzle 3 unlocks. Failure: "INCONSISTENT — N of 2" |
| **Difficulty** | 3/5. Target solve time 8–12 min |
| **Concept taught** | Encoding (Base64) is not encryption; why simple substitution/shift ciphers fail and what a polyalphabetic cipher does; frequency analysis; key management failure (the key was derivable from context) |

*Note:* the decoded message text shown after success is part of the puzzle's server response, not shipped to the client beforehand.

### 7.3 Puzzle 3 — Stop the Countdown (incident response)

| Aspect | Specification |
|---|---|
| **Slug / category** | `stop-the-countdown` / `incident_response`. Position 3 |
| **Narrative** | The decoded note redirects the analyst to an obsolete NEXA-OS machine. Z3R0 has armed a self-destruct payload and left a terminal open |
| **Objective** | Investigate the intrusion, contain the attacker, terminate the payload, remove cron persistence, and recover the personal disarm code |
| **Interface** | A simulated terminal with a 12-minute authoritative countdown, a scrolling output log, a Z3R0 communications panel, four stage indicators, telemetry, and a hint command |
| **Evidence chain** | The auth log exposes the brute-force source; `ps` exposes a disguised payload; `crontab -l` exposes persistence; `/tmp/.hidden/config` exposes the password-hash clue. Exhibit 02-B in Puzzle 2 supplies Moxie and 1987 |
| **Answer** | `moxie1987`, validated server-side. SHA-256 `7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35` is shown as evidence, not authorization |
| **Server validation** | The backend owns stage order, timer, penalties, hints, process restoration, persistence removal, disarm, timeout, completion, score, and incident report |
| **Hints** | Four hints, one per stage, 30 seconds each; repeated hints do not charge again |
| **Success / failure** | Success: countdown freezes, `SYSTEM SAVED`, score and incident report are authoritative. Failure: zero reaches `SYSTEM DESTROYED` and further commands are blocked |
| **Concept taught** | Brute force, process inspection, Linux persistence, hidden files, password hashes, and why personal information should not seed credentials |

## 8. Content authoring rules and checklist

1. Use only reserved or fictional addresses and names (documentation IP ranges 203.0.113.0/24, 198.51.100.0/24, 10.20.0.0/16; no real organisations or people).
2. The Puzzle 1 log must contain a line with HTML-like text in a username field (`<script>…`) as an XSS render-safety fixture. It must render as text.
3. Every puzzle must have a unique solution under its validation spec; add a test that the authored answer validates and 10+ near-miss answers do not.
4. Puzzle 2 ciphertext is generated by an authoring script/test during implementation and verified by a round-trip test (decrypt with the key = authored plaintext). The key must not appear in any public content.
5. Hints must not contain the full answer except T3 where explicitly intended; hints and specs live only in `cyber_private`.
6. No evidence item may include the answer in a field, comment, or `meta` property served to the client.
7. Reading time for the briefing ≤ 60 seconds.

## 9. Debrief content

Server returns, after completion only:
- Score breakdown (per puzzle: base, attempts, hints, points; time bonus; total; rating).
- **Kill chain recap:** reconnaissance noise (scanner) → targeted password guessing of a service account → successful login → note left for a partner (Vigenère, key from account name) → `/maint/login` SQL injection → blackout.
- **What failed at VML and the fix**, per puzzle: no lockout or alerting and weak service-account credentials; Base64/Vigenère are not secrecy and keys should not be derivable from context; string-built SQL, with parameterised queries as the fix plus lockout, least privilege, monitoring.
- Pointers for further learning (static text).

---

## Appendix A — Answer keys and authoring data (SPOILERS)

**Mission:** `operation-blackout`; organisation VML; case `VML-0314`.

### A.1 Puzzle 1 — `breach-trail`

- Attacker IP: `185.220.101.42`
- Compromised account: `svc-berth`
- `first_access_line`: the ordinal (1-based) of the first `Accepted password for svc-berth from 185.220.101.42` line. Fixed at authoring time and stored in the validation spec; target roughly line 200–230 of ~320.
- Log composition (approximate counts):
  - ~140 benign lines: hourly `svc-berth` scheduler logins from internal `10.20.2.30`; `svc-backup` logins from `10.20.1.5` every 30 minutes; admin sudo events.
  - ~70 failures from scanner `203.0.113.9` across many usernames (`root`, `admin`, `test`, `oracle`, `ubuntu`, one HTML-like username) in a burst around 23:10; it **never** succeeds. It has more failures than the real attacker so "highest count" is a trap.
  - ~44 failures spaced 2–6 minutes apart from `185.220.101.42`, all targeting `svc-berth`, then one `Accepted password` around 02:41, then session opened, then a reconnect around 03:05.
  - Distractors: legitimate admin `m.haddad` from `10.20.4.15` with two failures then success (typo); neighbouring address `198.51.100.78` with two failures against `svc-berth` and no success (near-duplicate IP trap).

### A.2 Puzzle 2 — `intercepted-note`

- Cipher: Vigenère. Key: `BERTH` (from `svc-berth`).
- Plaintext is authored server-side and redirects the analyst to NEXA-OS, then ends with `PASSPHRASE IS LOWTIDE`.
- Supplementary exhibit 02-B supplies `MOXIE` (companion) and `1987` (birth year).
- Accepted `cipher` aliases: `vigenere`, `vigenère`, `vigenere cipher`, `vigenère cipher`.
- Expected `passphrase`: `LOWTIDE`.

### A.3 Puzzle 3 — `stop-the-countdown`

- Attacker IP: `203.0.113.66`.
- Payload PID: `337`; restart PID: `338`.
- Persistence: `* * * * * /tmp/.hidden/windows_update`.
- Private disarm code: `moxie1987`.
- SHA-256: `7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35`.
- Four hints correspond to the four investigation stages; timer and penalties are PostgreSQL-backed.
- No Game Master controls are exposed because the application has no server-side admin authorization flow.

