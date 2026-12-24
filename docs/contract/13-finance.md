# 13 Customer finance

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /adjustments` · FinanceManager,SA · in `invoice:@invoice? payment:@payment? evidence:@asset? state:requested/approved/paid/applied/rejected?` · → `*Record_adjustment` · Dual-authorized debit, credit or refund
- `POST /adjustments` · Finance · in `kind:refund/credit/debit payment:u? invoice:u? amount:m reason:t destination:t?` · → `Receipt` · Initiate dual review. Verify original payment account for refund
- `GET /adjustments/{id}` · FinanceManager,SA · → `Record_adjustment`
- `POST /adjustments/{id}/apply` · Finance · in `proof:u?` · → `Receipt` · Lock matching balance and check D04 and required customer approvals
- `GET /allocations` · Finance · in `payment:@payment? invoice_line:@invoice_line? component:@fee_component? quote:@quotation? reversed_by:@allocation?` · → `*Record_allocation` · Verified funds applied to one source
- `GET /allocations/{id}` · Finance · → `Record_allocation`
- `GET /cash-batches` · Finance · in `agent:@staff? reviewer:@staff? state:submitted/disputed/settled?` · → `*Record_cash_batch` · Daily field cashier settlement
- `GET /cash-batches/{id}` · Finance · → `Record_cash_batch`
- `POST /cash-batches/{id}/settle` · Finance · in `decision:settle/dispute reason:t?` · → `Receipt` · Reconcile daily batch separately from customer payment
- `GET /invoice-lines` · Finance · in `invoice:@invoice? quote_line:@quote_line? component:@fee_component?` · → `*Record_invoice_line` · Approved customer charge origin and snapshot
- `GET /invoice-lines/{id}` · Finance · → `Record_invoice_line`
- `GET /invoices` · Finance · in `job:@job? previous:@invoice? state:draft/issued/superseded/settled?` · → `*Record_invoice` · Versioned operational statement per job
- `GET /invoices/{id}` · Finance · → `Record_invoice`
- `POST /invoices/{id}/issue` · Finance · → `Receipt` · Freeze invoice version. Deduct allocated verified funds once
- `GET /invoices/{id}/receipt` · Customer,Finance · → `invoice.id,ref,revision,total,currency payments:receipt_lines` · Verified settled amounts only for authorized holder
- `GET /invoices/{id}/summary` · Customer,Finance · → `invoice.id,ref,job,revision,issued,currency,discount,taxes,total,state paid:m outstanding:m lines:bill` · Own statement and payment reconciliation
- `POST /jobs/{id}/invoices` · Finance · in `previous:u? source_lines:ids fee_components:ids reason:t?` · → `Receipt` · Rebuild authorized charges, validate uniqueness and calculate outstanding
- `GET /payments` · Finance · in `request:@request? job:@job? receiver:@staff? proof:@asset? verifier:@staff? state:pending/verified/rejected?` · → `*Record_payment` · Cash or manually verified InstaPay tender
- `POST /payments` · Customer,Finance,Cashier,Collector · in `request:u job:u? method:cash/instapay amount:m payer:t transaction_ref:t? proof:u? received:d` · → `Receipt` · Cash restricted to authorized collectors. Require proof and reference for InstaPay
- `GET /payments/{id}` · Finance · → `Record_payment`
- `POST /payments/{id}/allocate` · Finance · in `allocations:allocs` · → `Receipt` · Reconcile approved charges and residual credit without duplicating deposit
- `POST /payments/{id}/verify` · Finance · in `decision:verify/reject reason:t? allocations:allocs?` · → `Receipt` · Check original transaction, duplicate warnings and allocation sums. Recompute conversion gate

## Mobile only (never call from the portal)

`POST /cash-batches`, `GET /cash-batches/{id}/summary`, `GET /payments/{id}/status`

## Records

Every record also has `id version created_at updated_at`.

- **invoice** ref:t revision:i job:@job previous:@invoice? issued:d? currency:t discount:m taxes:m total:m state:[draft|issued|superseded|settled]
- **invoice_line** invoice:@invoice quote_line:@quote_line? component:@fee_component? description:t qty:q price:m discount:m total:m
- **payment** request:@request job:@job? method:[cash|instapay] amount:m currency:t payer:t receiver:@staff? transaction_ref:t? proof:@asset? received:d verifier:@staff? verified:d? rejection:t? state:[pending|verified|rejected]
- **allocation** payment:@payment invoice_line:@invoice_line? component:@fee_component? quote:@quotation? amount:m reversed_by:@allocation?
- **adjustment** invoice:@invoice? payment:@payment? kind:[refund|credit|debit] amount:m reason:t destination:t? evidence:@asset? state:[requested|approved|paid|applied|rejected]
- **cash_batch** agent:@staff day:date expected:m actual:m variance:m reviewer:@staff? reason:t? state:[submitted|disputed|settled]
- **cash_entry** batch:@cash_batch payment:@payment
