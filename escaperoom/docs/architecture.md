# Architecture

## 1. Overview

```
Browser
  │  HTTPS, same origin:  /cyber-escape/*  (pages)   /api/cyber/*  (API)
  ▼
Next.js (frontend)  ── server-side rewrite: /api/cyber/:path*  →  ${CYBER_API_URL}/:path*
  ▼
Rust API (Axum, single service)  ── sqlx, role `cyber_api`, TLS ──▶  Supabase PostgreSQL
                                                                      schemas: cyber, cyber_private
```

Three runtime pieces only: the Next.js app, one Rust service, one Postgres database. The browser never talks to Supabase directly. Supabase is used purely as managed PostgreSQL (D-007).

## 2. Component responsibilities

| Component | Responsibilities | Explicitly NOT responsible for |
|---|---|---|
| **Next.js frontend** | Rendering briefing, puzzles, debrief; local UI state (filters, flagged lines, tool inputs); calling the API; timer display from server timestamps; proxying `/api/cyber/*` | Validating answers, computing score, deciding progression, storing secrets |
| **Rust API** | Guest sessions, cookie issue/verify, puzzle content delivery with lock enforcement, answer validation, hint delivery, scoring, rate limiting, origin checks, error envelope, logging | Rendering, content authoring UI |
| **PostgreSQL** | Persistent state, constraints, immutability triggers, least-privilege grants, RLS perimeter | Business rules beyond integrity constraints |

Rust internal modules (single crate, no workspace split for MVP):

| Module | Purpose |
|---|---|
| `config` | Typed env config, fail-fast on missing/invalid values |
| `routes` | Axum handlers per resource: `mission`, `session`, `puzzles`, `hints`, `debrief`, `health` |
| `session` | Token generation, hashing, cookie building, session lookup/extractor, expiry rules |
| `domain` | Pure game logic: state machine, scoring, validation engine (no I/O, easy to unit test) |
| `validation` | Normalizers and answer-kind matchers driven by the private validation spec |
| `db` | sqlx queries and transactions; the only module that touches SQL |
| `middleware` | Request ID, origin check, rate limits, body limit, timeout, security headers |
| `error` | `AppError` enum mapping to HTTP status and error codes |

Separating `domain` from `db` keeps scoring and validation testable without a database.

## 3. Proposed repository layout (greenfield; nothing here exists yet)

```
backend/
  Cargo.toml
  migrations/             # sqlx forward-only migrations (0001…)
  seeds/                  # mission content + secrets (see database §9)
  src/{main.rs, config.rs, error.rs, routes/, session/, domain/, validation/, db/, middleware/}
  tests/                  # API integration tests, fixtures
frontend/
  next.config.ts          # rewrites for /api/cyber
  src/app/
    page.tsx              # standalone root: redirects to /cyber-escape
    cyber-escape/
      page.tsx            # thin wrapper → <BriefingScreen/>
      mission/page.tsx    # thin wrapper → <MissionScreen/>
      debrief/page.tsx    # thin wrapper → <DebriefScreen/>
  src/features/cyber-escape/   # THE MODULE (everything game-specific lives here)
    api/                  # client.ts, schemas.ts (zod), errors.ts, mocks/ (MSW)
    state/                # session context + reducer
    components/           # shell, hud, timer, hint drawer, feedback, answer forms
    puzzles/              # breach-trail/, intercepted-note/, stop-the-countdown/
    styles/               # CSS Modules + tokens.css (scoped under .ce-root)
    content/              # static UI strings
    index.ts              # public exports
  tests/                  # component + e2e
docker-compose.yml
.env.example
```

Pages under `src/app/cyber-escape/` are thin wrappers so the module can be dropped into another Next.js app by copying `src/features/cyber-escape/` plus three small route files.

## 4. Dependency evaluation

Principle: standard library first; add a dependency only for a stated purpose. Versions: use current stable releases at implementation time and commit `Cargo.lock` / lockfile.

### 4.1 Rust backend

| Dependency | Purpose | Justification / alternative considered |
|---|---|---|
| `axum` + `tokio` | HTTP framework and async runtime | Tower middleware ecosystem fits rate limiting, tracing, limits; minimal boilerplate. `actix-web` is also capable, but axum's tower integration is simpler for this scope |
| `tower`, `tower-http` | Timeouts, body limit, request ID, tracing, security headers | Maintained alongside axum; avoids hand-written middleware |
| `serde`, `serde_json` | (De)serialization | Standard |
| `sqlx` (postgres, rustls, uuid, time, json, migrate) | Async Postgres, migrations | Async, bind parameters by default, built-in migrations. `diesel` is sync-first; `tokio-postgres` lacks migrations. Use runtime-checked `query_as` (D-014) to avoid compile-time DB dependency in CI |
| `uuid` | Identifiers | Standard |
| `rand` (OsRng) or `getrandom` | 256-bit session tokens | CSPRNG required |
| `sha2`, `hmac` | Hash tokens (SHA-256); HMAC IP hashes with pepper | Small, audited RustCrypto crates |
| `base64` | Token encoding (URL-safe, no padding) | Standard |
| `subtle` | Constant-time comparisons where comparing secrets in memory | Tiny; optional but cheap |
| `axum-extra` (cookie) | Cookie jar helpers | Avoids manual `Set-Cookie` formatting errors |
| `tower_governor` (or `governor`) | In-memory rate limiting by IP/session | Mature GCRA limiter with tower layer. Single-instance only (D-011) |
| `validator` | Declarative length/range validation of request bodies | Keeps validation rules near the types. Manual checks acceptable if it causes friction |
| `unicode-normalization` | NFKC normalization of answers | Prevents lookalike/width tricks in text answers |
| `thiserror` / `anyhow` | Error types / startup errors | Idiomatic split |
| `tracing`, `tracing-subscriber` | Structured JSON logs | Needed for request IDs and redaction discipline |
| `dotenvy` | Load `.env` in development | Dev only |
| Dev: `tokio-test`, `proptest` (optional), `serde_json`, `tower::ServiceExt` | Tests | `proptest` for normalizer/scoring invariants |

Rejected for MVP: `utoipa` (OpenAPI generation; the contract is hand-written), `redis` (no multi-instance requirement), `jsonwebtoken` (no JWT sessions; opaque tokens are simpler and revocable), `argon2` (no passwords).

### 4.2 Frontend

| Dependency | Purpose | Justification |
|---|---|---|
| `next`, `react`, `typescript` | Confirmed stack | App Router assumed (A-07) |
| `zod` | Runtime validation of API responses | Contract drift fails loudly in one place |
| `react-markdown` (HTML disabled) | Render narrative/briefing text from the API | Safe by default; avoids `dangerouslySetInnerHTML` |
| CSS Modules + CSS custom properties | Styling | No global CSS, no framework lock-in, avoids clashing with the main app's styling (D-012) |
| `next/font` with self-hosted open fonts | Typography | No third-party font requests |
| State: React Context + `useReducer` | App state | Server state is tiny (one session object); no state library (D-013) |
| Animation: CSS transitions/keyframes | Stamps, typing, reveals | No animation library; honour `prefers-reduced-motion` |
| Dev: `vitest`, `@testing-library/react`, `msw`, `@playwright/test`, `@axe-core/playwright` | Tests | See `testing.md` |

Rejected: Tailwind (global config would need reconciling at integration), Redux/Zustand/TanStack Query (unneeded), Framer Motion/three.js (scope), NextAuth/Supabase client libs (no accounts, no browser-to-Supabase calls).

### 4.3 Infrastructure

| Item | Choice | Note |
|---|---|---|
| Local DB | `postgres` container via Docker Compose | Fast, no Supabase CLI dependency |
| Hosted DB | Supabase project (staging/prod) | Roles guarded in migrations because `anon`/`authenticated` exist only on Supabase |
| Migrations | `sqlx migrate` | Source of truth is `backend/migrations` (D-015) |
| CI | GitHub Actions or equivalent: `cargo fmt/clippy/test`, `cargo audit`, `eslint`, `tsc`, `vitest`, Playwright | Assumed; platform unconfirmed |

## 5. Frontend/backend communication

- JSON over HTTPS, same origin. The browser calls `/api/cyber/v1/...`; Next.js rewrites to the Rust service `/v1/...`. The Rust service therefore never needs CORS in production.
- The session cookie is issued by the Rust service and scoped to the proxy path (`Path=/api/cyber`). The browser attaches it automatically; JavaScript cannot read it.
- State-changing requests must send `Content-Type: application/json` and an `Origin` in the allowlist (api-contract §1.3).
- The Rust service trusts `X-Forwarded-For` only from the configured number of proxy hops (`TRUSTED_PROXY_HOPS`).
- **Phase 0 spike (required):** verify the chosen host forwards `Set-Cookie` through the rewrite. If not, replace the rewrite with a Next.js Route Handler that proxies requests and copies `Set-Cookie`. Both keep the same browser-visible URLs.
- Local development without a proxy: the frontend may call the API directly with CORS enabled only when `APP_ENV=dev` and `credentials: include`. The default dev path should still use the rewrite to mirror production.

## 6. Guest session lifecycle

```
Visit /cyber-escape → GET /v1/mission (public briefing)
Click "Enter Mission" → POST /v1/sessions
   server: valid cookie? yes → return existing state (200)
           no → create token (32 random bytes), store SHA-256(token), create progress rows
                (puzzle 1 active, 2–3 locked), Set-Cookie, return state (201)
Each request: cookie → hash → lookup → check status/expiry → throttled last_seen update
Refresh/return: GET /v1/session → state → UI resumes at current puzzle (or debrief if completed)
Idle > 2 h or age > 12 h → SESSION_EXPIRED (401) → UI offers "Start a new investigation"
Restart: POST /v1/session/restart → old = abandoned, new session + new cookie (201)
Completion: puzzle 3 solved → one transaction: progress, score row, session=completed
Purge: scheduled DELETE of sessions older than retention (database §8)
```

Ownership: every query that touches session data is scoped by `session_id` derived from the verified cookie, never from client-supplied identifiers. There are no session IDs in URLs or bodies.

## 7. Puzzle validation, progression, scoring flow

1. Handler loads session (extractor) and puzzle by slug.
2. Open a transaction; `SELECT … FOR UPDATE` the `session_puzzle_progress` row.
3. Reject if puzzle is `locked` (PUZZLE_LOCKED) or `solved` (PUZZLE_ALREADY_SOLVED); apply attempt pacing rules from the progress row.
4. Load the private validation spec; run `domain::validate(spec, payload)` (pure function).
5. Insert an attempt row. If wrong: increment `wrong_attempts`, commit, return matched/total feedback.
6. If correct: compute puzzle points from DB state (`wrong_attempts`, revealed hints), set `solved`, set next puzzle `active`. If this was position 3, compute final score (elapsed from DB timestamps), insert `scores`, set session `completed`. Commit.
7. Respond. The client never sends points, timing, or progression values.

The same row lock serialises double-submits and concurrent tabs, so points cannot be awarded twice.

## 8. Database access patterns

- All SQL lives in `db`; all queries use bind parameters; no string-built SQL (CI check, security §11).
- Connection pool (default 5 connections) to Supabase over TLS (`sslmode=require`).
- Role `cyber_api` with least privilege (database §6). Migrations run as the owner role, never as the runtime role.
- Connection mode (direct vs Supabase pooler session mode vs transaction mode) is decided in the Phase 0 spike (U-02). If transaction-mode pooling is used, disable prepared statement caching in sqlx.
- Reads of public content are cacheable in memory (puzzles and evidence are immutable per mission version). Optional optimisation; not required for MVP.

## 9. Error handling

- Backend: all handlers return `Result<_, AppError>`. `AppError` maps to an HTTP status and stable `code` (api-contract §2). Database and unexpected errors become `INTERNAL` with a request ID; details go to logs only.
- Validation failures return `VALIDATION_ERROR` (422) with field-level `details`, never echoing the full payload.
- Frontend: `api/client.ts` converts the error envelope into typed errors. UI mapping: `SESSION_*` → "session lost" screen with restart; `ATTEMPT_COOLDOWN`/`RATE_LIMITED` → inline countdown using `retry_after`; `PUZZLE_LOCKED` → reload session state; network/`INTERNAL` → retry banner, preserving local inputs.
- Every response carries `X-Request-Id`; the UI shows it in the error banner to ease debugging.

## 10. Integration-readiness rules (apply from Phase 0)

These keep later integration cheap without designing the main app:

1. All game code lives in `src/features/cyber-escape/`; pages are thin wrappers.
2. No global CSS, no changes to `html`/`body`; all styles scoped under a `.ce-root` container with CSS variables.
3. No dependency on root layout, providers, or auth; the module brings its own context provider.
4. API base path is a single constant (`/api/cyber`) and must match the cookie path and rewrite prefix.
5. No `NEXT_PUBLIC_` secrets; the only frontend env var is server-side `CYBER_API_URL`.
6. Route prefix `/cyber-escape` is configurable by moving the three wrapper pages.
7. The Rust service stays a separate deployable. The main app integrates by adding the rewrite and copying the feature folder (assumption A-08; confirm with AMAN, U-06).

Illustrative integration steps (not part of the current phase): copy the feature folder and wrappers, add the rewrite and `CYBER_API_URL`, add a nav entry, run the E2E suite against the main app host.

## 11. Configuration and environment variables

| Variable | Side | Secret | Default | Purpose |
|---|---|---|---|---|
| `DATABASE_URL` | backend | **Yes** | none | Postgres URL for role `cyber_api` (`sslmode=require`) |
| `APP_ENV` | backend | No | `dev` | `dev`/`staging`/`prod`; gates CORS and cookie defaults |
| `PORT` | backend | No | `8080` | Listen port |
| `ALLOWED_ORIGINS` | backend | No | none | Comma-separated exact origins for the Origin check |
| `SESSION_COOKIE_NAME` | backend | No | `ce_session` (dev), `__Secure-ce_session` (prod) | Cookie name |
| `SESSION_COOKIE_PATH` | backend | No | `/api/cyber` | Must equal the proxy prefix |
| `COOKIE_SECURE` | backend | No | `true` except dev | `Secure` attribute |
| `SESSION_IDLE_TTL_SECONDS` | backend | No | `7200` | Idle timeout (2 h) |
| `SESSION_ABSOLUTE_TTL_SECONDS` | backend | No | `43200` | Absolute lifetime (12 h) |
| `IP_HASH_PEPPER` | backend | **Yes** | none | HMAC key for IP hashing (≥32 random bytes) |
| `TRUSTED_PROXY_HOPS` | backend | No | `1` | Hops to trust in `X-Forwarded-For` |
| `RL_*` | backend | No | see security §6 | Rate limit parameters |
| `DB_MAX_CONNECTIONS` | backend | No | `5` | Pool size |
| `RUN_MIGRATIONS` | backend | No | `false` | Dev convenience; prod runs migrations explicitly |
| `RUST_LOG` | backend | No | `info` | Log level |
| `CYBER_API_URL` | frontend (server only) | No | `http://localhost:8080` | Rewrite target |

`.env.example` is committed with placeholders; real `.env` files are git-ignored. No Supabase service-role key is used anywhere.

## 12. Deployment topology (assumption)

Frontend on the team's usual Next.js host; Rust service as a container on a small PaaS or VPS (U-01); Supabase hosted Postgres. Single Rust instance for MVP (D-011). Scaling out later requires moving the rate limiter to shared storage (Postgres or Redis); attempt pacing is already DB-backed.
