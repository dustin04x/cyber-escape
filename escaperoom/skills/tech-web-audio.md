# Web Audio (synthesised sound)

## Purpose

Small synthesised sounds with no audio files, off by default, always captioned.

## When to Use

Any sound in the museum.

## Inputs

The sound table in the design (`docs/design.md`, "Sound").

## Workflow

1. Create no `AudioContext` until the visitor switches sound on. Create it inside that click, so it starts in the `running` state.
2. If the context is `suspended`, call `resume()` from the gesture handler.
3. One short `OscillatorNode` and `GainNode` per sound. Start the gain at a low value, ramp it down with `exponentialRampToValueAtTime` to avoid clicks, then `stop()` and `disconnect()` the nodes.
4. Keep volume low (0.05 or less per voice). Nothing plays on load.
5. Every sound that carries information shows a caption in a polite live region. A sound never carries information alone.
6. When sound is switched off, close the context.

## Required Context

https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices (checked 2026-12-01: create or resume the context inside a user gesture; use scheduled parameter changes when timing matters). Gain ramping and node clean-up are general Web Audio practice, not stated on that page.

## Outputs

`src/sound.ts` and its tests with a stubbed `AudioContext`.

## Validation

With sound off the stub constructor is never called. With sound on each captioned event shows its caption.

## Boundaries

No audio files, no third-party audio. Not a way to carry information that has no text.

## Escalation

If a browser blocks audio, the page keeps working and shows nothing different.
