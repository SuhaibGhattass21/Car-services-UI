# Release sheet

One page for whoever signs off the build. State on 26 Dec 2026.

## Build

- `pnpm verify` runs types, lint, unit tests, the browser tests on a production build and the plan check. Install with `pnpm install --frozen-lockfile` (`pnpm-lock.yaml` is committed; Node 22.18 or newer; pnpm 10.28).
- Health check: `GET /health` answers 204 and is never cached.
- Errors: a broken page shows its failure in words, a reference and a retry. Only the code and the correlation id are reported, and only to the console for now (D9).
- Acceptance cases BA-01 to BA-22 and the tests behind them: `docs/plan/acceptance.md` (`pnpm acceptance`).

## Not done: the real backend (task 13.4)

The portal runs on mocks only. `contracts/openapi.json` is still the draft generated from the PDF dictionary (G-01), and no staging address or test accounts exist. When the backend team delivers the official file and a staging address: run `pnpm api:types`, fix the types and mocks that changed, run both journeys against staging, and close G-01, G-02 and G-03.

## Hidden behind "Not configured"

- Fee amounts, percentages, minimums, rounding and cancellation charges wait for decision OP-04. The policies page shows "Not configured" until the backend sends them (R-22).

## Open decisions for the owner

`docs/handoff/owner-decisions.md`: D1 QR code library for the authenticator key. D2 what survives a reload during an emergency call. D3 and D4 how far the two gate journeys run. D5 who starts the customer registration code. D6 script size budget (220KB is not met, ceilings are held instead). D7 security header looseness. D8 who may open what. D9 where client errors are reported.

## Open gaps and questions

- `docs/contract/gaps.md`: G-01 to G-16. Each has a stated working answer, so none blocks the build; G-01, G-02 and G-03 close with task 13.4, G-12 waits for a decision on handover signing.
- `docs/handoff/backend-questions.md`: Q1 onward, for the backend team.
