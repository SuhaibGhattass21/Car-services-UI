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
