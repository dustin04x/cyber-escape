---
name: "OPERATION: BLACKOUT — Tactical Forensics System"
description: "Covert military cyber-operations design system combining CRT phosphor terminals, analog surveillance hardware, and classified paper dossiers."
---

## Overview

**OPERATION: BLACKOUT** is a covert digital-forensics and cyber-incident investigation environment set inside an underground Aman Technologies operations bunker. The visual language merges the tactical military precision of covert ops HUDs with the gritty, tactile atmosphere of analog surveillance equipment, aging CRT terminals, and stamped classified dossiers.

The interface is **dark-only**, **sharp-edged**, and **high-contrast**. It avoids generic SaaS cards, neon cyberpunk glows, and decorative gradients in favor of recessed phosphor displays, hairline structural borders, weathered paper evidence sheets, and restrained red/amber/green hardware status indicators.

## Colors

The palette is anchored in almost-black bunker neutrals (`#111410` and `#0C0F0B`), desaturated military olive (`#4E6146`), CRT phosphor green (`#3EE969`), muted warning amber (`#FDBA45`), critical alert red (`#93000F` / `#FFB4AC`), and dirty off-white dossier paper (`#E7E2D7`).

- **Primary & Olive Containers:** Structural tactical chrome, active mission indicators, and restrained hardware controls.
- **Secondary (CRT Phosphor):** Terminal output, live log streams, active cursor prompts, and verified system states.
- **Tertiary (Muted Amber):** Caution states, anomaly highlights, and classified warning banners.
- **Error (Critical Red):** Security breach alerts, access-denied states, and emergency bunker lighting accents.
- **Paper (Classified Dossier):** Physical evidence documents, intercepted transmissions, and typed incident reports with dark ink (`#1D1C15`).

```yaml
colors:
  primary: "#B7CDAC"
  on-primary: "#23351D"
  primary-container: "#4E6146"
  on-primary-container: "#C5DBB9"
  secondary: "#3EE969"
  on-secondary: "#003911"
  secondary-container: "#00531C"
  on-secondary-container: "#C7FFC5"
  tertiary: "#FDBA45"
  on-tertiary: "#432C00"
  tertiary-container: "#7C5400"
  on-tertiary-container: "#FFEEDA"
  error: "#FFB4AC"
  on-error: "#680007"
  error-container: "#93000F"
  on-error-container: "#FFDAD6"
  background: "#111410"
  on-background: "#E1E3DC"
  surface: "#111410"
  surface-dim: "#0C0F0B"
  surface-bright: "#373A35"
  surface-container-lowest: "#0C0F0B"
  surface-container-low: "#191C18"
  surface-container: "#1D201C"
  surface-container-high: "#282B26"
  surface-container-highest: "#333631"
  on-surface: "#E1E3DC"
  surface-variant: "#444840"
  on-surface-variant: "#C4C8BE"
  outline: "#8E9289"
  outline-variant: "#444840"
  paper: "#E7E2D7"
  on-paper: "#1D1C15"
  paper-muted: "#CBC6BC"
  on-paper-muted: "#323029"
```

## Typography

A three-role typographic hierarchy pairs **Voltaire** (condensed military-industrial sans) for mission titles and tactical headers, **Gudea** (crisp humanist sans) for briefing copy and UI controls, and **Fira Code** (monospace with `tabular-nums`) for terminal logs, IP addresses, ciphertexts, timestamps, and classification stamps.

```yaml
typography:
  display-lg:
    fontFamily: "Voltaire"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 2px
  display-lg-mobile:
    fontFamily: "Voltaire"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 1.5px
  headline-lg:
    fontFamily: "Voltaire"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: 1.5px
  headline-lg-mobile:
    fontFamily: "Voltaire"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 1px
  headline-md:
    fontFamily: "Voltaire"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 1px
  title-lg:
    fontFamily: "Gudea"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0.25px
  title-md:
    fontFamily: "Gudea"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0.15px
  body-lg:
    fontFamily: "Gudea"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Gudea"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Fira Code"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.5px
  label-md:
    fontFamily: "Fira Code"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.75px
  label-sm:
    fontFamily: "Fira Code"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 1px
  mono-md:
    fontFamily: "Fira Code"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Fira Code"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The interface uses a **12-column tactical desktop grid** (`max-w-[1440px]`) with a persistent top status bar and bottom mission-progression rail, collapsing cleanly to a single-column stacked workspace on smaller screens. All spacing follows a strict `4px` / `8px` base unit.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is conveyed through **recessed tonal layers** (`surface-dim` `#0C0F0B` for CRT screens and recessed terminal wells, `surface-container` `#1D201C` for hardware bezels, `surface-container-high` `#282B26` for active control panels) and **1px hairline borders** (`outline-variant` `#444840`). Drop shadows are avoided on UI panels; physical depth comes from subtle inset borders, scanline overlays, and directional emergency lighting vignettes.

## Shapes

Hardware and tactical HUD elements use **sharp, industrial corners** (`0px` to `4px`). Nothing uses pill shapes or large rounded cards.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 2px
  md: 4px
  lg: 4px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and purposeful—resembling physical switches, CRT warm-up flickers, and terminal cursor blinks. Interactive state changes land within `80ms`. Nothing loops purely for decoration; subtle scanline interference and cursor blinks reinforce active terminal state. Respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 80ms
    delay: 0ms
    timingFunction: steps(2, end)
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clinical, urgent, classified military intelligence. Direct and procedural—never conversational, playful, or marketing-driven.
- **Capitalisation:** Uppercase for classification stamps (`TOP SECRET`, `ACTIVE INCIDENT`), mission codes (`MISSION 01 // BREACH TRAIL`), and hardware labels; sentence case for investigative notes and log descriptions.
- **Terminology:** Use *Operative* or *Analyst* (never "User"), *Incident* (never "Project"), *Evidence* (never "Items"), *Transmission* (never "Message").
- **Button and action labels:** Imperative tactical verbs (`ENTER MISSION`, `ISOLATE IP`, `DECODE PAYLOAD`, `TRANSMIT FINDING`, `RETURN TO OPS ROOM`).
- **Numbers, dates, and units:** ISO-8601 UTC timestamps (`2026-12-03T04:18:22Z`), IPv4 addresses, and hex codes always render in `Fira Code` with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
