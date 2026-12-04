# Needs you

## Whole card and pixel background (2026-12-03, evening)

| # | Question | Options | Recommendation | Blocks | Status |
|---|---|---|---|---|---|
| N | Review, merge and redeploy before the freeze (Friday 08:01). Nothing was merged or deployed. As in item A, the work is in the `Wakanda` repository, not in `apps/<name>-build/` | merge and deploy; change; skip | Try it on a real phone, then merge and deploy | the public site | open |
| O | "donesn mathc in the background" was unclear. It was read as: the cards must stand out from the background, so the art is pale and keeps ink outlines on top | keep; say what was meant | Keep if cards read well on the projector | nothing | decided, flagged |
| P | To stay whole on narrow screens the card shrinks while dragged (to about three quarters on a 390 px phone) and moves only a little. The release distance is unchanged | keep; no shrink and let it leave the screen | Keep | nothing | decided, flagged |
| Q | A dragged or departing card passes over the gauges, rail and buttons, so on desktop a left drag hides the gauge preview while it covers it | keep; draw the gauges above the card | Keep: the whole card was asked for | nothing | decided, flagged |
| R | Easy reading keeps a plain page without the art, and now also keeps the card still | keep; show the art | Keep | nothing | decided, flagged |
| S | "Mario 64 style" was taken as a mood only: original pixel hills, clouds, blocks, twinkles, trees and flowers, no Nintendo character, logo or asset. The art is in `web/scripts/gen-background.mjs` | keep; adjust colours or shapes | Keep | nothing | decided, flagged |

## Two-faces game (2026-12-03)

| # | Question | Options | Recommendation | Blocks | Status |
|---|---|---|---|---|---|
| A | Review and merge. This work is in the `Wakanda` repository on a relayed instruction, not in `apps/<name>-build/` as Franky's definition says. The pull request also carries the earlier unmerged restyle | merge; change; close | Review, try on a phone, then merge | `main` | open |
| B | Your innovation PDF did not arrive. All 41 cards are placeholder text and the "Contenu provisoire" ribbon shows | send the file; keep | Send it; follow `design/v2/data-schema.md` | real content | open |
| C | The 2023 card is now the weight-loss medicines (GLP-1). The suggested GPT-4 repeats the 2017 Transformer card (writing AIs, made-up advice, drowned voices) | keep; GPT-4 instead; another | Keep. A swap only edits the content file. The fact names one product (Zepbound) and the scenes touch body image: read them | nothing | decided, flagged |
| D | You mentioned "2033" and we could not tell what you meant. Nothing was changed for it specifically; 2033 has an imagined card like every future year | tell us | Say what 2033 should be | the 2033 wish | open |
| E | 2027 to 2046 (20 imagined cards, FR and EN, effects) were written by Franky | edit; replace; keep | A person reads them all | publication | open |
| F | Prediction horizon: real cards speak about 2036 (design default), imagined cards about their year + 10 (up to 2056) | keep; ten years after each real invention | Keep: those dates are already past | nothing | decided, flagged |
| G | The ending is "your 2046", reached after the 2046 card | keep; set it later, for example 2056 | Keep | nothing | decided, flagged |
| H | Gauges follow the design formula (42 / number of cards). With 41 cards one choice moves a gauge by only 1 to 3 points, and the 6-card short visit almost always ends on "A 2046 still to build" | keep; divide by the cards of the visit; larger scale | Divide by the cards of the visit (one function, `gaugeValues`) | how much a short visit feels | open |
| I | Choices Franky made beyond the design: `kind` and `horizonYear` fields; short visit of 6 cards including 3 imagined; "Go to a year" on the start screen; settings under the start buttons; a second press before a new game erases a save; "See the other side" switches the choice to the dark side | keep; change | Keep | nothing | decided, flagged |
| J | May the old museum (components, styles, tests, `backend/`, `supabase/`) be deleted? | yes; no | Yes, after merge; Git keeps it | repository tidiness | open |
| K | Deployment: redeploy the Vercel project yourself. The build now fails if the content file is invalid | deploy; wait | Deploy after merge | the public site | open |
| L | Not tested: real phone, projector, screen reader, other browsers. French and English not reviewed by a person. Placeholder sources are mostly Wikipedia, one is "to be verified", and pages were read through an automated summary | check | Check before the jury | any accessibility or accuracy claim | open |
| M | One commit (`5c76e30`) was pushed with a failing unit test; the next fix commit repairs it. History was not rewritten | keep | Keep | nothing | flagged |

## Earlier museum

Open items first. The owner's one-time steps are in `../README.md` (it replaces the Next.js-era variable and root directory notes of the design's `needs-you.md`).

| # | Question | Options | Recommendation | Blocks | Status |
|---|---|---|---|---|---|
| 1 | Vercel: point `musee-derniere-minute` at this repository, Root Directory `web`, and create a second project for the Rust API? | both; web only | Both. Web only still gives the whole museum on pre-written content | Live agents and shared memory | open |
| 6 | Hosting of the Rust API: Vercel Rust runtime (beta), never deployed | Vercel; another Rust host; none | Try Vercel; web works without it | live agents | open |
| 7 | The Keeper is strict: any number not on the card, or capitalised word outside the museum list, replaces the line. A real model may often fall back. Numbers written in words are not checked | loosen; keep | Keep for the event, run the smoke test and judge | quality of live answers | decided, flagged |
| 8 | The optional Atelier word reaches the model as a theme, but any output repeating it is dropped so it is never stored | keep; allow it on screen | Keep | nothing | decided, flagged |
| 9 | Mock answers are labelled "simulated, no AI" | keep | Keep | nothing | decided, flagged |
| 10 | A real screen reader pass, and a human review of the French and English text | do; accept automated checks | Do before the jury | any claim of accessibility | open |
| 11 | Facts marked "à vérifier" (see `sources-check.md`; Paris Agreement dates; Philae and Nobel 2017 lines) | check; cut | A person checks them | publication | open |
| 13 | Next.js is 16.4.6, copied from the local cache, because the registry was too slow for 16.5 | update later | Update after the event | nothing | decided, flagged |
| 14 | Rust format and lint ran with a temporary toolchain in the session scratch folder; none is installed system-wide | install rustfmt and clippy; keep | `rustup component add rustfmt clippy` when convenient | nothing | flagged |
| 12 | Azure subscription, region, model, caps, plans, data handling terms | yours | Set a budget alert first | live AI | open |
