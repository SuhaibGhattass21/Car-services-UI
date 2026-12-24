# 1 Interface kit

Nothing here calls a business endpoint except 1.8 and 1.9. Every component gets a section in `/identity` and a test.

## 1.1 Buttons
Route: `/identity`
Who: everyone
Goal: One button that carries the brand and can never be pressed twice.
Build: done, in `shared/ui/button.tsx`. Use it as the model for the next components.
Test: a busy button ignores a second press and keeps its label.
Proves: BA-09

## 1.2 Status language
Route: `/identity`
Who: everyone
Goal: States, hazard, plates, money and ages look and read the same everywhere.
Build: done, in `shared/ui/status.tsx` and `shared/ui/data.tsx`.
Test: a state uses its own word before the shared one. Money, plate and age hold in Arabic.
Proves: BA-15

## 1.3 Form controls
Route: `/identity`
Who: everyone
Goal: Every input a card may need, bound to react-hook-form, with one error style.
Build:
- `shared/ui/field.tsx`: `Field` wraps label, hint, control and error, and wires `id`, `aria-describedby`, `aria-invalid`.
- Controls in `shared/ui/controls.tsx`: text, textarea, decimal, checkbox, switch, select, combobox (typeahead over up to 500 options), segmented choice, date, date with time (entered and shown in Cairo time, sent as UTC), money (typed in pounds, sent as minor units through `parseMoney`), phone (E.164, Egyptian numbers accepted as `01…`).
- `shared/ui/form.tsx`: `useZodForm(schema)` plus `applyProblem(form, problem)` that puts `problem.errors` on the matching fields and focuses the first one.
Look: 44px controls with a `line-strong` border that turns teal on focus. Labels stay visible above. No floating labels.
Rules: R-22
Test: every control is reachable and operable by keyboard. Money refuses three decimals. A date typed as 01:30 on the night the clocks change is sent with the right offset. A 400 with field errors focuses the first bad field.
Proves: BA-15

## 1.4 Page states
Route: `/identity`
Who: everyone
Goal: One wrapper decides between loading, empty, error, denied, stale and ready, so no screen forgets one.
Build:
- `shared/ui/query-view.tsx`: `<QueryView query={…} empty={…}>{(data) => …}</QueryView>`. First load shows a skeleton in the shape of the content after 300ms. A failed refresh keeps the old data and shows "Last updated … Retry".
- `shared/ui/page-state.tsx`: `Empty` (says what to do next), `Failed` (translated code, correlation id through `Ref`, retry), `Denied` (403 and 404 read the same), `NotConfigured` (names the decision id).
- `shared/ui/toast.tsx`: one polite live region. The toast repeats the button's verb: "Request accepted".
- `shared/i18n/problem.ts`: `problemText(t, problem)` from `messages/problems.json`, falling back by HTTP status.
Look: the empty state is the car line at rest in `line-strong`, one sentence and the one useful action. No illustrations from elsewhere.
Rules: R-02, R-22, G-08
Test: each state renders from a mocked query, including failed refresh with old data. No raw `message` ever reaches the page.
Proves: BA-11

## 1.5 Decisions
Route: `/identity`
Who: everyone
Goal: Every consequential action goes through the same honest dialog.
Build:
- `shared/ui/dialog.tsx` and `shared/ui/drawer.tsx` over `radix-ui`. Focus returns to the opener.
- `shared/ui/decision.tsx`: `<Decision>` takes a title, facts (amount, scope, vehicle, version), an optional reason field, and a command. Handles the three answers: 412 shows what changed next to the kept draft and asks for a fresh review, 422 lists unmet conditions with the owning department, 409 explains and refreshes.
- `shared/ui/votes.tsx`: two seats, manager and Super Admin, each empty, approved or rejected.
Rules: R-02, R-03, R-04, R-05
Test: after a 412 the draft is still there and nothing was sent twice. Escape closes and returns focus. A 422 lists every blocker.
Proves: BA-10

## 1.6 Queue
Route: `/identity`
Who: everyone
Goal: The list screen every department lives in, fast to scan and fully usable by keyboard.
Build:
- `shared/ui/queue.tsx`: `<Queue query columns filters rowHref>`. A real `<table>`. Columns declare a header, a cell and a priority; low-priority columns drop first below 1024px.
- Filters live in the URL, only those the contract offers. Filters survive every refresh.
- Paging by `next_cursor`: next and back, no page numbers. A filter change returns to the first page.
- Polls at `poll.queue` and stops when the tab is hidden. New rows never move the row under the pointer or focus: a "3 new" bar offers to load them.
- Keys: arrows move, Enter opens, `/` focuses the filters.
Look: `openable` on each row. Rows that arrived since the last look carry a small teal dot and the word "New" until seen.
Rules: R-06, G-10
Test: filters round-trip through the URL. A cursor is dropped when a filter changes. New rows wait behind the bar. Arrow keys and Enter work in Arabic too.
Proves: BA-03

## 1.7 Record page
Route: `/identity`
Who: everyone
Goal: One skeleton for every detail page, so people always know where to look.
Build:
- `shared/ui/record.tsx`: `RecordHeader` (reference, status, hazard, plate, age, one primary action, the rest in a menu), `Facts` (label and value pairs), `Section`, `RouteTabs` (tabs are routes, so they can be linked).
- `shared/ui/timeline.tsx`: time-ordered entries with actor, exact time and tone.
- `domain/stage.ts`: a pure function that turns a job, its work orders and its custody state into the track's stops and current position. It only reads states. Unknown means the last certain stop.
Look: `JobTrack` sits under a job's header and nowhere else.
Rules: R-01, R-21
Test: `stage` is covered for roadside, tow-in, held, reopened and terminated jobs. The header keeps one primary button at any width.
Proves: BA-13

## 1.8 Evidence
Route: `/identity`
Who: everyone
Goal: Files go in safely and come out only through a short-lived link.
Ops: `POST /files/start`, `POST /files/{id}/complete`, `GET /files/{id}/status`, `GET /files/{id}/access`, `/attachments/**`
Build:
- `shared/evidence/upload.ts`: SHA-256 in the browser, start, PUT to `upload_url`, complete, then poll status until `clean` or `rejected`. Cancellable, with progress.
- `shared/evidence/evidence-picker.tsx`: drop, choose or paste. Returns asset ids. A form cannot be sent while a file is still being checked.
- `shared/evidence/evidence-grid.tsx`: thumbnails load only when visible. Opening one asks for a fresh access link. Images zoom, video plays, PDF opens in a new tab.
Look: while a file is being checked its tile is dimmed and carries the `Loader`; it brightens when clean.
Rules: R-21, R-23, OP-09
Test: a rejected file says why and frees the form. An expired link is asked for again, once. No access link is stored in the query cache after closing.
Proves: BA-12

## 1.9 Dynamic forms
Route: `/identity`
Who: everyone
Goal: Any published template can be filled in and read back exactly as it was answered.
Ops: `GET /templates/{id}/fields`, `POST /forms`, `POST /forms/{id}/link`, `/submissions/**`, `/answers/**`
Build:
- `domain/questions.ts`: which questions show for a set of answers, and which required ones are missing. Pure.
- `shared/forms/dynamic-form.tsx`: renders the fields in order. "Unknown" and "Not applicable" are offered beside each question. Critical criteria carry the danger tone.
- `shared/forms/answers.tsx`: read-only view with the labels of the revision that was used.
Rules: R-21, R-22, G-14, OP-09, OP-16
Test: a hidden question is never sent. Answers match the typed value shapes in the contract key. A condition with an unknown operator shows the question.
Proves: BA-12, BA-15

## 1.10 Pickers
Route: `/identity`
Who: everyone
Goal: People choose by name. Nobody types an id unless the contract leaves no other way.
Ops: `GET /reference/{family}`, `GET /staff`, `GET /customers`, `GET /vehicles`, `GET /partners/availability`
Build: in `shared/pickers/`: `LookupPicker` (family, optional parent, cached for the session), `StaffPicker`, `CustomerPicker`, `VehiclePicker`, `PartnerPicker`. All use the combobox from 1.3 and show the second line that tells two similar names apart.
Rules: G-06, G-07, R-23
Test: choosing a make resets the model. A 403 on staff switches to the id field with its explanation.
Proves: BA-16
