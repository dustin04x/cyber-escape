# Asset credits

## Generated original assets

The following images were generated for this project on 2026-12-04 with the
project's image generation tool and are stored locally. They are AI-generated
original assets, not stock photography, and carry no third-party licence.

- `frontend/public/assets/control-room.jpg` — cinematic control room.
- `frontend/public/assets/perimeter.jpg` — night perimeter.
- `frontend/public/assets/ops-room.jpg` — covert operations bunker room used as
  the shared mission backdrop.
- `frontend/public/assets/mission-01-forensics.jpg` — forensic workstation hero
  for Mission 01.
- `frontend/public/assets/mission-02-signals.jpg` — radio interception station
  hero for Mission 02.
- `frontend/public/assets/mission-03/c4.jpg` — C4 demolition device prop for the
  Stop the Countdown terminal.
- `frontend/public/assets/mission-03/explosion.jpg` — detonation plate composited
  with screen blending in the failure sequence.

## Pre-existing local assets

The following files existed in the project before this visual pass:

- `frontend/public/assets/boot.jpg`
- `frontend/public/assets/corridor.jpg`
- `frontend/public/assets/desk.jpg`

Their original source and license were not recorded in the repository. They are
retained as existing project assets; replace or document their provenance before
public commercial distribution if that is required by the deployment.

## Original code-created graphics

All interface graphics are original work authored in this repository:

- CRT cabinet, bezel, curvature, glass glare, scanlines, static and crack overlays
  (CSS + inline SVG).
- Surveillance HUD, camera identifiers and tactical frame overlays.
- Cipher wheel, alphabet rings, carrier scope waveform and scope grid (SVG).
- Incident timeline, evidence markers, redaction and classification stamps.
- Countdown meter, rolling digits and signal-collapse transition.
- Explosion embers, shockwave ring and blast compositing layers.
- Mission hero frames, grid masks and sweep animations.

No remote assets are hotlinked at runtime.

## Sound effects

Sound is synthesised at runtime with the Web Audio API in
`frontend/src/features/cyber-escape/lib/sfx.ts` (short oscillator tones and
filtered noise bursts). No downloaded audio files are shipped, so there are no
third-party audio licences to attribute. Audio is muted by default, unlocks only
after a real user gesture, and has a visible toggle in the countdown clock strip.

Earlier draft audio files and their unverified download notes were removed in
favour of this self-contained implementation.
