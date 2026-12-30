# Brief for the backend agent

From the staff portal (Next.js, Arabic and English). State on 30 Dec 2026: the whole portal is built and tested on mocks. Tasks 1 to 13.3 are done. Only task 13.4, the swap to the real API, waits for you.

This file is the one place to start. It groups what the portal needs from the backend into **what to deliver**, **what to add to the contract**, **what to fix or confirm**, **what the server must enforce**, and **what to test**. Details stay in the files named in each line; do not copy them back here.

| Detail | File |
|---|---|
| 84 numbered questions, each with an empty **Answer** | `docs/handoff/backend-questions.md` (Q1 to Q84) |
| 9 operations the portal calls and the contract lacks | `docs/contract/proposed.md` (P-01 to P-09) · typed in `src/shared/api/proposed.ts` |
| Open gaps G-01 to G-16 and business decisions OP-01 to OP-17 | `docs/contract/gaps.md` |
| Business rules R-01 to R-25 | `docs/rules.md` |
| Acceptance cases BA-01 to BA-22 | `docs/plan/acceptance.md` |
| Sample company the mocks answer with | `src/mocks/demo/` |

How to answer: write the answer under **Answer** in `backend-questions.md`, and change `contracts/openapi.json`. The portal then runs `pnpm api:types`, fixes what no longer compiles and deletes the matching entry in `proposed.md`, `gaps.md` and `proposed.ts`.

---

## 1. Deliver first (blocks task 13.4)

1. **The official `contracts/openapi.json`** (G-01). The one in the repo was generated from the PDF dictionary and is a draft.
2. **A staging address** and **test accounts**: one per level (Super Admin, department head, employee, Executive) and one per role the portal names: `SA`, `Ops`, `CS`, `Cashier`, `Finance`, `FinanceManager`, `QC`, `QCManager`, `Technical`, `Workshop`, `Proc`, `ProcManager`, `HR`, `Manager`, `Executive`, `Fleet`, `Engineer`, `Tech`. Add the sample company's shape if you can: 16 accounts, 40 people, a day of jobs.
3. **CSRF names** (G-02): cookie and header. The portal assumes `csrf` and `X-CSRF-Token`, in `src/shared/api/client.ts` only.
4. **Spelling of `permissions` in `GET /auth/me`** (G-03, Q17, Q25). Until it is answered the portal gates by role.
5. **CORS and cookies** for the portal origin: credentials allowed, session cookie `Secure; HttpOnly; SameSite` set so the portal never reads the token. `GET /health` answers 204 and is never cached.

## 2. Add to the contract: operations the portal already calls (P-01 to P-09)

These exist today only in the mocks. Build them as written in `docs/contract/proposed.md`, or tell us the shape you chose and the portal adapts in one `api.ts` per feature.

| Id | Operation | Why it matters |
|---|---|---|
| P-01 | `GET /auth/me` returns `profile {name, title, department, photo}` and `permissions` with `page:<id>` and `page:<id>:off` | menu, locks, first screen. Without it the menu falls back to roles |
| P-02 | `GET /access/people` | Team access page. SA sees all, a head sees the own department |
| P-03 | `POST /access/people/{id}/pages` `{page, on, reason?}` | turns a page on or off. Writes `access.page_on` or `access.page_off` to audit. Adds or removes the **smallest** role that serves the page |
| P-04 | `GET/POST /access/requests`, `POST /access/requests/{id}/decide` | ask for a locked page and answer it |
| P-05 | `GET /home` | already cut to the reader, sorted, with percent changes worked out by the server (R-01). No cost or margin for anybody but Finance, Executive and SA |
| P-06 | `GET /me/notices`, `POST /me/notices/read` | the bell (G-13). Polled once a minute. No phone number and no place inside a notice (R-23) |
| P-07 | `Accept-Language: ar \| en` honoured on every call | titles, departments, notices and the labels in P-05 and P-09 come in the reader's language. Codes and states stay codes |
| P-08 | `GET /templates` readable by `Technical`, `Workshop`, `QC` for **published** ones, with a `kind` filter | people who fill a form must choose it (G-07, Q82) |
| P-09 | `GET /directory?ids=a,b,c` (50 ids, any kind) | no page shows a raw id. Answers G-06 and G-07 and removes the 403 on `/staff` for managers |

Server rules that go with these (the menu only saves a wrong turn, the server must check every call):

- Restricted pages are turned on only by SA: approvals, team access, refunds and corrections, partner payments, policies, team queue, leave, departments and roles, audit, reference lists, forms, services.
- A head cannot give a page the head does not have. Nobody changes their own pages. Home, My work and My time can never be turned off.
- A page is not a right to decide. Two different people still vote on refunds, reopening and conditional release (R-05), SA included.
- `SA` is allowed on every operation of the portal.

## 3. Add to the contract: reads and fields the portal had to work around

These are the questions that, once answered, delete workarounds in the portal. They are ordered by how much code each one removes. The number is the question in `backend-questions.md`.

### 3.1 Cross-cutting, answer these first

- **Problem shape** (Q1, Q2, Q3, Q4). Entry format of `errors[]` (`"field:code"` assumed), the list of `code` values per operation with HTTP status, one shape for several unmet conditions **each with its owning department** (R-02), and `current_version` present on every 412 (R-03).
- **Own identity** (Q18, Q72, Q34). Add `staff_id` and `department` to `GET /auth/me`. The portal cannot file leave or find "my" tasks without it.
- **Server clock** (Q72). A `server_time` field or a reliable `Date` header, so attendance never trusts the browser.
- **Files** (Q5, Q6, Q7, Q10). Checksum format (SHA-256 lowercase hex assumed), `reason` code on a rejected file, an operation for `accept` and `maxBytes` per `purpose`, the polling budget for `GET /files/{id}/status`, media type of each photo answer.
- **Forms** (Q8, Q9, Q22). Shape of `question.options` (`{code, label_en, label_ar}` assumed), the full list of condition operators (`eq`, `ne`, `in` supported), update and delete for questions of a draft, the shape of workflow rules.
- **Auth** (Q13, Q14, Q15, Q16). Code and status for missing second factor (`mfa_required`, 401 assumed), wrong second factor and must-enrol; how `enrollment` reaches the person; password rules as readable policy; status and code of a used or expired link; `current: boolean` on a session.
- **Search and size** (Q11, G-10). Either a `q` filter on `/staff`, `/customers`, `/vehicles` or the largest size these lists reach. Date, service, team and reference filters on `GET /jobs` and `GET /requests`.
- **Reference lists** (Q11, Q21). Exact family codes (`make`, `model`, `color` assumed), a `family` filter on `GET /lookups`, a usage count for merge and archive previews.

### 3.2 Reads that unblock roles (the pattern of G-04, G-05, G-08, G-09)

Several roles must decide something they cannot read. Give each a narrow read, never the full record (R-11):

- **Operations** needs the field report id and recommendation to decide a tow (G-04, Q39); a staff read of what was published to a job (G-05, Q44); a read of exceptions (Q52, Q53); custody holder per custody (Q51).
- **Approvers** need a list of what waits for their seat and the votes on a record (G-08, Q20): QCManager (QC reports, Q47), FinanceManager (expenses, settlements, Q73, Q75, Q76), Manager (claims Q65, leave Q70, attendance Q69, training Q71), ProcManager (gates Q59).
- **Finance** needs un-invoiced approved charges per job (Q48), open charges per job and `unallocated` on a payment (Q49), a `GET /work-orders` or job work summary (Q42), matches and per-partner totals on settlements (Q76).
- **Operations Manager and SA** need a way to reach a work order for restricted workshop feedback (Q45) and a read of the readiness keys of a job (Q37).
- **Customer Service** needs the plate and car names on a request (Q29), plate lookup (Q62), service intake form id (Q33), a customer's last contacts (Q61).
- **Executive** has only reports and exports (G-09); drill-down stays off until you say otherwise.

### 3.3 Fields missing from existing records

- `reason` on a returned task, `result_id` meaning per task kind (Q18, Q84).
- Custody stage on the job, district and hazard on the job (Q34, Q37).
- `kind` and display name on a `live` location reading (Q38, R-14).
- `name` and the shape of `capabilities` on `GET /partners/availability` (Q12). Two workshops cannot be told apart today.
- Assignment history on a work order (Q40), and the QC form id on a work order (Q46).
- Quotation `version` and customer-facing `total` on each revision (Q43), line-level difference between revisions in a finance-safe form.
- Window start and end on a callback case (Q64).
- `target_type` and `target` filters on `GET /transitions`, `/approvals`, `/attachments` (Q19, Q20, Q53).
- Aggregates the portal currently counts in the browser: `/surveys/summary` for ratings (Q66). R-01 says the UI never calculates.
- `GET /jobs/{id}/closing` with checks and owners (Q50); `blockers` list on `GET /services/{id}` (Q24); `blockers` with owner on `release-check` (G-15, Q53).
- Metric codes with names in both languages, numerator and denominator for rates, and a `provisional` flag per metric (Q77, R-24).
- Redaction marker or `redacted: [paths]` in audit rows, and a principal read for customers (Q79).

### 3.4 Missing write operations

- Update, deactivate on a **partner** (Q57). None exists, so a partner cannot be edited.
- Move a **booking** if drag on the workshop board is to move bars (Q55).
- **Reversal** of an allocation (Q49) and the **reversal exception** request for a paid settlement (Q76).
- Create the **two-seat exception** for a missing signature (Q53).
- Start a **registration challenge** for an agent (G-11, Q61, decision D5), unless it is produced elsewhere.
- `PATCH /districts/{id}` or confirmation of replace-by-code (Q27).
- Technical and Operations **consent** to a conditional release (Q47).
- A duplicate check Finance can call before saving an expense (Q75).
- `GET /exports` listing my own exports (Q78).

## 4. Fix or confirm (answers that change code)

Confirm each in the Answer line. If you answer differently, the portal changes one file.

- Role strings and whether SA opens every screen (Q17, Q80).
- `refresh` needs no body, extends the same cookie, and the idle timeout (Q14).
- `POST /requests/{id}/confirm` returns the job id (Q32).
- Whether `classify` moves request state (Q30); whether `decide` with `accept` creates the corrective job or links one (Q65); whether the tow decision creates the transport offer draft (Q39).
- Whether `revise` on a purchase order clears the authorisation (Q59).
- Whether `deposit` may be zero (Q31); how Operations learns the pricing policy id (Q31).
- Whether `disable` or suspension also revokes login roles (Q26, Q67).
- A delegate never fills a sensitive seat (Q26).
- Whether `fail` on a delivery notifies the owner (Q54). The portal does not.
- Attendance is already limited to the Manager's team (Q69).
- Workshop may or may not read back its own form answers (Q82).
- That a vote is bound to `revision` so a new revision starts empty (Q20, R-05).

## 5. What the server must enforce (the portal only mirrors it)

The portal never calculates, never retries a command and never resubmits after a 412. So all of this must hold on the server, and each needs a test:

- **R-01** price, fee, margin, balance, entitlement and release are the server's.
- **R-02** every 422 names the unmet condition and the owning department.
- **R-03** 412 on a stale `If-Match`; the record `GET` returns the new `version`.
- **R-05** two different people for refund, financial adjustment, reopening, missing signature, reversal of a paid settlement. A new revision clears earlier votes.
- **R-07** unverified required deposit holds the request and alerts Operations. Nothing dispatches or cancels by itself.
- **R-08** dispatch only inside the request's own district.
- **R-09** a tow agreement is not a repair agreement. Two approvals.
- **R-10** quote accepted by the customer only, for one exact version. A change makes a revision.
- **R-11** cost, margin and company fee only for Finance, Executive, SA. Narrower reads for the others, never the full record with hidden columns.
- **R-12** workshop feedback only for Operations Manager, designated Ops and SA. It never reaches search, exports, QC notes, notifications or customer text.
- **R-13** nothing reaches the customer before Operations publishes a milestone.
- **R-15, R-16, R-17** sealed handover signed separately by customer and field employee then verified; QC reviewer is not the repairer, safety-critical blocks release; a car leaves only when every linked job is settled, rechecked at verification.
- **R-18** cash and InstaPay only; money counts after Finance verifies; duplicate reference is flagged server-side.
- **R-20** a job purchase needs the accepted quote, the verified deposit and an authorised order.
- **R-21** published versions never change.
- **R-23** phone numbers and coordinates only from the operation meant for them. Never in a URL or a log.
- **Idempotency**: every command carries `Idempotency-Key`; a repeat returns the first receipt.
- **Audit**: every state move and page change is written.

## 6. Values the business has not set (do not invent them)

The portal shows "Not configured" and never prefills. Return them only when the owner decides, as policies the portal can read: fee amounts, percentages, minimums, rounding and cancellation charges (OP-04); working times, workload limits, deposit timeout and SLA (OP-06); form fields, photo minimums and size limits (OP-09); GPS source and freshness (OP-15); how representatives sign (OP-12, G-12). Full list: `docs/contract/gaps.md`.

## 7. Tests the backend should carry

- Contract tests for every operation in sections 2 and 3, including the failure codes the portal translates (`src/messages/*/codes.json` lists those it knows).
- A permission matrix: each role against each operation, allow and deny, including the narrow reads of 3.2 returning no cost or margin to the wrong role.
- Two-person rules (R-05): same person twice is refused, a new revision clears votes.
- Concurrency: 412 on stale version, idempotent replay, a double submit of a payment.
- Gate journeys (BA-14, `docs/plan/acceptance.md`): emergency call to confirmed job to dispatch to diagnosis to quote to quality to invoice to payment to close; and custody to handover to verification to delivery to release.
- Language: the same call with `Accept-Language: ar` and `en`.
- Offline conflict from the field app arrives as a 409 or 412 and changes nothing by itself.
- Load: `GET /home` and `GET /me/notices` are polled by every open portal; the cost per call matters.

## 8. Order of work that unblocks the portal soonest

1. Section 1 (contract file, staging, accounts, CSRF, permissions spelling).
2. Section 3.1 cross-cutting answers: they touch every screen.
3. P-01, P-05, P-06, P-09 (first screen, bell, names).
4. P-02 to P-04 (Team access).
5. Section 3.2 narrow reads, in the order Operations, approvers, Finance.
6. Sections 3.3 and 3.4, then section 4 confirmations.

When 1 and 2 are in, the portal runs `pnpm api:types`, fixes what no longer compiles, runs both journeys against staging and records the date, build and result (task 13.4).
