# 10 Quotations

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `POST /jobs/{id}/estimate-inputs` · Technical,Proc · in `work:u diagnosis:u? supplier_offers:ids?` · → `Receipt` · Route approved scope and indicative costs to Finance
- `GET /jobs/{id}/estimates` · Finance · → `*diagnosis.id,work,labor,state` · Validated job estimates only
- `GET /jobs/{id}/quote-revisions` · Technical,Ops,Finance · → `*quotation.id,ref,revision,kind,state,expires` · Route drafts without exposing confidential costs
- `POST /jobs/{id}/quotes` · Finance · in `kind:repair/roadside/diagnostic/addon/transport/substitution previous:u? offer:u? policy:u terms:t expires:d deposit:m lines:lines` · → `Receipt` · Freeze cost and selling snapshot from authorized inputs. Recalculate totals
- `GET /quotations` · Finance · in `job:@job? previous:@quotation? policy:@policy? offer:@fee_offer? state:draft/review/approved/published/accepted/declined/expired/invalidated?` · → `*Record_quotation` · Commercial version approved by customer OTP
- `GET /quotations/{id}` · Finance · → `Record_quotation`
- `POST /quotations/{id}/discount` · SA · in `amount:m reason:t` · → `Receipt` · Every discount needs approval. Supersede published quotes
- `POST /quotations/{id}/expire` · Ops · → `Receipt` · Idempotent expiry check, same as scheduled worker
- `POST /quotations/{id}/invalidate` · Ops,Technical,Finance,Proc · in `reason:t` · → `Receipt` · Invalidate pending version for changed availability, price or scope
- `GET /quotations/{id}/publication` · Ops,Technical · → `quotation.id,job,revision,state,expires` · Publish routing only. No internal margin
- `POST /quotations/{id}/publish` · Ops · → `Receipt` · Check validity and freeze quote digest
- `POST /quotations/{id}/review` · Finance · in `decision:approve/return reason:t?` · → `Receipt` · Require submitted version, cost evidence and supervisor approvals
- `POST /quotations/{id}/submit` · Technical,Finance · → `Receipt` · Check diagnosis, parts offers and departmental approvals
- `GET /quote-lines` · Finance · in `quote:@quotation? work:@work_order? part:@part_request?` · → `*Record_quote_line` · Selling and internal cost fields separated by projection
- `GET /quote-lines/{id}` · Finance · → `Record_quote_line`

## Mobile only (never call from the portal)

`POST /quotations/{id}/accept`, `GET /quotations/{id}/customer-view`, `POST /quotations/{id}/decline`

## Records

Every record also has `id version created_at updated_at`.

- **quotation** job:@job ref:t revision:i previous:@quotation? kind:[repair|roadside|diagnostic|addon|transport|substitution] policy:@policy offer:@fee_offer? expires:d issued:d? terms:t currency:t cost_basis:m fixed:m rate:q minimum:m company_fee:m discount:m total:m deposit:m digest:t? state:[draft|review|approved|published|accepted|declined|expired|invalidated]
- **quote_line** quote:@quotation work:@work_order part:@part_request? kind:[labor|part|transport|service|fee] description:t qty:q unit:t cost:m selling:m discount:m fee:m total:m brand:t? condition:t? warranty:t?
- **quote_acceptance** quote:@quotation customer:@customer challenge:@challenge digest:t accepted:d
