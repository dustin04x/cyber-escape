# Stack

Owner change of 2026-12-03 (relayed by the coordinator): Next.js front end, Rust back end, at the repository root (`web/`, `backend/`). It replaces an earlier Vite + React build, which is not part of this repository.

| Part | Choice |
|---|---|
| Web | Next.js 16 App Router, React 19, TypeScript 5.9 (Next does not drive TypeScript 7). The museum is a client component rendered in the browser, because it reads the URL fragment and media queries on first render. |
| API | Rust, axum 0.8, tokio, reqwest (rustls). Vercel Rust runtime `vercel_runtime` 2.x (beta). |
| Database | Supabase Postgres, reached over REST (there is no official Rust client). |
| AI | Provider trait: mock and Microsoft Foundry (Responses API over HTTPS, no SDK). |
| Tests | Vitest + Testing Library, PGlite, Playwright with the installed Chrome, `cargo test` with local stubs. |

Rejected: one Vercel project with Services (beta, no official Rust service example found); Rust functions inside the Next.js project (one failing toolchain would stop the site from deploying).

## Two-faces game (2026-12-03)

The site is now `web/src/game/`: Next.js, React and TypeScript as above, plain CSS, no new dependency, no network call after load. State is React plus `localStorage`. The Rust API and Supabase are not used.
