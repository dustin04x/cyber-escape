# Ideas

Three directions, written 2026-12-01. The owner picks one. Ratings are my own estimates on a 1 to 5 scale (5 is best for value and wow, 5 is worst for effort and risk). They are guesses, not test results.

The common problem: most teams will make a navigable gallery of cards with a text and an image per invention. That is the baseline to beat. All three directions below refuse the card grid.

Shared base for all three, because the subject asks for it:

- French first, English toggle, strings in one file.
- Keyboard-only use, visible focus, screen reader labels, reduced motion, large text, high contrast mode.
- Works on a phone, works offline after the first load, no account, no tracking.
- A fixed set of about 24 exhibits from 2006 to 2046. Real history up to 2026, labelled fiction after. Every exhibit says which it is.

---

## A. Le Musée qui s'efface (the museum that forgets)

Pitch: you are one of the travellers, your memories of 2046 are dissolving as you walk, and the only way to keep an exhibit is to rebuild it from what you still remember.

### First minute

A dark navy page, a golden moon stopwatch counting down. The guide, a small moon character called Lune, says "Vite, j'oublie déjà". You step into the first room. The labels are half legible, with letters dropping out like ink in water. Lune stumbles mid-sentence ("En 2031, une équipe de ... de ... boulangers ? a inventé ...") and you pick the missing word from three choices. A wrong word is not an error. It changes the invention into a stranger one, and Lune writes it on the label. Pick the right word and the exhibit snaps into focus and goes into your pocket.

### Signature features

1. Forgetting engine. Every label, image and sound degrades in real time (blur, missing letters, static) unless you are paying attention to it. Holding focus or answering brings it back. This is the story used as the interface, and it turns reading into a small game.
2. Mémoire à trous guide. Lune narrates each exhibit with gaps. The choices are written so that the wrong ones are funny and plausible. The wrong answers become "happy accidents", a collection room of inventions that only exist because someone misremembered.
3. The Nuit clock. The museum follows the real night. Rooms open in stages between 16:39 and 08:01, and the moon in the skybox moves with the real time. If the page is opened outside the window, it runs a compressed 15 minute night. This ties the product to the event and gives jurors a reason to come back at 07:00.
4. Le carnet. At the exit you get a printable "souvenir sheet" (an image and a PDF made in the browser) listing what you saved, what you got wrong, and a code. Opening the code on another device replays your exact visit. The code carries the visit in the URL, no server stores it.
5. Mode lisible. One switch turns decay off and gives every exhibit as plain text with a full audio read-out. Nothing in the game is required to reach the content.

### Look and feel

Keeps the identity and pushes it. Palette: deep navy (#0b1a4a to #1d3a8a gradient), moon yellow (#f7d774), warm cream paper for restored labels, a pale teal only for "restored" glow. Type: a heavy rounded display face for titles (system fallback if no font file), a humanist sans for body at 18px minimum. Motion: letters fade and jitter, restored text types back in, the stopwatch hand ticks once per second. Sound is optional and off by default: a soft clock tick, a rising chime on restoration. Layout is a single wide corridor that scrolls sideways on desktop and down on mobile, with doors to themed rooms. No card grid.

### How it answers the subject

2006 to 2046 is a timeline painted on the corridor floor. Themed rooms: Lépine (absurd inventions), Collectifs (things groups built), Hasards heureux (the wrong-answer collection), Les années terribles (what went wrong, kept short and serious). Guided tour is Lune. Unusual collection is the happy accidents. Temporary exhibition is the night clock, which unlocks a different room each few hours. Accessibility is Mode lisible plus audio.

### Ratings

- User value 4. Wow 4. Effort 3 (mostly front end and content writing). Risk 2.

### Expected stack

A static front end with canvas or CSS effects, text-to-speech from the browser, a small JSON of exhibits, no database. Franky decides.

### Risks and decisions

- The forgetting effect can hurt readability. Mode lisible must be the first thing you can toggle, and the effect must respect reduced motion.
- The quality of the 24 exhibits and the wrong answers is the product. Writing them well is half the build time. They can be prepared before the night.
- Browser speech voices vary, French quality depends on the device.

---

## B. Le Musée dans le noir (the museum in the dark)

Pitch: a museum you walk through with your ears, built first for blind and low vision visitors and for everyone who has ever wanted to visit with their eyes closed.

### First minute

The page opens almost black, with only a golden moon as a torch under your finger or cursor. A voice says "Bienvenue. Fermez les yeux si vous voulez. Avancez avec les flèches ou en glissant." You move. In headphones, exhibits sit left and right in a corridor, each with its own sound: a hum for a fusion prototype, a bubbling for a lab accident, a crowd for a collective. Turn toward one and its sound sharpens and a guide voice describes it. On screen the moon torch lights up only what you are near.

### Signature features

1. Spatial corridor. Web Audio positions each exhibit in 3D around you with head-related panning. You find exhibits by sound. A sighted visitor can also play with the screen covered.
2. Sonified timeline. Walking from 2006 to 2046 changes the ambient sound from a dial-up and ringtone world to a quiet hum. You hear the decades, you do not just read them.
3. Lampe lune. For sighted and low vision users, the torch widens with a slider and lights exhibits as large high contrast shapes. Captions of all sounds are on screen as text, for deaf visitors.
4. Tour accompagné. A guide voice reads each exhibit and can be set to short, long or "pour enfants". A second voice, the "contradicteur", can be switched on to give the terrible-events side of each success.
5. Tactile mode. On phones, vibration patterns give each exhibit a distinct pulse where the browser allows it.

### Look and feel

Deliberately departs. Near black navy (#050a1f) almost everywhere, light only where you are. The moon yellow is the only accent. Large type (24px body), no images except silhouettes, thick focus rings. Motion is slow and optional. The sound is the main material. Layout is a single column with a big control strip at the bottom (forward, back, repeat, describe) that works with a keyboard, touch, or a screen reader.

### How it answers the subject

Accessibility "au plus grand nombre" is the whole concept, which is the clearest match with the last line of the subject. 2006 to 2046 is the corridor length. Rooms are sound zones. The guided tour is the voice. The unusual collection is a room of "objets qui font du bruit", exhibits that only make sense by sound. Temporary exhibition is a rotating room.

### Ratings

- User value 5 (real value for an underserved group). Wow 3 on a laptop, 5 in headphones with a juror who tries it. Effort 4 (sound design, spatial audio, testing with a screen reader). Risk 4.

### Expected stack

Static front end, Web Audio API, browser speech, small JSON, generated sounds from oscillators to avoid files and licensing. Franky decides.

### Risks and decisions

- A juror may open it in a loud room or without headphones. It needs a visual fallback that still impresses, which is the torch mode, and that is extra work.
- Synthesised sounds can sound cheap. Real recordings need a licence and a source.
- It needs real testing with a screen reader and with a blind or low vision person. Without that, the accessibility claim is untested and we should say so.

---

## C. L'Atelier de 2046 (the playable museum)

Pitch: every exhibit is a small machine you operate, and a year slider rebuilds the whole museum from 2006 to 2046 as you drag it.

### First minute

A bright workshop-museum drawn in flat shapes. A big brass slider at the bottom reads 2026. You drag it left and the building shrinks into a 2006 garage with beige plastic, drag it right and it grows into a quiet glass hall with plants and drones. Objects on the plinths wiggle and invite touch. You tap a kettle-sized machine, it starts, and the label updates as it does.

### Signature features

1. Le curseur des années. One slider rebuilds the scene, the palette, the sounds and the exhibits between 2006 and 2046. Each year is a different museum. The same plinth holds different objects over time.
2. Dix machines jouables. About ten hand-built interactive toys, such as a Lépine contraption you assemble from three parts where some combinations explode into confetti, a seed-sorting collective game, a "happy accident" petri dish where mixing two ingredients gives a result. Each is playable in 30 seconds.
3. Salle du public. You draw your own invention on a canvas with simple shapes, name it, and it hangs on the wall of your own session as a 2046 exhibit with a plaque. It stays on your device only, and you can download the plaque as an image.
4. Visite guidée en capsule. A tour is a 3 minute path through 5 machines, chosen from a list (enfants, curieux, pressés, experts), with a stamp at each stop.
5. Plan en relief. A top-down map at the end shows every machine you tried as a lit dot, and a set of "stamps" you can share.

### Look and feel

Keeps navy and yellow and adds warmth. Backgrounds change with the slider, from beige and grey in 2006 to navy and yellow with green accents in 2046. Flat shapes with thick outlines, chunky rounded type, big touch targets. Motion is springy and loud. Sound is clicks and chimes, on by default at low volume with a mute button. Layout is one stage view, always full width, with the slider and a small tour map as the only fixed controls.

### How it answers the subject

The 2006 to 2046 span is the slider. Themed rooms are different plinth sets. Guided tours are the capsules. Unusual collections are the "fails that worked" machines. Temporary exhibition is a weekly machine rotated through a config file. Accessibility is full keyboard operation and a text alternative for each machine, but machines are harder to make accessible than text, and this is the weakest point.

### Ratings

- User value 3. Wow 5. Effort 5 (ten toys is a lot in one night). Risk 4.

### Expected stack

Static front end with canvas or SVG, no database, no server. Franky decides.

### Risks and decisions

- Ten polished toys in one night is likely too much. A realistic cut is four toys plus the slider.
- Accessibility of playable toys is hard. Each toy needs a non-visual equivalent, or the "accessible to all" line in the subject is only half met.
- The drawing feature must stay on the device.

---

## Prior art

Checked with generic searches only. Novelty is mostly unchecked, and I do not claim that any of this has never been done.

- Accessible audio-only exhibits on the web exist as research and as one early example, for example a 2003 Museums and the Web paper on an exhibit made only of audio artifacts: https://archimuse.com/mw2004/papers/nickerson/nickerson.html
- A study on blind users of a cultural heritage website found that many separate pages cost screen reader users extra navigation: https://par.nsf.gov/biblio/10308748-independent-interactive-museum-experience-blind-people
- A Smithsonian best practices document on inclusive digital interactives: https://access.si.edu/sites/default/files/inclusive-digital-interactives-best-practices-research.pdf
- A Canadian museum report on accessible web exhibitions and audio guides: https://ingeniumcanada.org/sites/default/files/2021-07/Report-by-Carla-Ayukawa.pdf
- I did not search for the forgetting mechanic, the year slider or the playable-machine idea, because I will not put the ideas into searches. Those are unchecked.
- Rules of the event: https://www.nuitdelinfo.com (fetched 2026-12-01).

## Choice (2026-12-01, supersedes the recommendation below)

The owner chose to merge all three. The result is one product, "Musée de la Dernière Minute", designed in `design.md`. The idea: a museum that exists only while you remember it. The corridor is the timeline, the moon is your light, and each exhibit is lit, remembered, touched and kept.

Kept from A: the dark corridor and blurred stops, Lune and the missing-word game, wrong words as "faux souvenirs", the notebook and its replay code, the real night as moon and greeting only.
Kept from B: the moon as lamp, the contradicteur as the "face cachée" of every exhibit, Lire facilement, optional sound with captions.
Kept from C: the year slider (as the walk itself), two firm machines and one stretch, the Atelier Lépine assembly instead of free drawing.

Rejected, with reasons in `design.md`: spatial 3D audio and sonified timeline (headphones), vibration, free drawing, ten machines, rooms that unlock on the real clock (they would lock out late jurors), weekly rotation, top-down map, per-year room morphing.

Real history uses only checkable facts with sources in `content.md`. Fiction is labelled everywhere. Search done for the content facts used generic queries about public events (space missions, prizes, climate agreement), and no project detail.

Note: the lines above describe revision 1 (static). Revision 2 follows right after and supersedes the "no AI" and "static" parts.

## Revision 2, agents on Microsoft Foundry (2026-12-01)

The owner then asked for agentic systems running inside the site, built with Foundry, instead of a static AI-free museum. Assumption on the reading: Foundry means Microsoft Foundry (formerly Azure AI Foundry). Other readings I considered: Palantir Foundry (a data platform with its own AI agents) and Foundry Local (run models on one machine). The code uses a provider interface so another reading is a small swap.

The A, B and C merge stays the base. Nothing was replaced. The agents extend the same journey, and the static content became both the fallback and the grounding source. Details in `design.md` ("What changed").

The agents: Lune (guide and letter writer), l'Ombre (the downside voice, the contradicteur made live), Bricole (co-inventor in the Atelier), La Gardienne (the checker, mostly code). They share one rule from the story. A memory is clear (in the notes, with a source) or blurry (not in the notes, so not said). Every agent line carries that mark and an "écrit par une IA" tag.

Why this and not something else. A chatbot bolted on would have broken the "cannot invent real facts" requirement. Making the fading memory the honesty mechanism turns the constraint into the concept. Checking facts in code (allowlists derived from each card) is the only guarantee that holds when a model misbehaves.

### What Foundry offers today, and what the plan uses

Researched on 2026-12-01 with generic queries. Pages marked preview may have changed.

- Agent Service. Prompt agents (configured, run by Foundry), voice-based prompt agents, hosted agents (your container or zip), or calling the Responses API from your own code ("ephemeral agents", definition in your code, no agent resource). https://learn.microsoft.com/azure/foundry/agents/overview
  - Plan uses the Responses API with agents defined in code. Reason: the role files live in the repo, are testable with a mock, and need no portal setup from the owner. Cost of that choice: no persisted versions, no optimizer, no Copilot harness (the docs state ephemeral agents cannot use those).
- Tools and toolboxes. Built-in web search, file search, code interpreter, memory, plus functions, OpenAPI and MCP. https://learn.microsoft.com/azure/foundry/agents/overview and https://learn.microsoft.com/azure/ai-foundry/agents/concepts/tool-catalog
  - Plan uses function calling only (`get_exhibit`, `list_exhibits`), executed by our server. File search is later. Web search is not used because it can only return what the web says, and it would send search data outside the Azure compliance boundary according to the Agent Framework docs. Code interpreter is not needed. Toolbox and MCP are not needed.
- Guardrails. Prompt Shields for direct and indirect prompt attacks (including spotlighting for untrusted content), content filters, task adherence controls. https://learn.microsoft.com/azure/ai-services/openai/concepts/content-filter-prompt-shields
  - Plan relies on them as the platform layer, set by the owner. The server also has its own checks and treats a block as a normal failure.
- Observability. Evaluators (groundedness, relevance, task adherence), OpenTelemetry tracing, Azure Monitor alerts. https://learn.microsoft.com/azure/foundry/concepts/observability and https://learn.microsoft.com/azure/foundry/concepts/evaluation-evaluators/agent-evaluators
  - Plan builds an offline golden set that runs on the mock. Foundry evaluators on real traces and tracing are later. The docs note limited support for some tool evaluators.
- Quotas and spend. Quota per subscription, region and model in tokens per minute, requests per minute tied to it, HTTP 429 when exceeded. Project-level token limits moved to Azure API Management policy: a rate gives 429, a quota gives 403. https://learn.microsoft.com/azure/foundry/openai/how-to/quota and https://learn.microsoft.com/azure/foundry/control-plane/how-to-enforce-limits-models
  - Plan maps 429 and 403 to the resting level, and sets server counters plus a kill switch. The owner sets Azure-side capacity, budget alerts and an optional gateway quota. I did not find or verify a current budget page.
- Multi-agent workflows (preview), memory (preview), hosted agents, Voice Live, Agent Framework. https://learn.microsoft.com/agent-framework/overview/
  - Not used. Multi-agent workflows and memory are preview, and memory stores user data. Hosted agents and voice need setup and cost the build window cannot afford, and voice is a poor fit for a noisy room. The troupe runs as a plain code pipeline. Agent Framework could be used by Franky if it simplifies things, that is its call.
- SDK and auth shape. The current quickstart uses the Python `azure-ai-projects` (version 2.3 or later), a project endpoint of the form `https://<account>.services.ai.azure.com/api/projects/<project>`, Entra sign in, and `responses.create`. Older 1.x thread and run code no longer works. https://learn.microsoft.com/azure/foundry/quickstarts/get-started-code
  - The Responses API is described as wire-compatible with OpenAI's. Franky verifies the SDK and credential options against the current docs when it writes the provider. I could not confirm whether key-based auth is offered on a project endpoint.

### Existing `apps/Ai-layer`

Read its README. It is a loopback-only FastAPI chat gateway in front of LiteLLM and Gemini that sends a whole Markdown agent definition as the system prompt. Not used: it has no tools, no grounding, no guards and does not serve a public site. One idea carried over: agent definitions as Markdown files in the repo.

### New rejected parts (revision 2)

- Voice agents (Voice Live). Noisy demo room, cost, setup.
- Foundry memory. Stores user data, preview.
- Web search grounding. Cannot guarantee sourced real facts, sends data outside the compliance boundary.
- Hosted agents and multi-agent workflows. Preview or setup the window cannot afford. The plain pipeline gives the same visible result.
- Letting agents write the real exhibits or generate gaps live. Real text stays authored and sourced. Live gap generation ("La Mémoire" agent) is later.
- Free generation of images. Licences, safety and cost.

## Revision 3, Vercel and Supabase (2026-12-01)

The owner chose Vercel for deployment and Supabase (Postgres) for the database, and asked for anonymous visitors only, Row Level Security everywhere, and moderation of anything visitors can see. This replaces the "static hosting" and "nothing stored off the device" assumptions. Researched on 2026-12-01 with generic queries.

What the platforms provide today, and what that changed.

- Vercel Functions run with Fluid compute. Hobby gets 300 seconds default and maximum duration, 2 GB memory, a 4.5 MB request body, and the default region is `iad1`. https://vercel.com/docs/functions/limitations . The agent pipeline needs about 15 seconds, so Hobby is enough. Functions share no memory, so spend caps in memory would be useless, which put the cap in Postgres.
- Environment variables are per environment (Production, Preview, Development) and apply only to new deployments. https://vercel.com/docs/environment-variables . This put the kill switches in a database table, and made the Preview defaults (mock AI, read-only data) matter. `NEXT_PUBLIC_` variables are inlined in the browser bundle, so only two may use it.
- Monorepos. Each Vercel project has a Root Directory, and the docs say to run the CLI from the repository root. https://vercel.com/docs/monorepos . The Root Directory is `apps/nuit-info-2026-museum-build`.
- Firewall rate limiting is available on all plans, Hobby gets one rule per project, with IP as the key and a 10 second to 10 minute window. https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting . It gives per-source throttling without us storing any address. Counters are per region, so the limit can be exceeded across regions.
- Hobby is for personal, non-commercial use. https://vercel.com/docs/limits/fair-use-guidelines . Owner decision.
- Supabase keys. Publishable keys map to the `anon` role and are for browsers. Secret keys map to `service_role`, bypass Row Level Security and are for servers. The older `anon` and `service_role` keys are being deprecated, with the end of 2026 mentioned and not firm. https://supabase.com/docs/guides/api/api-keys . The code accepts both names.
- Row Level Security. Enable it on every exposed table, revoke the default grants and grant back only what is needed, name roles with `to` in every policy, write one policy per operation, make views `security_invoker`, set an empty `search_path` on `security definer` functions, and test every policy. https://supabase.com/docs/guides/database/postgres/row-level-security
- Migrations and seed. Files in `supabase/migrations` apply in order, `supabase/seed.sql` runs after them, and `supabase test db` runs pgTAP tests, but that needs the CLI and a local container stack, which are not installed here. https://supabase.com/docs/guides/local-development/database-migrations and https://supabase.com/docs/guides/database/postgres/testing-row-level-security . So Franky tests the policies on an in-process Postgres with stand-in roles, ships a pasteable `bundle.sql` for owners without the CLI, and says that the tests are not Supabase itself.
- Free plan limits. Projects pause after a week of low activity, 0.5 GB database, 200 concurrent realtime connections. https://supabase.com/docs/guides/platform/free-project-pausing and https://supabase.com/pricing . I did not verify the current numbers beyond these pages. This made Realtime a stretch with a polling fallback, and put a "wake the project" note in `needs-you.md`.
- Anonymous sign-ins. I found no source on their limits. They create user rows, so they are not used.

Decisions made, with the alternatives.

- Persistence earns its place in four things: aggregate keep counters (the collective memory), moderated visitor inventions (the visitors' room), a durable spend cap with burst limits, and kill switches. Alternatives rejected: a guestbook (names, personal data), per-visitor sessions in the database (identifier), accounts (not needed), storage (no files exist), content in the database (repository stays the single source).
- The browser never writes. Every write is a server route with the secret key, so Row Level Security protects against anything that slips past it, and the signature on generated inventions keeps arbitrary text out.
- Fail closed for spend, fail open for the museum.

Prior art. Not searched for the collective-blur idea or the signed-invention room, so novelty is unchecked.

## Needs your decision

Moved to `needs-you.md`, with the exact steps. In short: the Azure account, subscription, project, model deployment, guardrail, budget and caps, the credential and the host, data handling terms at Microsoft, a real screen reader pass, human review of the text. Confirmed by the owner: the event rules allow AI tools.

## Earlier recommendation (before the merge)

Direction A as the spine, with the audio read-out and Mode lisible from B built in, and two or three machines from C as hero exhibits in a single room.

Why. A is the only one with a strong idea that comes straight from the subject text ("vos souvenirs du futur commencent déjà à s'effacer, le temps presse"). It has the lowest risk of the three, and most of its work is writing, which can be prepared before the night. B has the best fit with "accessible au plus grand nombre" and I would be sad to lose it, but it is the riskiest to demo. C has the most wow but costs the most and is the hardest to make accessible.

Rejected as the whole product: B alone (demo risk), C alone (effort and accessibility).

## Needs your decision

- Whether the visitor can leave a message or an invention that other visitors see. That needs a server, moderation and stored data, so it is not in any of the three above. They all keep data on the device only.
- Whether to use an AI service to write exhibits or voices at run time. That is paid or personal data, and the rules do not say whether AI is allowed. All three work without it.
- Whether to use recorded audio or images, which need licences.
- Team size and skills available on the night, which sets how much of C can be built.

## Questions that would change the design

1. Is this the new subject or one of the old ones, and are there partner challenges the team also targets (up to 5)?
2. How many people build, and who writes the content (24 exhibits)?
3. Is AI tooling allowed for the build, and for content?
4. Is the demo shown on a projector in a noisy room, or judged remotely on the site?
5. Is there a hosting space provided, and is it static only?
6. Does the owner want a real accessibility test (a screen reader pass at least), and is there time for it?
