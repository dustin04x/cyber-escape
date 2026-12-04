import { fileURLToPath } from 'node:url'

// When BACKEND_URL is set (server side, read at build time), /api/* is proxied to the Rust API.
// Without it the site runs alone on its pre-written content.
const backend = process.env.BACKEND_URL?.replace(/\/+$/, '')

/** @type {import('next').NextConfig} */
export default {
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  poweredByHeader: false,
  // `npm run typecheck` runs tsc 7 separately; Next cannot drive it.
  typescript: { ignoreBuildErrors: true },
  // Without a backend the browser never calls /api.
  env: { NEXT_PUBLIC_HAS_API: backend ? '1' : '' },
  async rewrites() {
    return backend ? [{ source: '/api/:path*', destination: `${backend}/api/:path*` }] : []
  },
}
