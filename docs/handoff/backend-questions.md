# Questions for the backend agent

Raised by the portal while building the interface kit. Each one blocks nothing today (the portal works from the stated assumption), but the answer changes code. Please answer in this file under **Answer**.

## Q1 Format of `Problem.errors[]` (found in task 1.3)

- **Contract today:** `Problem: code message correlation? errors[]? current_version?`. `errors` is `string[]`, with no format given.
- **Portal assumption:** each entry is `"field"` or `"field:code"`, where `field` is the request body property path (for example `plate` or `lines.0.qty`) and `code` is a stable machine code.
- **Why it matters:** `applyProblem(form, problem)` uses it to mark the bad fields, show a translated message on each, and focus the first one. A different format means wrong or missing field errors on every form.
- **Please confirm or give:** the exact entry format, how nested and list fields are written, and the list of field-level codes (for example `required`, `too_long`, `invalid_phone`, `too_many_decimals`).

**Answer:**

## Q2 Catalogue of `Problem.code` values (found in task 1.4)

- **Contract today:** "Translate `code`, never print `message`", but no list of codes exists.
- **Portal assumption:** none. `problemText` looks up `problems.code.<code>` first and falls back to a message by HTTP status (400, 401, 403, 404, 409, 412, 422, 429, 500, 503, network). No code has its own words yet.
- **Why it matters:** a 422 only says "a rule is not met". Rule R-02 requires naming the exact unmet condition and the department that owns it, which needs a code per condition.
- **Please give:** every `code` each operation can return, with its HTTP status. For every 422 also give, per unmet condition, the code and the owning department.

**Answer:**

## Q3 Shape of a 422 with several unmet conditions (needed by task 1.5)

- **Contract today:** a 422 means "a business gate is not met"; `Problem` has no field for a list of conditions or an owning department.
- **Portal assumption:** none yet. The decision dialog must list every blocker with its owning department.
- **Please give:** how multiple blockers and their owning department are returned (a new field on `Problem`, or one code per condition in `errors[]`).

**Answer:**

## Q4 What a 412 returns for the "what changed" view (needed by task 1.5)

- **Contract today:** `Problem.current_version?` only.
- **Portal assumption:** after a 412 the portal refetches the record and shows old versus new values next to the kept draft. It needs no extra data from the 412 itself.
- **Please confirm:** that the record `GET` always returns the new `version` and that `current_version` is present on every 412.

**Answer:**

## Q5 Checksum format for `/files/start` and `/files/{id}/complete` (task 1.8)

- **Contract today:** `checksum:t`, no algorithm or encoding named.
- **Portal assumption:** SHA-256 of the file bytes, lowercase hex, no prefix (64 characters), computed in the browser.
- **Please confirm or give** the algorithm and encoding (hex or base64, any `sha256:` prefix).

**Answer:**

## Q6 Why a file was rejected (task 1.8)

- **Contract today:** `GET /files/{id}/status` returns only `id` and `state` (`rejected` among others). No reason.
- **Portal behaviour:** it can only say "turned down by the safety check, choose a different file". The card asks that a rejected file says why.
- **Please add** a `reason` code to the status answer (for example `malware`, `type_not_allowed`, `too_large`, `checksum_mismatch`, `unreadable`), and list the codes so they can be translated.

**Answer:**

## Q7 Upload limits and the status polling budget (task 1.8)

- **Contract today:** OP-09 says size limits and photo minimums come from templates and policies; no operation or field was found that returns them for the picker (`accept`, `maxBytes`).
- **Portal behaviour:** the picker takes `accept` and `maxBytes` from the caller and refuses nothing when they are absent (R-22: no invented limits). The server still decides.
- **Please say** which operation returns the allowed types and size for a given `purpose`, and how often the portal may poll `GET /files/{id}/status` (it uses every 1.5 seconds until `clean` or `rejected`) and for how long.

**Answer:**

## Q8 Shape of `question.options` and of numeric answers (task 1.9)

- **Contract today:** `options:j?` with no shape; `answer.value` is `{value}` for text, number, boolean, date.
- **Portal assumption:** `options` is a list of `{ code, label_en, label_ar }` (a plain string is also read as code and label). A `number` answer is a JSON number. A `boolean` is `true` or `false`. A `date` is `YYYY-MM-DD`.
- **Please confirm or give** the exact shapes, and whether `number` may carry a decimal string for precision.

**Answer:**

## Q9 Condition operators and the `note` on an answer (task 1.9)

- **Contract today:** gap G-14 lists no operators; `answers[]` allows `note:t?`.
- **Portal behaviour:** supports `eq`, `ne`, `in`; any other operator shows the question. A condition on a question with no answer yet hides the question until it is answered. The form does not offer a `note` yet.
- **Please give** the full list of operators the templates use, and say whether a `note` is expected for `unknown` and `na` answers.

**Answer:**

## Q10 Media type of a photo answer (task 1.9)

- **Contract today:** a photo answer is `{asset_ids}` only.
- **Portal behaviour:** reading answers back needs each asset's media type to choose between an image, a video or a document. Nothing in the answer says which.
- **Please add** the media type to what `GET /answers` returns, or tell us which call returns it for a list of asset ids.

**Answer:**

## Q11 Reference family names, and searching a long list (task 1.10)

- **Contract today:** `GET /reference/{family}` takes any family string; the list operations take only `cursor limit updated_after` plus a few filters. No text search anywhere.
- **Portal assumption:** the families are `make`, `model` and `color` (vehicles) and the vehicle pickers load up to 500 rows once and filter them in the browser. If a list has more than 500 rows the rest is not reachable from the picker.
- **Please give:** the exact family codes the public reference list serves, and either a `q` search parameter for `/staff`, `/customers` and `/vehicles` or the largest size these lists will reach.

**Answer:**

## Q12 Partner names in `GET /partners/availability` (task 1.10)

- **Contract today:** the answer is `id kind capabilities availability`. No name, because it avoids financial terms.
- **Portal behaviour:** the partner picker can only show the kind, the availability text and the last four characters of the id, so two workshops cannot be told apart.
- **Please add** `name` (not a financial term) to the availability answer, and give the shape of `capabilities`.

**Answer:**

## Q13 How sign-in says "a second factor is needed", and where MFA enrolment starts (task 2.2)

- **Contract today:** `POST /auth/staff` takes `login password second_factor?` and "checks required MFA"; the failure for a missing second factor is not named. `POST /auth/mfa/enroll` takes `enrollment code`, and nothing says where `enrollment` comes from.
- **Portal assumption:** a problem with `code: "mfa_required"` (status 401) means "ask for the code and send the same login and password again with `second_factor`". Every other 401 reads as "login or password not correct", so a wrong login and a wrong password look the same.
- **Please give:** the exact code and status for a missing second factor, for a wrong second factor, and for an account that must enrol first, and how the `enrollment` value reaches the person (activation link, QR, secret).

**Answer:**

## Q14 Session cookie lifetime and refresh (task 2.1)

- **Contract today:** `GET /auth/me` returns `expires_at`; `POST /auth/refresh` rotates the session and returns `token?` and `expires_at`.
- **Portal behaviour:** it calls refresh 60 seconds before `expires_at` (at least 5 seconds from now), in one tab only (Web Locks), and ignores `token` because the web session is a cookie.
- **Please confirm** that refresh needs no body, extends the same cookie, and say whether an idle session is refreshed or expires (idle timeout).

**Answer:**

## Q15 Password rules and the shape of used or expired links (task 2.3)

- **Contract today:** `POST /auth/activate` and `/auth/reset` take a password; no rules (length, classes, history) are stated. A spent invitation or recovery token has no named failure.
- **Portal behaviour:** it checks only that the two password fields match and are not empty (R-22: no invented rules). A 4xx other than 400 on activate or reset (for example 409 or 410) is shown as "This link cannot be used". A 400 is treated as a refused password and the form stays open.
- **Please give:** the password rules as a policy the portal can read (or the problem codes that explain a refusal), and the exact status and code for a used, expired or unknown invitation and recovery token.
- **Also:** `activate` returns `enrollment:t`. Please say whether it is a bare secret or an `otpauth://` address, and what it is when MFA is not required (empty or absent).

**Answer:**

## Q16 Which session is "this one" (task 2.4)

- **Contract today:** `GET /auth/sessions` returns `id device created_at expires_at mfa_at` for the person's own sessions. Nothing marks the current one, and `GET /auth/me` does not return a session id.
- **Portal behaviour:** it lists each session with an "End session" button. "End all others" is **not offered**, because the portal cannot tell which one to keep; ending the current session signs the person out.
- **Please add** `current: boolean` to the session record (or the current session id to `/auth/me`), and say whether `revoked_at` sessions are filtered out of the list.

**Answer:**

## Q17 Role names the menu relies on (task 2.4)

- **Contract today:** `GET /auth/me` returns `roles:a` (strings); the portal reads them as the names in the contract dictionary (`SA`, `Ops`, `CS`, …) and ignores `permissions` until G-03 is answered.
- **Portal behaviour:** each menu item shows to the roles the task cards name. The server still refuses what a role may not do. Super Admin only sees items that name `SA`, because the cards do not say SA may open everything.
- **Please confirm** the role strings, and whether Super Admin should open every screen (then the menu adds it everywhere).

**Answer:**

## Q18 "My" tasks, and why a task was returned (task 2.5)

- **Contract today:** `GET /tasks` filters by `owner:@staff?` and `state`. The session carries `actor_id` (a principal), and a staff record has its own `id` and an `actor`. A returned task has no reason field.
- **Portal assumption:** "Mine" and "Returned to me" are `GET /tasks?owner=<actor_id>&state=claimed|returned`, so `owner` is read as the principal id. "Available" is `state=queued`, scoped by the server to what the person's roles may claim. The reason is read from `task.reason` if the server sends it, otherwise the portal says the reason was not sent.
- **Please give:** how a person's own staff id is known to the portal (add `staff_id` to `GET /auth/me`, or accept the principal id as `owner`), and add `reason` (or `return_reason`) to the task record when it is returned.
- **Also:** the exact `target_type` strings. The portal maps the record names in the contract (`request`, `job`, `work_order`, `quotation`, `qc_report`, `handover`, `invoice`, `payment`, …) to pages in `domain/targets.ts`; any other value opens the plain task page.

**Answer:**

## Q19 History of one task, and "what must finish first" for a parallel step (task 2.6)

- **Contract today:** `GET /transitions` filters by `actor` only, and `POST /tasks/{id}/parallel` takes a `successor` task id. Nothing says how the unmet predecessors are returned.
- **Portal behaviour:** the history drawer loads up to 500 transitions and keeps those whose `target` is the task, so a busy system loses older entries. For the parallel step it sends the chosen successor and shows the 422 blockers (`code:department` entries, see Q3).
- **Please add** `target_type` and `target` filters to `GET /transitions`, and give the 422 shape that lists the steps that must finish first, with the department that owns each.

**Answer:**

## Q20 Reading votes, and a list of what waits for my seat (task 2.7)

- **Contract today:** `GET /approvals` is open to Manager and SA only and filters by `department` and `voter`; Finance, Technical, Ops and QC can `POST /approvals` but cannot read votes. There is no "waiting for me" operation. `action` strings and the revision of a record are not listed.
- **Portal behaviour:** it loads up to 500 votes and groups them in the browser. A decision waits for my seat when its latest revision has exactly one vote (an approval) and it is not mine. A role that may vote but not read sees the vote buttons and a note instead of the seats. Voter is compared with the session's `actor_id` (see Q18). Votes by manager, acting, technical, finance, operations and qc all fill the "relevant manager" seat; `super` fills the Super Admin seat.
- **Please give:** `target_type` and `target` filters on `GET /approvals`, either read access to the votes on a record for the roles that vote or a `seats` summary on the record itself, a "waiting for my capacity" list, and the list of `action` strings per sensitive record kind. Please also confirm that a vote is bound to `revision` (record `version`) so a new revision starts empty.

**Answer:**

## Q21 Reference lists: families, usage and label edits (task 3.1)

- **Contract today:** `GET /lookups` filters by `parent` only, so there is no way to list the families or the options of one family. `PATCH /records/{id}/metadata` is documented for "directory labels and contact details", not reference labels. Merge and archive give no way to preview what uses an option.
- **Portal behaviour:** it loads up to 500 options and groups them by `family` in the browser; edits labels through `PATCH /records/{id}/metadata` with `target_type: "lookup"` and `changes: { label_en, label_ar }`; shows the two options by name before a merge. "What will point to it" is not shown because no operation counts usage; an archive that is blocked shows the 422 blockers (`code:department`, Q3).
- **Please add** a `family` filter to `GET /lookups`, a way to list the family names, a usage count for an option (for merge and archive previews), and confirm that label edits go through the metadata operation (or give the right one).

**Answer:**

## Q22 Editing a draft form, question options, and the shape of workflow rules (task 3.2)

- **Contract today:** a draft template and its questions can be created (`POST /templates`, `POST /questions`) and published, but there is no operation to change or remove a question or to reorder, and none to change `rules` after creation. `POST /questions` takes `options:a` (a list of codes) while the record says `options:j?`. `rules:j` says "steps with code, owning department, allowed predecessors, approval requirements" without a shape.
- **Portal behaviour:** a draft takes new questions at the end only; a mistake means a new revision. Choice options are a list of codes, shown as codes (no labels exist for them). Rules are read as `{ "steps": [{ "code", "department", "predecessors": [], "approvals" }] }`. A new revision copies the template and questions through the same create operations and re-points each condition at the copy.
- **Please add** update and delete for questions of a draft (or `PATCH` position), confirm that a new revision is made by creating a template with `revision + 1`, give the label source for choice options (`{ code, label_en, label_ar }` is what the portal reads), and give the exact rules shape.

**Answer:**

## Q23 Policy value shapes and who sees what (task 3.3)

- **Contract today:** `policy.values` for pricing is `fixed_minor minimum_minor rate eligible_components rounding_method`; no types, units or allowed rounding methods. The family name for pricing is not given.
- **Portal assumption:** family `pricing`; `*_minor` are integer piastres; `rate` is a number; `eligible_components` is a list of strings; `rounding_method` is free text. Nothing is prefilled (R-22). Other families take any JSON object.
- **Please give** the allowed `family` and `scope` values, the unit and range of `rate`, the allowed `rounding_method` and component codes, and the value shapes of every other family (SLA, deposit timeout, workload limits, cancellation charges, refund method, tax).

**Answer:**

## Q24 Service activation readiness and field shapes (task 3.4)

- **Contract today:** activation "requires published forms, workflow, QC and effective pricing"; `methods:j` and `category` family are unnamed; no operation returns the readiness list.
- **Portal behaviour:** the checklist is computed from the linked templates' `state` (published), the pricing policy's `state` (approved), and at least one eligibility; the server still decides and a 422 shows its blockers (Q3). `methods` is sent as a list of codes; the category list is the reference family `category`, bundles the family `bundle`. "Effective" pricing (`effective_at` in the past) is not checked in the browser.
- **Please give:** a readiness operation or a `blockers` list on `GET /services/{id}`, the allowed `methods` codes, and confirm the family names `category` and `bundle`.

**Answer:**

## Q25 What `grants` means in `POST /roles/{id}/permissions` (task 3.5)

- **Contract today:** `grants:ids` ("replace grant set atomically, revoke affected sessions") and grant rules are separate records created with `POST /grant-rules`. A module is not a field.
- **Portal assumption:** `grants` is the list of **grant-rule ids** that should be active for the role; rules are created first through `POST /grant-rules`, then selected. The module is the first path segment of `operation` (for example `POST /tasks/{id}/claim` is `tasks`). Operations are typed as `METHOD /path`.
- **Please confirm** that reading, and give the list of valid operation strings so the portal can offer them instead of free text (this is also G-03: how `permissions` are spelled in `/auth/me`).

**Answer:**

## Q26 Disabling a person, and what a delegation can do (task 3.6)

- **Contract today:** `POST /identities/{id}/disable` takes an identity id; staff records carry `actor` (a principal). A delegation has `starts`/`ends` and a `reason`, nothing about its power.
- **Portal assumption:** the identity id is the staff record's `actor`; when the person can only be named by a typed id (G-06) that id is sent as the identity id. A delegation is shown "Ordinary approvals only" (the card's wording); the server enforces that sensitive actions still need the real manager and Super Admin (R-05). A period is shown inactive outside `starts`..`ends` using the browser clock.
- **Please confirm** the id used by `disable`, and that a delegate never fills a sensitive seat.

**Answer:**

## Q27 Replacing a district boundary (task 3.7)

- **Contract today:** `POST /districts` takes `code name boundary active`; there is no update operation and nothing says what a repeated `code` does.
- **Portal assumption:** posting an existing `code` replaces its boundary (the card says "replace the boundaries"). `boundary` is a GeoJSON Polygon or MultiPolygon in WGS84 (longitude, latitude), closed rings, no holes check. The portal never edits a district's name or `active` after creation.
- **Please confirm** the replace-by-code behaviour (or add `PATCH /districts/{id}`), whether holes and overlaps are validated by the server, and how a district is deactivated.

**Answer:**

## Q28 Emergency call: field shapes and reference names (task 4.1)

- **Contract today:** `POST /call-center/emergencies` takes `vehicle:car` (`make:u model:u model_year:i plate:t`), `service_ids:ids`, `triage:risk`. The `risk` record lists `preference` and `notes` with the five yes/no/unknown/na questions plus `road_hazard`. G-07 says services are read through `GET /reference/{family}`; the family name is not given.
- **Portal assumption:** `make` and `model` are lookup ids from the families `make` and `model`; services come from the family `service`; `triage` carries the six answers as `yes|no|unknown|na`, plus `preference` (`onsite|tow|unknown|na`) and optional `notes`. All six answers and a preference are required by the form (the card says each is a four-way choice, "unknown" is valid). `lat`/`lon` are sent as numbers, only when both are present.
- **Please confirm** the family names, whether `preference` and the six answers may be omitted, what `verify-contact` returns, and whether a duplicate plate or phone is reported (and how) so the agent can be told.

**Answer:**

## Q29 Reading a request: plate, services, history (task 4.2)

- **Contract today:** `Record_request` holds `vehicle` as an id only; plates come from `GET /vehicles`, which is CS and Technical only. Request items hold `service` ids (services are SA only, G-07). No operation lists a request's history.
- **Portal behaviour:** the queue shows the plate when the role can read vehicles and otherwise the first 8 characters of the vehicle id; services show the item's `detail` or the service id as a reference. History is built from what the request, its triage and its holds already say (received, contact verified, hold opened and cleared). "Waiting for" comes from the state: submitted and review wait for Operations, fees for the customer, held for Finance (deposit), confirmed has a job.
- **Please add** the plate (and make and model names) to the request answer for every role that may read requests, the service name to request items, a transition history for a request, and confirm the owners of each state above.

**Answer:**

## Q30 Request review: what classify and triage change, and the phone-check states (task 4.3)

- **Contract today:** `classify` takes `district hazard service_ids note`; `triage` takes `verification:required/complete/unneeded hazard notes`; `Record_triage.verification` has four values (`unassessed|required|complete|unneeded`). `decide` "checks technical readiness and coverage". Nothing says how a missing district, an uncovered area or a missing local team is reported.
- **Portal behaviour:** Classify is offered to CS while a request has no `district`; "Record phone check" to Ops while the triage is `unassessed` or `required`; Accept appears only once it is `complete` or `unneeded`. Decline needs a reason. Cancel is offered while the request can still move to `cancelled` (submitted, review, fees, held). Refusals (422) list the blockers as `code:department` (Q3) so R-08 (no local team) reads as the exact condition. Districts are read from `GET /districts`, which CS may not read, so CS types the district id (G-07/G-06 pattern).
- **Please give** the 422 codes for no district, no local team and not covered, whether `district` can be set by CS from a name (a public districts list), and whether `classify` moves the request state.

**Answer:**

## Q31 First charge: revisions, returning, and the policy Operations needs (task 4.4)

- **Contract today:** `POST /requests/{id}/offers` takes `policy:u`, but `GET /policies` is Finance and SA only. `POST /fee-offers/{id}/review` with `return` "preserves proposed values; revision on edit" without saying what the new state or revision looks like. The offer total `fees` is returned by the server; the portal never adds items up (R-01).
- **Portal assumption:** after a return the older revision is `rejected` and a newer revision exists with the changed values; the page shows the two side by side (components read through `GET /fee-components?offer=`). Publish is offered only for `approved`. A zero charge (no items, `fees` 0) and a zero deposit are valid.
- **Please give:** how Operations learns the approved pricing `policy` id (a public read, or a default on the request), what exactly a return creates, and whether `deposit:m` may be zero.

**Answer:**

## Q32 Payments: listing, proof type, and the request id for cash (task 4.5)

- **Contract today:** `GET /payments` is Finance only; Cashiers can `POST /payments` but cannot list. `proof:u` is an asset id without a media type. `POST /payments` needs a `request:u`, and Cashiers cannot read requests.
- **Portal behaviour:** Finance sees the queue (pending first). A Cashier sees only the record form (cash only) and types the request id. The proof is shown as an image through the evidence grid (media type assumed `image/jpeg`, see Q10). A repeated `transaction_ref` among the loaded payments (case and spaces ignored) warns Finance, who must tick that they checked before Verify is enabled. `allocations` are left to task 7.4.
- **Please give:** a way for a Cashier to find the request (a public reference lookup, or a payment-by-reference form), the proof's media type on the payment, a server-side duplicate flag on the payment (so the warning does not depend on the page loaded), and what `POST /requests/{id}/confirm` returns (the job id) so the portal can open the job directly.

**Answer:**

## Q33 Scheduled requests: duplicate warning, service forms, and what `related` holds (task 4.6)

- **Contract today:** `POST /requests` "warns on suspected duplicate" without saying how. There is no `answers` input on it, and a service's intake form can only be found through `GET /services` or `GET /templates`, both SA only (G-07). `Receipt` has an optional `related` list.
- **Portal assumption:** a request is always created; ids in the receipt's `related` are shown as "A similar request may already exist" with links, and do not block. Service forms are **not wired**: `DynamicForm` is ready (task 1.9) but nothing tells CS which template belongs to a chosen service. Times are chosen and shown in Cairo time and sent as UTC.
- **Please give:** the duplicate warning's exact shape, a way for CS to read a service's intake form (the template id on the public service reference, or `GET /requests/{id}/items` returning `form_template`), and capacity rules (what makes `capacity` `unavailable`).

**Answer:**

## Q34 Who owns a hold, and what a job's custody state is (task 5.1)

- **Contract today:** `job_hold.department` is a department id; the portal cannot tell which department a signed-in person belongs to, and a job carries only `custody:@custody` (an id), not its state. `GET /jobs` filters by `request vehicle owner coordinator initial_offer custody state` only (G-10).
- **Portal behaviour:** a hold's department is read as a role name when it is one (`Ops`, `Finance`, `QC`, `Technical`, `Proc`); then only that role is offered "Clear hold". When it is an id the portal cannot read, every role the contract allows to touch holds is offered the button and the server refuses a wrong clear, naming the owner (R-02). The track shows a custody stop when the job has a `custody` id (state unknown, so it shows the last certain stop). Work orders on the overview and in the track are read only by the roles that may call `GET /work-orders`.
- **Please add** the department's code and names to the hold answer (or `GET /departments` for everyone), the person's department to `GET /auth/me`, and the custody state (or a `stage` summary) on the job.

**Answer:**

## Q35 Teams: skills, conflicts and the status rule (task 5.2)

- **Contract today:** `team.skills:j` has no shape; a clash on `POST /teams/{id}/members` and a refusal to go back to `available` are described only in prose.
- **Portal assumption:** skills are a list of strings; a 422 lists blockers as `code:detail`, and for a member clash the detail is read as the other assignment's name and time (shown as "Clashes with …"); for a busy team set to available the blockers name the open work. Everything before the first colon is the code, everything after it is the detail (a time such as `09:00` may contain colons).
- **Please give** the skill codes (and their names in both languages), the exact 422 entries for a clash and for open work, and whether `district` changes may be scheduled in the past.

**Answer:**

## Q36 Fleet: what is "due", and unit status (task 5.3)

- **Contract today:** a fleet event carries an optional `next_due`; no intervals or thresholds are given (R-22). `fleet_unit.status` is set by the server.
- **Portal behaviour:** the next due date of a unit is the soonest of the latest `next_due` per event kind; with none it says "Nothing due recorded". Dates are shown as ages, never judged late (OP-06). A meter reading below the unit's own odometer or any earlier event's meter asks for a deliberate confirmation. A unit's odometer is shown as the highest reading known.
- **Please give** whether `fleet_unit.odometer` is updated by events (so the portal need not take the maximum), the allowed `kind` and `capacity` texts, and whether a unit's `status` can be changed from the portal.

**Answer:**

## Q37 Dispatch board: district of a job, readiness, and the live attempt state (task 5.4)

- **Contract today:** `GET /jobs` does not return the district; `GET /districts/{id}/eligible` needs it. `readiness:j` has no shape; `unit` is a fleet-unit id but `GET /fleet-units` is Fleet only.
- **Portal assumption:** a job's district and hazard are read from its request (`GET /requests?state=confirmed`, joined by `job.request`); readiness is `{ crew, vehicle, equipment }` booleans, all three required before Send; the service vehicle is typed as an id (Ops cannot read the fleet list). Dispatch attempts are polled every 5 seconds, so "accepted" turns the connector solid within one poll.
- **Please give** the district (and hazard) on the job record, the exact readiness keys, a fleet-unit pick list readable by Operations, and the 409 or 422 codes for "team no longer available" and "outside district".

**Answer:**

## Q38 Live map: what a reading is a reading of, and the 700ms glide (task 5.5)

- **Contract today:** `GET /fleet/map` returns `live` records (`subject lat lon captured status`) and says nothing about whether a subject is a company unit or a customer's car; `GET /jobs/{id}/location` returns one `live`. `status` is the server's word for freshness (OP-15: it names the source, threshold and boundaries).
- **Portal behaviour:** the kind of each subject is read from the tracking sessions (`unit` or `vehicle`); unknown subjects are shown as fleet units. The newest reading per subject by `captured` wins (an older one never moves a mark back); a reading with no capture time keeps the last position and takes the new status (`unavailable`). A marker glides in 700ms only for a live reading; stale and unavailable ones stop and turn hollow, and the list says "Live", "Last seen" or "No location source" in words. A customer's car is never presented as a company unit (R-14). Polling is every 5 seconds and pauses while the tab is hidden.
- **Please add** a `kind` (unit or customer car) and a display name to the `live` record, and say whether `GET /jobs/{id}/location` should appear on the job page for CS as well.

**Answer:**

## Q39 Field report id, the repair line, and the transport offer (task 5.6)

- **Contract today:** G-04: `GET /field-reports` is Engineer and Tech only, yet Operations decides with `POST /field-reports/{id}/tow-decision`. Nothing gives Operations the report's id or its recommendation text. The repair agreement lives on a quote acceptance, which this task does not read.
- **Portal behaviour:** the page says "Report not available to Operations yet" and offers a field to enter a report id by hand. With an id, Operations approves or rejects with a reason (both need one). The transport charge is a separate `fee_offer` with `purpose: "transport"` (propose, Finance reviews, Operations publishes), and "Tow approved by customer" is true only when a transport offer is `accepted`. The "Repair approved by customer" line is shown apart and says it is decided separately on the quote; it is not read here (it is wired when quotes land, task 6.4).
- **Please give** a read of the report's recommendation and id for Operations (or the report id on the job), whether the tow decision itself creates the transport offer draft, and the quote-acceptance read the repair line needs.

**Answer:**

## Q40 Work orders: workshop history, who authorises, and evidence on completion (task 6.1)

- **Contract today:** `POST /work-orders/{id}/assign` "records the prior workshop", but no read returns the earlier assignments, and the work order holds only the current `workshop`. `transition` takes `event authorize|start|complete|cancel`, `evidence:ids?` and `reason:t?`; which role may take which event is not stated.
- **Portal behaviour:** Authorise is offered to Operations and Technical; Start and Complete to Workshop, Technical and Operations; Cancel to Operations and Technical. The server still refuses with what is missing (named as `code:department`, Q3). Evidence is optional in the form (the contract marks it optional) and sent as asset ids. The specification page keeps only `id work part description qty unit brand condition`; any other field the server sends is dropped, so a price can never reach the screen (R-11). Earlier workshops are **not** listed because nothing returns them.
- **Please add** the assignment history to the work order (or `GET /work-orders/{id}/assignments`), the role per event, and whether `complete` requires evidence (and how many).

**Answer:**

## Q41 Diagnosis: the form, who may list, and the labour cost (task 6.2)

- **Contract today:** `POST /diagnoses` needs `form:@submission` (the answers to the diagnosis template), but the template id comes from the service (SA only, see Q33). `GET /diagnoses` is Technical and Workshop only, so Operations cannot find a diagnosis to review; `GET /diagnoses/{id}/cost` is Technical and Finance. The record itself carries `labor`.
- **Portal behaviour:** the author pastes the diagnosis form's submission id (the diagnosis `DynamicForm` is ready but has no template id to load). Operations, who cannot list, is asked for the diagnosis id and then reads only `GET /diagnoses/{id}/technical-review`: no labour, no cost operation, no full record. Technical and Workshop read the full record (which includes the labour they entered) and never call `/cost`. A returned version stays in the list as it was; a revision is a new version next to it. Severity is free text.
- **Please give** the diagnosis template id on the work order or service for CS and Technical, a diagnosis id on the work order for Operations, the severity codes, and whether Workshop should see `labor` on the record.

**Answer:**

## Q42 Pricing desk: what the list and the lines return, and who finds the job's work orders (task 6.3)

- **Contract today:** `GET /quotations` is Finance only and returns the full record (`cost_basis`, `company_fee`, `total`); `GET /quote-lines` returns "selling and internal cost fields separated by projection" but both are in one record. `POST /jobs/{id}/quotes` "recalculates totals" and returns only a receipt.
- **Portal behaviour:** the portal never adds anything up: every figure on a line is typed in pounds and sent as minor units; the totals come from the server when the draft is read back. The list shows only `total`; the detail shows customer-facing figures in one place and the cost basis, company fee and each line's cost and fee in a separate panel labelled "Finance only". A session without Finance never calls `GET /quotations/{id}`. Technical and Proc only `POST /jobs/{id}/estimate-inputs`. Work orders are listed through `GET /work-orders?job=`, which Finance may not call; a Finance session without it sees an empty work-order list in the line form.
- **Please give** a customer-safe projection for lines (so the customer-facing table never even receives cost), `GET /work-orders` for Finance (or a job work summary), whether `lines` need a `part` id for part lines, and the policy `family` the quotation expects.

**Answer:**

## Q43 Quote review: versions for If-Match, the total Operations never sees, and who reads for the discount (task 6.4)

- **Contract today:** `GET /jobs/{id}/quote-revisions` returns `id ref revision kind state expires` (no `version`), `GET /quotations/{id}/publication` has no total, and `POST /quotations/{id}/discount` is SA only while `GET /quotations/{id}` is Finance only. Actions use `If-Match`.
- **Portal behaviour:** the version for `If-Match` is read with `GET /records/{id}/version` when a dialog opens and shown in it, so the person confirms the version they looked at; a 412 keeps the dialog, shows what changed, and requires a fresh review before another send (R-03). Operations' publish dialog shows revision, expiry and version, and says the total is not shown to Operations. Super Admin's discount is offered on `/quotes/{id}` without reading the quotation. "What changed between two revisions" compares only kind, state and expiry, because that is all the list carries. A revision older than the newest and not accepted is shown as "Replaced". The customer's answer shows when the state turns accepted, declined or expired (polled every 30 seconds).
- **Please add** the quotation `version` and the revision's customer-facing `total` to the revision list, a way for SA to read what a discount applies to, and the line-level differences between two revisions in a Finance-safe form.

**Answer:**

## Q44 Customer updates: milestone codes, past updates, and evidence names (task 6.5)

- **Contract today:** `POST /jobs/{id}/milestones` takes `code message_ar message_en eta? evidence?` and returns a receipt. G-05: staff cannot read published milestones (`GET /jobs/{id}/timeline` is for customers). Milestone codes are not listed.
- **Portal behaviour:** the code is typed (a short word such as `arrived`); both messages are required; the preview shows the two languages as the customer will read them, with the file names of the evidence (names come from the files picked in this session, not from the server); after publishing only the receipt (reference and version) is shown, with no history list. Publishing an identical update twice in a row needs an explicit "send it again".
- **Please give** the list of milestone codes (with an Arabic and English default text staff can start from), a staff read of what was published to a job (the receipt alone cannot prevent a contradicting update), and whether `evidence` must be images only.

**Answer:**

## Q45 Restricted feedback: how readers find a work order, and what stays out (task 6.6)

- **Contract today:** `GET /work-orders/{id}/feedback` takes work-order filters (`job item workshop …`) as inputs although the path already names the order, and `POST` needs `workshop:u`. Operations Manager and Super Admin cannot call `GET /work-orders`, so they cannot find an order to read feedback on.
- **Portal behaviour:** the feedback page opens for Workshop and Technical (a form, then a receipt; the text is never shown back and no list is requested) and for Operations Manager, Operations and Super Admin (a "Restricted" band and the list). Every other role is shown the same "no access" screen as for any page it may not open, and never calls the operation. The workshop is taken from the work order when it has one, otherwise picked. The page is linked from the work order only for those roles. `tests/e2e/visibility.spec.ts` writes a marker as a workshop user and checks every portal page and every API answer of CS, Finance and QC for it; only the Ops, OpsManager and SA feedback pages contain it.
- **Please give** a way for Operations Manager and Super Admin to reach a work order (a read of `GET /work-orders` for them), confirm that feedback never appears in search, exports, QC notes, notifications or customer text on the server side, and say what "designated Ops" means (a role, or a flag on the person) so the portal can match it.

**Answer:**

## Q46 Quality check: where the criteria come from, and how the form is made (task 7.1)

- **Contract today:** `POST /work-orders/{id}/qc` needs `form:u` (a submission of the QC form), `method`, `items:checks`, `findings`, `evidence`. The QC template id of a work order or service is not readable by QC (templates are SA only except `fields`, which needs the id).
- **Portal assumption:** the reviewer pastes the QC form template id; its fields are the criteria (one per row, `critical` shown before answering). On sending, the checklist is first saved with `POST /forms` (template, work order, answers: pass/fail as `{value}`, not applicable as `na`) and the receipt id becomes `form`, then the report is recorded. A reviewer who repaired the work gets the server's refusal (assumed code `reviewer_is_repairer`) worded clearly (R-16). Photos per failed row are collected into `evidence`.
- **Please give** the QC template id on the work order (or a `GET /work-orders/{id}/qc-form`), whether the portal should create the form submission or the server does it from `items`, the refusal code for same-person review, and whether a physical check needs evidence.

**Answer:**

## Q47 Quality decision: what a decision creates, and who may read the report (task 7.2)

- **Contract today:** `POST /qc-reports/{id}/decide` "creates the corrective order and the task once" and returns a receipt; `POST /qc-reports/{id}/route` returns `corrective_work` and `task`. G-08: QCManager cannot read `GET /qc-reports`. The votes of Technical and Operations on a conditional release have no operation of their own.
- **Portal behaviour:** QCManager is assumed to hold the QC base role as well (G-08); a 403 shows the denied screen. After a decision the page offers "Show what was created", which calls `route` again: it only replays, so deciding twice shows the same corrective order. Conditional is not offered when the report is critical. The three seats of a conditional release read the customer's seat from the release exception and the Technical and Operations seats from approvals with capacity `technical` and `operations` (readable by Manager and SA only, so for others they show "Waiting"). QC may disclose a noncritical issue; the next inspection of a corrective order shows "Follows a failed check" from `work_order.failed_qc`.
- **Please give** how Technical and Operations record their consent to a conditional release, a read of the report for QCManager, and whether `route` can be called before `decide`.

**Answer:**

## Q48 Invoices: sources of charges, numbers, and the printed page (task 7.3)

- **Contract today:** `POST /jobs/{id}/invoices` takes `source_lines` (quote lines) and `fee_components`; there is no read of "charges not yet invoiced", and the invoice's `total`, `discount` and `taxes` come only after saving. `GET /invoices/{id}/summary` is listed for Customer and Finance; `receipt` likewise.
- **Portal behaviour:** the Money tab lists the lines of accepted quotations of the job and the components of accepted fee offers of its request, and disables any already on an invoice that is not `superseded` (read from `GET /invoice-lines`). The portal never computes a total: the draft's figures come back from the server. A correction sends `previous` with the old invoice's charges and a reason; the page shows the difference by comparing the two versions' stored figures. The print page uses `summary` and `receipt` only, so it carries no cost, margin or internal note.
- **Please give** a read of un-invoiced approved charges per job (so the portal need not join quotes, offers and invoice lines), whether a correction may change the charge selection (today the portal re-sends the same), the `invoice.tax` rule, and whether `summary`'s `lines` include the discount per line.

**Answer:**

## Q49 Allocation: remainder, open charges and the refusal code (task 7.4)

- **Contract today:** `POST /payments/{id}/allocate` takes `allocations:[{invoice_line?|component?|quote?, amount}]`. There is no field on a payment for what is still unallocated, and no read of open (unpaid) charges. `GET /payments/{id}` is not on this card, so the page finds the payment in the list.
- **Portal behaviour:** the page lists the issued invoices' lines of the payment's job and the accepted fee components, with an amount box per charge (only rows with an amount are sent). A charge already paid by this payment's allocations (not reversed) shows "Used". The remainder is never calculated in the browser (R-01): the page says it comes from the server. Paid and outstanding per invoice come from `GET /invoices/{id}/summary`. A reversal is read from `reversed_by` on `GET /allocations`; the opposite entry is the allocation whose id is named there. The refusal for too much is assumed to be 422 with code `over_allocated`.
- **Please give** `unallocated` on the payment (or in the allocate receipt), a read of open charges per job, the exact code for over-allocation, whether `quote` allocations are used by the portal at all, and how a reversal is made (no operation exists for it on this card).

**Answer:**

## Q50 Finishing a job: closing list, reclassify item, reopen exception (task 7.5)

- **Contract today:** `release`, `close`, `terminate`, `reclassify`, `linked`, `reopen` return a receipt or a 422 with blockers. There is no read that previews the closing checks; `reclassify` needs `item:u` (a request item) and `reopen` needs `exception_id:u` with no read of applied exceptions for a Manager.
- **Portal behaviour:** the closing list (work, quality, money, return) is drawn from reads the role may already make (work orders, QC reports, invoices of the job, the job's custody) and is labelled a preview (R-17); the server's 422 on `close` lists every blocker at once. Release is offered only to Ops on a ready job without custody; a custody job is closed after its return. Request items come from `GET /requests/{id}/items`, services from `GET /services`. The reopen exception is typed as an id (nothing readable lists it for a Manager). The callback note (R-19) is shown in the linked-job dialog.
- **Please give** a `GET /jobs/{id}/closing` (checks and owners) so the list is the server's own answer, whether `GET /exceptions` is readable by Manager for the reopen picker, the 422 code names for each blocker, and whether `linked` also requires the original job to be released or closed.

**Answer:**

## Q51 Custody: who holds the car, and the handover a leg needs (task 8.1)

- **Contract today:** `custody` has `vehicle`, `opened`, `returned?` and `state` (pending, held, returned); there is no field for the holder (a person, a place or a yard) and no read of the handover that last verified it on this card (`GET /handovers` is task 8.2). `GET /jobs/{id}/location` gives a reading with freshness. `POST /legs/{id}/transition` takes `handover:u?` for "required pin at endpoint".
- **Portal behaviour:** the page shows two separate facts: the verified holder as the chain's state in words and since when (`opened`), and the measured position as a freshness label and age from the first linked job's location. Coordinates are not printed (R-23). Plan, authorise, depart, arrive, complete and cancel go through one dialog each; only the next event is offered, and the server's refusal for departing early is worded as "It cannot depart before it is authorised" (assumed code `not_authorized`). The handover id is not asked for yet; 8.2 adds it.
- **Please give** the holder on a custody (or a read of the latest verified handover per custody), the refusal code for an unauthorised departure, whether `arrive`/`complete` always need a handover, and a `GET /jobs?custody=` that Customer Service may read.

**Answer:**

## Q52 Handover packet: freshness of the pin, signatures and the exception (task 8.2)

- **Contract today:** `POST /handovers/{id}/submit` seals the packet and needs a pin (`pin_at`, `lat`, `lon`) or an `exception`; the packet read returns a `digest`; `GET /signatures` lists signatures with their own `digest`. The "fresh" window of a pin, the refusal codes and how an exception record is made are not in the contract.
- **Portal behaviour:** the form saves a draft, the page seals it. The Seal button's dialog asks for a pin time or an exception id and will not send without one (the server decides freshness; assumed refusal codes `pin_required` and `pin_stale`, worded as "missing or not fresh"). A signature is shown as valid only while its `digest` equals the packet's current digest; otherwise "No longer valid". There is no signing control: customers and field employees sign in their apps (nobody signs for someone else). The stamp shows the first 8 characters of the digest. Coordinates are only typed in the form and sent, never put in a URL, log or storage (R-23). The exception record id is typed (no picker: nothing lists exception records for Ops on this card).
- **Please give** the pin freshness limit (so the form can warn early), the exact codes, a read of exception records for Ops, whether a draft can be edited (there is no update operation on this card, so a change means a new draft), and whether `kind: return` needs the owner's signature before `verified`.

**Answer:**

## Q53 Verification: packet photos, the previous packet and the exception for a missing signature (task 8.3)

- **Contract today:** a handover record carries no photo ids; `GET /attachments` lists by `asset` only (so there is no "photos of this packet" read); `POST /handovers/{id}/verify` takes `decision`, `reason?` and `exception?`; `release-check` returns `allowed`, `blockers[]` and `jobs[]` (blocker format not given).
- **Portal behaviour:** the packet's photos are found by reading the visible attachments and keeping those whose `target` is the handover (first page only). The previous packet is the latest `verified` one of the same custody captured earlier. Blockers are read as `code` or `code:department` (first colon) and shown with the department (R-02). If a seat is not signed (or no longer valid), approving needs an exception id and shows the two empty approver seats; the server decides. Return packets show the release check as a preview and the server's own refusal is listed in full.
- **Please give** a filter `target` on `GET /attachments` (or `evidence:ids` on the handover record), the blocker code names for release-check and verify, and how Ops obtains a two-seat exception for a missing signature (which operation creates it, and whether Ops reads its approval state).

**Answer:**

## Q54 Delivery: completing against a return, and the day (task 8.4)

- **Contract today:** `POST /deliveries/{id}/outcome` takes `event` and an optional `handover:u` ("Require verified return for completion"); `GET /deliveries` cannot filter by day, only by custody, job, leg, return event and state.
- **Portal behaviour:** the list is grouped by Cairo day on the client (the read has no date filter, G-10); the state filter is the contract's. Complete offers the verified `return` packets of the chain and sends the chosen one; with none the select says a return is needed and the server's refusal (assumed `return_not_verified`) is worded with its department. A failed delivery says the car stays in custody and that we hold it; only Reschedule is offered. No storage or fee text appears anywhere (OP-03).
- **Please give** a date filter on deliveries, the exact refusal codes, and whether `fail` should also notify the owner (the portal does not).

**Answer:**

## Q55 Workshop board: conflicts, the day filter and who the workshop is (task 9.1)

- **Contract today:** `GET /reservations` cannot filter by day or time; a reservation cannot be moved (only created, released or cancelled); `POST /resources` needs `workshop:@provider` but nothing says which provider the signed-in Workshop user belongs to; the conflict refusal is not specified.
- **Portal behaviour:** the page reads every reservation and places those of the chosen Cairo day on the grid (08:00–20:00). Dragging across free slots, or choosing one, only prefills the booking form: since a booking cannot be moved, drag is a shortcut for the form and nothing else. The conflict is read as `slot_taken:<order ref>` and worded "already booked for WO-… at that time" (R-02). New resources ask for the workshop with the partner picker.
- **Please give** day and resource filters on reservations, the conflict code and its detail format, the workshop of the signed-in user (so the picker is not needed), and an operation to move a booking if drag is to move bars.

**Answer:**

## Q56 Repair log: which issued part, and how a consumption finds its purchased line (task 9.2)

- **Contract today:** `POST /consumptions` takes `movement?`, `description`, `qty`, `unit`; `GET /purchase-lines/{id}/balance` takes a purchase line id. Nothing on this card lists the movements (issues) of a work order, and a consumption does not carry its purchase line. A repair log has no `evidence` field.
- **Portal behaviour:** the form asks for the part, quantity and unit, with the issue record id and a purchased line id as optional typed fields (no picker is possible). "Check what is left" shows `available` (and received, issued, returned) exactly as the server returns them; the browser subtracts nothing (R-01). The server's refusal for more than was issued is assumed `over_issued` and explained in words. Photos and files are attached to the work order with purpose `repair_log`.
- **Please give** a list of the issues (movements) of a work order with their purchase lines, so the form can offer them by name, the exact refusal code, and whether the repair log should carry its own evidence ids.

**Answer:**

## Q57 Partner directory: prices inside the base record (task 9.3)

- **Contract today:** `GET /providers` and `GET /providers/{id}` (Proc, Ops) return the full `provider` record, which lists `pricing`, `terms` and `contract`; `GET /providers/{id}/commercial` returns the same three for Finance and Proc. R-11 says other roles must call their own narrower operation and never fetch the full record and hide columns.
- **Portal behaviour:** the directory and detail pages never render `pricing`, `terms` or `contract` from the base record; the commercial section reads `/commercial` only, and only for Finance and Proc (Operations never requests it). If the base read for Ops really carries prices, they would still travel to Ops' browser.
- **Please give** a base provider record without commercial fields for Ops (or confirm they are stripped server-side for Ops), the format of `contacts` and `capabilities` (the portal sends `[{name, phone}]` and a list of words), whether `rating` is maintained by the system, and an update operation (there is none on this card, so a partner cannot be edited or deactivated).

**Answer:**

## Q58 Parts sourcing: the hold, the chosen offer and the quote-first rule (task 9.4)

- **Contract today:** `POST /part-requests/{id}/availability` takes `state` and an optional `offer`; the hold on the work order is described only as "apply or release parts hold only for valid specification". There is no read of holds from a part request, and nothing says whether a request can be raised before the quote is accepted.
- **Portal behaviour:** Technical raises and reads requests and never asks for supplier offers (costs are Procurement's, R-11). Procurement compares offers in one table (cost, quantity, validity; an expired one is marked, the server decides at ordering), picks one and marks available; marking unavailable says it holds the work order and marking available says it releases only the hold this request placed. The page states that nothing may be bought before the customer approves the quote (R-20); the portal does not enforce it.
- **Please give** which hold a request owns (so the page can name it), whether `offer` is required for `available`, and the refusal when the specification is not valid.

**Answer:**

## Q59 Purchase orders: the gates, the job, and what ProcManager reads (task 9.5)

- **Contract today:** `POST /purchases/{id}/order` "rechecks PO, customer OTP and deposit gates"; Procurement cannot read the customer's approval or the deposit (payments are Finance's); `GET /jobs` is not readable by Proc; `lines:orders` carries an optional `quote_line`. ProcManager reads only `manager-view` (G-08).
- **Portal behaviour:** a job order shows the three gates: authorisation is read from the order's state; the customer's approval and the deposit read "Checked when you order" until the server names one in a 422 (assumed codes `customer`, `deposit`, `authorization`, with the owning department), which then shows as Open. The job and each quote line are typed as ids (no readable list for Procurement). The kind is chosen first and then locked; an internal order sends no job and no quote line and never shows a customer or a quote. A ProcManager without the Proc role reads the manager view only, with cost before review. A revision states that a higher cost or a substitute reopens approval and whose.
- **Please give** a read of the gates for Procurement (met or open, with owners), a job and quote-line list readable by Procurement, whether `revise` clears the authorisation by itself, the refusal codes, and what the "customer OTP" step is in the customer's app (no screen here).

**Answer:**

## Q60 Parts movement: source and destination words, and the refusal (task 9.6)

- **Contract today:** `POST /purchase-lines/{id}/movements` requires `source:t` and `destination:t` (free text); no list of allowed places is given. The refusal for a negative balance is not named. A reversal needs `original`; `GET /movements` filters by `original` but not by kind.
- **Portal behaviour:** the page sends fixed words per kind (receive: supplier→stock; issue: stock→work; return: stock→supplier; replacement: supplier→stock; reverse issue: work→stock). Counts shown are the balance exactly as the server returns it, and the unit marks draw those counts (capped at 12 a bay); nothing is added or subtracted in the browser (R-01). An issue needs the work order id typed (no list readable for Procurement); a return and a reversal need a reason; a reversal chooses among issues that no later reversal already points at. The refusal is assumed `insufficient`, explained as "not enough on this line: record a replacement first".
- **Please give** the allowed source and destination values (or a lookup), a movement filter by kind, the refusal code, and the list of work orders a line may be issued to.

**Answer:**

## Q61 Customers: the registration challenge, last contacts and the review for deactivation (task 10.1)

- **Contract today:** `POST /customers` needs a `challenge_id` from the public registration challenge. `POST /auth/challenges` and `POST /auth/verify` are listed as "mobile only, never call from the portal", while G-11 says "the portal starts the challenge, never stores the code". The two cannot both hold. `POST /customers/{id}/deactivate` needs `case_id` (an approved review) but nothing on this card lists reviews.
- **Portal behaviour:** registration asks for the name, phone and the challenge id (typed) and sends them; the code the customer reads aloud is never entered or kept. The portal does **not** call `/auth/challenges`; until this is decided the challenge id has to come from outside the portal. The phone loads only from `/customers/{id}/contact` on request, is dropped when hidden or when the page is left, and appears in no list, URL or storage (R-23). Cars come from `/ownerships` (CS and SA only; Ops sees the denied state). Deactivation is the Super Admin's and lists the server's blockers with their departments (assumed codes `job_open`, `balance_due`, `review_missing`).
- **Please give** the supported way for an agent to start a registration challenge (an operation the portal may call, or the confirmation that the id is produced elsewhere), a read of reviews for the deactivation case, and the last contacts of a customer (the contact log is task 10.3; this page links nothing to it yet).

**Answer:**

## Q62 Vehicles: duplicate plates, model labels and the transfer's shared jobs (task 10.2)

- **Contract today:** `POST /vehicles` "returns duplicate without revealing owner" but not how (a 409 problem, or a receipt with a flag); no operation lists the ownership reviews it opens; `GET /vehicles` filters by make, model, colour only (G-10: no plate search); `POST /vehicles/{id}/transfer` needs `consent` as an asset and `shared_jobs`; `PATCH /vehicles/{id}` is Customer/Technical only.
- **Portal behaviour:** a duplicate is read as a 409 with code `plate_exists` and shown as "already registered, an ownership review has been opened, the present owner is not shown" (nothing else is read). The list names only the make (the model needs its make as parent). Transfer asks for the new owner, the previous owner's consent file, the effective time and which of the car's jobs move with it; earlier jobs keep their `owner`, which the page prints as the owner at the time. Technical notes and VIN load only from `/vehicles/{id}/technical` on request, for Technical.
- **Please give** the duplicate answer's exact shape and where its review appears, a plate lookup (so CS can find a car by plate), and whether `shared_jobs` may include closed jobs.

**Answer:**

## Q63 Contact log: filters, the day of a follow-up and who sees a team note (task 10.3)

- **Contract today:** `GET /interactions` filters by customer, request, job and agent only (no "follow-up due" or "not completed" filter, G-10); `visibility` is `team` or `related` with no definition of who "related" staff are; completing a follow-up is CS only.
- **Portal behaviour:** the follow-up page reads every interaction it may and keeps the dated, not-completed ones, grouped by Cairo day; the C key (or the button) opens a quick entry from any page, knowing the customer, request or job from the page address. A `team` note is marked "Team note" and says "Only staff see this" (R-13). No phone number is ever part of an entry or shown in the log (R-23).
- **Please give** filters `follow_up_before` and `completed=false`, the meaning of `related`, and whether a contact entry may be created for a request that has no customer yet (a guest phone).

**Answer:**

## Q64 Support cases: who can read, the callback window and the resolution (task 10.4)

- **Contract today:** `GET /support-cases` is CS and Ops only, while the card also lists Manager and Finance (G-08: approvers have no list); the 14-day callback window is described in R-19 but no field says when it starts or ends; `close` needs "a resolved case and communication record" but nothing says how the communication record is made.
- **Portal behaviour:** Manager and Finance reach the pages and get the denied state if the server refuses the read. The queue puts callbacks first, then oldest first, closed last. A callback shows the original job's closing date and the fixed 14 days as information only; the portal never decides eligibility and never grants anything: assessing a recurrence sends one command and creates no job, discount or dispatch. Closing is offered only for a resolved case with a resolution, and asks what the customer was told as the outcome. Incident cases carry the note "record what happened, never assign blame" (OP-01).
- **Please give** a read for Manager and Finance, the window's start and end on the callback case, and how the communication record for closing is created (the contact log of 10.3 is not linked to a case).

**Answer:**

## Q65 Warranty and claims: terms, the quote line and the Manager's read (task 10.5)

- **Contract today:** `POST /warranties` needs a `line:@quote_line` id and `GET /claims` is CS only while the Manager decides (G-08: Manager cannot read claims or jobs). There is no read of "the warranty of this job", so a job with no terms cannot be asked directly.
- **Portal behaviour:** terms are stored and shown verbatim (whitespace kept, never edited or summarised). A claim shows the terms of its `coverage` next to the issue; with no coverage it says "No provider warranty recorded". The callback note (R-19) is shown and the callback window is never presented as cover. Review then decide are Manager-only buttons; on a 403 for the Manager the page shows the denied state. The quote line id is typed (no picker is readable for CS or Technical on this card).
- **Please give** a way for the Manager to read a claim they must decide, a `GET /warranties?job=` (or the lines of a job) so a job's terms can be shown without a typed id, and whether `decide` with `accept` creates the corrective job or only links one.

**Answer:**

## Q66 Ratings: the average is computed in the browser, and the case link (task 10.6)

- **Contract today:** `GET /surveys` returns each invitation with an optional `score` and `responded`; there is no aggregate, no "answers" count and no filter by date or score.
- **Portal behaviour:** the page counts answered and still-waiting invitations from the rows it reads and shows their average, labelled provisional while any invitation is open and with no figure when nothing is answered (R-24). This is a display of a rating, not money, but it is the only figure the portal works out itself, over the first 500 surveys. A score of 2 or less offers "Open a case", which goes to `/support?job=<id>` and opens the case form with that job filled.
- **Please give** an aggregate read (`/surveys/summary` with answered, waiting, average and the period), so the portal can stop counting; and date and score filters.

**Answer:**

## Q67 Personnel: training and shifts on the page, and the staff phone (task 11.1)

- **Contract today:** the personnel page of the card lists "post, manager, period, training and shifts", but `/staff/**` carries none of the training or shift data (those belong to 11.2 roster and 11.5 training), and the staff record includes `phone`. `GET /staff` filters by department and manager only (no employment type).
- **Portal behaviour:** the list is filtered by department by the server and by employment type on the client. The detail page shows the record (post, manager, period, phone) and says pay is not kept here; training and shifts will be linked from their own pages when those exist. No field for pay exists anywhere. The phone appears on the detail page only, never in the list, a URL or storage (R-23). Suspension says what follows (signed out, assignments cleared, claimed tasks requeued) and needs a reason.
- **Please give** an employment filter and a per-person training and shift read (or confirm they stay on their own pages), and whether suspending also revokes the linked login's roles.

**Answer:**

## Q68 Roster: reading leave, the work that goes back, and the week (task 11.2)

- **Contract today:** `GET /leave-requests` is listed for "Employee" only, yet HR and Manager must see approved leave to roster around it; `POST /shifts/{id}/cancel` "returns assigned work for reassignment" but its answer is a plain receipt, so the work cannot be listed; `GET /shifts` cannot filter by date.
- **Portal behaviour:** the roster reads every shift and approved leave it may and draws one Saturday-to-Friday week; leave is hatched and a plan over it is refused in the form (a plain date overlap, hint only) and again by the server (assumed `on_leave`). If leave cannot be read, the page says so and does not draw it. A night shift is drawn as two bars either side of Cairo midnight and its length is the difference of the two instants, so the clock change does not shorten it. Cancelling says the person's work goes back to Operations; it cannot list that work.
- **Please give** a leave read for HR and Manager, a date range filter on shifts, and the list of tasks returned by a cancel (in the receipt, or a read by shift).

**Answer:**

## Q69 Attendance review: direct reports and "clean" records (task 11.3)

- **Contract today:** `POST /attendance/{id}/review` "checks direct management relationship" but `GET /attendance` for a Manager returns whatever the server allows; nothing says it is limited to the Manager's own team. "Approve several clean ones" has no definition of clean (OP-06 gives no tolerance).
- **Portal behaviour:** the page lists submitted records with the shift's planned times beside the check-in and check-out and the difference in whole minutes (no word such as late). "Select all complete records" ticks records that have both times; the Manager may tick others. Approving sends one command per record, one after another, each with its own key; a refused one is named with its reason and not retried. Returning needs a reason. HR reads but has no buttons.
- **Please give** whether `GET /attendance` is already limited to the Manager's team, whether "clean" has a tolerance the portal should apply, and the refusal code for a record that is not the Manager's.

**Answer:**

## Q70 Leave: who reads requests, and what reassignment is (task 11.4)

- **Contract today:** `GET /leave-requests` and its record are listed for "Employee" only, though the Manager decides; `decide` "rechecks active assignments and notifies the manager" but returns only a receipt, so the page cannot tell which work moved.
- **Portal behaviour:** the page lists requests by state (pending first) beside the planned and active shifts of that person that overlap the request (a date overlap read from `GET /shifts`). Approving shows those shifts as "must be reassigned" before the command; rejecting needs a reason. The page does not reassign anything itself.
- **Please give** a leave read for the Manager (their own team), and whether `decide` returns or creates the reassignment tasks, so the page can link to them.

**Answer:**

## Q71 Training and evaluations: proof, expiry and the measured count (task 11.5)

- **Contract today:** `POST /trainings/{id}/verify` "checks proof and expiry" but the refusal codes are not named; expiry moves a training to `expired` by some rule the portal cannot see; `evaluation.task_count` is read-only ("measured throughput") and `POST /evaluations` takes only the period and comments. `GET /trainings` is HR only while the Manager is listed for the page.
- **Portal behaviour:** training is grouped by person or by skill, soonest expiry first, expired records kept with the note "stays in the history". Verify is offered only for a completed record with proof and says why when it is not (the server also refuses). An evaluation shows the measured count and the manager's words in separate blocks, labelled provisional while its period is open (R-24); the portal never counts tasks. The Manager reads trainings only if the server allows it.
- **Please give** the refusal codes for verification, a read of trainings for the Manager's own team, and the rule that moves a record to `expired` (a date, a job, or both).

**Answer:**

## Q72 My time: the server clock, my staff id and the shape of the `me` reads (task 11.6)

- **Contract today:** `GET /me/roster`, `/me/attendance` and `/me/training` are described only as lists of `shift`, `attendance` and `training` fields; there is no field or operation for the server's time; `POST /leave-requests` needs `staff:@staff` but a plain employee cannot read the staff list or their own staff id (`GET /staff` is HR only); `GET /leave-requests` is listed for Employee without saying it is limited to one's own.
- **Portal behaviour:** the time on the page is the server's: read from the `Date` header of the roster answer, held as an offset from the device clock, never from the device alone. The one button is Check in (the soonest unfinished planned shift) or Check out (an open attendance). A returned attendance opens for correction with a reason. Leave is requested **with the signed-in login's id as `staff`** (an assumption: it is the only id the employee has) and a pending request can be withdrawn. Training is completed with a date and optional proof. The menu is an icon rail on phones and the top bar's controls are compact so the page does not scroll sideways at 375px.
- **Please give** the employee's own staff id (in `/auth/me` or a `/me` read) so leave can be filed against it, a server-time field (or confirm the `Date` header is reliable behind the gateway), and confirmation that the three `me` reads return `{ items }` like every other list.

**Answer:**

## Q73 Adjustments: what an approval is about, who reads the list, and the slow apply (task 12.1)

- **Contract today:** `POST /approvals` needs `target_type`, `target`, `revision` and `action` but the values for an adjustment are not given; `GET /adjustments` is FinanceManager and SA only while Finance starts and applies (G-08), so Finance cannot see what they requested; `apply` has no stated timeout behaviour.
- **Portal behaviour:** a vote is sent with `target_type: adjustment`, the adjustment's `version` as the revision and the adjustment's kind (refund, credit or debit) as the action; a new version therefore starts with both seats empty. The two seats are shown by the shared vote panel; whoever voted sees only the wait. The original payment or invoice is read beside the correction (the invoice's tax line only when not zero, OP-13). Apply takes an optional proof; a 5xx or no answer is treated as "result unknown": the page says "Being checked", offers no second apply, and updates as the record polls. A refund asks where it goes as free text.
- **Please give** the approval's `target_type` and `action` values for adjustments, a list read for Finance (their own requests), the id of the proof in the apply request, and what the page should show while a payout is "paid" but not yet "applied".

**Answer:**

## Q74 Daily cash: names, and what dispute does (task 12.2)

- **Contract today:** `cash_batch.agent` is a staff id; `POST /cash-batches/{id}/settle` takes `decision` and an optional `reason`; nothing says when the reason is required or what a dispute leads to (who resolves it, whether the day can be settled afterwards: the state machine allows `disputed → settled`).
- **Portal behaviour:** expected, counted and difference are printed exactly as returned. A batch whose server variance is not zero must be explained before settling (the page asks for a reason; the server decides). Dispute always needs a reason and is offered only for a submitted batch. The collector shows as a short id until Finance can read staff names (G-06). Settle is final.
- **Please give** whether a reason is mandatory for a variance (and the refusal code if missing), the names of agents on a batch, and who works a disputed batch.

**Answer:**

## Q75 Expenses: the category family, scopes and duplicate documents (task 12.3)

- **Contract today:** `expense.category` is a `@lookup` but its family name is not given (the portal reads `expense_category`); a job cost carries `job` and optionally `purchase` and `provider`, a company cost none, but the server's refusal for a job on a company cost is not named; duplicate recognition is done by `approve`, with no read to warn earlier. FinanceManager approves and voids but cannot read the list (G-08).
- **Portal behaviour:** "Job cost" or "Company cost" is chosen first and locked; a company cost sends no job and shows that it is never charged to a customer. A repeated document number (compared without spaces and case) warns from the expenses already read; Finance decides. A draft or disputed amount is labelled provisional. Approve and void are the manager's, dispute is Finance's, each with a reason where the contract says so. The job is typed as an id (no job list for Finance here).
- **Please give** the family name of expense categories, the refusal for scope mistakes, a duplicate check Finance can call before saving, and a list read for the manager.

**Answer:**

## Q76 Partner payments: matches, totals and the reversal exception (task 12.4)

- **Contract today:** `POST /settlements` takes `items:matches?` (expense and amount) but the `settlement` record returns no matches, so the page cannot show which expenses a payment covered or how much of an expense is still unpaid; there is no per-partner read of owed, paid, disputed or advance totals; reversal needs an applied exception whose creation is not described for Finance.
- **Portal behaviour:** the create dialog lists the partner's approved expenses once each and sends the part typed against each; an expense can appear in several settlements and is counted as cost once because the expense itself is not duplicated. The partner section shows the settlements grouped by partner and how many parts were paid, and says that owed, paid, disputed and advance totals come from the server and are **not shown yet**: the portal will not add them up (R-01). Reversal asks for the exception id, the proof and a reason and shows the two empty approver seats.
- **Please give** the matches on the settlement record, a per-partner summary read (`owed`, `paid`, `disputed`, `unallocated_advance`), and how the reversal exception is requested and who sees its seats.

**Answer:**

## Q77 Reports: metric codes, denominators and which keys each role may read (task 12.5)

- **Contract today:** `GET /reports/{report}` returns `metric` rows (`code`, `value?`, `signed_amount?`, `unit`, `group?`, `count?`) with no description of the codes, no denominator field (only `count`), no label for a period being open, and no list of allowed report keys per role (G-09: Executive reads reports and exports only).
- **Portal behaviour:** the 13 report names are written in the portal; metric codes are shown as the server sends them until their words are supplied. A row with `count` of zero shows "No rate" and never a number; a figure for a period whose end date is today or later is labelled provisional. The Manager's evaluation and the measured output of the workforce report are split by `group` (`evaluation` against the rest). Money reports (finance, payables, profitability, accountant) are offered to Finance and the Executive; the others to the Manager and Finance (the server is the real gate). An Executive with no other role gets no link into the records. The chart and its table are the same list, and the "Other" series (the seventh onward) is the only figure the portal adds up.
- **Please give** the list of metric codes with their English and Arabic names, the numerator and denominator when a metric is a rate (`count` is read as the denominator), the report keys per role, and an explicit `provisional` flag per metric.

**Answer:**

## Q78 Exports: what the status returns and what the session may keep (task 12.6)

- **Contract today:** `GET /exports/{id}/status` returns only `id`, `state`, `asset` and `expires`, so an expired or failed export cannot be asked for again from the server's own record (it has no report or filters); there is no list of my exports.
- **Portal behaviour:** the page keeps, for this browser session only, each export's id and what was asked (report, format and the period and department filters: none of them personal), never the file, its link or its contents. Status is polled while an export is queued or running and then stops. Download asks for a fresh access link, opens it in a new tab and drops it at once. An expired or failed export offers "Export again" with the kept report and filters. A 403 on a status shows the denied state for that row.
- **Please give** the report and filters on the status (or a `GET /exports` listing my own), so the page need not remember them, and the refusal when an export's permission was lost.

**Answer:**

## Q79 Audit trail: how redaction is marked and who an actor is (task 12.7)

- **Contract today:** `audit_event.before_data` and `after_data` are free JSON, "critical redacted history"; the redaction marker is not described. `actor` is a principal id and `GET /audit-events` filters by it, but a Super Admin picks people from the staff list, which carries the actor id only for staff.
- **Portal behaviour:** only the fields that differ between before and after are listed; a value that reads `[redacted]`, `***` or a run of bullets is shown as "Hidden" and never guessed at, with the note that the server hides it. The correlation id copies with one click. The person filter picks a staff member and sends their `actor`. The page is read only. Nothing in a hidden value is put in a URL, log or storage (R-23).
- **Please give** the exact redaction marker (or a `redacted: [paths]` list), a read of principals by name for actors who are not staff (customers), and filters by action and target.

**Answer:**

## Q80 Pages by person: who may open what, and who decides it

- **Contract today:** roles and `grant_rule` decide the operations; `GET /auth/me` returns `permissions` without saying how they are written (G-03). There is no way for a department head to open one more page for an employee, or for an employee to ask for it.
- **Portal behaviour:** the owner of the product asked for four levels (Super Admin, department head, employee, Executive) and for pages that stay locked until a head or the Super Admin turns them on. The portal reads `page:<id>` and `page:<id>:off` from `permissions`, and proposes three operations. All of it is written down in `docs/contract/proposed.md`, P-01 to P-04, with the list of restricted pages. With a backend that sends no `page:` entry the role decides, as before.
- **Please confirm** the spelling, the list of restricted pages, that turning a page on adds the smallest role that serves it, and that `SA` is allowed on every operation of the portal.

**Answer:**

## Q81 The first screen, notices and names

- **Contract today:** no summary for a dashboard, no staff inbox (G-13), and no way to turn an id into a name for most roles (G-06, G-07).
- **Portal behaviour:** three proposed reads, P-05 `GET /home`, P-06 `GET /me/notices` and P-09 `GET /directory`. Every figure of the first screen is worked out by the server (R-01). Without the directory a page shows the short reference.
- **Please confirm** the shapes in `docs/contract/proposed.md`, and that pictures may come from an address on the same origin or a signed link (the content security policy allows `self`, `blob:` and `data:` today).

**Answer:**

## Q82 Forms inside a diagnosis

- **Contract today:** `POST /diagnoses` and its revision need a `form` that is a submission, but `GET /templates` is `SA` only, so Technical and Workshop cannot find the form to fill. `GET /submissions` and `GET /answers` are readable by CS, Technical, Operations and QC, not by Workshop.
- **Portal behaviour:** the person who writes the diagnosis answers the questions in the same dialog; the portal saves them with `POST /forms` and attaches the result. A quality check opens its form by itself when only one is published. Where the list is refused the field takes the number of a saved form (P-08).
- **Please give** Technical, Workshop and QC the published templates, a `kind` filter, and say whether a workshop may read back the answers it wrote.

**Answer:**

## Q83 Progress of a field team, recorded by Operations

- **Contract today:** `POST /dispatches/{id}/status` takes `accept`, `arrive`, `finish`, `fail` and `cancel` with `captured` and an optional `reason`. The crew sends it from its own app; Operations is a caller too.
- **Portal behaviour:** Operations can record a step when the crew calls in, with the time it happened. The portal asks for a reason on `fail` and `cancel`, and offers only the steps that follow the present state (accept, then arrive, then finish; fail at any of them; cancel until the team has arrived).
- **Please confirm** those steps and that a reason is needed for `fail` and `cancel`.

**Answer:**

## Q84 Handing in a task, and taking up one that came back (task 2.5)

- **Contract today:** `POST /tasks/{id}/submit` takes `result_id:u` and does not say which record is the result. `POST /tasks/{id}/claim` is "atomic exclusive claim" and does not say whether the owner may claim a task whose state is `returned`; the state list only shows that `returned` leads to `claimed`.
- **Portal behaviour:** while a task is mine, the page of its record shows "You are working on this" with "Hand in the work". It sends the task's own `target` as `result_id`. A task that came back to me offers "Work on it again", which sends the same claim.
- **Please confirm** both, or name the record that `result_id` should hold for each kind of task.

**Answer:**

## Q85 Contract questions after the official file (30 Dec 2026)

See `docs/handoff/backend-request-2.md`, Q85.1 to Q85.10. Code comments that say "Q85" mean those.

**Answer:**
