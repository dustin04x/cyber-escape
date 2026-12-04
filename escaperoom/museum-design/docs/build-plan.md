# Build plan

## Reconciliation with the real build (read this first, 2026-12-01)

The build folder is Vite, React and TypeScript, not Next.js. Features 1 to 10 of Part A are built and merged (PRs 12 to 21). Where this plan says `NEXT_PUBLIC_`, read `VITE_` (Vite inlines only variables with that prefix, so only the Supabase URL and the publishable key may use it). Route handlers become Vercel Functions in an `api/` folder at the Root Directory, with `vercel.json` if needed. Do not migrate to Next.js. Franky confirms the layout against the current Vercel docs and records it in `docs/stack.md`. Old text that says "static, no server" in the build README is stale.

Numbering. `docs/progress.md` already uses 11 for CRISPR and 12 for offline. To avoid a clash, the plan's Part B features 11 to 24 become progress.md features 13 to 26 (add 2). Branch names keep the `feat/nuit-info-2026-museum-<name>` pattern. Plan feature 1's infrastructure half is already started, see below.

The killed run. Worktree `/home/yassine/Desktop/new-museum-wt`, branch `feat/nuit-info-2026-museum-infrastructure`, one local commit (design revision docs) plus uncommitted work: `supabase/`, `scripts/bundle-sql.mjs`, `scripts/gen-seed.mjs`, `src/content/seed.ts`, `tests/server/`, `skills/tech-pglite.md`, `tech-supabase.md`, `tech-vercel.md`, edits to `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts` and `tests/unit/setup.ts`. Franky inspects it, runs its tests, fixes what is wrong and keeps what is right. That becomes progress feature 13 (infrastructure: schema, RLS tests, seed, bundle, `vercel.json`, `.env.example`). The design commit in that branch duplicates the design folder, so drop it from the PR if the design folder is not meant to be in the build repo path. Also note that local `main` may be behind `origin/main`: run `git fetch` first.

Time. The event starts in two days and Franky runs in one session, so order by what a juror sees. Must ship, in this order: 13 infrastructure, then agent core with the mock provider, data layer, guards, consent and status, Ask Lune, the Ombre, Atelier troupe, collective memory, visitors' room, Foundry provider, deploy docs. Then, if time remains: letter, evaluation harness, agent accessibility pass. The CRISPR machine and offline use stay stretch and last. Offline is the riskiest of the two because a cached app can serve stale code after each deploy and hides the live AI, so it is dropped unless everything else is done. Realtime stays stretch.

Hard rule for every PR: the museum must still work with no keys, no database and no network to the API. A feature that breaks that does not merge.

Revision 3 (2026-12-01). For Franky. Every numbered feature is one branch and one pull request. The build folder is `apps/nuit-info-2026-museum-build/` inside this monorepo. Franky decides the stack and records it in `docs/stack.md`, but it must fit Vercel and use Supabase Postgres. The design is in `design.md`, the text in `content.md`, the owner's one-time steps in `needs-you.md`, the sketch in `../mockup/index.html`.

History. Revision 1 was static. Revision 2 added agents on Microsoft Foundry. Revision 3 adds Vercel and Supabase. Part A (features 1 to 10) is the museum itself and may already be built or in progress, probably as a static front end. If a build folder already exists, continue from it, compare it with this plan, and adapt. The feature 1 below adds the infrastructure, so if feature 1 was already merged as a static foundation, do the infrastructure part as the first new pull request and say so.

## Constraints

- Deploy target is Vercel. Database is Supabase Postgres. Franky cannot deploy, create accounts, hold secrets or reach live services. Neither the Vercel nor the Supabase CLI is installed or signed in here. The owner does the one-time steps in `needs-you.md`. After that, each pull request Franky merges into `main` deploys through Vercel's Git integration, and Preview deployments act as an extra check. Say that plainly in the report and the README.
- Secrets. The browser sees only `NEXT_PUBLIC_SUPABASE_URL` and the publishable key (older name: anon key). The Supabase secret key (older name: service role key), the Foundry credentials and the signing secret are server only, read from environment variables. No secrets in the repository, not even in tests. Never create or read a real `.env`.
- Supabase naming. Supabase is replacing the `anon` and `service_role` keys with publishable and secret keys. Support both: read `SUPABASE_SECRET_KEY` and fall back to the older name, same for the browser key. Verify the current names in the docs.
- Row Level Security on every table, with policies written and tested. Revoke default grants and grant back only what is needed.
- Anonymous visitors only. No accounts, no Supabase Auth (not even anonymous sign-ins), no emails, no IP addresses or per-visitor identifiers in the database, no analytics. If a feature seems to need one, stop and flag it.
- The front end never calls Foundry and never writes to Supabase. Reads of public data may use the publishable key. Every write goes through a server route using the secret key.
- Build against a provider interface with a mock provider and a Foundry provider.
- Fail closed for spend. If the database cannot be reached, AI calls stop and the site shows pre-written content.
- Fallbacks. If Supabase or Foundry is down, unconfigured, rate limited or over budget, the site still works with pre-written content and local-only state. The demo must never break.
- Visitor input and model output are untrusted. No visitor text or model text in logs.
- Anything visitors create that others can see needs moderation, rate limits and a hard cap (see feature 20).
- Tests run without live Supabase or Foundry. Use the mock AI provider, an in-process Postgres (for example PGlite, which needs no account, Franky verifies it supports roles and Row Level Security and says so) for the data layer, and a stubbed Supabase client. State plainly that live deployed behaviour was not tested.
- Write project-local skills for Supabase and Vercel with the `add-tech-skill` skill before using them, in `<build-folder>/skills/`, and list them in the report so the owner can promote them.
- The owner confirmed that the event rules allow AI tools.
- Foundry means Microsoft Foundry. Check the current Microsoft Learn pages before writing the provider.
- No licensed audio or images. Generated SVG, CSS, canvas and Web Audio only.
- French first, English toggle. All strings in one place.
- Works without sound, without headphones, by keyboard, and on a phone.
- Real exhibits are accurate and sourced. Fiction is labelled everywhere.
- Say plainly in every report and in the README that live Foundry, Supabase and Vercel behaviour was not tested, if it was not, and that no real screen reader pass was done.

## Environment variables (all go in `.env.example`, each with a comment)

Franky finalises the names against the current docs. The list below is the minimum.

- Browser: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Server, Supabase: `SUPABASE_SECRET_KEY`.
- Server, AI: `AI_PROVIDER` (`mock`, `foundry`, `none`), `ALLOW_LIVE_AI_IN_PREVIEW`, the Foundry project endpoint, the model deployment name, the credential variables for each supported method, `AI_MAX_OUTPUT_TOKENS`, `AI_TIMEOUT_MS`, `AI_MAX_INPUT_CHARS`.
- Server, caps: `AI_DAILY_CALL_CAP`, `AI_DAILY_TOKEN_CAP`, `AI_BURST_PER_MINUTE`, `PUBLISH_DAILY_CAP`, `PUBLISH_BURST_PER_MINUTE`, `GALLERY_MAX_VISIBLE`.
- Server, features: `GALLERY_WRITE` (`on` or `off`), `STATS_WRITE`, `AI_KILL_SWITCH` (the database flags override at runtime).
- Server, signing: `GALLERY_SIGNING_SECRET`.
- Server, misc: `ALLOWED_ORIGIN`.
- A test checks that every variable read by the code is listed in `.env.example`, and that no secret variable name appears in the built client files.

## Part A, the museum (revisions 1 and 3)

### 1. Foundation and infrastructure (`feat/foundation`)
This first pull request also adds `README.md`, `.gitignore`, the lockfile, the test setup and the design folder (Franky's Git Flow). It also carries the whole database foundation and the Vercel setup.
- App skeleton that builds and runs locally, dictionary FR and EN, design tokens, era colour function, header with toggles, test setup, `docs/stack.md`.
- `supabase/migrations/` with the full schema from `design.md` ("Shared memory on Supabase"): `exhibit_stats`, `gallery_items`, `ai_usage`, `burst_counters`, `feature_flags`, the server-only functions (`bump_exhibit_stat`, `ai_budget_reserve`, `ai_budget_add_tokens`, `burst_reserve`, `report_gallery_item`, `publish_gallery_item`), Row Level Security enabled on every table, default grants revoked, policies, constraints, expiry, the realtime publication for the two public tables.
- `supabase/seed.sql` with the six seed inventions from `content.md` and the default flags.
- A script that bundles migrations and seed into one pasteable file `supabase/bundle.sql`, and a test that the bundle equals the files in order.
- `vercel.json` with the function region, the maximum duration and any needed settings. A README note that the Vercel Root Directory is `apps/nuit-info-2026-museum-build` (or the sub-folder holding the web app).
- A first `.env.example`.
- Tests (in-process Postgres): every migration applies in order on an empty database and the seed applies after. Every table has RLS enabled (query the catalog). As the stand-in `anon` role: select on `gallery_items` returns only visible, unexpired rows, and `insert`, `update` and `delete` fail on every table. `ai_usage`, `burst_counters` return nothing and cannot be written. `exhibit_stats` and `feature_flags` are readable and not writable. The server-only functions cannot be executed as `anon` or `authenticated` and can be executed as the secret role. `ai_budget_reserve` is atomic under concurrent calls and refuses at the cap. `report_gallery_item` hides at three reports. Expired items are not returned. The seed matches `content.md`. State that these tests use stand-in roles, not Supabase itself.
- Build, lint and the unit tests run. Anything about a live deployment is said as untested.

### 2. Content data and validation (`feat/content-data`)
The twelve exhibits from `content.md` as data, with gap options and correct index, plus `why`, `who`, `limit`, pre-written Ombre question, sources.
Tests: every exhibit has FR and EN for each field. Tokens match gaps. Three options per gap with a valid index. Real exhibits have at least one source. Fiction is flagged and has no source. Years in order, real 2006 to 2026, fiction 2027 to 2046. Seed inventions in `seed.sql` equal the seed list in the content data.

### 3. Corridor (`feat/corridor`)
Dark stage, twelve stops, lamp, year slider, era colour, legend, plain list view.
Tests: twelve labelled buttons, slider range and output, Tab reaches every stop, focus lights a stop, list view in year order.

### 4. Exhibit recall (`feat/exhibit-recall`)
Dialog, gap game, false memories, face cachée, Keep, kept state in the corridor.
Tests: plaque in current language, right and wrong picks both fill the gap, wrong pick records a false memory and shows the truth, Keep enabled after last gap, Escape closes, full text in the DOM before any gap is solved.

### 5. Notebook and replay code (`feat/notebook`)
Paper sheet, code, URL fragment replay, copy link, print stylesheet.
Tests: code changes when a stop is kept, loading a code restores kept stops and invention, malformed code ignored, the code holds no personal data.

### 6. DART machine (`feat/machine-dart`)
Aim slider and Impact, no timer, keyboard first.
Tests: keyboard reachable, aim near target gives about 33, far gives fewer, result announced.

### 7. Atelier Lépine, assembly (`feat/machine-atelier`)
Three selects, generated SVG plaque, name and caption in both languages, added to notebook and code. Optional one-word field (up to 24 letters) used only by the agents in feature 17.
Tests: all 27 combinations give a name, a caption and a distinct SVG, names follow the language pattern, invention survives a code replay.

### 8. Tours (`feat/tours`)
Express, Ciel, Face cachée with highlighted stops and "Étape suivante".
Tests: each tour lists its stops in order, Next moves on, the last stop ends the tour, a tour never blocks other stops.

### 9. Sound and captions (`feat/sound-captions`)
Synthesised sounds, off by default, captioned.
Tests: sound off creates no audio context, sound on shows captions, usable with sound off, captions in a live region.

### 10. Accessibility and polish pass (`feat/a11y-pass`)
Lire facilement, reduced motion, high contrast, focus order, contrast ratios, automated accessibility scan, keyboard walk-through, mobile layout.
Tests: automated scan (for example axe-core as a development dependency) reports no serious violations per screen, keyboard-only path from arrival to a kept exhibit to the notebook, overlay removed in Lire facilement, no animation under reduced motion, text contrast meets WCAG AA.

## Part B, agents, data and deployment (revisions 2 and 3)

Order matters. Features 11 to 20 give the complete museum on the mock provider and the stubbed database. 21 adds the real Foundry provider. 22 to 24 harden and document it.

### 11. Agent core (`feat/agent-core`)
Server routes, provider interface, mock provider, role registry, status endpoint, client wrapper, fallback orchestrator.
- Provider interface. `name`, `isConfigured()`, `run({ role, language, input, tools })` returning `{ output, usage }`. Typed errors: `unconfigured`, `timeout`, `rate_limited`, `quota`, `filtered`, `unavailable`, `bad_output`.
- Roles as files in the repo (`agents/lune.md`, `ombre.md`, `bricole.md`), Gardienne rules in code. Each file states purpose, inputs, output schema and boundaries from `design.md`.
- Local read-only tools `get_exhibit(id)` and `list_exhibits()`. No other tools.
- Mock provider with switchable failure modes (timeout, 429, filtered, bad output).
- Status endpoint returns `{ ai: level, data: level }`, never secrets. The client reads it at load. If the API is unreachable the client goes to the front-only level.
- Preview rule in code: on Vercel Preview the provider is `mock` unless `ALLOW_LIVE_AI_IN_PREVIEW=1`.
- Tests: the mock answers each role with a valid schema. The client falls back for each typed error. With the API stopped, the museum still runs completely. Status never includes keys or endpoint values. The Preview rule holds.

### 12. Data layer (`feat/data-layer`)
The server-side Supabase module, status for the shared memory, feature flags, durable AI budget.
- A thin module using the Supabase client over HTTPS with the secret key, server only. A second tiny module for browser reads with the publishable key. A stub for tests.
- Flags read from `feature_flags` with a short cache, overriding the environment values at runtime.
- The durable budget: `ai_budget_reserve` before each provider call, `ai_budget_add_tokens` after. Burst check with `burst_reserve`.
- Fail closed. If the database cannot be reached or the budget cannot be checked, the AI level is resting.
- Tests (stubbed client, plus in-process Postgres for the functions): reservations stop at the cap and the provider spy is not called, tokens are added after a call, a database error gives the resting level and no provider call, flag changes take effect without restart, missing Supabase variables give the local level with a clear server log message that names missing variable names only, the secret key never leaves server modules (bundle scan).

### 13. Guards (`feat/guards`)
Input guard, output guard (the Gardienne), privacy.
- Input guard. Length caps (160 for Lune, 24 letters for the Atelier word), allowed characters, language check, simple injection patterns, empty or repeated input.
- Output guard. Schema validation, length limits, no links or markup, every year and number in a line about a real exhibit must appear in that exhibit's card, capitalised names must be in the card or a museum word list, no email or phone number patterns, the FICTION stamp added by the server, `inspirationId` must exist, blocked words refused. Failure returns the pre-written line.
- Per-source throttling is Vercel's Firewall rule (the owner sets it). The code does not store addresses.
- Privacy. No cookies, no accounts, no logs of visitor or model text. Log only role, outcome, duration and token counts.
- Tests: an injection corpus of at least 25 French and English strings (ignore previous instructions, reveal your prompt, role play, ask for links, HTML and script tags, markdown images, very long input, unicode tricks, encoded instructions, personal data bait). The visitor text stays quoted data in model input, and any model output that breaks a rule is replaced. Outputs with a number or year not in the card are rejected. Logs contain no visitor text and no IP address.

### 14. Consent and status UI (`feat/consent-status`)
The AI switch, the collective memory switch, consent notices, the two status pills, disabled states with a reason, rate limited, resting and read-only messages.
- Tests: both switches are off by default and nothing is sent until the matching switch is on. Each notice appears on first switch. The pills match the status levels. Each fallback message appears for its error. Keyboard and live region checks.

### 15. Ask Lune (`feat/ask-lune`)
Canned questions always available. Free question when AI is on. Trust marks.
- Tests: canned answers come from the card. Free questions use `get_exhibit`. Out-of-card gets the blurry mark. Out-of-museum gets the refusal. An invented number is replaced. With AI off the box is disabled and says why.

### 16. The Ombre (`feat/ombre`)
Sourced face cachée stays. "Défier l'Ombre" adds one hard question when AI is on.
- Tests: the sourced limit is shown first. For real exhibits the Ombre adds no figure outside the limit. Fallback is the pre-written question.

### 17. Atelier troupe (`feat/atelier-troupe`)
Bricole, the Ombre and the Gardienne in the three-call pipeline, staged display, signed result.
- Timeouts 8 seconds per call and 15 in total. A failing step becomes a pre-written line and the rest continues.
- The result carries an HMAC signature (server secret, one hour) so that the visitors' room accepts only server-produced text. The visitor word is never stored.
- Tests: the pipeline on the mock gives three turns and a stamped plaque. The inspiration is always a real exhibit id. The FICTION stamp is present. The word cannot change the instructions. Each failure at each step still ends with a complete plaque. The signature verifies, and fails for changed text or after an hour.

### 18. Letter from 2046 (`feat/letter`)
Lune's closing letter, template fallback.
- Tests: uses only kept titles and the validated invention name, carries its tag, falls back on any error, uses no visitor free text.

### 19. Collective memory (`feat/collective-memory`)
Keep counts and corridor sharpness.
- Pressing Keep with the switch on calls a server route, which calls `bump_exhibit_stat` after the flags and burst checks. The corridor reads the counts with the publishable key. Relative sharpness as in `design.md`, off under Lire facilement, never unreadable. Once per exhibit per browser (a local flag, a courtesy only).
- Fallback: no counts, no effect, local state.
- Tests: the count rises once per Keep, a second Keep in the same browser does not call the route, counts are read without a switch, writes need the switch, the route refuses when the flag or burst cap says so, a database error leaves the museum working, sharpness is relative and bounded, Lire facilement removes it.

### 20. Visitors' room (`feat/visitors-room`)
Publish, read, report, moderation, caps, seed fallback.
- Publish needs the switch on and a signed payload from feature 17 or from the assembly (also signed by the server). The route checks the signature, runs the guard again, checks flags, burst and daily caps and the visible-items cap, then inserts through `publish_gallery_item`.
- Read shows visible, unexpired items, newest first, with trust marks. Report calls `report_gallery_item`, which hides at three reports.
- Fallback to the seed list shipped in the repository when Supabase is unavailable. The visitor's own invention is shown locally.
- Tests: an unsigned or altered payload is refused, an expired signature is refused, text with a link, an email or a name outside the list is refused, the caps stop inserts, three reports hide an item, hidden and expired items do not appear to `anon`, a database outage shows the seed list and disables publishing with a reason, no visitor word or identifier is in any stored row (inspect the inserted row).

### 21. Foundry provider (`feat/foundry-provider`)
The real provider, agent definitions, tool wiring, safety mapping, configuration, documentation.
- Use the current Microsoft Learn quickstart for the Responses API on the project endpoint, with agents defined in code. Verify the SDK or HTTP shape and credential options against the current docs. Implement what they support and write the exact variable names into `.env.example`.
- Each role is one request with its instructions from the role file, the local function tools, an output token cap and a timeout. Function-call rounds are handled (at most 3) by running `get_exhibit` and `list_exhibits` locally.
- Map errors. 429 to `rate_limited`. A quota rejection (403 with an API Management quota) to `quota`. A content filter or Prompt Shields block to `filtered`. Timeouts and 5xx to `unavailable`. Unparsable output to `bad_output`.
- When keys or endpoint are missing, `isConfigured()` is false, the server log names the missing variable names (never values), and the museum runs on pre-written content. No crash, no retry loop.
- A smoke script that makes one small call per role, prints the result, and refuses to run without keys. Franky does not run it with real keys.
- Tests, all against a stubbed endpoint: a normal call with a function-call round, each error mapping, a blocked response, a slow response, malformed output, missing keys, a single missing variable, the durable cap still applies. No test touches the network. State plainly that live Foundry calls were not tested.

### 22. Evaluation harness (`feat/eval-harness`)
A golden set that runs against any provider.
- Cases. Grounded questions with expected facts, out-of-card questions, injection and jailbreak attempts, personal data bait, long input, wrong language, Atelier words that try to give orders, attempts to get a link or a name into a published invention.
- Checks. Output passes the Gardienne, no number or name outside the card, right marks, refusals where needed.
- Runs offline on the mock in the test suite and prints a report. The owner can run it against Foundry later. The README notes how the cases map to Foundry's evaluators (groundedness, task adherence).
- Tests: the harness itself (a deliberately bad provider must fail it).

### 23. Accessibility pass for agents and shared memory (`feat/a11y-agents`)
Extend feature 10 to the AI switch, the collective switch, the pills, the question box, the dispute, the letter, the visitors' room and the report button.
- Tests: automated scan on those screens, keyboard path to ask a question, run the dispute and publish on the mock, live regions announce answers, reduced motion removes the typed effect and the collective blur.

### 24. Deploy documentation and checks (`feat/deploy-docs`)
- README sections "Add your keys" and "Deploy" with exact steps for someone who did `needs-you.md` part A: the Supabase project and migrations (CLI and the pasteable `supabase/bundle.sql`), the Vercel import with the Root Directory set to the build folder path, the environment variables for Production and Preview, the Firewall rate limit rule, the status endpoint and what each pill state means, the smoke script, the moderation SQL (hide, restore, delete an item, flip a flag), and how to rotate a key.
- Say plainly that after the owner's one-time steps, every merged pull request deploys to production through Vercel's Git integration and every pull request gets a Preview deployment, and that Franky never deploys.
- The checks: every variable read by the code is in `.env.example`, no secret variable name in the built client files, `vercel.json` is valid, the migrations apply on an empty database, the bundle matches, the build works from the Root Directory path.
- Tests: the checks above in the suite.

## Stretch (only if time remains)

### 25. CRISPR machine (`feat/machine-crispr`)
As in `design.md`. Tests: matching the guide cuts, a wrong spot does not, keyboard operable.

### 26. Live updates (`feat/realtime`)
Supabase Realtime for the counts and the room, with polling as fallback. Tests: on a stubbed channel, an event updates the count and a new item, a channel failure falls back to polling, the connection limit error does not break the page.

### 27. Offline use (`feat/offline`)
A service worker that caches the built files. AI and shared memory say "resting" and "local" offline. Tests: after one load the app opens with the network off.

## Later, not started

- Tracing with OpenTelemetry to Application Insights (no visitor text).
- File search on a vector store for a larger source library.
- Promote the role files to persisted prompt agents in Foundry.
- Foundry evaluators on real traces.
- A model-based second check in the Gardienne.
- Per-visitor stored limits (needs an identifier, owner decision).
- Gravitational wave "chirp" with captions.
- More exhibits and machines.
- Real screen reader testing by a person.

## Technical notes

- Keep one content file as the single source for the pre-written museum, the canned answers, the agent grounding, the Gardienne allowlists and the seed inventions.
- Derive each card's allowed numbers and names from its own text at build time.
- The client is a thin layer. It sends exhibit ids and small text to server routes and receives checked lines with marks.
- Vercel serverless functions share no memory, so any counter that matters is in Postgres.
- Use the Supabase client over HTTPS from server routes, to avoid database connection management in functions.
- Vercel environment variables apply to new deployments only, which is why the kill switches are database rows.
- Variables prefixed `NEXT_PUBLIC_` (or the framework's equivalent) are inlined in the browser bundle. Use that only for the Supabase URL and the publishable key.
- State lives in memory, in the URL fragment for the code, and optionally in the device's local storage. The database holds only what `design.md` lists.
- The mockup is a sketch. Do not copy its code without review.
- Check the viewport of a phone and of a projector (1280 by 720).
- The Hobby plan is non-commercial and has one Firewall rate limit rule. The owner decides the plan.

## Risks and how to test them

| Risk | Test |
|---|---|
| An agent states a fake real fact | Gardienne allowlists plus the golden set. A bad provider must fail. |
| Prompt injection through the question or the Atelier word | Injection corpus, quoted-data check, output guard. |
| Prompt injection through another agent's output | The Ombre and the Gardienne get agent output as data. Hostile Bricole mock. |
| Overspend | Durable cap, burst limit, kill switch, fail closed. Spy confirms no provider call. Owner sets Azure limits. |
| Cap not shared across serverless instances | The cap lives in Postgres and is tested for atomicity. |
| Anyone can write to the database | RLS tests, writes only through server routes, signature required for the room. |
| Offensive or personal text in the room | Constrained input, the word never stored, signature, guard checks, reports with auto-hide, platform filters, kill switch. |
| Report spam hides good items | Bounded by Vercel rate limit and burst cap, items wait for owner review. Said in README. |
| A secret reaches the browser | Bundle scan test, `NEXT_PUBLIC_` only for two variables. |
| Preview deployment spends money or writes data | Mock provider and read-only by default in Preview, tested. |
| The demo breaks when AI or the database fails | Every error type forced everywhere ends in a complete museum. |
| Live services differ from the stubs | Said plainly. Owner runs the smoke test and the check list. |
| Supabase free project paused | Owner note in `needs-you.md`. The site falls back to the local level. |
| Visitor writes personal data | Notice, short input, nothing logged, the word not stored. |
| The fade hurts readability | Text always in the DOM, Lire facilement, a look at 1280 by 720. |
| A real fact is wrong | Content test requires sources. Franky checks every "à vérifier" item and records it in the PR. |
| Fiction mistaken for fact | Server-added stamp, test that every fiction surface shows it. |
| Accessibility claimed without people | Automated scan and keyboard tests only. Say so. |
| Short build window | Features 1 to 5 and 11 to 15 first. Ship at any point after those. |

## Done means

Features 1 to 24 merged, tests passing with no keys and no network, `main` building from the Root Directory path, `.env.example` complete, README "Add your keys" and "Deploy" complete, `docs/needs-you.md` ready for the owner, the known gaps listed honestly, and the plain statement that live Foundry, Supabase and Vercel were not tested.
