# 13 Hardening and release

## 13.1 Accessibility sweep
Route: all
Who: everyone
Goal: The whole portal works by keyboard, by screen reader and at 200% zoom, in both directions.
Build: fixes only. Keyboard walk of the two journeys. Names, order and announcements checked in Arabic as well. Targets at least 24px, 40px for primary actions.
Test: `tests/e2e/keyboard.spec.ts` runs the roadside journey without a pointer. axe is clean on every page and every open dialog.
Proves: BA-15

## 13.2 Speed and polling
Route: all
Who: everyone
Goal: Quick on an ordinary office computer with ten tabs open.
Build: budgets in `tests/e2e/budget.spec.ts`: first-load script per route at most 220KB compressed (map and reports apart), a queue of 200 rows scrolls without long tasks, at most one request per visible query per interval, none in a hidden tab.
Rules: OP-06
Test: the budgets themselves.
Proves: BA-18

## 13.3 Security and visibility
Route: all
Who: everyone
Goal: Nothing leaks through the browser.
Build: content security policy with nonces, frame, referrer and permission headers in `next.config.ts` or `proxy.ts`. No personal data in URLs, storage or console. The visibility test from 6.6 covers cost, margin, feedback, phone and coordinates for every role.
Rules: R-11, R-12, R-23
Test: `tests/e2e/visibility.spec.ts` for all 18 roles over all pages. The header test runs against the production build. The production bundle contains no mock code.
Proves: BA-11, BA-20

## 13.4 Real contract
Route: all
Who: everyone
Goal: The portal speaks to the real API.
Build: starts only when the backend team has delivered its official file and a staging address. If they are missing, stop here and ask for them. Put the file in `contracts/openapi.json`, run `pnpm api:types`, fix what no longer compiles, update the contract index lines that changed, close the gaps that were answered. Then run both journeys against staging with test accounts.
Rules: G-01, G-02, G-03
Test: types, unit and mock journeys stay green. The staging run is recorded with date, build and result. An offline conflict from the field app is shown correctly and changes nothing by itself.
Proves: BA-14

## 13.5 Release
Route: all
Who: everyone
Goal: A build someone can sign off.
Build: production build with a pinned lockfile, health check, error reporting that sends codes and correlation ids only, and a one-page list of open decisions and gaps that are still hidden behind "Not configured".
Rules: R-22, R-23
Test: `pnpm verify` on a clean checkout. All 22 acceptance cases are linked to a passing test in `docs/plan/acceptance.md`.
Proves: BA-22
