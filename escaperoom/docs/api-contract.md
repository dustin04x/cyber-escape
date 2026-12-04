# API Contract

Base path browser `/api/cyber` -> Rust `/`. All JSON. Cookie `ce_session` (dev) / `__Secure-ce_session` (prod), HttpOnly, Path=/api/cyber.

## Error envelope
`{ "error": { "code": "STRING", "message": "human", "details": {}, "request_id": "uuid" } }`. Codes: SESSION_EXPIRED, SESSION_NOT_FOUND, PUZZLE_LOCKED, PUZZLE_ALREADY_SOLVED, VALIDATION_ERROR, ATTEMPT_COOLDOWN, RATE_LIMITED, INTERNAL, VALIDATION_ERROR.

## Endpoints
- GET /v1/mission -> mission + puzzle list (public)
- POST /v1/sessions -> create/resume guest session (201/200)
- GET /v1/session -> current state
- POST /v1/session/restart -> abandon + new (201)
- GET /v1/puzzles/{slug} -> puzzle content if unlocked
- POST /v1/puzzles/{slug}/attempts -> submit attempt -> { correct, matched, total, points_awarded? }
- POST /v1/puzzles/{slug}/hints -> reveal tier (idempotent)
- GET /v1/debrief -> after completion
- GET /v1/health

## Rate limits
Authenticated per-session limits: 2s attempt pacing and 30 attempts/minute; 20 hints/minute; simulated terminal commands 150ms pacing and 120/minute. These are process-local controls, not the authoritative game timer.

## Puzzle 3 terminal
GET /v1/puzzles/stop-the-countdown/terminal -> authoritative CountdownState.
POST /v1/puzzles/stop-the-countdown/commands {command} -> CountdownState with output.

The terminal is a deterministic simulation; no host command or submitted SQL is executed.

## Origin check
State-changing requests require Content-Type application/json and Origin in ALLOWED_ORIGINS.
