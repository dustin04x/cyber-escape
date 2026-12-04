# Build plan (Next.js + Rust)

The design folder `../design/` stays the requirements. Its `docs/build-plan.md` was written for another stack; where they differ, this file wins.

1. Web parity with features 1 to 10 in Next.js, plus the Supabase schema and its tests.
2. Rust API: provider interface, mock, orchestrator and fallbacks, input and output guards, durable caps, signatures, the room and counters, Foundry provider.
3. Web side of the agents and shared memory: switches, pills, Ask Lune, the Shadow, the argument, the letter, counts, the visitors' room.
4. Deploy documentation.
5. Stretch, only if time remains: evaluation harness, agent accessibility pass, CRISPR machine, realtime, offline.

Hard rule for every pull request: the museum works with no keys, no database and no API.

Changes from the design's plan: route handlers are a separate Rust service proxied at `/api`; browser variables are `NEXT_PUBLIC_*` as designed; the mock provider's lines are labelled "simulated", not "written by an AI".
