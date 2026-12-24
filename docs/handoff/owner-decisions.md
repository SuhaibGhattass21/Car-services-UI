# Decisions needed from the product owner

Each item is something the plan or the contract leaves open that only the owner can settle. The portal works from the stated default until an answer arrives.

## D1 QR code for the authenticator key (task 2.3)

- **Card says:** the enrolment key is shown as a QR code and as text.
- **Blocker:** `AGENTS.md` forbids a new dependency unless the card names it, and the card names none. A QR code needs either a library (for example `qrcode`) or a QR encoder written by us.
- **What was built:** the key as text with a copy button, and, when the key is an `otpauth://` address, an "Open in authenticator app" link that works on a phone. No QR yet.
- **Decide:** approve adding one small QR library (recommended, then the QR is a one-file change in `activate-form.tsx`), or accept text and link only.

**Answer:**

## D2 What may survive a page reload during an emergency call (task 4.1)

- **Card says:** the draft survives a reload "in memory of the tab only", and also "no personal data in storage"; R-23 forbids phone numbers and coordinates in browser storage.
- **What was built:** only the non-personal part is kept, in the tab's history entry (not in any storage): the six safety answers, the preference, the problem text and the chosen services. Name, phone, car plate, address and coordinates are never kept, so after a reload the agent re-enters those.
- **Decide:** keep it this way (recommended), or also keep the name, plate and address in the tab (this puts personal data in the browser's session history).

**Answer:**

## D3 Roadside journey gate: how much of the chain runs end to end (task 7.6)

- **What runs in `tests/e2e/journeys/roadside.spec.ts`** (stateful mocks in `src/mocks/journey.ts`, switched on by the `mock-journey` cookie, English light and Arabic dark): a ready job is released, closing is refused with both blockers listed, Finance verifies the deposit, QC answers the checklist by keyboard and sends it, the QCManager passes it, Finance drafts, issues and allocates the invoice, and Operations closes the job. A second test covers two refusals: allocation before the deposit is verified, and a failed check that leads to a corrective order and still blocks closing.
- **What does not run in this one test:** the front of the chain (call, classify, accept, first charge, dispatch, diagnosis, quote published and accepted) and the refusals "no local team" and "stale quote". Those screens are covered by their own component tests (tasks 4.1–6.4) and the data they need (a job, a completed work order, an accepted quote) is fixed in the journey mock instead of being produced by them.
- **Decision for you:** extending the journey back to the emergency call needs the mock to carry the request through eight more screens (about a day of work, no product change). Say if you want it before release (task 13.5), or accept this scope.
