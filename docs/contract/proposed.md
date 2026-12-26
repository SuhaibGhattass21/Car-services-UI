# Proposed operations

The portal needs these and `contracts/openapi.json` does not have them. They are typed by hand in `src/shared/api/proposed.ts` and answered by the sample company in `src/mocks/demo/`. Nothing else may call an operation that is not in the contract.

When the backend adds one: update `contracts/openapi.json`, run `pnpm api:types`, delete its entry in `proposed.ts`, delete it here. If the backend chooses another shape, change the `api.ts` that calls it; no screen knows the address.

Until then a portal with a real backend keeps working: without `page:` permissions the role decides which pages open, a missing name shows the short reference, and the first screen, the notices and Team access show their own error state.

## The rule for pages

Four levels, one owner of each decision:

| Level | Opens | Turns pages on or off for |
|---|---|---|
| Super Admin (`SA`) | everything | anybody but themselves |
| Department head (`Manager` with the department's roles) | every page of the department | employees of the own department, except restricted pages |
| Employee | the daily pages of the department. Its other pages show a lock and can be asked for | nobody |
| Executive | reports and exports | nobody |

- **Restricted** pages move money or permissions: approvals, team access, refunds and corrections, partner payments, policies, team queue, leave, departments and roles, audit, reference lists, forms, services. Only the Super Admin turns them on for an employee.
- A head cannot give a page the head does not have. Nobody changes their own pages. Home, My work and My time can never be turned off.
- A page is not a right to decide. Two different people still vote on refunds, reopening and conditional release (R-05), the Super Admin included. Cost and margin stay with Finance (R-11). Workshop feedback stays with its three readers (R-12): turning a page on never adds those.
- **The server must check every call.** The menu and the lock only save people a wrong turn.

## P-01 Who am I: `GET /auth/me`, more fields

```json
{
  "actor_id": "…",
  "roles": ["CS", "Employee"],
  "permissions": ["page:requests", "page:customers", "page:vehicles:off"],
  "expires_at": "…",
  "profile": { "name": "Youssef Samir", "title": "Call centre agent", "department": "customer_service", "photo": "https://…" }
}
```

- `page:<id>` is on. `page:<id>:off` belongs to the person's department and is off: the menu shows it with a lock. A page that is not listed is hidden.
- `<id>` is an `id` in `src/app/nav.ts`: `emergency`, `requests`, `appointments`, `jobs`, `dispatch`, `teams`, `fleet`, `map`, `custody`, `deliveries`, `workOrders`, `workshop`, `quality`, `quotes`, `payments`, `invoices`, `adjustments`, `cash`, `expenses`, `settlements`, `partners`, `parts`, `orders`, `customers`, `vehicles`, `support`, `team`, `approvals`, `teamAccess`, `people`, `roster`, `attendance`, `leave`, `training`, `reports`, `exports`, `lists`, `forms`, `policies`, `services`, `access`, `districts`, `audit`.
- When a page is turned on for somebody whose roles do not reach its operations, the server adds the **smallest** role that does (payments adds `Cashier`, not `Finance`) and takes it away when the page is turned off. The table the demo uses is `comesWith` in `src/mocks/demo/access.ts`.
- `SA` is allowed on every operation of the portal.

## P-02 People and their pages: `GET /access/people`

For `SA` everybody with a login, for a head the own department. 403 for others. Each person: `id`, `name`, `title`, `photo?`, `login`, `department?`, `level` (`owner`, `viewer`, `head`, `employee`), `editable`, and `pages`: `{ page, on, fixed?, restricted?, by? }`. `fixed` means this reader may not change this page.

## P-03 Turn a page on or off: `POST /access/people/{id}/pages`

Body `{ "page": "vehicles", "on": true, "reason": "optional" }`. 403 when the rule above says no. Turning a page on answers a waiting request for it. Written to the audit trail as `access.page_on` or `access.page_off`. The person sees the change on the next `GET /auth/me`, without signing in again.

## P-04 Ask for a page: `/access/requests`

- `GET` the reader's own requests and the ones the reader may answer: `id`, `person`, `name`, `title`, `photo?`, `department?`, `page`, `reason`, `at`, `state` (`pending`, `approved`, `rejected`), `decided_by?`.
- `POST` `{ "page", "reason" }`. A second request for the same page while one waits returns the first.
- `POST /access/requests/{id}/decide` `{ "decision": "approve" | "reject" }`. Approve does what P-03 does.

## P-05 The first screen: `GET /home`

One answer, already cut to what this person may see, so the portal never adds up a figure (R-01): `tiles`, `needs`, `jobs`, `people`, `charts`. The fields are in `HomeView` in `proposed.ts`. Words in it come in the reader's language (P-07).

- `needs` is sorted by the server, most urgent first, at most six, and each has the `href` that solves it.
- `change` on a tile is a percentage worked out by the server, with `better` saying which direction is good news.
- No cost or margin for anybody but Finance, the Executive and the Super Admin.

## P-06 Notices: `GET /me/notices`, `POST /me/notices/read`

`{ items: [{ id, tone, title, detail, at, read, href? }], unread }`, newest first, at most twenty. `read` takes `{ "ids": [] }`. Asked once a minute. Answers G-13. No phone number and no place in a notice (R-23).

## P-07 Language of the answers

The portal sends `Accept-Language: ar` or `en` on every call. Titles, names of departments, notices and the labels of P-05 and P-09 come back in that language. Codes and states stay codes: the portal translates them in `src/messages/*/codes.json`.

## P-08 Who may list the forms: `GET /templates`

The contract gives the list to `SA`. The people who fill a form have to choose it, so `Technical`, `Workshop` and `QC` need to read the **published** ones. A `kind` filter would save the portal from filtering. Until then these roles paste the form's number.

## P-09 Names for ids: `GET /directory?ids=a,b,c`

At most 50 ids of any kind. Returns `{ items: [{ id, kind, label, detail?, photo?, href? }] }` for the ones this person may know about, and leaves out the rest without an error. It is why no page shows a raw id: a table of fifty rows costs one call. Answers most of G-06 and G-07.

- `label` is the name or the reference, `detail` a job title, a plate or the car of a job, `photo` a picture of the person, the car or the part.
- Never a phone number, an address or a cost.
