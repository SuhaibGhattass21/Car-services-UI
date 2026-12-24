# 09 Technical and partners

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /compatibilities` · Proc · in `provider:@provider? make:@lookup? model:@lookup? category:@lookup?` · → `*Record_compatibility` · Supplier and vehicle make index
- `POST /compatibilities` · Proc · in `provider:@provider make:@lookup model:@lookup? category:@lookup? specification:t?` · → `Receipt` · Supplier and vehicle make index
- `GET /compatibilities/{id}` · Proc · → `Record_compatibility`
- `GET /diagnoses` · Technical,Workshop · in `work:@work_order? workshop:@provider? author:@staff? form:@submission? state:draft/submitted/validated/returned/reassigned?` · → `*Record_diagnosis` · Versioned findings before scope approval
- `POST /diagnoses` · Technical,Workshop · in `work:@work_order workshop:@provider? form:@submission symptoms:t findings:t components:a proposed:t labor:m severity:t eta:d notes:t?` · → `Receipt` · Versioned findings before scope approval
- `GET /diagnoses/{id}` · Technical,Workshop · → `Record_diagnosis`
- `GET /diagnoses/{id}/cost` · Technical,Finance · → `diagnosis.id,labor` · Department-relevant labor only
- `POST /diagnoses/{id}/decide` · Technical,Ops · in `decision:validate/return/reassign reason:t?` · → `Receipt` · Authorized supervisor only. Return for correction or workshop selection
- `POST /diagnoses/{id}/revise` · Technical,Workshop · in `form:u findings:t proposed:t labor:m reason:t` · → `Receipt` · Preserve returned version before resubmission
- `POST /diagnoses/{id}/submit` · Technical · → `Receipt` · Freeze findings for supervisor validation
- `GET /diagnoses/{id}/technical-review` · Ops · → `diagnosis.id,work,findings,components,proposed,severity,state` · Authorized supervisor only. Suppress labor cost
- `GET /jobs/{id}/sourcing` · Finance,Proc · → `*supplier_offer.id,part,provider,cost,available,valid_until` · Authorized linked offers for pricing with no margin
- `GET /partners/availability` · Workshop,Ops,Technical · in `make:u?` · → `*provider.id,kind,capabilities,availability` · Search authorized capabilities without financial terms
- `GET /providers` · Proc,Ops · in `contract:@asset?` · → `*Record_provider` · Directory only for internal and external fulfillment
- `POST /providers` · Proc · in `name:t kind:workshop/supplier/tow internal:b phone:phone address:t lat:lat? lon:lon? contacts:j capabilities:a pricing:t? terms:t? contract:@asset? availability:t? active:b` · → `Receipt` · Directory only for internal and external fulfillment
- `GET /providers/{id}` · Proc,Ops · → `Record_provider`
- `GET /providers/{id}/commercial` · Finance,Proc · → `provider.id,pricing,terms,contract` · Authorized supplier or payable scope only
- `GET /repair-logs` · Tech,Workshop · in `work:@work_order? technician:@staff? provider:@provider?` · → `*Record_repair_log` · Actual work, functional tests and outcome
- `POST /repair-logs` · Tech,Workshop · in `work:@work_order provider:@provider? performed:t tests:t result:pass/fail/na completed:d rating:i? outcome:t?` · → `Receipt` · Actual work, functional tests and outcome
- `GET /repair-logs/{id}` · Tech,Workshop · → `Record_repair_log`
- `GET /reservations` · Workshop · in `work:@work_order? resource:@resource? state:booked/released/cancelled?` · → `*Record_reservation` · Exclusive time allocation for an internal work order
- `POST /reservations` · Workshop · in `work:@work_order resource:@resource starts:d ends:d priority:i` · → `Receipt` · Exclusive time allocation for an internal work order
- `GET /reservations/{id}` · Workshop · → `Record_reservation`
- `POST /reservations/{id}/cancel` · Workshop · in `reason:t` · → `Receipt` · Cancel unused booking and free associated capacity
- `POST /reservations/{id}/release` · Workshop · in `reason:t` · → `Receipt` · End occupancy without cancelling work
- `GET /resources` · Workshop · in `workshop:@provider? staff:@staff?` · → `*Record_resource` · Workshop bay, technician or tool
- `POST /resources` · Workshop · in `workshop:@provider kind:bay/technician/equipment staff:@staff? label:t specialty:t available:b` · → `Receipt` · Workshop bay, technician or tool
- `GET /resources/{id}` · Workshop · → `Record_resource`
- `POST /work-orders/{id}/assign` · Ops · in `workshop:u reason:t?` · → `Receipt` · Record assignment and prior workshop. Coordinate sequential transfer
- `GET /work-orders/{id}/feedback` · OpsManager,Ops,SA · in `job:@job? item:@request_item? workshop:@provider? correction_of:@work_order? failed_qc:@qc_report? state:pending/authorized/in_progress/completed/cancelled?` · → `*Record_internal_feedback` · Designated Operations readers or authorized Super Admin oversight only
- `POST /work-orders/{id}/feedback` · Workshop,Technical · in `workshop:u findings:t recommendations:t? evidence:ids?` · → `Receipt` · Restricted submission. No read privilege implied
- `GET /work-orders/{id}/specification` · Workshop,Technical,Proc · → `*quote_line.id,work,part,description,qty,unit,brand,condition` · Only authorized work scope. No margin
- `POST /work-orders/{id}/transition` · Workshop,Tech,Ops · in `event:authorize/start/complete/cancel evidence:ids? reason:t?` · → `Receipt` · Check exact scope, approvals, holds and tests. Completion queues QC

## Records

Every record also has `id version created_at updated_at`.

- **provider** name:t kind:[workshop|supplier|tow] internal:b phone:phone address:t lat:q? lon:q? contacts:j capabilities:j pricing:t? terms:t? contract:@asset? availability:t? rating:q? active:b
- **compatibility** provider:@provider make:@lookup model:@lookup? category:@lookup? specification:t?
- **resource** workshop:@provider kind:[bay|technician|equipment] staff:@staff? label:t specialty:t available:b
- **reservation** work:@work_order resource:@resource starts:d ends:d priority:i state:[booked|released|cancelled]
- **diagnosis** work:@work_order workshop:@provider? author:@staff form:@submission symptoms:t findings:t components:j proposed:t labor:m severity:t eta:d notes:t? state:[draft|submitted|validated|returned|reassigned]
- **repair_log** work:@work_order technician:@staff provider:@provider? performed:t tests:t result:[pass|fail|na] completed:d rating:i? outcome:t?
- **internal_feedback** work:@work_order workshop:@provider author:@staff findings:t recommendations:t? recorded:d
