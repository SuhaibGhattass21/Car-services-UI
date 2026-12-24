# 4 Intake

Feature `intake`. Payment screens belong to `billing` and are composed in the page.

## 4.1 Emergency call
Route: `/requests/emergency`
Who: CS
Goal: An agent on the phone records a breakdown in one pass without scrolling back.
Ops: `POST /call-center/emergencies`, `POST /requests/{id}/verify-contact`
Build: caller, car, place, six yes/no/unknown/not applicable questions, services. The order follows a real call: number first. Address or a full pin is required; photos never are. The draft survives a reload in memory of the tab only. After saving: verify the contact, manually with evidence.
Look: each risk question is a four-way segmented choice operated by one key (Y N U A). Answers fill a thin progress line beside the form.
Rules: R-06, R-07, R-23, OP-16
Test: a whole call by keyboard only. Missing place blocks saving and says why. "Unknown" is a valid answer everywhere. No personal data in storage.
Proves: BA-15

## 4.2 Requests
Route: `/requests`, `/requests/[id]`
Who: CS, Ops, Finance
Goal: Every request in one queue, and one page that says what it is waiting for.
Ops: `GET /requests`, `GET /requests/{id}`, `GET /requests/{id}/items`, `/request-items/**`, `/triages/**`, `GET /requests/{id}/conversion`, `GET /job-holds`
Build: queue with reference, state, age, priority, hazard and plate. The page opens with "Waiting for": the next step and who owns it, taken from state, holds and conversion blockers. Below it: car, place, risk answers, services, history.
Rules: R-01, R-02, R-06, G-07, G-10
Test: each request state shows the right next step for each role. Hazard and priority are two separate things on screen.
Proves: BA-02, BA-15

## 4.3 Review
Route: `/requests/[id]`
Who: CS, Ops
Goal: Classify, check by phone when needed, then accept or decline.
Ops: `POST /requests/{id}/classify`, `POST /requests/{id}/triage`, `POST /requests/{id}/decide`, `POST /requests/{id}/cancel`
Build: three steps shown as the page's primary action, one at a time. A required phone check blocks acceptance until its outcome is recorded. Declining needs a reason. Cancel is offered only before dispatch or pickup.
Rules: R-02, R-04, R-06, R-08
Test: acceptance is impossible while a required check is open. The decision dialog keeps its draft after a 412.
Proves: BA-16

## 4.4 First charge
Route: `/requests/[id]/fees`
Who: Ops proposes and publishes, Finance reviews
Goal: The customer sees one approved charge, even when it is zero.
Ops: `POST /requests/{id}/offers`, `/fee-offers/**`, `/fee-components/**`
Build: Ops enters distance and items, Finance approves or returns with changed values kept beside the proposal, Ops publishes. Revisions are listed, the current one marked. The page says that the customer accepts in the app.
Rules: R-01, R-04, R-10, R-21, R-22, OP-04
Test: publish appears only for an approved revision. A returned offer shows both sets of values. A zero charge can be published.
Proves: BA-01

## 4.5 Deposit and confirmation
Route: `/finance/payments`, `/requests/[id]`
Who: Finance, Cashier. Ops confirms
Goal: Money is checked against the real transaction, and the request turns into exactly one job.
Ops: `GET /payments`, `POST /payments`, `GET /payments/{id}`, `POST /payments/{id}/verify`, `GET /requests/{id}/conversion`, `POST /requests/{id}/confirm`
Build: a queue of pending payments. The review shows proof and entered details side by side, with warnings for a repeated reference. Verify or reject with a reason. Cashiers record cash. On the request, "Confirm" appears when nothing blocks and leads to the job.
Look: when the job is created the request's header turns into the job's header, and the job's track fills to its first stop.
Rules: R-02, R-04, R-07, R-18, G-08, OP-06
Test: the same reference twice warns and needs a deliberate decision. Confirming twice leads to the same job. An unverified deposit shows as a hold, never as an error.
Proves: BA-01, BA-02, BA-09

## 4.6 Scheduled requests and visits
Route: `/requests/new`, `/requests/appointments`
Who: CS, Ops
Goal: Book a service for a known customer and settle the time.
Ops: `POST /requests`, `POST /requests/{id}/appointments`, `/appointments/**`, `GET /customers`, `GET /vehicles`
Build: customer, car, services, method, preferred time. Service forms through `DynamicForm`. Visits as a day list by hour with capacity state. Ops confirms, moves or completes them.
Rules: R-07, R-22, G-10
Test: a possible duplicate request warns but does not block. Times are Cairo times across the clock change.
Proves: BA-15
