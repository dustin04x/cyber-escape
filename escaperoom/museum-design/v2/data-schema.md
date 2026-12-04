# Data schema

One JSON file drives the whole site: `content.json` here, copied to `web/src/content/innovations.json` by the build. Replacing that file and rebuilding is the only step needed to use the owner's real list. No code change.

## Top level

| Field | Type | Rule |
|---|---|---|
| `schemaVersion` | number | `1` |
| `placeholder` | boolean | `true` shows the "contenu provisoire" ribbon |
| `horizonYear` | number | year used by all predictions (2036) |
| `gauges` | 4 x `{id, fr, en}` | ids `health`, `planet`, `freedom`, `sharing` |
| `safeguards` | list of `{id, gauge, fr, en}` | one per gauge |
| `shortVisit` | list of card ids | optional, unknown ids are ignored |
| `innovations` | list of cards | at least 1, sorted by the app on `year` |

## Card

| Field | Type | Rule |
|---|---|---|
| `id` | string | unique, kebab-case, stable (saved choices use it) |
| `year` | integer | 2006 to 2046, one card per year |
| `colour` | string | `sun`, `coral`, `sky`, `mint`, `grape`, `pink`, `lime`, `tangerine`. Unknown or absent: the app picks by position |
| `artwork` | string | key of a built-in drawing. Unknown or absent: `generic` |
| `fr`, `en` | object | same shape, below |
| `effects.helpful`, `effects.harmful` | `{gaugeId: integer}` | each from -3 to 3, missing means 0 |
| `sources` | list of `{label, url, status}` | `status` is `checked` or `a-verifier`. `url` may be empty only when `a-verifier` |

Language block:

| Field | Max length | Meaning |
|---|---|---|
| `title` | 60 | name of the innovation |
| `happened` | 220 | what actually happened. Facts only, covered by `sources` |
| `easy` | 100 | same fact in plain words, optional (falls back to `happened`) |
| `dilemma` | 80 | the question on the card |
| `helpful.moments` | 1 to 3, 120 each | imagined scenes, helpful side |
| `helpful.prediction` | 180 | imagined state at `horizonYear` |
| `harmful.moments` | 1 to 3, 120 each | imagined consequences for people |
| `harmful.prediction` | 180 | imagined state at `horizonYear` |
| `harmful.repair` | 140 | what a safeguard changes |

Scenario text is always shown under the label "Scénario imaginé, pas un fait". Harmful text describes what happens to people and never how to cause harm.

## Gauge arithmetic

Every gauge starts at 50. With `N` = number of cards:

`value = clamp(50 + (42 / N) * sum(effects of current choices), 0, 100)`

A safeguard adds `ceil(abs(min(0, harmfulEffect[safeguard.gauge])) / 2)` to that card's sum for that gauge. So a repair never makes a harmful choice better than neutral. Dividing by `N` keeps the ending meaningful with 5 cards or 41.

## Validation

A test (`tests/unit/content.test.ts`, rewritten) fails the build when: JSON shape is wrong, ids or years repeat, a language block is missing a required field, a text is over its length, an effect is out of range, a card has no source entry, or a `checked` source has no `https` URL. It prints card id and field. It warns, without failing, for every `a-verifier` source.

## Turning the owner's PDF (or other JSON) into this file

No PDF parser goes into the app. The conversion is a one-off editing job, done by the owner or an agent the owner asks:

1. Keep the original file outside the web app. Extract one row per year: year, innovation, benefit, danger, sources given.
2. Show the owner that table and get a yes before writing cards. PDF extraction mixes up columns.
3. Fill one card per row. Mapping: name to `title`, fact to `happened`, benefit to `helpful.moments` and `prediction`, danger to `harmful.moments` and `prediction`.
4. Anything the file does not say (translation, scenes, predictions, repair, effects) is written new and listed for the owner to review.
5. A source becomes `checked` only after someone opens the page and finds the claim there. Otherwise `a-verifier`. No link is ever made up.
6. Two innovations in one year: the owner picks one. A year with none is simply absent from the rail.
7. Set `placeholder` to `false`, update `shortVisit`, run the tests.

## Status of the placeholder sources

Pages were read on 2026-12-03 through an automated fetch that summarises the page, except CRISPR and mRNA, which reuse `docs/sources-check.md` (read 2026-12-01). Several are Wikipedia, which is fine for a placeholder and weak for a final entry. One source is `a-verifier` (the 2009 founding of the Aadhaar authority, seen only in a search summary). A person should still read them all.
