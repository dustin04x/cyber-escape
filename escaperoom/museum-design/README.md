# Musée de la Dernière Minute (Nuit de l'Info 2026)

Status: design revision 3 complete (agents on Microsoft Foundry, deployed on Vercel, data on Supabase), handed to Franky. Part A (features 1 to 10) is built and merged. The build plan now starts with a reconciliation section (Vite not Next.js, feature renumbering, the killed run's worktree, time order). EN name: The Last Minute Museum.

## Summary

A museum that exists only while you remember it. You are the traveller whose memories of 2046 are fading. The museum is a dark corridor that is also the timeline from 2006 to 2046. Your light is the moon. For each exhibit you light it, complete the two words Lune has forgotten, touch a small machine if there is one, flip the moon to see the downside, and keep it in a notebook that has a code to replay your visit.

The museum is staffed by four small agents, the conservators. Lune answers your questions and writes your letter from 2046. L'Ombre gives the downside and asks the hard question. Bricole invents with you in the Atelier Lépine and argues with the Ombre. La Gardienne checks every line in code before you see it. A memory is either clear (in the notes, with a source) or blurry (not in the notes, so not said), and every line shows which. Real history is authored and sourced, so no agent can invent a real fact. Fiction is stamped as fiction by the server.

Visitors also shape the museum together, anonymously. What nobody keeps fades, so stops that fewer visitors kept are drawn a little blurrier (collective memory, counted in Supabase). The last exhibit is a room of inventions that visitors chose to show, each one produced and signed by the server, checked, and removable by reports.

Twelve exhibits: six real (2006 to 2026, sourced), six fiction (2027 to 2046). Machines: DART and Atelier Lépine, CRISPR as a stretch. Guided tours. French first, English toggle. Optional synthesised sound, always captioned. If the AI is missing, limited, filtered or over budget, the museum runs on pre-written content and the demo never breaks.

## Brief (the event)

La Nuit de l'Info 2026 is the 20th edition, from Thursday 3 December 16:39 to Friday 4 December 08:01 (nuitdelinfo.com). The subject page "SUJET 2026" says that typing into the prompt of an obscure AI threw the participants 20 years ahead, to 2046. They are back in 2026, minutes before the 20th edition, with fading memories. The challenge is to create "votre musée des réussites de l'Humanité": what happened between 2006 and 2046, which inventions, discoveries and innovations came from slightly mad scientists, concours Lépine inventors, collectives, committed teams or happy accidents. Guided tours, themed rooms, unusual collections and exhibitions are suggested. The museum must be open to all and accessible to as many people as possible. It is not known whether this is the new subject or one of the two old ones.

The owner wants something very creative, that stands out from virtual museums made of card galleries, and that is a real, working, end-to-end web product, now with creative agentic systems inside it.

## Assumptions

- The audience is French. French first with an English toggle.
- "Foundry" means Microsoft Foundry (formerly Azure AI Foundry), with models, Agent Service, tools, guardrails and evaluation. Other readings: Palantir Foundry, or Foundry Local. Say so if one of those was meant.
- Confirmed by the owner (2026-12-01): the event rules allow AI tools. The product calls an AI service at run time.
- Replaced assumptions: "no AI at run time", "static hosting only", "no server", "nothing stored off the device". Decided by the owner (2026-12-01): the site is deployed on Vercel and the database is Supabase (Postgres). Server routes run the agents and write to the database. The front end still works alone with AI and the database off, using pre-written content and local-only state.
- The build folder is `apps/nuit-info-2026-museum-build/`, inside this monorepo. The Vercel Root Directory setting must be that path (or the web app's sub-folder, which Franky's README names). Supabase files live in `supabase/` inside the build folder.
- Anonymous visitors only. No accounts, no Supabase Auth, no emails, no IP addresses or per-visitor identifiers in the database. The database holds aggregate keep counters, moderated generated inventions (30 days, no identifier), spend counters and feature flags.
- Row Level Security on every table. The browser sees only the Supabase URL and the publishable key (older name: anon key). The Supabase secret key (older name: service role key), the Foundry credentials and the signing secret are server only, in Vercel environment variables.
- Neither the Vercel nor the Supabase CLI is installed or signed in on this machine, and Franky cannot deploy or create accounts. The owner does the one-time steps in `docs/needs-you.md`. After that, every pull request Franky merges into `main` deploys to production through Vercel's Git integration, and every pull request gets a Preview deployment as an extra check.
- Tests run with no network: the mock AI provider, an in-process Postgres for the data layer and a stubbed Supabase client. Live Foundry, Supabase and Vercel behaviour cannot be tested by Franky.
- Secrets stay on the server, supplied by the owner through environment variables. Franky never creates accounts, subscriptions or cloud resources and never holds real secrets or spends money.
- The owner adds the keys later. Until then the mock provider and the pre-written content run everything.
- The demo may be on a projector in a noisy room or judged remotely. Everything works without headphones. Sound is optional and synthesised in the browser.
- No cookies, no logs of visitor or model text. Free text goes to the AI service only after the visitor opts in. Collective features (counting keeps, publishing an invention) work only after a second opt-in.
- No licensed audio or images. Only generated SVG, CSS, canvas and Web Audio.
- Real history from 2006 to 2026 is accurate and checkable, with sources in `docs/content.md`. Fiction from 2027 to 2046 is labelled.
- A real screen reader pass cannot be done by Franky. Franky runs automated checks and keyboard testing.
- Live Foundry calls cannot be tested by Franky. The Foundry provider is covered by tests against a stubbed endpoint only.
- The build window is short (the event starts in about two days).

## Rules found

Source: https://www.nuitdelinfo.com (2026 page, fetched 2026-12-01). No global judging criteria are listed. Each partner challenge is judged on its own terms (examples: ergonomics, architecture, collaboration). The deliverable is a "site/application web", and special software must be reachable remotely. Development tools are free to choose. Projects go on the permanent site and teams get hosting space. Development freezes Friday 4 December 08:01, and juries have one week after. A team picks at most 5 partner challenges. Not found: team size, exact submission format. The owner confirmed that AI tools are allowed.

## Needs your decision

See `docs/needs-you.md` for the exact steps and the full list. In short: the Supabase project and migrations, the Vercel import with the Root Directory and environment variables, the Azure account, Foundry project, model deployment, guardrail, budget and cap values, plan choices (Vercel Hobby is non-commercial), data terms at Microsoft, Supabase and Vercel, moderation duty for reported items, a real screen reader pass, human review of the French and English text. Left out, because they would need personal data: accounts, Supabase Auth, per-visitor identifiers, IP storage, analytics, a guestbook.

## Files

- `docs/ideas.md`: the three directions, the merged choice, revision 2 with Foundry research, rejected parts, prior art.
- `docs/design.md`: the idea, the troupe and its boundaries, flows, safety, degradation levels, Foundry mapping, style, interface text FR and EN.
- `docs/content.md`: the twelve exhibits in French and English with sources, card fields, canned answers, system lines.
- `docs/build-plan.md`: Part A (the museum, features 1 to 10) and Part B (agents, data and deployment, features 11 to 24, stretch 25 to 27), one branch and pull request each, tests, risks.
- `docs/needs-you.md`: what the owner must do to go live.
- `mockup/index.html`: a self-contained sketch of the key screens. The AI parts are scripted. Not viewed in a browser by its author.
- Franky adds the code, `.env.example` and the "Add your keys" section here once built.
