# 07 Dispatch and fleet

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /delays` · Ops · in `job:@job? dispatch:@dispatch?` · → `*Record_delay` · Documented service delay
- `POST /delays` · Ops · in `job:@job dispatch:@dispatch? source:customer/company/provider/other starts:d ends:d? reason:t` · → `Receipt` · Documented service delay
- `GET /delays/{id}` · Ops · → `Record_delay`
- `GET /dispatches` · Ops,Fleet · in `job:@job? team:@team? district:@district? engineer:@staff? technician:@staff? driver:@staff? unit:@fleet_unit? tow_provider:@provider? state:assigned/accepted/arrived/completed/failed/cancelled?` · → `*Record_dispatch` · One assignment attempt including resource readiness
- `GET /dispatches/{id}` · Ops,Fleet · → `Record_dispatch`
- `POST /dispatches/{id}/status` · Engineer,Tech,Driver,Ops · in `event:accept/arrive/finish/fail/cancel reason:t? captured:d` · → `Receipt` · Own active assignment. Failure preserves attempt and returns to Operations
- `GET /districts` · SA,Ops · → `*Record_district` · Alexandria dispatch boundary
- `POST /districts` · SA · in `code:t name:t boundary:j active:b` · → `Receipt` · Alexandria dispatch boundary
- `GET /districts/{id}` · SA,Ops · → `Record_district`
- `GET /districts/{id}/eligible` · Ops,Fleet · in `job:u` · → `*team.id,name,skills,status` · Only available, qualified same-district teams
- `POST /field-reports/{id}/tow-decision` · Ops · in `decision:approve/reject reason:t` · → `Receipt` · Recommendation required. Wait for separate transport approval
- `GET /fleet-events` · Fleet · in `unit:@fleet_unit? expense:@expense?` · → `*Record_fleet_event` · Fuel, scheduled maintenance, failure and cost history
- `POST /fleet-events` · Fleet · in `unit:@fleet_unit kind:fuel/maintenance/breakdown/registration/insurance occurred:d meter:i? liters:q? next_due:d? expense:@expense? notes:t?` · → `Receipt` · Fuel, scheduled maintenance, failure and cost history
- `GET /fleet-events/{id}` · Fleet · → `Record_fleet_event`
- `GET /fleet-units` · Fleet · in `team:@team? driver:@staff?` · → `*Record_fleet_unit` · Company service vehicle
- `POST /fleet-units` · Fleet · in `plate:t kind:t capacity:t team:@team? driver:@staff? odometer:i` · → `Receipt` · Company service vehicle
- `GET /fleet-units/{id}` · Fleet · → `Record_fleet_unit`
- `POST /jobs/{id}/dispatch` · Ops · in `team:u engineer:u? technician:u? driver:u? unit:u? tow_provider:u? eta:d origin:t destination:t? route:t? readiness:j` · → `Receipt` · Lock district and resources. Reject cross-district dispatch, conflicting shift or missing equipment
- `GET /team-members` · Ops · in `team:@team? staff:@staff?` · → `*Record_team_member` · Effective staff assignment
- `POST /team-members` · Ops · in `team:@team staff:@staff starts:d ends:d?` · → `Receipt` · Effective staff assignment
- `GET /team-members/{id}` · Ops · → `Record_team_member`
- `GET /teams` · Ops · in `district:@district?` · → `*Record_team` · Single assigned service district
- `POST /teams` · Ops · in `district:@district name:t skills:a` · → `Receipt` · Single assigned service district
- `GET /teams/{id}` · Ops · → `Record_team`
- `POST /teams/{id}/availability` · Ops · in `status:available/busy/returning/unavailable reason:t?` · → `Receipt` · Return to available only after outstanding work accounted for
- `POST /teams/{id}/district` · Ops · in `district:u starts:d` · → `Receipt` · Only effective authorized configuration, no live dispatch bypass
- `POST /teams/{id}/members` · Ops · in `staff:u starts:d ends:d?` · → `Receipt` · Validate single active district and no conflicting schedule

## Mobile only (never call from the portal)

`GET /field-reports`, `POST /field-reports`, `GET /field-reports/{id}`, `GET /field/assignments`, `GET /field/assignments/{id}/brief`, `GET /field/assignments/{id}/work`

## Records

Every record also has `id version created_at updated_at`.

- **district** code:t name:t boundary:j active:b
- **team** district:@district name:t skills:j status:[available|busy|returning|unavailable]
- **team_member** team:@team staff:@staff starts:d ends:d?
- **fleet_unit** plate:t kind:t capacity:t team:@team? driver:@staff? odometer:i status:[available|busy|returning|maintenance]
- **fleet_event** unit:@fleet_unit kind:[fuel|maintenance|breakdown|registration|insurance] occurred:d meter:i? liters:q? next_due:d? expense:@expense? notes:t?
- **dispatch** job:@job team:@team district:@district engineer:@staff? technician:@staff? driver:@staff? unit:@fleet_unit? tow_provider:@provider? origin:t destination:t? route:t? eta:d? readiness:j assigned:d accepted:d? arrived:d? finished:d? reason:t? state:[assigned|accepted|arrived|completed|failed|cancelled]
- **delay** job:@job dispatch:@dispatch? source:[customer|company|provider|other] starts:d ends:d? reason:t
- **field_report** dispatch:@dispatch work:@work_order author:@staff symptoms:t findings:t recommendation:[repair|tow|escalate] risks:t? estimate:m? tests:t? completed:d?
