# Experience

## Concept

Twenty-one cards, 2006 to 2026. Each is a success of humanity with two sides. You play the card: help humanity, or let the dark side win. The world's four gauges move, your year rail fills up, and at the end you visit the 2046 you built. The "museum" is your finished collection.

Goal: a visitor understands within ten seconds what to do, and a juror watching a projector can see what happened.

## Assumptions

- Subject: "your museum of humanity's successes", 2006 to 2046, as accessible as possible.
- "Predict the next 10 years" means ten years from now (`horizonYear` 2036), because ten years after a 2006 invention is already past. **Owner to confirm.**
- Cards cover 2006 to 2026. 2027 to 2046 is told by the predictions and the ending.
- "Or not" means the harmful side, as in the owner's examples. The "something else" you can then do is see who is hurt and try to repair.
- Single player, one device, no account. Choices are stored in `localStorage` only.

## Interaction directions considered

1. Swipe deck only. Fast and fun, but hidden for keyboard and screen reader users, and it feels like throwing things away.
2. Two buttons under a static card. Clear and accessible, but it is close to what the owner dislikes.
3. **Chosen: drag the card toward a side, with the same two big buttons always visible.** Leaning previews the consequences before you commit. Buttons run the identical animation, so nobody gets a lesser version.

Also rejected: a balance-scale lever (slow for 21 cards) and a branching tree of years (too much writing for one night).

## Screens

One page, hash routes (`#/`, `#/year/2012`, `#/2046`), browser Back works. No modal dialogs.

### 1. Start

Name, line, one fanned stack of cards. Buttons: "Jouer les 21 cartes", "Visite courte (5 cartes)", "Reprendre" when a save exists. One sentence: "Pour chaque invention, choisis ce que l'humanité en fait." Language and accessibility toggles are visible here.

### 2. Card

Phone layout, top to bottom in `100dvh`: header (name, settings), year rail, gauge strip, play card (flexible), choice bar. The choice bar is reachable without scrolling at 320 x 568. In landscape or at 200% text the card becomes the scrolling area and the bar stays pinned. Desktop: card centred, gauges in a left column, rail on top.

Playing a card:

| Input | Preview | Commit |
|---|---|---|
| Touch or mouse | drag the card; right leans help, left leans harm | release past 30% of width; before that it springs back |
| Buttons | hover or focus shows the ghost gauges | tap or click |
| Keyboard | Tab to a button, or arrow left or right to focus that side | Enter or Space. Arrows alone never commit |
| Screen reader | each button describes its effect: "Aider l'humanité. Santé en hausse, libertés en baisse." | activate the button |

Vertical drags scroll normally (`touch-action: pan-y`).

### 3a. Helpful result ("the bloom")

Active and fast. Background turns `--help-soft`, confetti, the artwork grows. Moments appear in sequence without any tap. Then the prediction in a large "En 2036" panel, gauge changes, the fiction ribbon. Bottom bar: "Carte suivante" (primary), "Voir l'autre face".

### 3b. Harmful result ("the crack")

Slow and hands-on. No confetti. The screen drains, the card breaks in two. The player taps "Qui est touché ?" once per consequence; each tap opens one person's moment. Then the 2036 prediction. Then "Tu peux encore agir": four safeguard buttons. Choosing one heals the seam, gives back part of one gauge, and shows `repair`. If the chosen safeguard matches the most damaged gauge: "Bien visé." Otherwise: "Ça aide ailleurs" or, when that gauge was not hurt, "Utile, mais le dégât est ailleurs." Bottom bar always has "Carte suivante", so repair is optional.

Focus moves to the result heading, and one polite live message summarises the change.

### 4. Ending: 2046

Reached after the last card, or from the header at any time ("Mon 2046"). With no card played: "Joue au moins une carte."

- A big little-planet drawing: green patches follow `planet`, lit windows `health`, open or closed gates `freedom`, number of linked houses `sharing`.
- One headline, first match: any gauge under 35, "Un 2046 fragile : {gauge} a souffert."; all four at 60 or more, "Un 2046 qui respire."; otherwise "Un 2046 à construire."
- The collection: 21 tiles with your choice on each. Tapping a tile reopens the card.
- Counts: helped, harmed, repaired, not played.
- Closing line: "Rien de tout cela n'est écrit. Les choix se font maintenant."
- "Rejouer" asks for confirmation inline (the button becomes "Confirmer : tout effacer").

## States

| State | Behaviour |
|---|---|
| Card already played | shows its result, with "Changer mon choix" (replaces, never adds) |
| Placeholder content | ribbon "Contenu provisoire" |
| Source `a-verifier` | "à vérifier" next to the link |
| Storage blocked | game works, note "La partie ne sera pas gardée." |
| Corrupt or old save, unknown card id | ignored silently |
| Offline after load | everything works; no network calls exist |
| JavaScript off | a short message with the museum's name |
| Language switch | keeps position and choices, sets `<html lang>` |

## Accessibility

- Real `button` elements, visible focus, logical order, skip link to the choice bar.
- Year rail is a list of links with names such as "2012, CRISPR, tu as aidé".
- Gauges expose name and value; changes are announced once, not per frame.
- Targets at least 44 px; choice buttons 64 px.
- Calm motion and easy reading toggles, calm motion preset from the system setting.
- Text zoom to 200% without loss. No information by colour, sound or gesture alone.
- Not claimed: RGAA or WCAG conformance. No person has tested it with a screen reader.

## Interface text

| Key | FR | EN |
|---|---|---|
| tagline | Chaque succès a deux faces. | Every success has two sides. |
| intro | Pour chaque invention, choisis ce que l'humanité en fait. | For each invention, choose what humanity does with it. |
| playAll | Jouer les 21 cartes (count from data) | Play all 21 cards |
| playShort | Visite courte (5 cartes) | Short visit (5 cards) |
| resume | Reprendre | Resume |
| help | Aider l'humanité | Help humanity |
| harm | La face sombre | The dark side |
| dragHint | Glisse la carte, ou utilise les boutons. | Drag the card, or use the buttons. |
| happened | Ce qui s'est passé | What happened |
| sources | Sources | Sources |
| unverified | à vérifier | to be verified |
| imagined | Scénario imaginé, pas un fait | Imagined scenario, not a fact |
| helpedTitle | Tu as fait fleurir cette invention | You made this invention bloom |
| harmedTitle | La face sombre l'emporte | The dark side wins |
| who | Qui est touché ? | Who is affected? |
| inYear | En {year} | By {year} |
| canAct | Tu peux encore agir | You can still act |
| goodAim | Bien visé. | Well aimed. |
| elsewhere | Ça aide ailleurs. | It helps elsewhere. |
| missed | Utile, mais le dégât est ailleurs. | Useful, but the damage is elsewhere. |
| next | Carte suivante | Next card |
| other | Voir l'autre face | See the other side |
| change | Changer mon choix | Change my choice |
| my2046 | Mon 2046 | My 2046 |
| endFragile | Un 2046 fragile : {gauge} a souffert. | A fragile 2046: {gauge} suffered. |
| endGood | Un 2046 qui respire. | A 2046 that breathes. |
| endOpen | Un 2046 à construire. | A 2046 still to build. |
| endLine | Rien de tout cela n'est écrit. Les choix se font maintenant. | None of this is written. The choices are made now. |
| counts | aidées, sombres, réparées, à jouer | helped, dark, repaired, to play |
| replay | Rejouer | Play again |
| confirm | Confirmer : tout effacer | Confirm: erase everything |
| none | Joue au moins une carte. | Play at least one card. |
| noSave | La partie ne sera pas gardée. | This game will not be saved. |
| placeholder | Contenu provisoire | Placeholder content |
| easy | Lecture facile | Easy reading |
| calm | Animations calmes | Calm motion |
| sound | Son | Sound |
| language | English | Français |
| skip | Aller aux choix | Skip to choices |
| up / down | en hausse / en baisse | up / down |
