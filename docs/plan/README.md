# Implementation plan

One phase per file, one card per task. **Do not read phase files.** `pnpm task` prints the next open card together with its contract lines, records, state moves and rules.

| Phase | Outcome | Needs |
|---|---|---|
| 0 Foundation | Project, tokens, brand, API client, contract index, checks | |
| 1 Interface kit | Every shared piece the screens are made of, shown in `/identity` | 0 |
| 2 Access and shell | Sign in, navigation by role, My work, approvals | 1 |
| 3 Settings | Forms, policies, services, people access, districts | 2 |
| 4 Intake | A call becomes a confirmed job | 3 |
| 5 Dispatch and live map | A local team is on its way and visible | 4 |
| 6 Diagnosis and quote | The customer has an exact price to accept | 5 |
| 7 Quality, invoice, close | **Gate: the full roadside journey runs end to end** | 6 |
| 8 Custody and delivery | **Gate: the full tow-in journey runs end to end** | 7 |
| 9 Workshop and purchasing | Bays, parts, orders, movements | 7 |
| 10 Customers and support | Customer 360, cases, warranty, feedback | 7 |
| 11 People | Personnel, roster, attendance, training | 2 |
| 12 Money out and reports | Refunds, expenses, settlements, reports, audit | 7 |
| 13 Hardening and release | Accessibility, speed, security, real contract | all |

Order is fixed in `STATUS.md`. With several agents, phases 9, 10, 11 and 12 can run side by side once 7 is done, each on its own branch.

## A card

- **Route** where it lives. **Who** may open it. **Goal** one sentence.
- **Ops** the only operations this task may call. `/x/**` means every portal operation on that path.
- **Build** what to make. **Look** the one creative move, if any. **Rules** ids from `rules.md` and `gaps.md`.
- **Test** what must be proven, on top of the standing tests in `AGENTS.md`. **Proves** the BRD acceptance case it supports.

## Not in the portal

These portal-role operations are deliberately unused: `GET /devices`, `POST /devices/register`, `POST /devices/{id}/unregister` and `POST /sync/field` serve the mobile apps. `POST /handovers/{id}/sign` waits for G-12.

Decided on 24 Dec 2026: the marketing website shown in the AutoServe design document is not built now. Do not start it here.

The first screen, the sign-in accounts, Team access, the bell and the names of records came after these phases, on the owner's request. They have no card: `docs/handoff/owner-decisions.md` D8 and `docs/contract/proposed.md` describe them.
