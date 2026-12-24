# 3 Settings

Routes live under `/settings`. The rail lists only the sections a role can open.

## 3.1 Reference lists
Route: `/settings/lists`
Who: SA
Goal: Makes, models, colours, categories and other choices, in both languages.
Ops: `/lookups/**`, `POST /references/{id}/merge`, `POST /records/{id}/archive`, `PATCH /records/{id}/metadata`
Build: families on one side, options on the other, children nested under parents. Arabic and English labels are entered side by side and both are required. Merge picks the survivor and shows what will point to it. Archive explains when something still uses the option.
Rules: R-02, R-21
Test: a missing translation blocks saving. Merge names both options before it runs.
Proves: BA-12

## 3.2 Form builder
Route: `/settings/forms`, `/settings/forms/[id]`
Who: SA
Goal: Build an intake, condition, diagnosis, QC or workflow template and see it as staff will.
Ops: `/templates/**`, `/questions/**`
Build: questions in order with kind, options, required, critical and a condition that can only point upward. Live preview with the real `DynamicForm`. Publish freezes the revision; a published one offers "New revision", never "Edit". Workflow rules are edited as validated JSON with a readable step list beside it.
Look: on publishing, the new revision number replaces the old one in the header and is highlighted in `accent-soft` for a moment.
Rules: R-21, R-22, OP-09, OP-16
Test: a condition cannot point down or form a loop. The preview matches what 1.9 submits. An old submission still reads with its old labels.
Proves: BA-12, BA-15

## 3.3 Policies
Route: `/settings/policies`, `/settings/policies/[id]`
Who: SA, Finance
Goal: Fees and thresholds become active only after someone with authority approves them.
Ops: `/policies/**`
Build: grouped by family, active revision on top, history below. A typed form for pricing (`fixed_minor`, `minimum_minor`, `rate`, `eligible_components`, `rounding_method`), validated JSON for other families. Compare a draft with the active revision field by field. Approve and retire need a reason.
Rules: R-04, R-21, R-22, OP-04, OP-06, OP-13
Test: no field is prefilled. The comparison shows every changed value. Retiring warns that new offers stop until a replacement is approved.
Proves: BA-12

## 3.4 Service catalogue
Route: `/settings/services`, `/settings/services/[id]`
Who: SA
Goal: A service can be sold only when everything behind it is ready.
Ops: `/services/**`, `/eligibilities/**`, `/bundle-items/**`
Build: service form with both languages, methods, price mode, and links to its workflow, forms, QC and pricing. A readiness list shows what still blocks activation. Eligible vehicles by make, model and years. Bundles only group services.
Look: the readiness list is a vertical checklist joined by a line; activation fills its last stretch.
Rules: R-02, R-22, OP-04, OP-09
Test: activation is offered only when the list is complete, and a server refusal still names the gap. Retiring says approved work is untouched.
Proves: BA-12

## 3.5 Departments and roles
Route: `/settings/access`
Who: SA
Goal: Who may do what, readable at a glance and changed on purpose.
Ops: `/departments/**`, `/roles/**`, `/grant-rules/**`
Build: a role's grants grouped by module, each with its scope. Changing the set shows added and removed grants and says that affected people are signed out.
Rules: R-04, G-03
Test: the summary equals the change that is sent. A reason is required.
Proves: BA-11

## 3.6 People access
Route: `/settings/access/people`
Who: SA
Goal: Invite, assign a role, delegate for a leave, and cut access at once.
Ops: `/identities/**`, `/staff-roles/**`, `/delegations/**`
Build: invite by login and email. Give a role from a date to a date. Acting manager with a period and reason, clearly marked "ordinary approvals only". Disable names what happens: signed out everywhere, tasks back in the queue.
Rules: R-04, R-05, G-06
Test: a delegation outside its period shows as inactive. Disable needs a reason.
Proves: BA-11

## 3.7 Districts
Route: `/settings/districts`
Who: SA, Ops
Goal: See and replace the boundaries that decide who can be dispatched.
Ops: `GET /districts`, `POST /districts`, `GET /districts/{id}`
Build: install `maplibre-gl` here. `shared/map/map.tsx` loads it only in the browser and takes its style from `NEXT_PUBLIC_MAP_STYLE`, with a plain light and dark fallback. Boundaries are uploaded as GeoJSON and previewed before saving. No drawing tool. A text list stands beside the map.
Rules: R-08, OP-15
Test: a file that is not a closed polygon is refused with the reason. Everything on the map is also in the list. The map code is not in any other route's bundle.
Proves: BA-16
