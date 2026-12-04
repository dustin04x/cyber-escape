# Vitest with Testing Library

## Purpose

Unit and component-integration tests for the React + Vite app.

## When to Use

Any test of data, pure functions, or React components in this build folder.

## Inputs

`vite.config.ts` (`test` block), `tests/unit/setup.ts`.

## Workflow

1. Test pure data and functions directly (content validation, code encoding, era colour).
2. Test components through the accessible roles and names a visitor or a screen reader sees (`getByRole`), not through class names.
3. Use `userEvent.setup()` for interaction, `vi.useFakeTimers()` only for the stopwatch.
4. jsdom has no layout and no real `<dialog>` modal behaviour: `setup.ts` patches `showModal` and `close`. Anything that needs layout, focus trapping, Escape or real computed style goes to Playwright.
5. Replace browser globals (`AudioContext`, `matchMedia`, `clipboard`) with `vi.stubGlobal` and restore them in `afterEach`.

## Required Context

Vitest docs: https://vitest.dev/guide/ (checked 2026-12-01; the environment page confirms `jsdom` is selected with the `environment` option).

## Outputs

`tests/unit/*.test.ts(x)`.

## Validation

`npm test` passes and fails when the behaviour is broken (run a mutation by hand once per feature).

## Boundaries

Never delete or weaken a test to make it pass. No network in unit tests.

## Escalation

If a behaviour cannot be tested in jsdom, say so in the pull request and cover it in Playwright.
