# 02 Workforce

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /attendance` · Manager,HR · in `shift:@shift? reviewer:@staff? state:open/submitted/approved/returned?` · → `*Record_attendance` · Reviewed work interval
- `GET /attendance/{id}` · Manager,HR · → `Record_attendance`
- `POST /attendance/{id}/check-out` · Employee · → `Receipt` · Close own open interval for review
- `POST /attendance/{id}/correct` · Employee · in `check_in:d check_out:d reason:t` · → `Receipt` · Correct returned attendance only and resubmit to manager
- `POST /attendance/{id}/review` · Manager · in `decision:approve/return reason:t?` · → `Receipt` · Check direct management relationship
- `GET /delegations` · SA · in `department:@department? manager:@staff? delegate:@staff?` · → `*Record_delegation` · Time limited acting manager assignment
- `POST /delegations` · SA · in `department:@department manager:@staff delegate:@staff starts:d ends:d reason:t` · → `Receipt` · Time limited acting manager assignment
- `GET /delegations/{id}` · SA · → `Record_delegation`
- `GET /evaluations` · Manager · in `staff:@staff? reviewer:@staff?` · → `*Record_evaluation` · Manager assessment tied to measured throughput
- `POST /evaluations` · Manager · in `staff:@staff starts:date ends:date comments:t` · → `Receipt` · Manager assessment tied to measured throughput
- `GET /evaluations/{id}` · Manager · → `Record_evaluation`
- `GET /leave-requests` · Employee · in `staff:@staff? reviewer:@staff? state:pending/approved/rejected/cancelled?` · → `*Record_leave_request` · Absence blocks scheduling when approved
- `POST /leave-requests` · Employee · in `staff:@staff starts:d ends:d category:t reason:t?` · → `Receipt` · Absence blocks scheduling when approved
- `GET /leave-requests/{id}` · Employee · → `Record_leave_request`
- `POST /leave-requests/{id}/decide` · Manager · in `decision:approve/reject reason:t?` · → `Receipt` · Recheck active assignments and notify manager
- `POST /leave-requests/{id}/withdraw` · Employee · in `reason:t` · → `Receipt` · Only own pending request
- `GET /me/attendance` · Employee · → `*attendance.id,shift,check_in,check_out,state` · Read own intervals for checkout
- `GET /me/roster` · Employee · in `starts:d ends:d` · → `*shift.id,starts,ends,state` · Only current employee including assigned field staff
- `GET /me/training` · Employee · → `*training.id,category,skill,completed,expires,state` · Assigned training only
- `GET /shifts` · HR,Manager · in `staff:@staff? state:planned/active/completed/cancelled?` · → `*Record_shift` · Employee availability window
- `POST /shifts` · HR,Manager · in `staff:@staff starts:d ends:d` · → `Receipt` · Employee availability window
- `GET /shifts/{id}` · HR,Manager · → `Record_shift`
- `POST /shifts/{id}/cancel` · HR,Manager · in `reason:t` · → `Receipt` · Check conflicts and return assigned work for reassignment
- `POST /shifts/{id}/check-in` · Employee · → `Receipt` · Derive attendance from own shift and server clock
- `GET /staff` · HR · in `actor:@principal? department:@department? manager:@staff?` · → `*Record_staff` · Personnel and restricted field contractors
- `POST /staff` · HR · in `actor:@principal employee_no:t full_name:t phone:phone contact:t? department:@department manager:@staff? job_title:t employment:employee/contractor start_date:date end_date:date? active:b` · → `Receipt` · Personnel and restricted field contractors
- `GET /staff/{id}` · HR · → `Record_staff`
- `POST /staff/{id}/suspend` · HR,SA · in `reason:t` · → `Receipt` · Revoke sessions, clear assignments and requeue claimed tasks
- `GET /trainings` · HR · in `staff:@staff? proof:@asset? verifier:@staff? state:assigned/completed/verified/expired?` · → `*Record_training` · Onboarding, competency and certification history
- `POST /trainings` · HR · in `staff:@staff category:onboarding/training/certificate/qualification skill:t trainer:t? completed:d? expires:d? proof:@asset?` · → `Receipt` · Onboarding, competency and certification history
- `GET /trainings/{id}` · HR · → `Record_training`
- `POST /trainings/{id}/complete` · Employee · in `proof:u? completed:d` · → `Receipt` · Record own completion pending independent verification
- `POST /trainings/{id}/verify` · HR · → `Receipt` · Check proof and expiry

## Records

Every record also has `id version created_at updated_at`.

- **staff** actor:@principal employee_no:t full_name:t phone:phone contact:t? department:@department manager:@staff? job_title:t employment:[employee|contractor] start_date:date end_date:date? active:b
- **shift** staff:@staff starts:d ends:d state:[planned|active|completed|cancelled]
- **attendance** shift:@shift check_in:d check_out:d? reviewer:@staff? state:[open|submitted|approved|returned]
- **leave_request** staff:@staff starts:d ends:d category:t reason:t? reviewer:@staff? state:[pending|approved|rejected|cancelled]
- **training** staff:@staff category:[onboarding|training|certificate|qualification] skill:t trainer:t? completed:d? expires:d? proof:@asset? verifier:@staff? state:[assigned|completed|verified|expired]
- **evaluation** staff:@staff reviewer:@staff starts:date ends:date task_count:i comments:t
- **delegation** department:@department manager:@staff delegate:@staff starts:d ends:d reason:t
