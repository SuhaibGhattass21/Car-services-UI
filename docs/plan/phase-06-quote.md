# 6 Diagnosis and quote

## 6.1 Work orders
Route: `/jobs/[id]/work`, `/work-orders`, `/work-orders/[id]`
Who: Ops, Technical, Workshop, QC
Goal: One clear scope of work with one workshop and one state.
Ops: `GET /work-orders`, `GET /work-orders/{id}`, `POST /jobs/{id}/work-orders`, `POST /work-orders/{id}/assign`, `POST /work-orders/{id}/transition`, `GET /work-orders/{id}/specification`, `GET /partners/availability`
Build: list on the job, page per order. Assign or reassign a workshop, earlier ones kept visible. Authorise, start and complete are three separate steps. Completing asks for evidence and says that quality is next. The approved specification is shown without any price.
Rules: R-02, R-10, R-11, R-20
Test: start is impossible before authorisation. A refused step names what is missing. Workshop users never receive a price field.
Proves: BA-04, BA-05

## 6.2 Diagnosis
Route: `/work-orders/[id]/diagnosis`
Who: Technical, Workshop. Ops supervises
Goal: Findings are written once, checked, and frozen.
Ops: `/diagnoses/**`
Build: findings form with components, proposed repair, labour, severity, estimate, on top of the diagnosis template. Submit, then validate, return or refer for another workshop. A returned version stays readable beside the revision. Ops uses the review without labour cost.
Rules: R-11, R-21
Test: a returned diagnosis keeps the first version. The Ops view never requests the cost operation.
Proves: BA-04, BA-11

## 6.3 Pricing desk
Route: `/quotes`, `/quotes/[id]`, `/jobs/[id]/quotes`
Who: Finance. Technical and Proc send inputs
Goal: Finance turns approved inputs into one itemised revision.
Ops: `POST /jobs/{id}/estimate-inputs`, `GET /jobs/{id}/estimates`, `GET /jobs/{id}/sourcing`, `POST /jobs/{id}/quotes`, `GET /quotations`, `GET /quotations/{id}`, `/quote-lines/**`, `GET /diagnoses/{id}/cost`
Build: inputs on one side (labour, supplier offers), lines on the other. Cost, selling, discount and fee per line are typed, never computed: totals come back from the server after saving a draft. Terms, expiry, deposit. The internal panel (cost basis, fee) has its own surface and the label "Finance only".
Rules: R-01, R-10, R-11, R-22, OP-04
Test: no total is shown before the server returns it. A session without Finance never loads the full quotation.
Proves: BA-05, BA-11

## 6.4 Quote review and publication
Route: `/quotes/[id]`, `/quotes/publish`
Who: Technical and Finance submit, Finance reviews, SA discounts, Ops publishes
Goal: Only a checked, current revision reaches the customer.
Ops: `POST /quotations/{id}/submit`, `POST /quotations/{id}/review`, `POST /quotations/{id}/discount`, `GET /quotations/{id}/publication`, `POST /quotations/{id}/publish`, `POST /quotations/{id}/invalidate`, `POST /quotations/{id}/expire`, `GET /jobs/{id}/quote-revisions`
Build: revision history with what changed between two. Publish shows total, expiry and version. Invalidate needs a reason. The customer's answer appears as it arrives, by polling.
Look: revisions are a short vertical list of ticks joined by a line; a replaced one is grey and says "Replaced".
Rules: R-03, R-04, R-10, R-11, R-21
Test: publishing an outdated revision ends in a fresh review, not a retry. There is no accept or code field anywhere. A discount needs SA.
Proves: BA-04, BA-05

## 6.5 Customer updates
Route: `/jobs/[id]/updates`
Who: Ops
Goal: Say something true to the customer, in both languages, on purpose.
Ops: `POST /jobs/{id}/milestones`
Build: message in Arabic and English side by side, optional ETA and evidence, a preview as the customer will see it, then publish. A standing line says that internal changes are never sent by themselves.
Rules: R-04, R-12, R-13, G-05
Test: both languages are required. The chosen evidence is listed by name before publishing. Publishing twice in a row asks first.
Proves: BA-17

## 6.6 Restricted feedback
Route: `/work-orders/[id]/feedback`
Who: Workshop and Technical write. OpsManager, Ops, SA read
Goal: Honest notes about a repair that stay where they belong.
Ops: `GET /work-orders/{id}/feedback`, `POST /work-orders/{id}/feedback`
Build: writers get a form and a receipt, no list. Readers get a separate page with a "Restricted" band. The tab does not exist for anyone else.
Rules: R-12
Test: write a marker, then search every rendered page and every mocked response of the other roles for it: it appears on the restricted page only. Add this to `tests/e2e/visibility.spec.ts`.
Proves: BA-20
