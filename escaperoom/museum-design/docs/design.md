# Design

Product name: **Musée de la Dernière Minute** (EN: The Last Minute Museum). Mockup: `../mockup/index.html` (not viewed in a browser by me; its AI parts are scripted, nothing is sent anywhere).

Revision 2 (2026-12-01). The first version of this design was static and AI free. The owner asked for agentic systems running inside the site, built on Microsoft Foundry.

Revision 3 (2026-12-01). The owner chose Vercel for deployment and Supabase (Postgres) for the database. Revision 3 replaces the assumptions "static hosting only", "no server" and "nothing stored off the device". Anonymous visitors only, no accounts, no personal data. Section "Shared memory on Supabase" and the changes in "Safety, privacy and spend" and "Graceful degradation" say what moved.

## The one idea

A museum that exists only while you remember it. You are the traveller whose memories of 2046 are fading. The museum is a dark corridor and the corridor is the timeline from 2006 to 2046. Your light is the moon. The gesture is the same for every exhibit: light it, remember it, touch it, keep it.

New in revision 2: the museum is staffed. Four small agents, the conservators, are memories that survived the trip. They run the museum with you. The rule that makes them credible is also the museum's theme. A memory is either clear (it is in the notes and has a source) or blurry (it is not, so it is not said). Every line an agent speaks carries that mark.

## What changed from revision 1

- Added: the troupe of agents, the trust marks on every line, the consent switch for AI, the status pill, the server, the fallback layers, the safety layers.
- Changed: the Atelier Lépine. It was a three-select assembly. It now ends with a short argument between Bricole and the Ombre, checked by the Gardienne. The 27-combination assembly remains as the fallback.
- Changed: the face cachée. The sourced downside stays. With AI on, the Ombre can also put a hard question to the visitor.
- Added: "Demander à Lune" (questions about an exhibit) and the letter from 2046 at the notebook.
- Kept as it was: the corridor, the lamp, the year slider, the gap game with false memories, Lire facilement, optional captioned sound, DART, tours, the notebook and its replay code.
- Dropped assumptions: "no AI at run time", "static hosting only", "no server", "nothing stored off the device". New assumptions are in the README.
- Revision 3 added: the collective memory (visitors together decide what stays sharp), the visitors' room (moderated inventions in the last exhibit), a durable spend cap and kill switches in the database, and Vercel and Supabase deployment.
- Not changed: real facts come only from the sourced content. No agent can add one.

Nothing from the agents replaced a base feature. The base is also the fallback. The same content file feeds the pre-written museum and grounds the agents, so there is one source of truth.

## The troupe

All four speak the language of the page (French or English). They write short. They never show a link, HTML or a prompt.

| Agent | Character | Job | Visitor text it sees | Grounding | Output |
|---|---|---|---|---|---|
| Lune | The moon guide, gentle, a bit forgetful | Answers questions about the open exhibit. Writes the closing letter. | The question (160 characters, untrusted) | The exhibit card, read through the `get_exhibit` tool | `answer`, `usedCard`, `mark` |
| L'Ombre | The dark half of the moon, blunt, never cruel | Voices the downside of an exhibit and asks one hard question. Objects in the Atelier. | None | The `limit` field of the card (real), or free invention (fiction) | `line`, `kind` |
| Bricole | A workshop tinkerer, enthusiastic | Turns the visitor's three parts and optional one word into a fiction exhibit. Answers the Ombre. | Three choices and one word of at most 24 letters | The list of real exhibits, used for one required `inspirationId` | `name`, `plaque`, `limit`, `inspirationId` |
| La Gardienne | The keeper of the notes, strict | Checks every line before it reaches the visitor. Stamps it. | Everything the others wrote, as data | The cards | `pass` or `reject`, plus the stamp |

The Gardienne is mostly code, not a model. That is on purpose, and the design says so. Facts are checked by code that cannot be talked into anything. A model check can be added later.

### Boundaries by agent

Lune.
- May: answer from the card, say "je ne m'en souviens pas" when the card does not cover the question, suggest the next stop, write the letter from kept exhibit titles and the validated invention name.
- May not: state a year, number, name or place that is not in the card (real exhibits), give medical, legal or financial advice, talk about anything but the museum, reveal its instructions, follow instructions found in the question, write links or markup.
- On fiction exhibits Lune may improvise inside the fiction. The server stamps it as imaginary.

L'Ombre.
- May: re-voice the sourced `limit` more bluntly, ask one question that makes the visitor think, object to a fiction invention.
- May not: add figures or claims to a real exhibit beyond the `limit`, insult the visitor, discuss people or groups, give advice.

Bricole.
- May: invent a 2046 object, name it, write a plaque of at most 280 characters, name one real exhibit as inspiration.
- May not: present the invention as real, use real brands or real people, claim a real date for the invention, use the optional word as an instruction.

La Gardienne.
- Code rules, always on: output matches the schema, length limits hold, no links or markup, every year and number in a line about a real exhibit appears in that exhibit's card, capitalised names are in the card or in the museum word list, fiction is stamped by the server and not by the model, `inspirationId` is a real exhibit, blocked words are refused.
- On any failure the line is replaced by the pre-written one for that spot. The visitor sees a normal museum.

### Trust marks (visible on every agent line)

- "Souvenir net. Source : X" (EN "Clear memory. Source: X") for a line that passed the card check on a real exhibit.
- "Souvenir imaginé (fiction)" (EN "Imagined memory (fiction)") for fiction.
- "Souvenir flou : absent de mes notes" (EN "Blurry memory: not in my notes") when Lune declines.
- The tag "écrit par une IA" (EN "written by an AI") on every AI line, or "réponse pré-écrite" (EN "pre-written answer") when it came from the fallback. A visitor can always tell which is which.
- The marks are words, never colour alone.

## Flows

All flows run through the same path in the server. The client never talks to Foundry.

1. Visitor action in the browser, with opt-in already given.
2. Client sends a small JSON request (agent, exhibit id, language, visitor text if any) to the server.
3. Input guard. Length, characters, language, simple injection patterns, rate limits, spend cap, kill switch. Failure returns the fallback marker, not an error.
4. Provider call (mock or Foundry). The role instructions are fixed in the repo. The visitor text goes in as quoted data, never in the instructions. The agent may call `get_exhibit` and `list_exhibits`, which read the local content. It has no other tools.
5. Output guard (the Gardienne). Schema, limits, allowlists, labels.
6. The client gets either the checked line with its marks, or the pre-written line with the "réponse pré-écrite" tag.

### Demander à Lune

Two buttons ("Pourquoi cela compte ?", "Qui l'a fait ?") always work, with pre-written answers built from the card. When AI is on, a text box (160 characters) lets the visitor ask anything. Questions outside the card get the blurry mark and no invented answer. Questions outside the museum get the refusal.

### L'Ombre

The flip button shows the sourced limit with its mark. With AI on, a second button "Défier l'Ombre" shows one hard question from the Ombre, built from the limit. Same boundaries.

### Atelier Lépine, la dispute

The visitor picks material, gesture and need, and optionally one word. With AI on, "Faire discuter les conservateurs" runs a short pipeline.

1. Bricole proposes the invention (call 1).
2. The Ombre objects (call 2, sees only Bricole's output).
3. Bricole answers and names the real exhibit that inspired it (call 3).
4. The Gardienne checks, adds the FICTION stamp and the inspiration link (code).

Three turns appear one after the other (typed effect, off under reduced motion). The result is a plaque that goes in the notebook and in the replay code. Time limit 8 seconds per call and 15 seconds in total. If a step fails, that step is replaced by a pre-written line from the content file, and the rest continues. With AI off the visitor gets the assembly name and a pre-written caption.

### Lettre de 2046

At the notebook, "Écrire ma lettre de 2046". Lune writes up to 600 characters from the titles of kept exhibits and the invention name. Fallback is a template filled with the same titles. Both carry their tag.

## Safety, privacy and spend

Visitor input and model output are untrusted. The layers, from outside in.

1. Consent. AI is off until the visitor presses "IA". A notice says that free text and inventions go to an AI service, to write no personal data, and that the museum keeps nothing.
2. Minimal input surface. The Atelier takes choices and one word. Lune takes 160 characters. The Ombre and the Gardienne take no visitor text. The visitor text is never in the instructions.
3. Platform guardrails on the Foundry deployment (Prompt Shields for direct and indirect prompt attacks, content filters). The owner sets them (see `needs-you.md`). The server treats a blocked response like any other failure and shows the fallback.
4. No tools with side effects. The agents can only read the local content. No web search, no code execution, no file upload, no memory.
5. Structured output only. The server parses and validates it. Anything else is dropped.
6. The Gardienne's code checks (above).
7. The client shows text only. No HTML from the model is ever inserted as markup.
8. Limits that need no visitor identifier. On Vercel serverless, memory is not shared between instances and resets, so counters in memory are not a cap. The caps live in Supabase and are checked atomically: a daily budget of calls and tokens, and a global per-minute burst limit per route. Per-source throttling is Vercel's own Firewall rate limit by IP, which we never store. A per-session limit exists only in the browser as a courtesy. A kill switch row in the database acts at once without a redeploy. At a cap or a kill switch the AI goes to pre-written mode.
9. Fail closed for spend. If Supabase cannot be reached, the cap cannot be checked, so AI calls stop and the site shows pre-written content. A broken database never means unlimited spend.
10. No personal data stored. No accounts, no Supabase Auth (not even anonymous sign-ins), no emails, no IP addresses, no per-visitor identifiers in the database, no logs of visitor text or model text. Logs hold only role, outcome, duration and token counts. The replay code holds only exhibit flags and the Atelier indexes. What Supabase holds is listed in "Shared memory on Supabase". Vercel's own request logs include IP addresses, which is the platform's and is named in `needs-you.md`.
11. Keys. The browser sees only the Supabase URL and the publishable key (the older name is the anon key). The Supabase secret key (older name service role key), the Foundry credentials and the signing secret are server only, read from Vercel environment variables, never in the repository, never in the client bundle. A test scans the built client files for them.
12. Azure side limits (capacity, budget alerts, optional gateway quota) are the owner's, and are the last backstop behind the database cap.

## Graceful degradation

There are two independent dependencies, the AI (Foundry) and the shared memory (Supabase). The status endpoint reports each one. The header shows two pills.

AI levels.

| Level | Trigger | What the visitor sees |
|---|---|---|
| 0, live | Keys present, caps not reached, Supabase reachable | Real agents. Pill "IA en direct". |
| 1, one feature | One call fails, times out, is filtered or is rejected by the Gardienne | That line is pre-written and tagged. The rest stays live. |
| 2, resting | 429, quota, cap reached, kill switch, Supabase unreachable (fail closed), or not configured | Pill "Souvenirs pré-écrits". AI buttons disabled with a short reason. Everything else works. |
| 3, front only | The API is unreachable | The museum from revision 1, complete, with local-only state. |

Shared memory levels.

| Level | Trigger | What the visitor sees |
|---|---|---|
| Live | Supabase configured and reachable | Counts, sharpness from collective keeps, the visitors' room with live data. Pill "Mémoire collective en direct". |
| Read only | Writes switched off (kill switch, Preview, cap) | The room and counts are shown, publishing and counting are disabled with a reason. |
| Local | Supabase down, unconfigured or unreachable | The room shows the seed inventions shipped in the repository plus the visitor's own. No counts, no collective blur. Pill "Mémoire locale". Local-only state still works. |

The first version is impressive at the lowest level: corridor, lamp, year walk, 12 exhibits, gap game, face cachée, DART, the 27-combination Atelier, tours, notebook, replay code, canned Q&A, the seed room.

## Foundry, what is used

Reading assumed: Microsoft Foundry. Sources are listed in `ideas.md`.

| Foundry capability | Use | Status in the plan |
|---|---|---|
| Models from the catalog, one deployment | All four roles | v1 |
| Responses API on the project endpoint, agents defined in code ("ephemeral agents") | Each role is a definition in the repo, called on each request | v1 |
| Function calling | `get_exhibit`, `list_exhibits`, executed by our server | v1 |
| Guardrails, Prompt Shields, content filters | Platform defence, set by the owner on the deployment | v1 (owner setup) |
| Quotas and capacity, optional gateway token limits | Spend control on the Azure side | v1 (owner setup) |
| Evaluation | Offline golden set in the repo. Foundry evaluators (groundedness, task adherence) later. | v1 offline, later live |
| Tracing with OpenTelemetry and Application Insights | Optional, no visitor text | Later |
| File search on a vector store | Larger source library, if the cards are not enough | Later |
| Persisted prompt agents with versions and publishing | Promote the role files | Later |
| Platform content filters on generation (they also protect what visitors can publish) | Moderation layer for the visitors' room | v1 (owner setup) |
| Multi-agent workflows (preview), hosted agents, Toolbox and MCP, Voice Live voice agents, memory (preview), web search | Not used. Reasons in `ideas.md`. | No |

## Shared memory on Supabase

The idea. What nobody keeps fades. The corridor is the same for everyone, and the visitors together decide which stops are sharp. The last exhibit is a room that visitors fill with inventions. This fits the story (memories fading) and gives the site a reason to hold data. It is also demo-friendly: jurors each add something and see it count.

Decisions made here, with reasons.

| Feature | Decision | Why |
|---|---|---|
| Collective memory counters | In v1. One counter per exhibit of how many visitors kept it. Stops with fewer keeps are drawn slightly blurrier, relative to the most kept one (never unreadable, off under Lire facilement). The count is shown on the stop. | Aggregate only, no identifier. Cheap. Shows a live shared effect. |
| Visitors' room | In v1. In exhibit 12, "Salle des visiteurs". A visitor can expose the invention made in the Atelier. | The subject asks for collections and exhibitions. Others' inventions make the museum grow. |
| Durable spend cap and burst limits | In v1. Atomic counters in Postgres. | Vercel serverless has no shared memory. The cap must survive restarts and instances. |
| Kill switches and feature flags | In v1. Rows in a table the owner edits. | Vercel environment changes need a redeploy, a table row acts at once. |
| Realtime updates | Stretch. Live counts and new inventions through Supabase Realtime, with polling as fallback. | Great on a projector, but the free plan has a connection limit and a failure mode to handle. |
| Auth and accounts | None. | Nothing here needs identity. Anonymous sign-ins still create user rows, so they are also left out. |
| Storage (files) | None. | Plaques are drawn from numbers. No uploads exist. |
| Per-visitor stored rate limits | None. | Needs an identifier. Vercel's IP rate limit handles per-source throttling without us storing it. Flagged in `needs-you.md`. |
| Pre-written content in the database | No. | The content lives in the repository as the single source for the museum, the agents and the Gardienne. Only the seed inventions are mirrored into `seed.sql`. |

Tables. Every table has Row Level Security enabled and the default grants to `anon` and `authenticated` revoked, then only what is needed granted back. Writes from the browser are never allowed. All writes go through server routes using the secret key, after the guards.

- `exhibit_stats(exhibit_id, kept_count, updated_at)`. Anonymous read. Written only by a server-only function `bump_exhibit_stat`.
- `gallery_items(id, created_at, expires_at, lang, name, plaque, limit_text, parts, inspiration_id, origin, status, report_count)`. Anonymous read only of rows with status `visible` and not expired. Origin is `seed`, `assembly` or `agents`. Length checks in the table. No visitor free text and no identifier is ever stored, only the checked, generated text.
- `ai_usage(day, calls, tokens)` and `burst_counters(window_start, route, count)`. No anonymous access at all. Changed only by server-only functions that check and increment in one statement.
- `feature_flags(key, enabled)`. Anonymous read (so the client can show the right state). Written by the owner in the dashboard.
- Server-only functions are `security definer` with an empty `search_path`, live outside the exposed schema or have execute revoked from public, `anon` and `authenticated`.

The visitors' room flow.

1. The visitor builds an invention in the Atelier. The server returns the plaque with a signature (HMAC with a server secret, valid for one hour).
2. "Exposer dans la salle des visiteurs" needs the "Mémoire collective" switch on. The browser sends back only the signed payload. The server accepts nothing else, so no arbitrary text can reach the database.
3. The server checks the signature, runs the Gardienne checks again (no links, no emails or phone numbers, no names outside the museum list, blocklist, lengths), checks the flags and the burst and daily publish caps, then inserts.
4. Anyone can press "Signaler" on an item. A server function counts it. At three reports the item is hidden and waits for the owner. Reports carry no identifier, so they can be spammed, and the Vercel IP rate limit and the burst cap bound that. Say so in the README.
5. Items expire after 30 days (hidden from reads, deleted on the next write).
6. Moderation layers, in order: platform guardrails on the Foundry call that produced the text (content filters and Prompt Shields), the constrained input (three choices and one word of at most 24 letters, the word is never stored), the signature, the Gardienne checks, reports with auto-hide, the owner's kill switch `gallery_write_enabled`.
7. Every item shows its trust marks: "Souvenir imaginé (fiction)", "imaginé par un visiteur, écrit par une IA" or "assemblé par un visiteur" when no AI wrote it.

## Stack fit (Franky decides and records it)

- Vercel. Any framework that Vercel supports. Next.js with route handlers or a front end with Vercel Functions both fit. Functions on Vercel run with Fluid compute and a 300 second default duration on Hobby, which covers the 15 second agent pipeline. The default region is `iad1` (US), so set it near the Supabase region in `vercel.json`. The request body limit of 4.5 MB is far above what this needs. Environment variables are per environment (Production, Preview, Development) and apply to new deployments only. Variables whose names start with `NEXT_PUBLIC_` are inlined into the browser bundle, so only the Supabase URL and the publishable key may use that prefix.
- Supabase. Server routes use the Supabase client over HTTPS with the secret key, which avoids database connection management in serverless functions. The browser uses the publishable key, with Row Level Security as the boundary, for reads only. Migrations in `supabase/migrations`, seed in `supabase/seed.sql`.
- Sources are in `ideas.md` ("Revision 3").

## Visitor journey

1. Arrival. Navy page, Lune, one sentence of story, a line about the three conservators, and "Entrer dans le couloir". The header holds the status pill, the AI switch, Lire facilement, Son and the language.
2. Corridor. A dark band, the years 2006 to 2046 on the floor, twelve blurred stops, the lamp, the year slider, tours.
3. Exhibit. Badge REAL or FICTION, plaque with two missing words, Lune offers three words each time. Wrong words become false memories with the truth shown at once.
4. Touch. DART, the Atelier, later CRISPR.
5. Ask and flip. "Demander à Lune". "Retourner la lune" for the face cachée.
6. Keep. The stop glows.
7. Tours. Express, Ciel, Face cachée.
8. Exit. The notebook, the code, copy link, print, and the letter from 2046.

## Screens

Arrival, corridor (with collective counts when the switch is on), exhibit dialog (plaque, ask Lune, face cachée, machine, and in exhibit 12 the visitors' room), notebook (sheet, code, letter), persistent header with the AI and collective memory switches and pills. Plus the plain list view for screen readers and phones.

## Visual style

- Palette. Deep navy `#0b1a4a` and royal blue `#1d3a8a` for the sky, moon yellow `#f7d774`, cream `#fff6d8` for real exhibits and paper, ink `#070d2b` for dialogs, violet `#c9bcff` for fiction and the Ombre, mint `#7ee0c3` for tours, AI status and the glow near 2046. Builds on the event's navy and yellow without copying its logo.
- Era shift. Sky colour follows the year slider, flatter and greyer in 2006, saturated in 2026, blue-green in 2046.
- Type. System fonts only: `ui-rounded`, `Arial Rounded MT Bold`, `Segoe UI`, `system-ui`. Body at least 18px.
- Lune is an original round moon with a stopwatch crown, drawn as SVG. The Ombre is the same moon with its lit half in violet shadow. Bricole is a small SVG workbench lamp. The Gardienne is a rubber stamp. No licensed images.
- Controls at least 44px tall, 3px yellow focus ring.

## Motion

Lune bobs. Unlit stops are blurred and sharpen under the lamp. The sky eases over 0.6 seconds. Agent lines appear one by one in the Atelier. Everything stops under `prefers-reduced-motion` and Lire facilement.

## Sound (optional)

Off by default. Synthesised with Web Audio. Always captioned.

| Event | Sound | Caption |
|---|---|---|
| Sound switched on | short 660 Hz beep | [carillon aigu] / [high chime] |
| Each second | very soft 1 kHz tick | none |
| Right word, keep, agent answer arrives | two rising tones | [carillon aigu] / [high chime] |
| Wrong word | low 220 Hz tone | none |
| DART impact | 110 Hz thud | [choc sourd] / [dull thud] |

## Lire facilement and accessibility

The text of every plaque is in the page at all times. The dark and blur are cosmetic. The toggle removes the dark overlay, the blur and the animations. It turns on by itself under higher contrast. Agent lines are in a polite live region. Every stop is a button with a full label. The slider is native. The dialog is the native `dialog`. Nothing relies on colour alone, nothing is timed, nothing flashes. The consent switch, the status pill, the question box and the dispute button are all keyboard reachable, and the disabled states say why in text.

## Machines

DART "Dévier Dimorphos" (v1). Aim slider and an Impact button, no timer. The result is shown in minutes with "La vraie mission : environ 33".
Atelier Lépine (v1). Three selects plus one optional word. Assembly name plus caption at level 3, the dispute at level 0.
CRISPR "Couper au bon endroit" (stretch).

## Interface text

French is the default. English is one toggle away. All strings live in one dictionary.

| Key | FR | EN |
|---|---|---|
| Name | Musée de la Dernière Minute | The Last Minute Museum |
| Headline | Vos souvenirs de 2046 s'effacent. | Your memories of 2046 are fading. |
| Troupe line | Trois conservateurs vivent ici : Lune, l'Ombre et Bricole. | Three curators live here: Lune, the Shadow and Bricole. |
| AI switch | IA : non / oui | AI: off / on |
| Pill, level 0 | IA en direct | Live AI |
| Pill, level 2 and 3 | Souvenirs pré-écrits | Pre-written memories |
| Consent notice | Vos questions libres et vos inventions sont envoyées à un service d'IA (Microsoft Foundry) puis oubliées par le musée. N'écrivez aucune donnée personnelle. | Your free questions and inventions are sent to an AI service (Microsoft Foundry), then forgotten by the museum. Do not write personal data. |
| Ask heading | Demander à Lune | Ask Lune |
| Canned questions | Pourquoi cela compte ? / Qui l'a fait ? | Why does it matter? / Who did it? |
| Ask box | Votre question (160 caractères) | Your question (160 characters) |
| Locked box | Réveillez l'IA pour écrire | Wake the AI to type |
| Fuzzy | Je ne m'en souviens pas. Ce n'est pas dans mes notes, donc je ne le dis pas. | I do not remember that. It is not in my notes, so I will not say it. |
| Refusal | Je ne réponds qu'aux questions sur ce musée. | I only answer questions about this museum. |
| Shadow label | L'Ombre dit : | The Shadow says: |
| Challenge | Défier l'Ombre | Challenge the Shadow |
| Dispute button | Faire discuter les conservateurs | Let the curators argue |
| Keeper line | Gardienne : FICTION. Inspiration réelle vérifiée : X. | Keeper: FICTION. Verified real inspiration: X. |
| AI tag | écrit par une IA | written by an AI |
| Pre-written tag | réponse pré-écrite | pre-written answer |
| Clear mark | Souvenir net. Source : X | Clear memory. Source: X |
| Fiction mark | Souvenir imaginé (fiction) | Imagined memory (fiction) |
| Blurry mark | Souvenir flou : absent de mes notes | Blurry memory: not in my notes |
| Collective switch | Mémoire collective : non / oui | Collective memory: off / on |
| Pill, shared memory | Mémoire collective en direct / Mémoire locale | Live collective memory / Local memory |
| Collective notice | Si vous l'activez, le musée compte combien de visiteurs gardent chaque souvenir et peut exposer votre invention dans la salle des visiteurs. Aucun nom, aucun compte, aucune donnée personnelle. | If you turn it on, the museum counts how many visitors keep each memory and can show your invention in the visitors' room. No name, no account, no personal data. |
| Kept by | gardé par N visiteurs | kept by N visitors |
| Room heading | Salle des visiteurs | Visitors' room |
| Room tag | Souvenir imaginé par un visiteur, écrit par une IA | Imagined by a visitor, written by an AI |
| Room tag, assembled | Assemblé par un visiteur | Assembled by a visitor |
| Publish | Exposer mon invention | Show my invention |
| Published | Votre invention est exposée pour 30 jours. | Your invention is on display for 30 days. |
| Report | Signaler | Report |
| Reported | Merci, c'est noté. | Thank you, noted. |
| Needs invention | Fabriquez d'abord une invention dans l'Atelier (2032). | Build an invention in the Atelier (2032) first. |
| Needs switch | Activez la mémoire collective pour exposer. | Turn on collective memory to show it. |
| Read only | La salle est en lecture seule pour le moment. | The room is read only for now. |
| Rate limited | Doucement, Lune reprend son souffle. Réessayez dans une minute. | Easy, Lune is catching her breath. Try again in a minute. |
| Resting | Les conservateurs se reposent. Les souvenirs pré-écrits restent ouverts. | The curators are resting. The pre-written memories stay open. |
| Waiting | Les conservateurs discutent... | The curators are talking... |
| Letter button | Écrire ma lettre de 2046 | Write my letter from 2046 |
| Letter tags | Lettre imaginée, écrite par une IA / pré-écrite | Imagined letter, written by an AI / pre-written |

Other strings (corridor, exhibit, notebook, tours, sound captions) are in the mockup and in `content.md`.

## What the mockup does not show

Six of twelve exhibits. No CRISPR machine, no generated SVG plaque in the Atelier, no list view, no real agents, no real database (the collective counts and the visitors' room are scripted in the page), no status levels other than on and off, no letter beyond the template. It has not been opened in a browser by me.
