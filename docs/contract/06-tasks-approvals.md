# 06 Routing and approvals

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /approvals` · Manager,SA · in `department:@department? voter:@staff?` · → `*Record_approval` · Immutable vote on a specific record revision
- `POST /approvals` · Manager,SA,Finance,Technical,Ops,QC · in `target_type:t target:u revision:i action:t decision:approve/reject reason:t?` · → `Receipt` · Resolve server-side capacity, require different principals for sensitive action
- `GET /approvals/{id}` · Manager,SA · → `Record_approval`
- `GET /exception-records` · Manager,SA · in `requester:@staff? evidence:@asset? state:pending/approved/rejected/applied?` · → `*Record_exception_record` · Override request or controlled privileged operation
- `POST /exception-records` · Manager,SA · in `target_type:t target:u revision:i action:t reason:t evidence:@asset?` · → `Receipt` · Override request or controlled privileged operation
- `GET /exception-records/{id}` · Manager,SA · → `Record_exception_record`
- `POST /exception-records/{id}/apply` · Manager,SA · → `Receipt` · Require relevant manager for missing pin or photo. D04 sensitive actions require two independent votes. Apply once
- `POST /records/{id}/archive` · SA · in `target_type:t reason:t` · → `Receipt` · Supported master data only. Block broken active references
- `PATCH /records/{id}/metadata` · Employee · in `target_type:t changes:j` · → `Receipt` · Allow-listed directory labels and contact details only. No workflow state, prices or grants
- `GET /tasks` · Employee · in `department:@department? role:@role? request:@request? job:@job? work:@work_order? owner:@staff? state:queued/claimed/submitted/approved/returned/cancelled?` · → `*Record_task` · Department queue item with exclusive claimant
- `GET /tasks/{id}` · Employee · → `Record_task`
- `POST /tasks/{id}/cancel` · Manager · in `reason:t` · → `Receipt` · Stop invalid task and its dependent route while preserving completed evidence
- `POST /tasks/{id}/claim` · Employee · → `Receipt` · Atomic exclusive claim within eligible role, workload and availability
- `POST /tasks/{id}/parallel` · Ops · in `successor:u` · → `Receipt` · Record parallel authorization without bypassing dependencies
- `POST /tasks/{id}/reassign` · Manager · in `staff:u reason:t` · → `Receipt` · Eligible employee of same department
- `POST /tasks/{id}/route` · Manager,SA · in `decision:approve/return reason:t?` · → `Receipt` · Validate acting authority. Return to queue or emit successor once
- `POST /tasks/{id}/submit` · Employee · in `result_id:u` · → `Receipt` · Current claimant only
- `GET /transitions` · Manager · in `actor:@principal?` · → `*Record_transition` · State change history and elapsed time reporting
- `GET /transitions/{id}` · Manager · → `Record_transition`

## Records

Every record also has `id version created_at updated_at`.

- **task** department:@department role:@role request:@request? job:@job? work:@work_order? kind:t target_type:t target:u owner:@staff? claimed:d? due:d? finished:d? state:[queued|claimed|submitted|approved|returned|cancelled]
- **task_link** predecessor:@task successor:@task mode:[required|parallel] authorized_by:@staff?
- **approval** target_type:t target:u revision:i action:t department:@department voter:@staff capacity:[manager|acting|super|technical|finance|operations|qc] decision:[approve|reject] reason:t? voted_at:d
- **exception_record** target_type:t target:u revision:i action:t requester:@staff reason:t evidence:@asset? state:[pending|approved|rejected|applied]
- **transition** target_type:t target:u previous:t? current:t reason:t? actor:@principal? occurred:d correlation:u
