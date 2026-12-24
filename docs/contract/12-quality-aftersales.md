# 12 Quality and after-sales

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /claims` · CS · in `support:@support_case? coverage:@warranty? reviewer:@staff? corrective_job:@job?` · → `*Record_claim` · Manual warranty assessment
- `POST /claims` · CS · in `support:@support_case coverage:@warranty? issue:t` · → `Receipt` · Manual warranty assessment
- `GET /claims/{id}` · CS · → `Record_claim`
- `POST /claims/{id}/decide` · Manager · in `decision:accept/reject eligibility:t resolution:t corrective_job:u?` · → `Receipt` · Provider terms control eligibility
- `POST /claims/{id}/review` · Manager · in `eligibility:t` · → `Receipt` · Verify proof and actual provider terms
- `GET /custodies/{id}/release-check` · Ops,Finance,CS · → `allowed:b blockers:a jobs:ids` · Preview only. Recheck under lock at verification
- `GET /deliveries` · CS,Ops · in `custody:@custody? job:@job? leg:@leg? return_event:@handover? state:planned/rescheduled/failed/completed?` · → `*Record_delivery` · Delivery appointment and physical outcome
- `POST /deliveries` · CS,Ops · in `custody:@custody job:@job method:collection/home location:t recipient:t planned:d leg:@leg?` · → `Receipt` · Delivery appointment and physical outcome
- `GET /deliveries/{id}` · CS,Ops · → `Record_delivery`
- `POST /deliveries/{id}/outcome` · CS,Ops · in `event:reschedule/fail/complete planned:d? handover:u? reason:t?` · → `Receipt` · Require verified return for completion. Retain custody on failed delivery
- `POST /jobs/{id}/release` · Ops · → `Receipt` · Non-custody service only after QC and settlement. Custody uses verified return
- `GET /qc-items` · QC,Technical · in `report:@qc_report? criterion:@question?` · → `*Record_qc_item` · Result for one criterion
- `GET /qc-items/{id}` · QC,Technical · → `Record_qc_item`
- `GET /qc-reports` · QC,Ops,Technical · in `work:@work_order? form:@submission? reviewer:@staff?` · → `*Record_qc_report` · Independent inspection and rework decision
- `GET /qc-reports/{id}` · QC,Ops,Technical · → `Record_qc_report`
- `POST /qc-reports/{id}/decide` · QCManager · in `result:pass/fail/conditional` · → `Receipt` · Approved failure creates corrective order and Operations task once
- `POST /qc-reports/{id}/disclose` · QC · in `findings:t` · → `Receipt` · Noncritical documented issue only
- `POST /qc-reports/{id}/route` · QCManager · → `corrective_work:u task:u` · Replay or retrieve automatic assignment on failed QC without duplication
- `GET /release-exceptions` · QC,Technical,Ops · in `report:@qc_report? owner:@customer? state:pending/accepted/declined?` · → `*Record_release_exception` · Noncritical disclosure and owner consent
- `GET /release-exceptions/{id}` · QC,Technical,Ops · → `Record_release_exception`
- `GET /support-cases` · CS,Ops · in `customer:@customer? job:@job? vehicle:@vehicle? handover:@handover? owner:@staff? state:open/review/resolved/closed?` · → `*Record_support_case` · CRM issue, incident, deletion, dispute or callback
- `POST /support-cases` · Customer,CS,Ops,Finance · in `kind:complaint/incident/deletion/ownership/dispute/callback/warranty/other job:u? customer:u? vehicle:u? handover:u? summary:t evidence:ids?` · → `Receipt` · Match reported recurrence, preserve related job and priority determination
- `GET /support-cases/{id}` · CS,Ops · → `Record_support_case`
- `POST /support-cases/{id}/assess` · CS,Ops · in `original_job:u recurring:b notes:t` · → `Receipt` · Confirm relevance and route to priority review without granting warranty
- `POST /support-cases/{id}/close` · CS,Manager · in `outcome:t` · → `Receipt` · Require resolved case and communication record
- `POST /support-cases/{id}/resolve` · CS,Manager,Finance · in `resolution:t` · → `Receipt` · Validate ownership, deletion or dispute dependencies
- `GET /surveys` · CS · in `job:@job?` · → `*Record_survey` · Required invitation with voluntary response
- `GET /surveys/{id}` · CS · → `Record_survey`
- `GET /warranties` · Technical,CS · in `line:@quote_line? provider:@provider? evidence:@asset?` · → `*Record_warranty` · Actual documented provider coverage
- `POST /warranties` · Technical,CS · in `line:@quote_line provider:@provider terms:t starts:d? ends:d? start_event:t exclusions:t? evidence:@asset?` · → `Receipt` · Actual documented provider coverage
- `GET /warranties/{id}` · Technical,CS · → `Record_warranty`
- `POST /work-orders/{id}/qc` · QC · in `form:u method:remote/physical items:checks findings:t evidence:ids` · → `Receipt` · Independent reviewer records service checklist including criticality
- `GET /work-orders/{id}/qc-result` · Ops,Workshop,Technical · → `*qc_report.id,result,critical,findings` · Latest independent inspection and corrective reference via work order

## Mobile only (never call from the portal)

`GET /jobs/{id}/callback-window`, `GET /jobs/{id}/warranties`, `GET /release-exceptions/{id}/summary`, `GET /me/cases`, `POST /release-exceptions/{id}/respond`, `GET /support-cases/{id}/customer-view`, `POST /surveys/{id}/respond`

## Records

Every record also has `id version created_at updated_at`.

- **qc_report** work:@work_order form:@submission method:[remote|physical] reviewer:@staff findings:t critical:b result:[draft|pass|fail|conditional] decided:d?
- **qc_item** report:@qc_report criterion:@question result:[pass|fail|na] critical:b note:t? corrective:t?
- **release_exception** report:@qc_report findings:t owner:@customer accepted:d? state:[pending|accepted|declined]
- **delivery** custody:@custody job:@job method:[collection|home] location:t recipient:t planned:d leg:@leg? return_event:@handover? reason:t? state:[planned|rescheduled|failed|completed]
- **warranty** line:@quote_line provider:@provider terms:t starts:d? ends:d? start_event:t exclusions:t? evidence:@asset?
- **support_case** ref:t customer:@customer? job:@job? vehicle:@vehicle? handover:@handover? kind:[complaint|incident|deletion|ownership|dispute|callback|warranty|other] summary:t priority:b opened:d owner:@staff? resolution:t? state:[open|review|resolved|closed]
- **claim** support:@support_case coverage:@warranty? issue:t reviewer:@staff? eligibility:t? decision:[pending|accepted|rejected] corrective_job:@job? resolution:t?
- **survey** job:@job invited:d score:i? comments:t? responded:d?
- **callback_window** job:@job begins:d ends:d trigger:[handover|closure] policy:@policy?
