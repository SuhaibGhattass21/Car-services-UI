# 9 Workshop and purchasing

## 9.1 Workshop board
Route: `/workshop`
Who: Workshop
Goal: Bays, people and tools on one day grid, with no double booking.
Ops: `/resources/**`, `/reservations/**`, `GET /work-orders`
Build: resources as rows, hours as columns, reservations as bars. Book by choosing an order, a resource and a time in a form; dragging is a shortcut, not the only way. Release early or cancel with a reason. Add a resource.
Look: the current hour is a thin teal line across the grid, with the time written on it.
Rules: R-02
Test: a conflict names the other order. Everything drag can do, the form can do. The grid runs right to left in Arabic.
Proves: BA-04

## 9.2 Repair log
Route: `/work-orders/[id]/log`
Who: Workshop
Goal: What was done, what was tested, what was used.
Ops: `/repair-logs/**`, `/consumptions/**`, `GET /purchase-lines/{id}/balance`
Build: entry with work performed, tests, result and evidence. Used items refer to issued parts and show what is left.
Rules: R-01, R-20
Test: using more than was issued is refused and explained.
Proves: BA-06

## 9.3 Partner directory
Route: `/procurement/partners`, `/procurement/partners/[id]`
Who: Proc, Ops. Finance reads terms
Goal: Who can do or supply what, for which cars.
Ops: `/providers/**`, `/compatibilities/**`
Build: directory of workshops, suppliers and tow partners with capabilities and compatible makes. Commercial terms sit in their own section with their own request.
Rules: R-11, R-25
Test: Ops never requests the commercial operation. There is no invite or login for a partner.
Proves: BA-11

## 9.4 Parts sourcing
Route: `/procurement/parts`, `/procurement/parts/[id]`
Who: Technical requests, Proc sources
Goal: Find a part, compare offers, and say honestly when there is none.
Ops: `/part-requests/**`, `/supplier-offers/**`
Build: request with specification, condition, brand and needed-by date. Offers in a comparison table with cost, quantity and validity. Mark unavailable (holds the work) or available. A line says that nothing may be bought before the customer approves.
Rules: R-02, R-11, R-20
Test: unavailable puts a hold on the work order, available releases only that hold. Technical never receives a cost.
Proves: BA-06

## 9.5 Purchase orders
Route: `/procurement/orders`, `/procurement/orders/[id]`
Who: Proc. ProcManager authorises
Goal: Two kinds of order that can never be confused: for a job, or for the company.
Ops: `GET /purchases`, `POST /purchases`, `GET /purchases/{id}`, `GET /purchases/{id}/manager-view`, `POST /purchases/{id}/authorize`, `POST /purchases/{id}/revise`, `POST /purchases/{id}/order`, `POST /purchases/{id}/cancel`, `POST /purchases/{id}/close`, `GET /purchase-lines`, `GET /purchase-lines/{id}`
Build: the kind is chosen first and cannot change. A job order takes lines from the accepted quote. Three gates are always visible: customer approval, deposit, authorisation. A higher cost or a substitute reopens approval and says whose.
Rules: R-02, R-04, R-20, G-08, OP-17
Test: ordering with one gate open is refused and names it. An internal order never shows a customer or a quote.
Proves: BA-06, BA-21

## 9.6 Parts movement
Route: `/procurement/orders/[id]/movements`
Who: Proc
Goal: Every unit is accounted for, from delivery to return.
Ops: `POST /purchase-lines/{id}/movements`, `GET /purchase-lines/{id}/balance`, `/movements/**`
Build: per line: received, issued, returned, available. Record receive, issue, return, replacement or a reversal of an issue, with evidence. A reversal points at its original.
Look: the line is a row of unit marks that move between three bays when the server confirms.
Rules: R-01, R-04, R-20
Test: receive two, issue one, return one, then a further issue is refused until a replacement arrives.
Proves: BA-06
