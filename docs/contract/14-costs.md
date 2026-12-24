# 14 Operational costs

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /expenses` · Finance · in `job:@job? purchase:@purchase? provider:@provider? category:@lookup? evidence:@asset? state:draft/approved/disputed/void?` · → `*Record_expense` · Incurred direct cost or internal expense
- `POST /expenses` · Finance · in `job:@job? purchase:@purchase? provider:@provider? payee:t category:@lookup amount:m incurred:d due:d? document:t? evidence:@asset?` · → `Receipt` · Incurred direct cost or internal expense
- `GET /expenses/{id}` · Finance · → `Record_expense`
- `POST /expenses/{id}/approve` · FinanceManager · → `Receipt` · Validate evidence, prevent duplicate recognition
- `POST /expenses/{id}/dispute` · Finance · in `reason:t` · → `Receipt` · Place unapproved evidence under review
- `POST /expenses/{id}/void` · FinanceManager · in `reason:t` · → `Receipt` · Void unapproved or disputed expense only and preserve history
- `GET /settlements` · Finance · in `provider:@provider? proof:@asset? state:pending/approved/paid/reversed?` · → `*Record_settlement` · Payment or advance to a partner
- `POST /settlements` · Finance · in `provider:u? payee:t amount:m method:t reference:t items:matches?` · → `Receipt` · Create advance or payable settlement
- `GET /settlements/{id}` · Finance · → `Record_settlement`
- `POST /settlements/{id}/approve` · FinanceManager · → `Receipt` · Require matched obligations or approved advance
- `POST /settlements/{id}/pay` · Finance · in `proof:u paid_at:d` · → `Receipt` · Check manager authorization, amount and supporting evidence
- `POST /settlements/{id}/reverse` · FinanceManager · in `exception_id:u proof:u reason:t` · → `Receipt` · Require D04 on paid reversal. Preserve original payment and evidence

## Records

Every record also has `id version created_at updated_at`.

- **expense** job:@job? purchase:@purchase? provider:@provider? payee:t category:@lookup amount:m incurred:d due:d? document:t? evidence:@asset? state:[draft|approved|disputed|void]
- **settlement** provider:@provider? payee:t amount:m method:t paid_at:d? proof:@asset? reference:t state:[pending|approved|paid|reversed]
- **settlement_item** settlement:@settlement expense:@expense amount:m
