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

## D4 Tow-in journey gate: scope (task 8.5)

- **What runs in `tests/e2e/journeys/tow-in.spec.ts`** (Arabic light, English dark; the mock starts with the car already in the workshop and the first job paid): both linked jobs on one chain, the pickup packet sealed with a documented exception and verified, a failed check that creates a corrective order, the corrective order checked and passed, the return packet blocked by the second job's unpaid invoice with the refusal listed, the invoice paid by allocation, the return verified, the delivery completed against it, and both jobs closed.
- **What does not run in it:** tow approval with its two separate approvals (R-09, covered by the fee-offer component tests of 4.4 and 5.6), the quote and repair steps (covered by 6.x tests), and the two invoices of the first job. The second job's invoice stands in for "two invoices".
- **Decision for you:** the same as D3. Say if the journeys must start at the call; otherwise this scope stands.

## D5 Registering a customer: who starts the code (task 10.1)

- The contract forbids the portal to call `POST /auth/challenges`, yet registration needs its `challenge_id` and gap G-11 says the portal starts it. I built the form so that the agent types the challenge id and never the code; the portal does not call the challenge operations.
- **Decision for you:** either allow the portal one call to start the challenge (the backend agent must confirm it is safe and rate-limited), or keep registration in the customer's own app and make this form a lookup only. Until you decide, registration here needs an id that the portal cannot produce.

## D6 Script budget: 220KB is not met yet (task 13.2)

- **Measured** (gzip, first-load scripts in the page's own HTML, the mock service worker left out): the lightest signed-in pages are about 232KB, most pages 240–265KB, the pages that still use zod with react-hook-form (exceptions, forms and lists settings) 290–300KB, and the map pages about 520KB (maplibre). react-dom (70KB) and the Next runtime (44KB) are already half of the card's 220KB.
- **What was taken out:** recharts (the charts are plain SVG), the animation library (one list used it), three copies of the error page, and the reader of message syntax (the build prepares the messages now). The contact form and the locked page load when they are needed.
- **What the test does:** `tests/e2e/budget.spec.ts` holds every route to the ceiling it has now (265, 305 and 525KB by class) and prints how far each one is from 220KB. It is a regression guard, not the card's number, because the rest needs a product decision, not a fix.
- **Decision for you:** to reach 220KB on ordinary pages the portal would have to replace the Radix pieces of the shell (menus and dialogs, about 30KB) with its own. Say so, or accept the ceilings above.
- Also measured and passing: a queue of 200 rows scrolls with no long task over 200ms; a visible queue asks once per 15 seconds and a hidden tab asks not at all.

## D7 Security headers: what is allowed and why (task 13.3)

- **Set by `src/proxy.ts` on every page:** a per-request nonce with `strict-dynamic` for scripts; `default-src 'self'`; `connect-src 'self'` (the API is the same origin) plus the one origin of `NEXT_PUBLIC_MAP_STYLE` for map tiles when it is set; `frame-ancestors 'none'` with `X-Frame-Options: DENY`; `Referrer-Policy: no-referrer`; `Permissions-Policy` that turns off camera, microphone, location and payment; `X-Content-Type-Options`, cross-origin opener and resource policies; HSTS in production.
- **Accepted looseness:** `style-src-attr 'unsafe-inline'`, because bars, marks and the chart position themselves with inline `style` attributes. Scripts are never `unsafe-inline` and there is no `unsafe-eval` in production.
- **Location is switched off for the portal.** The portal never reads the device's position; coordinates come only from the operations meant for them. Say if a screen ever needs the device location and this should change.
- **The mock service worker file** `public/mockServiceWorker.js` is a generic worker that does nothing unless the app registers it; it is not in the production bundle (tested), but deployers may drop it from the image.

## D8 Who may open what (sign-in, levels and pages)

- **What was asked:** the portal opens on the sign-in page, with a Super Admin, one admin per department and employee accounts, and pages an employee cannot open until the department's admin or the Super Admin turns them on.
- **What was built:** four levels. The Super Admin opens everything and turns pages on for anybody. The admin of a department opens all of its pages and turns them on for the own employees. An employee has the daily pages, sees the others with a lock and can ask for them there. The Executive opens reports only.
- **What stays closed to a department's admin:** pages that move money or permissions (refunds, partner payments, policies, approvals, team access and the like) can be given to an employee by the Super Admin only. Costs and margins stay with Finance, and the private feedback about workshops with its three readers.
- **Two people still decide** refunds, reopening a job and releasing a car with a condition. The Super Admin holds one of the two seats, never both.
- **Decision for you:** the list of restricted pages is in `docs/contract/proposed.md`. Say which page should move to the other side. The backend must build the rule before launch (question Q80).

**Answer:**

## D9 Where client errors are reported (task 13.5)

- **Card says:** error reporting that sends codes and correlation ids only.
- **What was built:** `src/shared/api/report.ts` reduces any failure to `{ code, correlation }` and prints that one line to the console. `src/app/error.tsx` and `src/app/global-error.tsx` show the failure in words with its reference and a retry, and call it. Message, stack and data never leave the component.
- **Blocker:** the contract has no operation for client errors and no monitoring service is named, so nothing is sent anywhere. I did not guess an endpoint.
- **Decide:** name the destination (a backend operation or a monitoring service). Then only `reportError` changes.
