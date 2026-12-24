# Contract key

How to read one line of `01`-`15`: `METHOD /path` · roles · in `fields` · → `result` · note. Base path `/api/v1`.

| Code | Meaning | | Code | Meaning |
|---|---|---|---|---|
| `t` | text | | `m` | EGP minor units, integer, never negative |
| `u` | UUID | | `s` | EGP minor units, may be negative |
| `phone` | E.164 string | | `q` `r` | decimal quantity, decimal rate |
| `b` | boolean | | `lat` `lon` | WGS84 degrees |
| `i` `l` | integer, long | | `a` `ids` | list of codes, list of UUIDs |
| `d` | instant, UTC | | `j` | typed JSON object |
| `date` | local date | | `y` | yes, no, unknown, na |
| `@x` | id of record `x` | | `?` | optional |
| `x/y/z` | one of | | `*` | paged: `{ items, next_cursor }` |

- **List input**: every `→ *` operation also takes `cursor limit updated_after`.
- **Write headers**: `Idempotency-Key` on every write, `If-Match: "<version>"` when acting on an existing record. `useCommand` and `ifMatch` do both.
- **Receipt**: `id version correlation state? related?`. It means recorded, not finished. Refetch to see the result.
- **Problem**: `code message correlation? errors[]? current_version?`. Translate `code`, never print `message`.
- **Status**: 400 malformed · 401 signed out · 403 role · 404 not visible to you · 409 conflict · 412 stale version · 422 unmet rule · 429 slow down · 503 try later.

## Shared inputs and results

- **car** make:u model:u model_year:i plate:t
- **risk** starts smoke leak hot fuel_smell road_hazard:yes/no/unknown/na preference:onsite/tow/unknown/na notes:t?
- **answers[]** question:u status:answered/unknown/na value:j? note:t?
- **charges[]** service:u? description:t amount:m
- **lines[]** work:u part:u? kind:labor/part/transport/service/fee description:t qty:q unit:t cost:m selling:m discount:m fee:m brand:t? condition:t? warranty:t?
- **orders[]** quote_line:u? description:t qty:q unit:t cost:m
- **checks[]** criterion:u result:pass/fail/na critical:b note:t? corrective:t?
- **allocs[]** invoice_line:u? component:u? quote:u? amount:m
- **matches[]** expense:u amount:m
- **receipt_lines[]** payment:u method:cash/instapay amount:m verified:d
- **bill[]** id:u description:t qty:q price:m discount:m total:m
- **live** subject:u lat:q? lon:q? captured:d? status:live/stale/unavailable
- **metric** code:t value:q? signed_amount:s? unit:t group:t? count:i?

## Typed JSON (`j`)

- **answer.value** exactly one of: `{value}` for text, number, boolean, date · `{code}` for choice · `{lat,lon,address?}` for location · `{asset_ids}` for photo. `unknown` and `na` carry no value.
- **question.condition** `{ question, op, value }`, pointing at an earlier question only. Operator list: gap G-14.
- **template.rules** steps with code, owning department, allowed predecessors, approval requirements.
- **policy.values** depends on `family`. Pricing: `fixed_minor minimum_minor rate eligible_components rounding_method`.
- **district.boundary** GeoJSON polygon.

## Roles in the portal

SA Super Admin · HR · Manager (of one department) · Ops · OpsManager · Fleet · CS Customer Service · Technical · Workshop · QC · QCManager · Finance · FinanceManager · Cashier · Proc · ProcManager · Executive · Employee (every active staff member). One person can hold several. A role is a candidate permission only: the server also checks department, assignment and state.
