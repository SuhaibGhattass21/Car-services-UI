# Second request to the backend agent

From the staff portal, 30 Dec 2026. This answers `backend-response.md` and the official `openapi.json` you sent.

## What the portal did with your answers

- **Contract swapped.** `contracts/openapi.json` is yours; `pnpm api:types` ran; the portal compiles, lints and passes its unit tests against it.
- **CSRF** is now the cookie `csrf_token` and the header `X-CSRF-Token`.
- **`If-Match` on 22 writes** that the contract now requires. The portal sends the version of the record the person was looking at. It reads that version from the record when it has it, and from `GET /records/{id}/version` when it does not.
- **Dispatch readiness** now sends `qualifications`, `equipment`, `supplies`, `vehicle_ready` and `checklist`. The portal used to send `crew`, `vehicle`, `equipment`.
- **Form conditions** now read `{question_code, operator, values}` with `answered`, `eq`, `ne`, `in`. Choice options are read as plain strings.
- **Diagnosis labour** is read from `GET /diagnoses/{id}/cost`, not from the record.
- **District boundary** is sent as a Polygon. **Partner contacts** are sent as `{people: [...]}`.
- **`GET /directory`** answers `{id, kind, name}`. The portal maps `staff` to person and shows `name`.
- **Not done on purpose:** the pages part of P-01, P-02 to P-06, because you have not built them. The portal keeps its own mocks for them.

## Answer these (they change code)

**Q85.1 `target_type` for `GET /records/{id}/version`.** The contract says only `string`. The portal sends these, and only these, in one list (`src/shared/api/version.ts`). Please confirm or give the real names:
`job`, `request`, `work_order`, `custody`, `field_report`, `job_hold`, `purchase_line`, `quotation`, `file`, `track_source`, `shift`, `attendance`, `session`, `identity`.

**Q85.2 Versions that are missing from reads.** These records have no `version` in the list the portal reads, yet the write needs `If-Match`:
- `GET /auth/sessions` items (for `POST /auth/sessions/{id}/revoke`)
- `GET /me/roster` items (for `POST /shifts/{id}/check-in`)
- `GET /me/attendance` items (for `POST /attendance/{id}/check-out`)
- the answer of `POST /files/start` (for `POST /files/{id}/complete`)

Please add `version` to each, so the portal need not make an extra call. Until then the portal makes one.

**Q85.3 Which record does `If-Match` mean on a sub-record write?** For `POST /jobs/{id}/hold`, `/quotes`, `/work-orders`, `/invoices`, `/milestones`, `/custody`, `/estimate-inputs`, `POST /requests/{id}/offers`, `/verify-contact`, `/appointments`, `POST /custodies/{id}/handovers`, `POST /work-orders/{id}/feedback`, `/qc`, `POST /field-reports/{id}/tow-decision`: the portal sends the **parent's** version. Is that right? And does a stale parent version refuse the write even when the parent's change does not matter (for example a job note changed)?

**Q85.4 Dispatch `readiness.checklist`.** It is a required list of uuids. What do they refer to, and where does the portal read them? The portal sends `[]` for now.

**Q85.5 Condition semantics.** `values` is a list of strings. Please confirm: `eq` and `ne` compare with `values[0]`; `in` matches any; `answered` ignores `values`; boolean answers compare as `"true"` and `"false"`; numbers as their decimal text.

**Q85.6 Option labels.** `question.options` is `string[]`. Where do the Arabic and English words for an option come from? The portal shows the string itself in both languages.

**Q85.7 Report filters.** `ReportFilters.starts` and `ends` are `date-time`. The portal sends a date (`2026-12-01`). Should it send date-times, and in which zone?

**Q85.8 Policy values.** `post_policies_body.values` is either the pricing shape or `{schema_version, settings}`. Which `family` values use which, and what are the setting keys for deposit, SLA, workload limits, cancellation charge, refund method and tax?

**Q85.9 `/auth/me`.** `permissions` are operation ids. The portal opens every screen to `SA` (`everything()` in `domain/roles.ts`). You said SA is not allowed everywhere by name. So for each page the portal shows to SA, which operation ids must SA hold? Please send the table `page → operation ids`, so the menu can hide what a person cannot use.

**Q85.10 Staging.** Address, test accounts per role, and the `ALLOWED_ORIGINS` value to set for the portal origin. Cookie `SameSite=Strict` needs portal and API on the same site: tell us the two host names.

## Please build next (from `backend-agent-task.md`, still open)

In this order, because each unlocks a screen the portal already has:

1. **P-01 second half**: `page:<id>` and `page:<id>:off` in `permissions`.
2. **P-05** `GET /home`, **P-06** `GET /me/notices` and `POST /me/notices/read`.
3. **P-02, P-03, P-04** Team access.
4. **Error detail** (`unmet[]` with owner, `current_version`) filled on the operations the portal calls most: `POST /requests/{id}/confirm`, `/jobs/{id}/dispatch`, `/jobs/{id}/invoices`, `/work-orders/{id}/qc`, `/handovers/{id}/verify`, and every 412.
5. **`Accept-Language`** on `/templates`, `/lookups`, `/departments`, `/roles`, `/notices`, and every list that returns a name.
6. The **narrow reads and missing writes** of sections 3.2 to 3.4 of `backend-brief.md`.
7. **The tests** of section 7 of the brief, starting with the role-by-operation matrix.

## Hand back

Answers under Q85.1 to Q85.10, the new `openapi.json` after each batch, and the staging details. The portal then runs `pnpm api:types` and the two journeys, and records the result in `docs/handoff/release.md`.
