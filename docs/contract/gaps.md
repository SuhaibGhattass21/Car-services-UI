# Contract gaps and open decisions

`pnpm task` prints the entries a task needs. Do what the last column says. Do not invent an endpoint, a value or a workaround. The few operations the portal proposes to the backend are in `proposed.md`, and only those may be called without being in the contract. When the backend answers one, change the affected code and delete the entry.

**Decided on 24 Dec 2026: the backend comes last.** Every task up to 13.3 is built and tested on the mocks. The part after the arrow is the answer until task 13.4, so an open gap is never a reason to stop or to wait.

## Gaps: questions for the backend team

- **G-01** The official `contracts/openapi.json` arrived on 30 Dec 2026 and is in place. Staging address and test accounts are still missing, so task 13.4 is not finished. → Run both journeys when staging exists.
- **G-03** `permissions` in `GET /auth/me` are **operation ids** such as `get_departments` (answered 30 Dec 2026). A role grants nothing without a grant rule. → `can()` in `domain/roles.ts` is the only reader. The menu still gates by role until the page entries of P-01 exist.
- **G-04** `GET /field-reports` is for Engineer and Tech only, but Ops must decide the tow with `POST /field-reports/{id}/tow-decision`. → Build the decision dialog behind a report id. Show "Report not available to Operations yet" where the id is missing.
- **G-05** Staff cannot read published milestones: `GET /jobs/{id}/timeline` is for customers. → After publishing, show the receipt only. No history list.
- **G-06** `GET /staff` is HR only, yet managers reassign tasks, Ops builds crews, SA grants roles and Fleet names drivers. → Use the shared `StaffPicker`. It reads `/staff`, and on 403 asks for the staff id with an explanation. Names come from the proposed directory (`proposed.md` P-09).
- **G-07** `GET /services`, `/lookups`, `/templates` are SA only. Other staff need service names. → Use `GET /reference/{family}` through `LookupPicker`; show the id through `Ref` when no name is readable. Names come from the proposed directory (P-09), and the people who fill forms need the list of them (P-08).
- **G-08** Approver roles have no list to work from: FinanceManager cannot read expenses or settlements, QCManager cannot read QC reports, Manager cannot read claims or jobs, ProcManager only has `manager-view`. → Assume approvers also hold the base role. On 403 show the denied state, never an empty list.
- **G-09** Executive can call reports and exports only. → No drill-down links for a session that has only Executive.
- **G-10** `GET /jobs` and `GET /requests` cannot filter by date, service or team, or search by reference, which the PRD asks for. → Offer only the filters in the contract.
- **G-11** `POST /customers` needs a `challenge_id` from the public registration challenge. → The customer reads the code to the agent. The portal starts the challenge, never stores the code.
- **G-12** Workshop may call `POST /handovers/{id}/sign` but cannot read the packet it signs, and OP-12 has not settled the procedure. → Out of scope until both are answered.
- **G-13** There is no staff notification inbox. → The bell reads the proposed `GET /me/notices` (`proposed.md` P-06). My work stays the inbox for tasks. Both poll.
- **G-14** Answered by the official contract: a condition is `{question_code, operator: answered|eq|ne|in, values[]}`. → `conditionHolds` in `domain/questions.ts` reads it. `eq` and `ne` compare with the first of `values`, `in` with any (Q85 asks the backend to confirm).
- **G-15** `GET /custodies/{id}/release-check` returns `blockers` as codes without a list. → Translate known codes, show the raw code through `Ref` for the rest, and log it once.
- **G-16** Decided by the owner on 24 Dec 2026, for now: the name "AutoServe" and the tagline "Driven by Trust." are the same in both languages, in Latin letters. → Use `common.appName` and `common.tagline`, the tagline inside `<bdi lang="en">`. Never translate or transliterate them. The logo is a redraw until the original vector arrives.

## Open decisions: values the business has not set

The UI never prefills, guesses or hard-codes these. A missing value shows the "Not configured" state with the decision id.

- **OP-01** Liability during custody. Record incidents, never assign blame.
- **OP-02** Who pays for corrective work. Decided by people, case by case.
- **OP-03** Storage fees and uncollected cars. No storage charge anywhere.
- **OP-04** Fee amounts, percentages, minimums, rounding, cancellation charges. All from policies.
- **OP-05** How long data is kept. No delete button anywhere.
- **OP-06** Working times, workload limits, deposit timeout, SLA. Ages are shown, never judged late.
- **OP-09** Form fields, photo minimums, file size limits. Read from templates and policies.
- **OP-10** Warranty terms. Shown exactly as recorded from the provider.
- **OP-11** Commercial name. See G-16.
- **OP-12** How representatives and custodians sign.
- **OP-13** Cash refund method and tax. Refund destination is free text. Tax line hidden while zero.
- **OP-15** GPS source, freshness threshold, district boundaries. The server says `live`, `stale` or `unavailable`.
- **OP-16** The phone-triage diagnostic tree. Only the approved emergency questions exist.
- **OP-17** Internal purchase limits, export fields, certification rules.
