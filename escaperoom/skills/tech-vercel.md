# Vercel (Next.js web project, Rust API project)

Project-local skill, written by Franky with `add-tech-skill`. Candidate for the shared `skills/` folder.

## Purpose

Deploy a Next.js site and a Rust API from monorepo sub-folders.

## When to Use

`vercel.json`, `backend/api/`, environment variables, deploy documentation.

## Inputs

`docs/stack.md`, both `.env.example` files.

## Workflow

1. Two Vercel projects, each with its own Root Directory: `web` and `backend`.
2. Rust runtime (beta): `Cargo.toml` at the project root, one `[[bin]]` per file in `api/`, `vercel_runtime` 2.x. Wrap an axum router with `vercel_runtime::axum::VercelLayer` and rewrite requests to it. It sees the original path, as in the official axum template.
3. Vercel builds with default Cargo features, so the runtime dependency must not be optional.
4. The web proxies `/api/*` to `BACKEND_URL` with a Next.js rewrite read at build time.
5. Variables apply to new deployments only. `VERCEL_ENV` is `production`, `preview` or `development`. Only `NEXT_PUBLIC_` variables reach the browser.
6. Vercel Services (beta) could hold both in one project. Not used: no official Rust service example was found.

## Required Context

- https://vercel.com/docs/functions/runtimes/rust (checked 2026-12-03)
- https://vercel.com/docs/services (checked 2026-12-03)
- https://vercel.com/docs/monorepos

## Outputs

`vercel.json`, `api/index.rs`, deploy docs.

## Validation

`cargo build --bin index` and `next build` succeed from their Root Directories.

## Boundaries

No login, project creation, link or deploy. Nothing is tested live. No secrets in `vercel.json`.

## Escalation

If a live deployment disagrees with this file, the owner reports the log and the file is corrected.
