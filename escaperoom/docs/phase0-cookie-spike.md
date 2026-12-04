# Phase 0 Cookie-Forwarding Spike

## Result
PASS. Next.js rewrites forward `Set-Cookie` from the Rust backend to the browser.

## Test commands
Backend:
```fish
APP_ENV=dev PORT=8090 RUST_LOG=info ./target/debug/cyber-escape-backend
```

Frontend:
```fish
CYBER_API_URL=http://localhost:8090 npm run dev -- --port 3010
```

Direct backend:
```fish
curl -s -D - -o /dev/null http://127.0.0.1:8090/v1/_spike/cookie
```

Through Next.js rewrite:
```fish
curl -s -D - -o /dev/null http://127.0.0.1:3010/api/cyber/v1/_spike/cookie
```

## Observed headers
```http
set-cookie: ce_spike=dev; Path=/api/cyber; HttpOnly; SameSite=Lax; Max-Age=60
```

The same `Set-Cookie` header survived the `/api/cyber/*` rewrite with the expected cookie path.

## Limitations
- Tested only in local development.
- The backend endpoint is development-only and returns 404 outside `APP_ENV=dev`.
- Production host behavior still needs verification on the chosen deployment platform.
- U-02 (Supabase connection mode) remains unresolved; SQLx remains disabled.
- Supabase keys provided during this session were not stored or used; no database password was available and no DB connection was enabled.

## Decision
The rewrite approach is viable for the MVP. The temporary spike endpoint can be removed after this report is reviewed.