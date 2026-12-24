# 10 Customers and support

## 10.1 Customer page
Route: `/customers`, `/customers/[id]`
Who: CS, Ops
Goal: Everything the agent needs while the phone is ringing.
Ops: `GET /customers`, `POST /customers`, `GET /customers/{id}`, `GET /customers/{id}/contact`, `POST /customers/{id}/deactivate`, `GET /requests`, `GET /jobs`, `GET /ownerships`
Build: customers list, page with cars, open requests and jobs, last contacts. The phone number loads on request. Registration is done with the customer reading the code aloud. Deactivation is for SA and shows what blocks it.
Rules: R-02, R-23, G-10, G-11
Test: the phone number is not in the list, the URL or the cache after leaving. Deactivation with an open job is refused and explained.
Proves: BA-11

## 10.2 Vehicles
Route: `/vehicles`, `/vehicles/[id]`
Who: CS, Technical. SA transfers
Goal: One car, its owner over time, and its technical notes.
Ops: `/vehicles/**`, `/ownerships/**`
Build: make, model and year from the reference lists, plate as typed. A plate that already exists opens an ownership review without naming the present owner. Transfer closes one ownership and opens the next. Technical notes sit behind their own request.
Rules: R-04, R-21, R-23
Test: a duplicate plate never reveals the owner. After a transfer the old jobs still show their old owner to staff.
Proves: BA-12

## 10.3 Contact log
Route: `/customers/[id]/contacts`, `/support/follow-ups`
Who: CS, Ops
Goal: Every call and message leaves a trace and a next step.
Ops: `/interactions/**`
Build: a quick entry form that opens with one key from any customer, request or job. Follow-ups as a day list, completed with an outcome. Team notes are marked as such.
Rules: R-13, R-23
Test: the entry knows the record it was opened from. A completed follow-up leaves the list.
Proves: BA-13

## 10.4 Support cases
Route: `/support`, `/support/[id]`
Who: CS, Ops, Manager, Finance
Goal: Complaints, incidents, disputes, deletions and callbacks, each with an owner and an end.
Ops: `/support-cases/**`
Build: queue with callbacks first. A case page with the original job beside it. Assess a recurrence, resolve, close with the outcome told to the customer. A callback shows its 14-day window as information.
Rules: R-02, R-19, OP-01, OP-02
Test: marking a recurrence creates no job, no discount and no dispatch. Closing needs a resolution first.
Proves: BA-13

## 10.5 Warranty and claims
Route: `/support/warranties`, `/support/claims`, `/support/claims/[id]`
Who: CS, Technical. Manager decides
Goal: What the provider really promised, and what was decided on it.
Ops: `/warranties/**`, `/claims/**`
Build: record the provider's terms word for word with proof. A claim shows those terms next to the issue. Review, then decide with eligibility and resolution.
Rules: R-19, G-08, OP-10
Test: a job without recorded terms says "No provider warranty recorded". The callback window is never shown as cover.
Proves: BA-13

## 10.6 Ratings
Route: `/support/ratings`
Who: CS
Goal: Read what customers said, with the number of answers always beside the score.
Ops: `/surveys/**`
Build: list with score, comment and job. Low scores offer "Open a case".
Rules: R-24
Test: unanswered invitations are counted apart from scores.
Proves: BA-13
