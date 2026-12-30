# Task for the backend agent: serve the AutoServe staff portal

The staff portal (Next.js, Arabic and English) is finished and tested on mocks. It speaks to no real server yet. Your job is to make the backend match what the portal calls, then hand back a contract file and a staging address.

Read first: `docs/handoff/backend-brief.md` (the full list), then `docs/handoff/backend-questions.md` (Q1 to Q84), `docs/contract/proposed.md` (P-01 to P-09), `docs/contract/gaps.md`, `docs/rules.md`.

## Ground rules

- Do not change the portal. Change the backend and `contracts/openapi.json`.
- The server decides everything: prices, fees, balances, entitlements, release (R-01). The portal never calculates and never retries a command.
- Every command accepts `Idempotency-Key`; a repeat returns the first receipt. Writes on existing records use `If-Match` and answer 412 with `current_version` when stale.
- Every 422 names the unmet condition and its owning department.
- Never return cost, margin or company fee to anybody but Finance, Executive and SA. Give other roles their own narrower read.
- Never invent a business value (fees, SLA, limits, tax). Return "not configured" until the owner decides (OP-01 to OP-17).
- Check permissions on the server for every call. The portal menu is only a convenience.

## Do, in this order

### Step 1: unblock the swap
1. Produce the official OpenAPI file and replace `contracts/openapi.json` (closes G-01).
2. Publish a staging address with CORS for the portal origin, credentials allowed, an HttpOnly Secure session cookie, and `GET /health` answering 204.
3. Create test accounts: one per level (Super Admin, department head, employee, Executive) and one per role: SA, Ops, CS, Cashier, Finance, FinanceManager, QC, QCManager, Technical, Workshop, Proc, ProcManager, HR, Manager, Executive, Fleet, Engineer, Tech.
4. State the CSRF cookie and header names (portal assumes `csrf` and `X-CSRF-Token`) and how `permissions` strings are spelled in `GET /auth/me` (G-02, G-03).

### Step 2: cross-cutting answers (touch every screen)
- `Problem.errors[]` format (portal assumes `"field"` or `"field:code"`), the list of `code` values per operation with HTTP status, one shape for several unmet conditions with owning department, `current_version` on every 412 (Q1 to Q4).
- `GET /auth/me`: add `staff_id`, `department`, `profile {name, title, department, photo}`, and `permissions` with `page:<id>` and `page:<id>:off` (P-01, Q18, Q72).
- A server clock: `server_time` or a reliable `Date` header (Q72).
- Honour `Accept-Language: ar | en` on every call (P-07).
- Files: checksum format (SHA-256 lowercase hex assumed), `reason` on a rejected file, allowed types and size per purpose, polling budget, media type per photo answer (Q5 to Q7, Q10).
- Forms: shape of `question.options` (`{code,label_en,label_ar}` assumed), condition operators (`eq`,`ne`,`in` supported), update and delete of draft questions, workflow rules shape (Q8, Q9, Q22).
- Auth: codes for missing or wrong second factor and must-enrol (`mfa_required` 401 assumed), how `enrollment` reaches the person, password rules as a readable policy, status and code of used or expired links, `current: boolean` on a session, refresh behaviour and idle timeout (Q13 to Q16).
- Lists: `q` search on `/staff`, `/customers`, `/vehicles` or the maximum size; date, service, team and reference filters on `/jobs` and `/requests`; the reference family codes and a `family` filter on `/lookups` (Q11, Q21, G-10).

### Step 3: build the nine proposed operations (as in `proposed.md`)
- P-02 `GET /access/people`
- P-03 `POST /access/people/{id}/pages` `{page, on, reason?}` (writes `access.page_on` or `access.page_off` to audit; adds or removes the smallest role that serves the page)
- P-04 `GET/POST /access/requests`, `POST /access/requests/{id}/decide`
- P-05 `GET /home` (cut to the reader, sorted, percent changes worked out by the server)
- P-06 `GET /me/notices`, `POST /me/notices/read` (no phone number or place inside)
- P-08 `GET /templates` readable by Technical, Workshop, QC for published forms, with a `kind` filter
- P-09 `GET /directory?ids=` (up to 50 ids, names without phone, address or cost; unknown ids left out)

Enforce: restricted pages (approvals, team access, refunds and corrections, partner payments, policies, team queue, leave, departments and roles, audit, reference lists, forms, services) only SA turns on; a head cannot give a page the head lacks; nobody changes their own pages; Home, My work and My time never turn off; SA may call every operation; a page never replaces the two-person vote (R-05).

### Step 4: narrow reads and missing fields
- Operations: field report id and recommendation, what was published to a job, exceptions, custody holder, job district, hazard and readiness keys, custody stage (Q34, Q37, Q39, Q44, Q51 to Q53).
- Approvers: a "waiting for my seat" list, votes per record with `target_type` and `target` filters, bound to `revision` (Q20); reads for QCManager, FinanceManager, Manager, ProcManager (Q47, Q59, Q65, Q69 to Q71, Q73, Q75, Q76).
- Finance: un-invoiced approved charges per job, open charges per job, `unallocated` on a payment, job work summary, settlement matches and per-partner totals (Q42, Q48, Q49, Q76).
- Customer Service: plate and car names on a request, plate lookup, service intake form id, last contacts of a customer (Q29, Q33, Q61, Q62).
- Fields: `reason` on a returned task, `kind` and name on a live location (R-14), `name` and `capabilities` shape on partner availability, assignment history on a work order, QC form id on a work order, quotation `version` and customer total on revisions, callback window on a case, `blockers` with owner on services, release-check and job closing (`GET /jobs/{id}/closing`), `/surveys/summary`, metric codes with Arabic and English names plus numerator, denominator and `provisional` flag, redaction marker in audit rows (Q12, Q18, Q38, Q40, Q43, Q46, Q50, Q64, Q66, Q77, Q79).

### Step 5: missing writes
Partner update and deactivate (Q57), move a booking (Q55), reversal of an allocation (Q49), reversal exception for a paid settlement (Q76), two-seat exception for a missing signature (Q53), start a registration challenge for an agent (Q61, G-11), `PATCH /districts/{id}` or confirm replace-by-code (Q27), Technical and Operations consent to a conditional release (Q47), duplicate check before saving an expense (Q75), `GET /exports` of my own exports (Q78).

### Step 6: confirm in writing (Answer lines in `backend-questions.md`)
Role strings and whether SA opens every screen; `/requests/{id}/confirm` returns the job id; whether `classify` moves request state; whether `decide` accept creates the corrective job; whether the tow decision creates the transport offer; whether `revise` on a purchase order clears authorisation; whether `deposit` may be zero; whether suspending revokes login roles; that a delegate never fills a sensitive seat; whether a failed delivery notifies the owner; that attendance is limited to the Manager's team; whether Workshop may read back its answers.

## Server rules that must hold (write a test for each)
R-02 named blockers · R-03 412 on stale `If-Match` · R-05 two different people, new revision clears votes · R-07 unverified deposit holds, nothing dispatches by itself · R-08 own district only · R-09 tow and repair are separate approvals · R-10 only the customer accepts a quote, for one version · R-11 cost and margin only for Finance, Executive, SA · R-12 workshop feedback only for Operations Manager, designated Ops, SA, never in search, export, QC notes, notifications or customer text · R-13 nothing reaches the customer before Operations publishes · R-15 to R-17 sealed handover, QC reviewer is not the repairer, car leaves only when linked jobs are settled (rechecked at verification) · R-18 cash and InstaPay, duplicate reference flagged on the server · R-20 job purchase needs accepted quote, verified deposit and authorised order · R-21 published versions never change · R-23 no phone or coordinates in a URL or log.

## Tests to deliver
Contract tests for every operation above; a role-by-operation allow and deny matrix; two-person rule tests; stale version and idempotent replay and double payment tests; the two gate journeys of BA-14 (emergency call to close, and custody to release); the same call in `ar` and `en`; an offline conflict from the field app that changes nothing by itself.

## Hand back
1. The new `contracts/openapi.json`.
2. Staging address and test accounts.
3. `backend-questions.md` with every Answer filled in, or "not needed" with a reason.
4. A short list of anything you shaped differently from `proposed.md`.

The portal side then runs `pnpm api:types`, fixes what no longer compiles, runs both journeys on staging and records date, build and result (task 13.4).
