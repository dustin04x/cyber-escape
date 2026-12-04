# Design system: "Deux faces"

Product name stays **Musée de la Dernière Minute** / The Last Minute Museum. Line under it: "Chaque succès a deux faces." / "Every success has two sides."

Look: a bright paper table, thick ink outlines, hard offset shadows, flat strong colours, big rounded type. No gradients, blur or glow, which wash out on a projector. This replaces the dark observatory style (`immersive.css`, `design/tokens.css`).

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFF8EC` | page |
| `--card` | `#FFFFFF` | panels |
| `--ink` | `#1B1340` | text, borders, shadows |
| `--help` | `#0B7A4B` (white text) | helpful action |
| `--help-soft` | `#D6F7E4` | helpful scene background |
| `--harm` | `#B81D45` (white text) | harmful action |
| `--harm-soft` | `#E9E4EE` | harmful scene background, drained |
| `--focus` | `#2438FF` | 4 px focus ring, 2 px offset |

Card colours (always with ink text): `sun #FFC933`, `coral #FF8A70`, `sky #6CC8FF`, `mint #5FE0A8`, `grape #C3A6FF`, `pink #FF9ED1`, `lime #C8EE52`, `tangerine #FFA94D`. Gauges use `--ink` fill on white, each with its own icon and word. Contrast values are estimates until the existing contrast test checks every pair (4.5:1 text, 3:1 outlines).

Help and harm are never told apart by colour alone: each has a word, an icon (sprout, cracked circle), a fixed side (help right, harm left) and a different motion.

## Type

Outfit variable, already installed. No new font.

| Role | Size | Weight |
|---|---|---|
| Year on card | clamp(3rem, 16vw, 6rem) | 900 |
| Title | clamp(1.5rem, 6vw, 2.4rem) | 800 |
| Body | 1.125rem, line 1.5 | 450 |
| Button | 1.2rem | 800 |
| Label | 0.9rem minimum | 700 |

Easy-reading mode: body 1.35rem, line 1.8, letter spacing 0.02em, left aligned, one idea per block, `easy` text instead of `happened`, first moment only with "Voir plus", no tilt or particles.

## Shape and components

Spacing steps 4, 8, 12, 16, 24, 32 px. Radius 20 px (cards), 16 px (buttons). Border 3 px ink.

| Component | Spec |
|---|---|
| Chunky button | 64 px tall, shadow `0 6px 0 var(--ink)`. Press: moves down 6 px, shadow 0. |
| Choice bar | two chunky buttons, equal width, pinned to the bottom, above the safe area |
| Play card | card colour, year, artwork, title, fact, dilemma, "Sources" disclosure. Body scrolls inside the card if needed; the choice bar never moves |
| Gauge strip | four icon + name + bar + number. Changes show "+6" or "-8" for 2 s |
| Year rail | horizontal list of year chips. Chip state: untouched (white), helped (green, sprout), harmed (crimson, crack), repaired (crimson with patch). State is also in the accessible name |
| Fiction label | striped ink ribbon "Scénario imaginé, pas un fait" on every scenario screen |
| Settings row | inline panel under the header: language, easy reading, calm motion, sound |

## Artwork

One flat SVG per `artwork` key, drawn from circles, rounded rectangles and lines with ink stroke, on a 200 x 200 box. Decorative (`aria-hidden`). Ship `generic` first, then as many keys as time allows. No logos, brands or real faces.

## Motion

Spring easing `cubic-bezier(.34,1.56,.64,1)`, 350 ms for buttons and cards. CSS transitions and keyframes only, no animation library.

| Moment | Motion |
|---|---|
| New card | drops in, one bounce |
| Dragging | card follows the finger, tilts up to 10 degrees, the side stamp grows, gauges show a ghost preview |
| Help | card flips and expands, round confetti bursts upward, artwork grows, moments pop in one by one, bars rise with overshoot |
| Harm | no bounce. Colour drains (600 ms), the card splits into two pieces with a jagged edge, moments are revealed by the player, bars sink slowly |
| Repair | the pieces slide together and a patch is stamped over the seam |

Calm motion (system `prefers-reduced-motion` or the toggle): no movement, tilt, confetti or flashing; 150 ms fades, same information. Nothing flashes more than three times a second in any mode.

## Sound (optional, off by default, cut first)

Help: three rising notes. Harm: one low thud. Repair: a click. Reuse `web/src/sound/engine.ts` if it costs under 30 minutes. Sound never carries information alone.
