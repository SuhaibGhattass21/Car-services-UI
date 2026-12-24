# 5 Dispatch and live map

## 5.1 Jobs
Route: `/jobs`, `/jobs/[id]`
Who: Ops, CS, Finance, Technical, QC
Goal: The job page is the spine of the product: where the car is, what blocks it, who acts next.
Ops: `GET /jobs`, `GET /jobs/{id}`, `/job-holds/**`, `POST /jobs/{id}/hold`, `GET /work-orders`
Build: queue, then a page with the job track, open holds, and tabs added by later phases: Overview, Work, Quotes, Parts, Custody, Money. `app/(portal)/jobs/[id]/tabs.ts` lists them with roles. Holds show reason, next step, owner; only the owning department can clear one, with evidence.
Look: `JobTrack` with the real stage from `domain/stage.ts`. Its light runs only while a work order is in progress or a leg is moving.
Rules: R-01, R-02, G-10
Test: each role sees its own tabs. A held job's track stands still. Clearing another department's hold is not offered.
Proves: BA-04, BA-13

## 5.2 Teams
Route: `/dispatch/teams`
Who: Ops
Goal: Crews, skills and districts as they really are today.
Ops: `/teams/**`, `/team-members/**`, `GET /districts`
Build: teams grouped by district with status and crew. Add a member for a period, change status with a reason, move a district from a date.
Rules: R-02, R-08, G-06
Test: a scheduling conflict names the other assignment. A busy team cannot be set to available while work is open.
Proves: BA-16

## 5.3 Fleet
Route: `/dispatch/fleet`, `/dispatch/fleet/[id]`
Who: Fleet
Goal: Every service vehicle with its next due date and history.
Ops: `/fleet-units/**`, `/fleet-events/**`
Build: units with plate, status, odometer and what is due next. An event form for fuel, maintenance, breakdown, registration and insurance.
Rules: R-22, G-06
Test: an odometer lower than the last one asks for confirmation. Due dates sort first.
Proves: BA-16

## 5.4 Dispatch board
Route: `/dispatch`
Who: Ops. Fleet reads
Goal: Send the right local team in under a minute.
Ops: `GET /districts/{id}/eligible`, `POST /jobs/{id}/dispatch`, `/dispatches/**`, `/delays/**`, `GET /jobs`, `GET /fleet-units`
Build: left, confirmed jobs waiting, grouped by district, hazard first. Right, the eligible teams for the selected job with skills and status. Choose team, crew, unit and ETA, confirm readiness, send. Current attempts below with accepted, arrived, failed. Record a delay with its source.
Look: choosing a team draws a dashed line from the team's card to the job's card. It turns solid teal when the team accepts.
Rules: R-02, R-04, R-06, R-08
Test: no local team shows "Waiting for a team in …" with the ETA action, and no other district anywhere. A team taken in the meantime gives a clear conflict. A failed attempt stays in the history.
Proves: BA-16

## 5.5 Live map
Route: `/map`
Who: Ops, Fleet
Goal: What is moving now, and how much to trust each dot.
Ops: `GET /fleet/map`, `GET /jobs/{id}/location`, `/tracking/**`, `POST /track-sources/{id}/authorize`
Build: map and list side by side, in sync. Units and customer cars have different marks. Every item shows status and capture time. Trace a vehicle over a chosen period. Start and end a tracking session, and authorise its source.
Look: a mark is a white disc with a navy car icon and carries the `LiveDot`. A new position glides along the straight line in 700ms; a stale one stops and turns hollow.
Rules: R-14, R-23, OP-15
Test: an older reading never moves a mark back. Stale and unavailable are told apart without colour. The list alone is enough to do the job. Polling stops when the tab is hidden.
Proves: BA-18

## 5.6 Tow decision
Route: `/jobs/[id]/tow`
Who: Ops, Finance
Goal: A field recommendation becomes a tow only after the customer agrees to its price.
Ops: `POST /field-reports/{id}/tow-decision`, `POST /requests/{id}/offers`, `GET /fee-offers`
Build: approve or reject the recommendation with a reason, then the transport offer with the pieces from 4.4. The page shows two separate lines: "Tow approved by customer" and "Repair approved by customer".
Rules: R-04, R-09, R-10, G-04
Test: approving the tow leaves the repair line untouched. A missing report id shows the gap message.
Proves: BA-19
