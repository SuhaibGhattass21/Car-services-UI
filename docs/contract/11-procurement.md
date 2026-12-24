# 11 Procurement

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `POST /purchases/{id}/revise` · Proc · in `lines:orders reason:t` · → `Receipt` · Cost changes require renewed review
- `GET /consumptions` · Workshop,Tech · in `work:@work_order? movement:@movement? technician:@staff?` · → `*Record_consumption` · Actual use by technical or field staff
- `POST /consumptions` · Workshop,Tech · in `work:@work_order movement:@movement? description:t qty:q unit:t` · → `Receipt` · Actual use by technical or field staff
- `GET /consumptions/{id}` · Workshop,Tech · → `Record_consumption`
- `GET /movements` · Proc · in `line:@purchase_line? work:@work_order? receiver:@staff? original:@movement?` · → `*Record_movement` · Immutable quantity receipt, issue, supplier return or replacement
- `GET /movements/{id}` · Proc · → `Record_movement`
- `GET /part-requests` · Proc,Technical · in `work:@work_order? requested_by:@staff? state:requested/sourcing/unavailable/available/ordered/issued/cancelled?` · → `*Record_part_request` · Free-text requirement with work-order context
- `POST /part-requests` · Technical · in `work:@work_order description:t qty:q unit:t specification:t condition:t brand:t? notes:t? needed:d?` · → `Receipt` · Free-text requirement with work-order context
- `GET /part-requests/{id}` · Proc,Technical · → `Record_part_request`
- `POST /part-requests/{id}/availability` · Proc · in `state:unavailable/available offer:u?` · → `Receipt` · Apply or release parts hold only for valid specification
- `POST /part-requests/{id}/cancel` · Proc,Technical · in `reason:t` · → `Receipt` · Stop uncommitted sourcing. Resolve delivered goods separately
- `GET /purchase-lines` · Proc,Finance · in `purchase:@purchase? quote_line:@quote_line?` · → `*Record_purchase_line` · Ordered item linked to a quote for job buying
- `GET /purchase-lines/{id}` · Proc,Finance · → `Record_purchase_line`
- `GET /purchase-lines/{id}/balance` · Proc,Workshop · → `received:q issued:q returned:q available:q` · Matched job only. Quantity excludes reversed issues
- `POST /purchase-lines/{id}/movements` · Proc · in `kind:receive/issue/return/replacement/reverse_issue qty:q work:u? source:t destination:t original:u? reason:t? evidence:ids?` · → `Receipt` · Serialize quantity changes, enforce approved work and no negative balances
- `GET /purchases` · Proc,Finance · in `job:@job? department:@department? provider:@provider? state:draft/approved/ordered/partial/received/closed/cancelled?` · → `*Record_purchase` · Separate job and company-use orders
- `POST /purchases` · Proc · in `kind:job/internal job:u? department:u? provider:u location:t terms:t lines:orders` · → `Receipt` · Separate internal expenses from job buying
- `GET /purchases/{id}` · Proc,Finance · → `Record_purchase`
- `POST /purchases/{id}/authorize` · ProcManager · → `Receipt` · Validate scope and cost against approved lines, require reapproval on overrun
- `POST /purchases/{id}/cancel` · ProcManager · in `reason:t` · → `Receipt` · Uncommitted draft only. No supplier payment or movement reversal
- `POST /purchases/{id}/close` · Proc · in `reason:t?` · → `Receipt` · Reconcile receipts and outstanding returns
- `GET /purchases/{id}/manager-view` · ProcManager · → `purchase.id,kind,provider,job,department,state lines:orders` · Purchase cost and authority before review
- `POST /purchases/{id}/order` · Proc · → `Receipt` · Recheck PO, customer OTP and deposit gates for job purchases
- `GET /supplier-offers` · Proc · in `part:@part_request? provider:@provider?` · → `*Record_supplier_offer` · Nonbinding cost and availability
- `POST /supplier-offers` · Proc · in `part:@part_request provider:@provider cost:m available:q valid_until:d? terms:t?` · → `Receipt` · Nonbinding cost and availability
- `GET /supplier-offers/{id}` · Proc · → `Record_supplier_offer`

## Records

Every record also has `id version created_at updated_at`.

- **part_request** work:@work_order description:t qty:q unit:t specification:t condition:t brand:t? notes:t? requested_by:@staff needed:d? state:[requested|sourcing|unavailable|available|ordered|issued|cancelled]
- **supplier_offer** part:@part_request provider:@provider cost:m available:q valid_until:d? terms:t?
- **purchase** ref:t kind:[job|internal] job:@job? department:@department? provider:@provider location:t terms:t total:m revision:i state:[draft|approved|ordered|partial|received|closed|cancelled]
- **purchase_line** purchase:@purchase quote_line:@quote_line? description:t qty:q unit:t cost:m
- **movement** line:@purchase_line work:@work_order? kind:[receive|issue|return|replacement|reverse_issue] qty:q source:t destination:t receiver:@staff occurred:d reason:t? original:@movement?
- **consumption** work:@work_order movement:@movement? description:t qty:q unit:t technician:@staff
