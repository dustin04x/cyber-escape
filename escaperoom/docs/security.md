# Security

Threat model: anonymous internet users, shared venue IP, curious players, leaked repo. No accounts.

Controls:
- Guest session token: 32 random bytes, base64url no padding, stored SHA-256 only, HttpOnly cookie, Secure in prod, SameSite=Lax, Path=/api/cyber.
- No session IDs in URLs/bodies; ownership derived from cookie.
- Backend owns validation, progression, scoring; browser never gets keys/specs/unrevealed hints/locked content.
- Rate limiting per IP+session; attempt pacing; cooldowns.
- Origin check on state-changing requests; trust X-Forwarded-For only TRUSTED_PROXY_HOPS.
- Body limit + timeout middleware; security headers (CSP, X-Frame-Options, etc).
- All SQL bind parameters; CI grep check.
- Supabase used as Postgres only; no service-role key anywhere; role cyber_api least privilege.
- Logging: structured JSON, request IDs; never log tokens, answers, specs, hints, or full payloads; validation failures log field names only.
- Puzzle 3 vulnerable code is text evidence only, never executed.
- Guest session security details: idle TTL 2h, absolute 12h; expiry returns SESSION_EXPIRED; restart abandons old session and issues new cookie; completion transactional.

Security gates (Phase 7): no key/spec/hint/locked content reachable from browser (automated); RLS/grants verified; rate limits tested; cookie flags verified.
