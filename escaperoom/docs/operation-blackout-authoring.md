# OPERATION: BLACKOUT — authoring and API notes

This file is backend/authoring documentation. It is not served by the frontend and
must never be copied into public assets or client constants.

## Third mission identity

- Canonical slug: `stop-the-countdown`.
- Title: `STOP THE COUNTDOWN`.
- Threat actor: `Z3R0`.
- System: `NEXA-OS v1.987`.
- Initial timer: 12 minutes, stored as an absolute PostgreSQL deadline.
- Old URL `/cyber-escape/mission/maintenance-gate` redirects to the new mission;
  the retired SQL-injection form is not rendered and its API route is gone.

The migration renames the existing puzzle row in place. Session progress,
attempts, and scores remain attached to the same puzzle UUID. If both slugs
already exist the deployment must stop and reconcile manually; the migration does
not guess which row owns player progress.

## Puzzle 2 supplementary clue chain

Puzzle 2 still requires the Vigenère classification and passphrase `LOWTIDE`.
The recovered file now redirects the analyst to the NEXA-OS incident and includes
supplementary exhibit 02-B:

- Companion registry: `MOXIE` (canine).
- Birth year: `1987`.
- Profile note: “The one waiting at home, and the year I arrived.”

The player combines those two fields into the final lock:

- Disarm code: `moxie1987`.
- SHA-256: `7755b74663b6eac257375d095282e9f91fe9121a1a8c185ecb3f2ae96d3c7c35`.

The hash is puzzle evidence. It is not authorization to expose the code. The
frontend must not contain the expected disarm code; it sends `disarm <code>` to the
backend.

## Puzzle 3 state machine

`GET /v1/puzzles/stop-the-countdown/terminal` returns the authoritative run.
`POST /v1/puzzles/stop-the-countdown/commands` accepts `{ "command": "..." }`.

Allowed command families:

| Command | Result |
|---|---|
| `cat logs/auth.log` | attacker log evidence |
| `block 203.0.113.66` | stage 1→2, 30s wrong-target penalty otherwise |
| `iptables -A INPUT -s 203.0.113.66 -j DROP` | documented equivalent |
| `ps` | simulated process table |
| `kill 337` | stage 2→3 only after attacker containment |
| `kill 338` | stage 3→4 only after cron removal |
| `crontab -l` / `crontab -r` | inspect/remove persistence |
| `ls`, `ls -a /tmp`, `cat /tmp/.hidden/config` | evidence filesystem |
| `disarm <code>` | final lock, 30s penalty when wrong |
| `hint` | next stage hint, charged once |
| `clear` | client-side clear instruction |

The server owns stage order, timer, penalties, hint bits, process restoration, and
completion. The terminal is a simulation; no host shell, `kill`, `iptables`, or
`crontab` is executed. Input is deterministic-parsed and SQL is never executed.

Timer and penalties are persisted in `cyber.countdown_runs`; every command is
recorded in `cyber.countdown_events`. The browser may animate the countdown but
on reload it fetches the PostgreSQL deadline again.

## Validation

- Four hints, one per stage; each costs 30 seconds once.
- Wrong IP: 30 seconds. Wrong process: 60 seconds. Wrong disarm code: 30 seconds.
- Successful disarm freezes the clock, marks progress solved, and writes the score
  and incident report.
- Timeout marks the run destroyed and prevents further commands; a new run requires
  the existing restart-session flow.

Game-master controls are intentionally not exposed: the application has no
server-side administrator credential or authorization flow for them. Do not add a
client-side backdoor or a secret in frontend code.
