# 05 Requests and jobs

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /appointments` · CS,Ops · in `request:@request? assigned:@staff? state:requested/confirmed/rescheduled/cancelled/completed?` · → `*Record_appointment` · Preferred and confirmed visit with capacity decision
- `GET /appointments/{id}` · CS,Ops · → `Record_appointment`
- `POST /appointments/{id}/complete` · Ops · → `Receipt` · Verify the scheduled visit took place
- `POST /appointments/{id}/confirm` · Ops · in `confirmed:d assigned:u?` · → `Receipt` · Revalidate shift and conflicts
- `POST /appointments/{id}/reschedule` · Customer,Ops · in `requested:d reason:t` · → `Receipt` · Apply cancellation cut-off to self-service
- `POST /call-center/emergencies` · CS · in `phone:phone name:t vehicle:car issue:t address:t? lat:lat? lon:lon? service_ids:ids triage:risk` · → `Receipt` · Require address or complete pin. Verify contact separately. Never confirm fees on behalf of the caller
- `GET /fee-components` · Ops,Finance · in `offer:@fee_offer? service:@service?` · → `*Record_fee_component` · Disclosed charge item
- `GET /fee-components/{id}` · Ops,Finance · → `Record_fee_component`
- `GET /fee-offers` · Ops,Finance · in `request:@request? policy:@policy? proposed_by:@staff? approved_by:@staff? accepted_by:@principal? challenge:@challenge? state:draft/approved/published/accepted/rejected/superseded?` · → `*Record_fee_offer` · Versioned charge before dispatch or later transport
- `GET /fee-offers/{id}` · Ops,Finance · → `Record_fee_offer`
- `POST /fee-offers/{id}/publish` · Ops · → `Receipt` · Publish only approved version
- `POST /fee-offers/{id}/review` · Finance · in `decision:approve/return charges:charges? deposit:m? reason:t?` · → `Receipt` · Preserve proposed values. Revision on edit
- `GET /job-holds` · Ops,Technical,Finance,Proc · in `request:@request? job:@job? work:@work_order? department:@department? cleared_by:@staff?` · → `*Record_job_hold` · Independent blocker with reason and clearing authority
- `GET /job-holds/{id}` · Ops,Technical,Finance,Proc · → `Record_job_hold`
- `POST /job-holds/{id}/clear` · Ops,Proc,Finance,QC,Technical · in `evidence:t` · → `Receipt` · Owning department only after prerequisites revalidated
- `GET /jobs` · Ops,CS,Finance,Technical,QC · in `request:@request? vehicle:@vehicle? owner:@customer? coordinator:@staff? initial_offer:@fee_offer? custody:@custody? state:confirmed/active/ready/released/closed/terminated?` · → `*Record_job` · Confirmed engagement with separate commercial records
- `GET /jobs/{id}` · Ops,CS,Finance,Technical,QC · → `Record_job`
- `POST /jobs/{id}/close` · Ops · → `Receipt` · Check work, QC, funds and applicable return. Trigger feedback invitation
- `POST /jobs/{id}/hold` · Ops,Proc,Finance,QC,Technical · in `reason:t next_action:t work:u?` · → `Receipt` · Independent blocker with owning department
- `POST /jobs/{id}/linked` · Ops · in `service_ids:ids reason:t` · → `Receipt` · Create linked request with existing vehicle and ownership. Separate commercials
- `POST /jobs/{id}/reclassify` · Ops · in `item:u service:u reason:t` · → `Receipt` · Same request with history. Requote affected scope
- `POST /jobs/{id}/reopen` · Manager · in `exception_id:u` · → `Receipt` · Require applied D04 authorization and preserve prior closing snapshot
- `POST /jobs/{id}/terminate` · Ops · in `reason:t` · → `Receipt` · Stop future work and route to Finance and custody resolution
- `POST /jobs/{id}/work-orders` · Ops · in `item:u scope:t workshop:u? due:d?` · → `Receipt` · Pending only, link selected service and preserve item lineage
- `GET /request-items` · CS,Ops · in `request:@request? service:@service? form:@submission?` · → `*Record_request_item` · Selected service and pinned intake definition
- `GET /request-items/{id}` · CS,Ops · → `Record_request_item`
- `GET /requests` · CS,Ops,Finance · in `owner:@customer? vehicle:@vehicle? district:@district? creator:@principal? parent_job:@job? state:submitted/review/fees/held/confirmed/declined/cancelled?` · → `*Record_request` · Intake before commercial confirmation
- `POST /requests` · Customer,Rep,CS · in `customer:u? vehicle:u service_ids:ids issue:t priority:emergency/scheduled method:roadside/onsite/pickup/dropoff/tow/undecided address:t? lat:lat? lon:lon? preferred_at:d? triage:risk? authorization:u?` · → `Receipt` · Require owner or delegate and address or complete pin. Warn on suspected duplicate
- `GET /requests/{id}` · CS,Ops,Finance · → `Record_request`
- `POST /requests/{id}/appointments` · Customer,CS · in `method:pickup/dropoff/onsite requested:d location:t` · → `Receipt` · Record preferred time before confirmation
- `POST /requests/{id}/cancel` · Customer,Ops · in `reason:t` · → `Receipt` · Before pickup or dispatch only. Terminate an existing confirmed job with settlement review. After dispatch Operations uses job termination
- `POST /requests/{id}/classify` · CS · in `district:u hazard:b service_ids:ids note:t` · → `Receipt` · Save intake and submit departmental task
- `POST /requests/{id}/confirm` · Ops · → `Receipt` · Retry idempotent conversion after all gates. Never bypass verification
- `GET /requests/{id}/conversion` · Ops,Finance · → `request.id,state job_id:u? blockers:a` · Never disclose restricted payment details to Operations
- `POST /requests/{id}/decide` · Ops · in `decision:accept/decline reason:t?` · → `Receipt` · Check technical readiness and coverage
- `GET /requests/{id}/items` · Customer,Rep,CS,Ops · → `*request_item.id,request,service,form` · Authorized request only. Link form submissions to the returned item ID
- `POST /requests/{id}/offers` · Ops · in `purpose:initial/transport distance_km:q? fees:charges deposit:m policy:u` · → `Receipt` · Create next draft with disclosed items
- `POST /requests/{id}/triage` · Ops · in `verification:required/complete/unneeded hazard:b notes:t` · → `Receipt` · Retain contact outcome and flags
- `POST /requests/{id}/verify-contact` · CS,Ops · in `method:manual/otp evidence:t` · → `Receipt` · Manual only for call-center emergency. Does not activate account
- `GET /triages` · Ops,CS · in `request:@request? verifier:@staff?` · → `*Record_triage` · Breakdown-specific risk report and operational verification
- `GET /triages/{id}` · Ops,CS · → `Record_triage`
- `GET /work-orders` · Workshop,Ops,Technical,QC · in `job:@job? item:@request_item? workshop:@provider? correction_of:@work_order? failed_qc:@qc_report? state:pending/authorized/in_progress/completed/cancelled?` · → `*Record_work_order` · Executable service or corrective scope
- `GET /work-orders/{id}` · Workshop,Ops,Technical,QC · → `Record_work_order`

## Mobile only (never call from the portal)

`POST /emergency`, `POST /emergency/{id}/contact`, `POST /emergency/{id}/evidence`, `POST /emergency/{id}/resend`, `POST /fee-offers/{id}/accept`, `POST /fee-offers/{id}/decline`, `GET /fee-offers/{id}/summary`, `GET /jobs/{id}/documents`, `GET /jobs/{id}/service-report`, `GET /me/jobs`, `GET /me/requests`, `GET /requests/{id}/appointment`, `GET /requests/{id}/offer`, `POST /requests/{id}/payment-proof`, `GET /requests/{id}/status`

## Records

Every record also has `id version created_at updated_at`.

- **request** ref:t owner:@customer? guest_phone:phone contact_name:t verified_at:d? verification:[otp|manual|pending] vehicle:@vehicle channel:[app|call_center|internal] priority:[emergency|scheduled] hazard:b issue:t district:@district? address:t? lat:q? lon:q? preferred_at:d? method:[roadside|onsite|pickup|dropoff|tow|undecided] creator:@principal? parent_job:@job? state:[submitted|review|fees|held|confirmed|declined|cancelled]
- **request_item** request:@request service:@service detail:t? form:@submission?
- **triage** request:@request starts:[yes|no|unknown|na] smoke:[yes|no|unknown|na] leak:[yes|no|unknown|na] hot:[yes|no|unknown|na] fuel_smell:[yes|no|unknown|na] road_hazard:[yes|no|unknown|na] preference:[onsite|tow|unknown|na] notes:t? verification:[unassessed|required|complete|unneeded] verifier:@staff? verified_at:d?
- **fee_offer** request:@request revision:i purpose:[initial|transport] distance_km:q? fees:m deposit:m reason:t? policy:@policy proposed_by:@staff approved_by:@staff? accepted_by:@principal? accepted_at:d? challenge:@challenge? state:[draft|approved|published|accepted|rejected|superseded]
- **fee_component** offer:@fee_offer service:@service? description:t amount:m
- **job** ref:t request:@request vehicle:@vehicle owner:@customer? coordinator:@staff initial_offer:@fee_offer? custody:@custody? state:[confirmed|active|ready|released|closed|terminated] closed_at:d?
- **work_order** ref:t job:@job item:@request_item workshop:@provider? correction_of:@work_order? failed_qc:@qc_report? scope:t due:d? notes:t? state:[pending|authorized|in_progress|completed|cancelled]
- **job_hold** request:@request job:@job? work:@work_order? department:@department reason:t next_action:t opened:d cleared:d? cleared_by:@staff?
- **appointment** request:@request method:[pickup|dropoff|onsite] requested:d confirmed:d? location:t assigned:@staff? capacity:[pending|available|unavailable] reason:t? state:[requested|confirmed|rescheduled|cancelled|completed]
