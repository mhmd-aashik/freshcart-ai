---
name: playwright-testing
description: Playwright testing conventions for FreshCart AI frontend. Use when writing, running, or fixing end-to-end and accessibility tests, configuring playwright.config.ts, using locators, handling auth state, or adding test fixtures.
---

# Playwright Testing

Playwright covers end-to-end flows, accessibility smoke checks, and cross-browser verification for FreshCart AI.

## Layout and configuration

- Tests live in `tests/e2e/` (or `e2e/`) with `*.spec.ts` files; fixtures and helpers in `tests/e2e/fixtures/` and `tests/e2e/pages/`.
- Configuration lives in `playwright.config.ts` at the frontend root.
- Configure:
  - `testDir`, `fullyParallel: true`, and CI-appropriate `retries` (e.g. 2 on CI, 0 locally).
  - `use.baseURL` from an env var (e.g. `http://localhost:3000`) and `use.trace` set to `'on-first-retry'`.
  - Browsers: Chromium by default; add Firefox/WebKit projects for critical flows only.
  - A `webServer` block for local runs when the dev server can be started automatically.
- Keep browser binaries and test reports out of Git.

## Locators and assertions

- Prefer user-facing, role-based locators: `page.getByRole('button', { name: 'Add to cart' })`, `getByLabel`, `getByPlaceholder`, `getByText` (for content), `getByTestId` only as a last resort.
- Never use CSS/XPath selectors tied to styling or DOM structure.
- Assert on user-visible behavior with web-first assertions: `await expect(page.getByRole('alert')).toBeVisible()`.
- Do not use arbitrary timeouts (`waitForTimeout`). Wait for a specific element, URL, or response.
- Use `expect(page).toHaveURL(...)` and `expect(locator).toHaveText/Value/Count` auto-retrying assertions.

## Test structure and isolation

- Each test must be independent: set up state via API/fixtures, not by chaining tests.
- Use fixtures (`test.extend`) for authenticated pages, seeded data, and API helpers.
- For authenticated flows, create auth state once in a setup project and reuse `storageState`; separate fixtures for customer and admin roles.
- Use `request` fixture/API calls for test data setup and cleanup — faster and less flaky than driving the UI.
- Group by user journey: browse → search → cart → checkout, auth, admin product management.
- Tag slow or environment-dependent tests (`@smoke`, `@admin`, `@checkout`) and document how to run each.

## Accessibility and visual checks

- Add `@axe-core/playwright` checks on key pages and flows (storefront home, product page, cart, checkout, admin list), failing on serious/critical violations.
- Use keyboard-only paths in at least one test per core flow (tab order, dialog escape, focus return).
- Visual regression screenshots are optional and must be run in a consistent environment; avoid flaky pixel comparisons on dynamic content.

## Running and verification

- Commands follow project scripts (`bun run test:e2e` or `bunx playwright test`). Inspect `package.json` before invoking.
- Run the affected spec locally before declaring work done; report failing or skipped tests honestly.
- Do not commit `test-results/` or `playwright-report/`; ensure they are ignored.
- Never disable a failing test without approval — fix it or mark it `fixme` with an issue reference and explain why.
