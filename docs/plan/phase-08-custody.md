# 8 Custody and delivery

## 8.1 Custody and movements
Route: `/custody`, `/custody/[id]`, `/jobs/[id]/custody`
Who: Ops. CS reads
Goal: At any moment, one answer to "who has this car".
Ops: `GET /custodies`, `GET /custodies/{id}`, `POST /jobs/{id}/custody`, `/legs/**`, `GET /jobs/{id}/location`
Build: the page opens with holder, since when, and where. Below: every linked job, then movements as pickup, transfer and delivery. Plan a movement, authorise, depart, arrive, complete. A charged movement names its accepted offer.
Look: movements are drawn as one track, one stop per leg. A light runs along the leg under way.
Rules: R-09, R-14, R-17
Test: a second job for the same car reuses the same custody. A leg cannot depart before its authorisation. Measured position and verified holder are two separate facts on screen.
Proves: BA-07, BA-18

## 8.2 Handover packet
Route: `/custody/[id]/handover/new`, `/handovers/[id]`
Who: Ops. Drivers and engineers use the field app
Goal: A complete, sealed record of the car's condition at the moment it changes hands.
Ops: `POST /custodies/{id}/handovers`, `GET /handovers`, `GET /handovers/{id}`, `GET /handovers/{id}/packet`, `POST /handovers/{id}/submit`, `GET /jobs/{id}/handovers`, `/signatures/**`
Build: sections for outside, inside, damage, belongings, keys, mileage, fuel, with photos next to each. Pin with its capture time. Seal, then watch the two signatures arrive. A documented exception replaces a missing pin.
Look: sealing draws the digest's first characters into a small stamp. A changed packet breaks it.
Rules: R-14, R-15, OP-09, OP-12
Test: sealing is refused without a fresh pin or an exception. A change after one signature shows that signature as no longer valid. Nobody can sign for someone else here.
Proves: BA-07

## 8.3 Verification
Route: `/custody/verify`, `/handovers/[id]`
Who: Ops
Goal: A person compares before and after, then the car changes hands.
Ops: `POST /handovers/{id}/verify`, `GET /custodies/{id}/release-check`, `GET /handovers`, `GET /signatures`
Build: an inbox of sealed, signed packets. The previous and the new condition side by side, section by section, photos in the same frame. For a return: the release check with every linked job and its blockers. Approve or return with a reason.
Look: a divider can be dragged across two photos of the same side of the car. Arrow keys move it too.
Rules: R-02, R-04, R-05, R-15, R-17, G-15
Test: a clean preview followed by a refusal keeps the car with us and lists the new blocker. One unpaid linked job blocks the return. A missing signature leads to the two-seat exception.
Proves: BA-07, BA-09

## 8.4 Delivery
Route: `/custody/deliveries`
Who: CS, Ops
Goal: Agree when and how the owner gets the car, and handle the day it does not work out.
Ops: `/deliveries/**`
Build: day list with method, place, recipient. Reschedule, mark failed with a reason, complete with the verified return. A failed delivery keeps the custody open and says who holds the car.
Rules: R-02, R-17, OP-03
Test: completing without a verified return is refused and explained. No storage charge appears anywhere.
Proves: BA-13

## 8.5 Gate: tow-in journey
Route: `tests/e2e/journeys/tow-in.spec.ts`
Who: CS, Ops, Technical, Finance, QC
Goal: A car is towed, repaired, checked, paid, returned and closed, with a second linked job on it.
Build: extend `src/mocks/journey.ts`. No new product code, only fixes.
Rules: R-09, R-15, R-17
Test: tow approved → pickup handover → workshop → quote → repair → failed QC → corrective order → pass → two invoices → release blocked by the unpaid one → paid → return verified → both closed. In Arabic light and English dark.
Proves: BA-05, BA-07, BA-08, BA-09, BA-19
