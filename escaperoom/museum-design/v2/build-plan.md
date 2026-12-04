# Build plan

For Franky. Freeze: Friday 2026-12-04 08:01. Build in `web/` of this repository. Read `design-system.md`, `experience.md`, `data-schema.md`; `content.json` is the data; `mockup/index.html` is a sketch, not code to copy.

## Ground rules

- No new dependencies. No AI, no API, no database calls from the site.
- `backend/` and `supabase/` stay on disk untouched. Deleting them needs the owner.
- The old museum stays reachable in Git history. Remove old web components and their tests only as the new screens replace them, in the same pull request, and only once the owner has agreed (see "Needs your decision").
- Never deploy. If time is short, a demoable `main` beats a half-merged feature.

## Keep and drop

Keep: Next.js app, TypeScript, Outfit, `I18n.tsx` and the dictionary pattern, Vitest, Playwright, axe, the contrast test utility, optionally the sound engine.

Drop from the site: curators and Foundry, Ask Lune, letter, shared memory, visitors' room, service pills, notebook and replay code, DART and atelier machines, old tours, gap game, corridor, cosmos, dark theme.

## Steps, in order

Each step ends demoable. Times are guesses.

| # | Step | Done when | Est. |
|---|---|---|---|
| 1 | Data: copy JSON, types, validator test, pure `state.ts` (choices, gauges, save) | validator passes on 21 cards; unit tests for gauge arithmetic, repair cap, bad save | 1 h |
| 2 | Card screen with choice buttons, gauges, year rail, FR/EN, new tokens | all 21 cards can be chosen by keyboard; at 320 x 568 both buttons are inside the viewport (e2e) | 2 h |
| 3 | Helpful and harmful results, with safeguards | the two paths differ in layout and steps; focus lands on the result; fiction label present (test) | 2 h |
| 4 | 2046 ending and collection | headline rules unit tested; replay confirm works | 1 h |
| 5 | Easy reading, calm motion, start screen, short visit, saved game | reduced-motion e2e; axe passes on four screens in both languages | 1 h |
| 6 | Drag with live preview | pointer e2e: past threshold commits, short drag springs back, vertical scroll still works | 1 h |
| 7 | Motion polish: confetti, crack, patch | checked by eye at 1280 x 720 and 390 x 844 | 45 min |
| 8 | Artwork keys beyond `generic` | missing key falls back (test) | 45 min |
| 9 | Sound | off by default | 30 min |

Total about 10 h. Steps 1 to 5 (about 7 h) are the product.

## Cut order when time runs out

1. Sound.
2. Per-card artwork (keep `generic` with the card colour and year).
3. Confetti, crack shape (keep colour drain and the step-by-step reveal).
4. Planet drawing on the ending (keep gauges, headline, tiles).
5. Drag gesture (buttons remain complete).
6. Short visit.

Never cut: keyboard play, both languages, fiction label, sources, two distinct paths, ending, content swap by JSON.

By 06:00 stop adding features. Update the root README, run `npm run check`, rehearse the demo.

## Tests

`cd web && npm run check` (typecheck, Vitest, build, Playwright). Rewrite the old specs; do not keep tests of removed features. Add one test that swaps in a 3-card fixture and plays to the ending, which proves the data swap.

## Risks and how to test each

| Risk | Test |
|---|---|
| Choice bar pushed off small screens by long French text | e2e at 320 x 568 over every card |
| Drag fights page scroll on phones | try on a real phone; if bad, cut drag |
| Colours fade on the projector | view the contrast test and, if possible, the projector itself |
| The harmful path feels like punishment, or the fun one is picked every time | watch two people play three cards; ask if they tried the dark side |
| Real content has other lengths or fewer years | validator length limits and the 3-card fixture |

## Later

Per-card illustrations, offline install, share image of your 2046, classroom mode where a room votes.

## Needs your decision

These are left out of the build until the owner answers.

- Confirm that predictions mean 2027 to 2036, not ten years after each invention.
- May Franky delete the old web components, tests and design tokens from the branch? Without a yes, leave unused files in place.
- Deployment: the existing Vercel project has to be redeployed by the owner.
