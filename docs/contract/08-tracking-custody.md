# 08 Tracking and custody

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /custodies` · Ops,CS · in `vehicle:@vehicle? state:pending/held/returned?` · → `*Record_custody` · One possession chain may cover several jobs
- `GET /custodies/{id}` · Ops,CS · → `Record_custody`
- `POST /custodies/{id}/handovers` · Driver,Engineer,Ops · in `job:u kind:pickup/workshop/partner/internal/return from_party:t to_party:t location:t captured:d lat:lat? lon:lon? pin_at:d? mileage:i? fuel_pct:i? exterior:t? interior:t? damage:t? belongings:t? keys:t? note:t? evidence:ids? exception:u?` · → `Receipt` · Create draft. Validate checklist on submission and freeze hash before signing
- `GET /fleet/map` · Ops,Fleet · in `district:u?` · → `*live` · Field locations with freshness and availability
- `GET /handovers` · Ops · in `custody:@custody? job:@job? verifier:@staff? exception:@exception_record? state:draft/pending/verified/returned?` · → `*Record_handover` · Transfer and fresh location evidence
- `GET /handovers/{id}` · Ops · → `Record_handover`
- `GET /handovers/{id}/packet` · Ops,Engineer,Driver · → `handover.id,state,kind,location,captured,pin_at digest:t` · Return applied packet revision
- `POST /handovers/{id}/sign` · Customer,Driver,Engineer,Workshop · in `digest:t proof:u` · → `Receipt` · Derive role from authenticated signer. No proxy signing
- `POST /handovers/{id}/submit` · Driver,Engineer,Ops · in `evidence:ids pin_at:d? lat:lat? lon:lon? exception:u?` · → `Receipt` · Seal handover packet and move to pending
- `POST /handovers/{id}/verify` · Ops · in `decision:approve/return reason:t? exception:u?` · → `Receipt` · Check fresh pin, evidence, signature separation and D05 for return
- `POST /jobs/{id}/custody` · Ops,Driver · in `vehicle:u` · → `Receipt` · Reuse existing chain for linked jobs
- `GET /jobs/{id}/handovers` · Customer,Driver,Engineer,Ops · → `*handover.id,kind,state,captured` · Owner and assigned participants discover pending packets including unsigned return
- `GET /jobs/{id}/location` · Customer,Ops,Fleet · → `live` · Only linked vehicle, last known time, stale status. No unauthorized field unit feed
- `GET /legs` · Ops · in `job:@job? custody:@custody? dispatch:@dispatch? offer:@fee_offer? departure:@handover? arrival:@handover? state:planned/authorized/moving/arrived/completed/cancelled?` · → `*Record_leg` · One pickup, transfer or delivery movement
- `POST /legs` · Ops · in `job:@job custody:@custody dispatch:@dispatch? kind:pickup/transfer/delivery mode:drive/tow/transporter origin:t destination:t offer:@fee_offer? planned:d` · → `Receipt` · One pickup, transfer or delivery movement
- `GET /legs/{id}` · Ops · → `Record_leg`
- `POST /legs/{id}/transition` · Ops,Driver · in `event:authorize/depart/arrive/complete/cancel handover:u? reason:t?` · → `Receipt` · Verify authorization, custody and required pin at endpoint
- `GET /signatures` · Ops · in `handover:@handover? signer:@principal? proof:@asset?` · → `*Record_signature` · Individual confirmation of a fixed evidence digest
- `GET /signatures/{id}` · Ops · → `Record_signature`
- `POST /track-sources/{id}/authorize` · Ops · in `kind:vehicle/unit device:t authority:t` · → `Receipt` · Record approved tracking authority on target vehicle or fleet unit
- `GET /tracking` · Ops,Fleet · in `job:@job? vehicle:@vehicle? unit:@fleet_unit? authority:@location_authority? state:active/interrupted/ended?` · → `*Record_tracking` · Explicit GPS source association for unit or customer vehicle
- `POST /tracking` · Ops,Fleet · in `job:u? vehicle:u? unit:u? device:t authority:u` · → `Receipt` · Verify source, approved scope and service association. Exactly one tracked subject
- `GET /tracking/{id}` · Ops,Fleet · → `Record_tracking`
- `POST /tracking/{id}/end` · Ops,Fleet · in `reason:t` · → `Receipt` · End source binding and reject later samples
- `GET /tracking/{id}/positions` · Ops,Fleet · in `from:d until:d` · → `*position.id,captured,lat,lon,accuracy_m` · Approved range, subject and duty scope only

## Mobile only (never call from the portal)

`GET /field/legs`, `GET /handovers/{id}/summary`, `POST /tracking/{id}/positions`

## Records

Every record also has `id version created_at updated_at`.

- **tracking** job:@job? vehicle:@vehicle? unit:@fleet_unit? device:t authority:@location_authority starts:d ends:d? state:[active|interrupted|ended]
- **position** tracking:@tracking event_key:t captured:d received:d lat:q lon:q accuracy_m:q? source:t
- **custody** vehicle:@vehicle opened:d returned:d? state:[pending|held|returned]
- **handover** custody:@custody job:@job kind:[pickup|workshop|partner|internal|return] from_party:t to_party:t location:t captured:d lat:q? lon:q? pin_at:d? mileage:i? fuel_pct:i? exterior:t? interior:t? damage:t? belongings:t? keys:t? note:t? verifier:@staff? verified_at:d? digest:t? exception:@exception_record? state:[draft|pending|verified|returned]
- **signature** handover:@handover signer:@principal? party:t capacity:[customer|field|custodian|representative] proof:@asset digest:t signed_at:d
- **leg** job:@job custody:@custody dispatch:@dispatch? kind:[pickup|transfer|delivery] mode:[drive|tow|transporter] origin:t destination:t offer:@fee_offer? departure:@handover? arrival:@handover? planned:d started:d? finished:d? state:[planned|authorized|moving|arrived|completed|cancelled]
- **location_authority** vehicle:@vehicle? unit:@fleet_unit? device:t authority:t authorized_by:@staff start_at:d end_at:d?
