# 7 Quality, invoice, close

## 7.1 Inspection
Route: `/quality`, `/quality/[id]`
Who: QC. Technical and Ops read
Goal: An independent check of every finished job, with evidence.
Ops: `POST /work-orders/{id}/qc`, `GET /qc-reports`, `GET /qc-reports/{id}`, `/qc-items/**`, `GET /work-orders/{id}/qc-result`, `GET /work-orders`
Build: queue of completed orders waiting for a check. The checklist is one criterion per row: pass, fail, not applicable by key, with note and photo. Critical criteria are marked before they are answered. A summary before sending.
Look: a passed row gets its green tick, a failed one its red cross and opens its reason field. Nothing else moves.
Rules: R-15, R-16, R-21
Test: a whole checklist by keyboard. A fail without a note cannot be sent. The repairer gets a clear refusal.
Proves: BA-08

## 7.2 Quality decision
Route: `/quality/[id]`
Who: QCManager. QC discloses
Goal: Pass, fail or conditional, and a failure always leads somewhere.
Ops: `POST /qc-reports/{id}/decide`, `POST /qc-reports/{id}/route`, `POST /qc-reports/{id}/disclose`, `/release-exceptions/**`
Build: the decision, then its consequence on the same page: the corrective order that was created and the task for Operations. Conditional shows three seats: Technical, Operations, customer. With a critical finding, conditional is not offered and the reason is written there.
Rules: R-02, R-04, R-05, R-16, G-08
Test: deciding twice shows the same corrective order. Critical plus conditional cannot be sent. The next inspection is linked to the failed one.
Proves: BA-08

## 7.3 Invoices
Route: `/finance/invoices`, `/finance/invoices/[id]`, `/jobs/[id]/money`
Who: Finance
Goal: One correct invoice per job, built only from approved charges.
Ops: `POST /jobs/{id}/invoices`, `/invoices/**`, `/invoice-lines/**`, `GET /fee-components`
Build: choose accepted quote lines and fee parts, see the draft, issue. A correction makes a new version that replaces the old one and shows the difference. Print view of invoice and receipt in both languages, with reference and revision.
Look: print uses `public/brand/logo-light.svg`, one thin teal rule and nothing else.
Rules: R-01, R-04, R-11, R-21, OP-13
Test: a charge already invoiced cannot be picked. The printed page holds no cost, margin or internal note. It fits A4 in Arabic and English.
Proves: BA-09, BA-11

## 7.4 Allocation
Route: `/finance/payments/[id]`
Who: Finance
Goal: Every verified pound sits on exactly one charge.
Ops: `POST /payments/{id}/allocate`, `/allocations/**`, `GET /invoices/{id}/summary`
Build: the payment on one side, open charges on the other, amounts typed per charge, remainder shown as the server returns it. A reversal shows the original and its opposite.
Rules: R-01, R-04, R-18
Test: too much is refused by the server and explained. A deposit already matched to a fee is shown as used. Partial payments add up in the summary.
Proves: BA-09

## 7.5 Finish a job
Route: `/jobs/[id]`
Who: Ops. Manager reopens
Goal: Close what is really done, and stop what will not be.
Ops: `POST /jobs/{id}/release`, `POST /jobs/{id}/close`, `POST /jobs/{id}/terminate`, `POST /jobs/{id}/reclassify`, `POST /jobs/{id}/linked`, `POST /jobs/{id}/reopen`
Build: a closing list from the server's answer: work, quality, money, return. Release for jobs without custody. Terminate, reclassify and open a linked job sit in the menu with their consequences written out. Reopen needs an applied exception.
Look: on close, the track fills to its last stop once and the light on it stops for good.
Rules: R-02, R-04, R-05, R-17, R-19
Test: every blocker is listed at once. A linked job has its own quote and invoice. The callback note says priority, not warranty.
Proves: BA-05, BA-13

## 7.6 Gate: roadside journey
Route: `tests/e2e/journeys/roadside.spec.ts`
Who: CS, Ops, Finance, Technical, QC, QCManager
Goal: One emergency goes from call to closed job through the real screens.
Build: stateful mocks in `src/mocks/journey.ts` keep one request, job, quote and invoice in memory, and play the customer's and field crew's part between steps. No new product code, only fixes.
Rules: R-01
Test: call → classify → accept → charge → deposit verified → job → dispatch → diagnosis → quote published → accepted → work done → QC pass → invoice → paid → closed. Then the refusals: no deposit, no local team, stale quote, failed QC. In Arabic dark and English light.
Proves: BA-01, BA-02, BA-04, BA-08, BA-09, BA-13
