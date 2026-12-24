# 03 Customer and vehicle

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /customers` · CS,Ops · in `actor:@principal?` · → `*Record_customer` · Registered vehicle owner profile
- `POST /customers` · CS · in `full_name:t phone:phone email:t? challenge_id:u` · → `Receipt` · Customer completes OTP directly. Create or return existing identity, never expose credentials to agent
- `GET /customers/{id}` · CS,Ops · → `Record_customer`
- `GET /customers/{id}/contact` · CS,Ops · → `customer.id,full_name phone:phone email:t?` · Authorized customer service and assigned Operations only
- `POST /customers/{id}/deactivate` · SA · in `case_id:u` · → `Receipt` · Require approved review with resolved jobs and balances. Revoke access while preserving protected history
- `GET /interactions` · CS,Ops · in `customer:@customer? request:@request? job:@job? agent:@staff?` · → `*Record_interaction` · CRM log and follow-up queue
- `POST /interactions` · CS,Ops · in `customer:@customer? request:@request? job:@job? channel:phone/app/whatsapp direction:inbound/outbound occurred:d summary:t outcome:t follow_up:d? visibility:team/related` · → `Receipt` · CRM log and follow-up queue
- `GET /interactions/{id}` · CS,Ops · → `Record_interaction`
- `POST /interactions/{id}/complete` · CS · in `outcome:t` · → `Receipt` · Close scheduled follow-up
- `GET /ownerships` · CS,SA · in `customer:@customer? vehicle:@vehicle? verified_by:@staff? consent:@asset?` · → `*Record_ownership` · Effective relationship with consent evidence
- `GET /ownerships/{id}` · CS,SA · → `Record_ownership`
- `POST /references/{id}/merge` · SA · in `family:t survivor:u reason:t` · → `Receipt` · Check unique keys and preserve all financial history
- `GET /vehicles` · CS,Technical · in `make:@lookup? model:@lookup? color:@lookup?` · → `*Record_vehicle` · One record per normalized registration plate
- `POST /vehicles` · Customer,CS · in `make:u model:u model_year:i plate:t color:u? vin:t? mileage:i? declaration:b customer_id:u?` · → `Receipt` · Register declared ownership or return duplicate without revealing owner
- `GET /vehicles/{id}` · CS,Technical · → `Record_vehicle`
- `PATCH /vehicles/{id}` · Customer,Technical · in `color:u? vin:t? mileage:i? notes:t?` · → `Receipt` · Technical notes restricted to staff. Verify current owner relationship
- `GET /vehicles/{id}/technical` · Technical · → `vehicle.id,notes,mileage,vin` · Assigned technical staff only
- `POST /vehicles/{id}/transfer` · SA · in `new_customer:u consent:u shared_jobs:ids effective_at:d` · → `Receipt` · Preserve previous financial identity and evidence

## Mobile only (never call from the portal)

`GET /addresses`, `POST /addresses`, `GET /addresses/{id}`, `POST /addresses/{id}/archive`, `GET /me/deletion`, `POST /me/deletion`, `POST /me/phone`, `GET /me/profile`, `PATCH /me/profile`, `GET /me/representations`, `GET /me/vehicles`, `POST /representatives/{id}/revoke`, `POST /requests/{id}/delegate`, `GET /vehicles/{id}/history`, `POST /representatives/prepare`

## Records

Every record also has `id version created_at updated_at`.

- **customer** actor:@principal full_name:t source:[app|call_center|field] registered_at:d
- **address** customer:@customer label:t detail:t contact:t? phone:phone? lat:q? lon:q? preferred:b
- **vehicle** make:@lookup model:@lookup model_year:i plate:t normalized_plate:t color:@lookup? vin:t? mileage:i? notes:t?
- **ownership** customer:@customer vehicle:@vehicle starts:d ends:d? declaration:d verified_by:@staff? consent:@asset?
- **history_share** ownership:@ownership original_job:@job consent:@asset
- **representative** owner:@customer request:@request name:t phone:phone delegate:@principal? can_request:b pickup:b collection:b authorized_at:d revoked_at:d?
- **interaction** customer:@customer? request:@request? job:@job? agent:@staff channel:[phone|app|whatsapp] direction:[inbound|outbound] occurred:d summary:t outcome:t follow_up:d? visibility:[team|related] completed:d?
- **delegation_intent** owner:@customer vehicle:@vehicle name:t phone:phone pickup:b collection:b request:@request? revoked:d?
