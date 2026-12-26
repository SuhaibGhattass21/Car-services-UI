# 2 Access and shell

## 2.1 Session and guard
Route: `src/app/(portal)/layout.tsx`
Who: everyone
Goal: Nobody sees a screen, or a flash of one, that they may not use.
Ops: `GET /auth/me`, `POST /auth/refresh`, `GET /records/{id}/version`
Build:
- `features/access/api.ts` session query and `useSession()`. Shared through a small context in `shared/session.tsx`, because every feature needs it.
- `<Allow roles={…}>` hides what a role cannot use. `requireRoles` on a page shows `Denied`.
- A 401 anywhere clears the query cache and goes to `/sign-in?next=…`. Only same-origin paths are accepted in `next`.
- Refresh the session shortly before `expires_at`, once across tabs.
Rules: R-01, G-03
Test: signed out goes to sign-in and comes back. `next=//evil.example` is ignored. A session disabled mid-use lands on sign-in at the next call with nothing left in the cache.
Proves: BA-11

## 2.2 Sign in
Route: `/sign-in`
Who: signed out
Goal: The one place where the brand may be large, and still a two-field form.
Ops: `POST /auth/staff`, `POST /auth/mfa/enroll`
Build: login and password, then the second factor as a second step when asked. Wrong login and wrong password read the same. Caps lock hint. Password managers work.
Look: the welcome panel. From 1024px the reading side is navy with one slanted teal band and the logo's mark so large that it runs off the edge; it is uncovered once in 700ms, from tail to nose, then rests. Logo, a headline in `text-4xl` and `common.tagline` sit on it, the form is on `canvas` beside it. Below 1024px the panel is a short navy band. Pure CSS and one inline SVG under 12KB, still under reduced motion. The panel has a slot for a photo that stays empty until an approved one exists.
Rules: G-02, G-16
Test: both steps by keyboard only. Errors are announced. The panel does not move the form or delay it (form interactive before the panel paints).
Proves: BA-11

## 2.3 Activation and recovery
Route: `/activate`, `/recover`, `/reset`
Who: signed out
Goal: A new employee sets a password and a second factor. A locked-out one gets back in.
Ops: `POST /auth/activate`, `POST /auth/activation-factor`, `POST /auth/recover`, `POST /auth/reset`
Build: tokens come from the link's fragment, are read once and removed from the address bar. The enrolment key is shown as a QR code and as text. Recovery gives the same answer for known and unknown accounts.
Rules: R-23
Test: a used invitation says so and offers a way forward. The token is not in the URL, history or any request except the one that needs it.
Proves: BA-11

## 2.4 Shell
Route: `src/app/(portal)/layout.tsx`
Who: everyone
Goal: A quiet frame that shows each person only their own departments.
Ops: `POST /auth/logout`, `GET /auth/sessions`, `POST /auth/sessions/{id}/revoke`
Build:
- `app/nav.ts`: one typed list of route, label key, icon and roles. Navigation, page guard and the Playwright page list all read it.
- Sidebar with groups, 248px wide, collapsible to icons, remembered in a cookie. `nav` colours in both themes, `<Logo onNav />` on top. Top bar: page title, language, theme, account menu.
- `/account`: own sessions with device and last use, end one or all others.
- Unsaved work asks before leaving.
Look: the active item has the `nav-active` fill, a white label and a teal icon. The fill slides between items.
Rules: G-13
Test: each role sees exactly its items (table test over `nav.ts`). Theme and language apply without a reload flash. The shell works at 1024px.
Proves: BA-11

## 2.5 My work
Route: `/work`, `/work/[id]`
Who: every employee
Goal: What is mine, what I can take, what came back.
Ops: `GET /tasks`, `GET /tasks/{id}`, `POST /tasks/{id}/claim`, `POST /tasks/{id}/submit`
Build:
- Three queues: Returned to me, Mine, Available. Returned comes first, with the reason.
- `domain/targets.ts` maps `target_type` to the route that does the work. A task opens that record, and the record page shows a "Submit" bar while the task is mine.
- A lost claim race says who has it now and refreshes.
Look: claiming slides the row from Available to Mine along the reading direction.
Rules: R-02, G-13
Test: two claims at once give one winner and one clear message. A returned task shows its reason first. Unknown target types fall back to the plain task page.
Proves: BA-03

## 2.6 Team queue
Route: `/team`
Who: Manager, SA, Ops
Goal: A manager moves work on, sends it back, or gives it to someone else.
Ops: `POST /tasks/{id}/route`, `POST /tasks/{id}/reassign`, `POST /tasks/{id}/cancel`, `POST /tasks/{id}/parallel`, `/transitions/**`, `GET /tasks`
Build: submitted work first, then unclaimed by age. Approve or return with a reason. Reassign with `StaffPicker`. Ops may authorise a parallel step, and the dialog says what still has to finish first. Transition history in a drawer.
Rules: R-02, G-06
Test: returning needs a reason. Approving twice creates one next step.
Proves: BA-03

## 2.7 Approvals and exceptions
Route: `/approvals`, `/approvals/exceptions`
Who: Manager, SA. Voting from a record: Finance, Technical, Ops, QC
Goal: Two different people decide the sensitive things, on the exact version in front of them.
Ops: `/approvals/**`, `/exception-records/**`
Build: a list of what waits for my seat. The `Votes` component from 1.5 on every sensitive record. Exception request form with reason and evidence, then apply once both seats agree. The person who voted sees the other seat as "Waiting for …" and no button.
Rules: R-03, R-05
Test: the same person cannot take both seats. A new revision empties both. Apply is offered once.
Proves: BA-07, BA-10
