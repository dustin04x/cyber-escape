# What you must do (owner)

Franky builds the whole system (site, agents, Foundry provider, Supabase schema, Vercel setup) but cannot create accounts, subscriptions or cloud resources, cannot deploy, and never holds real secrets. Neither the Vercel CLI nor the Supabase CLI is installed or signed in on this machine. This file lists the one-time steps that are yours. Until you do them, the museum runs on the mock provider and pre-written content, and nothing breaks.

Decisions already made (2026-12-01, relayed by the coordinator): the event rules allow AI tools. The site is deployed on Vercel. The database is Supabase (Postgres).

Reading of "Foundry". I assume Microsoft Foundry (formerly Azure AI Foundry). Other readings: Palantir Foundry, Foundry Local. Tell me before the build if you meant another one.

Folder names. The design folder is `apps/nuit-info-2026-museum/`. Franky builds in `apps/nuit-info-2026-museum-build/` inside this monorepo. That path is what you give Vercel as the Root Directory. If Franky puts the web app in a sub-folder, its README says the exact value.

## How deployment will work once you have done part A

- Every pull request Franky merges into `main` deploys to production automatically through Vercel's Git integration. Every pull request branch gets a Preview deployment, which is an extra check. Franky itself never deploys.
- Preview deployments are set to the mock AI provider and read-only data by default, so a pull request cannot spend money or write to the real database. You can change that in Vercel's Preview environment variables.
- Environment variable changes apply only to new deployments, so redeploy after changing one. The kill switches live in the database for that reason (see part C).

## A. One-time steps

Portal wording changes often. Follow the current pages linked here and trust them over this list.

### 1. Supabase

1. Create a Supabase project (https://supabase.com). Choose an EU region if you want data to stay in the EU. Write down the region, because the Vercel function region should match it.
2. Apply the schema. Two ways, pick one.
   - Without any CLI: open the project's SQL editor and paste the bundled file `supabase/bundle.sql` from the build folder (Franky generates it from `supabase/migrations/*.sql` and `supabase/seed.sql`, in order, and tests that it matches). Run it once.
   - With the Supabase CLI (install it yourself): from the build folder run `supabase link --project-ref <ref>` then `supabase db push`. Docs: https://supabase.com/docs/guides/local-development/database-migrations
3. Check in the dashboard that every table shows Row Level Security enabled. Franky's migrations enable it and its tests check the policies, but look once anyway.
4. Copy three values from the project's API settings. The project URL, the publishable key (the browser may see it), and the secret key (server only). Supabase is moving from the older `anon` and `service_role` keys to publishable and secret keys, and the older ones are being deprecated. Use the new ones if your project offers them. The code accepts either. Docs: https://supabase.com/docs/guides/api/api-keys
5. If you use the free plan, know that it pauses a project after a week of low activity and has a 0.5 GB database and 200 concurrent realtime connections (check https://supabase.com/pricing for the current numbers). Open the project the day before the event so it is not paused.

### 2. Vercel

1. Create a Vercel account and import the GitHub repository (https://vercel.com/docs/monorepos). Create one project for the build folder.
2. Set the Root Directory to `apps/nuit-info-2026-museum-build` (or the sub-folder Franky's README names). Do not run the Vercel CLI from that sub-folder, the docs say to run it from the repository root.
3. Set the function region to match the Supabase region (Franky puts a default in `vercel.json`, change it if needed). Check https://vercel.com/docs/functions/limitations for the current duration limits. The design needs about 15 seconds.
4. Add the environment variables from `.env.example` in the project settings, for Production, and for Preview (with the safe values below). The browser sees only the two variables whose names start with `NEXT_PUBLIC_`. Everything else is server only. Docs: https://vercel.com/docs/environment-variables
5. Add one rate limiting rule in the project's Firewall for the agent and write routes (`/api/*`), for example 20 requests per minute per IP. The Hobby plan allows one such rule. Docs: https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting
6. The Hobby plan is for personal, non-commercial use (https://vercel.com/docs/limits/fair-use-guidelines). A student competition is probably fine, but it is your decision which plan to use.

### 3. Microsoft Foundry (for live AI)

1. Have an Azure account with an active subscription. Creating it and paying is your decision. Set a budget with email alerts before anything else. I did not verify the current budget pages, so check the Azure portal.
2. Create a Microsoft Foundry resource and project (https://ai.azure.com), in a region that offers the model you want. Docs: https://learn.microsoft.com/azure/foundry/agents/overview
3. Deploy one chat model that supports function calling and the Responses API. Write down the deployment name. Quickstart: https://learn.microsoft.com/azure/foundry/agents/quickstarts/responses-api
4. Create a guardrail with Prompt Shields (user prompt attacks and indirect attacks) and content filters, and assign it to the deployment. Do not skip this, it is the platform layer of the injection and moderation defence. Docs: https://learn.microsoft.com/azure/ai-services/openai/concepts/content-filter-prompt-shields
5. Set the deployment capacity low. Docs: https://learn.microsoft.com/azure/foundry/openai/how-to/quota . Optionally put an API Management token limit in front: https://learn.microsoft.com/azure/foundry/control-plane/how-to-enforce-limits-models
6. Copy the project endpoint (form `https://<account>.services.ai.azure.com/api/projects/<project>`) and the credential method Franky's README names, into the Vercel variables. Never into the repository.

### 4. Check

1. Open the deployed site. The status pills should say AI and collective memory are live. If not, `/api/status` names the missing variable names (never values).
2. Run the Foundry smoke script from your machine with the variables set (Franky provides it, it refuses to run without keys).
3. Try one invention, publish it, report it from a second browser, and confirm it hides after three reports.

## B. Preview and production values

- Production: `AI_PROVIDER=foundry`, real caps, `GALLERY_WRITE=on`.
- Preview: `AI_PROVIDER=mock`, `GALLERY_WRITE=off`. The code also forces the mock provider on Vercel Preview unless `ALLOW_LIVE_AI_IN_PREVIEW=1` is set.

## C. Moderation and kill switches

- Kill switches are rows in a `feature_flags` table (`ai_enabled`, `gallery_write_enabled`, `stats_write_enabled`). Flip them in the Supabase table editor, they act at once without a redeploy.
- To hide or remove a visitor invention, edit `gallery_items.status` to `hidden` in the table editor (the SQL is in the README). Items hidden by three reports wait there for your review.
- Someone has to look at hidden items now and then. That is you or someone you name.

## D. Needs your decision

Franky leaves these out or uses the stated default.

- The Azure subscription, region, model and the real cap values. Default: conservative caps in `.env.example`, AI off until a visitor opts in.
- Vercel plan (Hobby is non-commercial) and Supabase plan. Default: free tiers.
- Data handling terms at Microsoft, Supabase and Vercel (retention, abuse monitoring, logs that include IP addresses on Vercel). I did not verify the current terms. Default: nothing personal is stored by the app, and the privacy notice says so.
- Anything that collects personal data. None is in the design. Left out: accounts, Supabase Auth (including anonymous sign-ins), emails, per-visitor identifiers in the database, IP storage, analytics, a guestbook with names. If you want per-visitor limits stored in the database, that is a personal-data decision.
- A real screen reader pass by a person. Franky only does automated checks and keyboard tests.
- Final human review of the French and English text, especially the real-history sentences.
- Retention of visitor inventions. Default: 30 days, then hidden from reads and deleted on the next write.
- Foundry tracing and evaluators on live traces. Default: off.
- Paid extras not in the design: Foundry memory, voice agents, web search tools, recorded audio or images with licences, Supabase Storage.
- Domain name.

## E. What Franky will tell you plainly

- It cannot call live Foundry, deploy, or reach a live Supabase, so none of those were tested live. The Foundry provider is covered by tests against a stubbed endpoint. The database is covered by tests on an in-process Postgres plus a stubbed Supabase client.
- The Row Level Security tests run against an in-process Postgres with stand-in roles, not against Supabase itself. They check the policy logic, not Supabase's own role setup. It will say if it also wrote pgTAP tests it could not run.
- It cannot test with a real screen reader.
- It has not seen the mockup in a browser.
