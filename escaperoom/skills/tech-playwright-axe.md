# Playwright with axe-core

## Purpose

End-to-end, keyboard and automated accessibility tests in a real browser.

## When to Use

Flows that need layout, focus, `<dialog>`, media queries, sub-path hosting or network assertions.

## Inputs

`playwright.config.ts`, the built `dist/` served by `scripts/serve-dist.mjs` on 127.0.0.1 under a sub-path.

## Workflow

1. The config builds, then serves `dist/` under `/musee/derniere-minute/`, so every run proves the build works from a sub-path.
2. The browser is the installed Google Chrome (`CHROME_PATH`, default `/usr/bin/google-chrome`). No browser download.
3. Record `page.on('request')` and assert every request is a GET to the same origin.
4. Drive the keyboard with `page.keyboard`, never `click`, for keyboard-walk tests.
5. Scan each screen with `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()`. For UI revealed by interaction, interact and wait first, then scan, because the scan reads the page as it is at that moment.
6. Emulate media with `page.emulateMedia({ reducedMotion: 'reduce' })` or `{ contrast: 'more' }`.

## Required Context

https://playwright.dev/docs/accessibility-testing (checked 2026-12-01). The page states that automated tests find only some accessibility problems and that manual assessment and user testing are still needed.

## Outputs

`tests/e2e/*.spec.ts`.

## Validation

`npm run test:e2e` passes. A scan reporting zero violations is never described as "accessible", only as "no automated violations".

## Boundaries

Never disable a rule to make a scan pass without writing the reason in the pull request. This is not a screen reader test.

## Escalation

A real screen reader pass by a person is on the owner's decision list.
