# 11 People

## 11.1 Personnel
Route: `/people`, `/people/[id]`
Who: HR. SA suspends
Goal: One record per employee or contractor, linked to a login.
Ops: `/staff/**`
Build: list by department and employment type. Page with post, manager, period, training and shifts. Suspend says what follows: signed out, tasks back in the queue.
Rules: R-04, R-23, R-25
Test: suspend needs a reason. No salary field exists.
Proves: BA-22

## 11.2 Roster
Route: `/people/roster`
Who: HR, Manager
Goal: Who works when, one week at a glance.
Ops: `/shifts/**`, `GET /leave-requests`, `GET /attendance`
Build: people as rows, days as columns, night shifts drawn across midnight. Approved leave is hatched and cannot be planned over. Cancelling lists the work that goes back.
Rules: R-02, G-06, OP-06
Test: a shift over approved leave is refused. A night shift across the clock change keeps its length.
Proves: BA-16, BA-22

## 11.3 Attendance review
Route: `/people/attendance`
Who: Manager, HR
Goal: Approve or return the day's records of my own team.
Ops: `GET /attendance`, `GET /attendance/{id}`, `POST /attendance/{id}/review`
Build: planned beside actual, difference shown in minutes and not judged. Approve several clean ones together. Return needs a reason.
Rules: OP-06
Test: approving several sends one command each and reports any that failed by name.
Proves: BA-22

## 11.4 Leave
Route: `/people/leave`
Who: Manager
Goal: Decide with the consequences in view.
Ops: `GET /leave-requests`, `GET /leave-requests/{id}`, `POST /leave-requests/{id}/decide`, `GET /shifts`
Build: request beside the shifts it touches. Approve or reject with a reason.
Rules: R-02, R-04
Test: approving with planned work shows what must be reassigned.
Proves: BA-22

## 11.5 Training and evaluation
Route: `/people/training`, `/people/evaluations`
Who: HR, Manager
Goal: Skills that are proven and still valid.
Ops: `GET /trainings`, `POST /trainings`, `GET /trainings/{id}`, `POST /trainings/{id}/verify`, `/evaluations/**`
Build: training by person and by skill, expiry first. Verify against proof. An evaluation shows the measured task count apart from the manager's words.
Rules: R-21, R-24, OP-17
Test: an expired certificate stays in the history. Verification without proof is refused.
Proves: BA-22

## 11.6 My time
Route: `/me`
Who: every employee
Goal: Check in, see my week, ask for leave, finish my training.
Ops: `GET /me/roster`, `GET /me/attendance`, `GET /me/training`, `POST /shifts/{id}/check-in`, `POST /attendance/{id}/check-out`, `POST /attendance/{id}/correct`, `GET /leave-requests`, `POST /leave-requests`, `POST /leave-requests/{id}/withdraw`, `POST /trainings/{id}/complete`
Build: today's shift with one button. Week list. Returned attendance opens for correction. Leave request and its state. Training to complete with proof.
Look: checking in draws the car line once in teal and writes the time beside it.
Rules: OP-06
Test: works on a phone-sized screen. The time shown is the server's, not the device's.
Proves: BA-22
