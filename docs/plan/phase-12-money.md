# 12 Money out and reports

## 12.1 Refunds and corrections
Route: `/finance/adjustments`, `/finance/adjustments/[id]`
Who: Finance starts. FinanceManager and SA decide
Goal: Money goes back only with two approvals and to the right account.
Ops: `/adjustments/**`, `GET /payments/{id}`, `POST /approvals`
Build: refund, credit or debit against an invoice or payment. Two seats from 1.5. Apply with proof. The original record stays in view with the correction beneath it.
Rules: R-04, R-05, R-18, G-08, OP-13
Test: one person cannot take both seats. A slow answer on apply never offers a second try; it says "Being checked".
Proves: BA-10

## 12.2 Daily cash
Route: `/finance/cash`
Who: Finance
Goal: Each collector's day is counted and signed off.
Ops: `GET /cash-batches`, `GET /cash-batches/{id}`, `POST /cash-batches/{id}/settle`
Build: expected, counted and difference per collector and day. Settle, or dispute with a reason.
Rules: R-01, R-04
Test: a difference must be explained before settling. The difference shown is the server's.
Proves: BA-09

## 12.3 Expenses
Route: `/finance/expenses`, `/finance/expenses/[id]`
Who: Finance. FinanceManager approves
Goal: A cost is recorded once, on the job it belongs to or on the company.
Ops: `/expenses/**`
Build: "Job cost" or "Company cost" is chosen first. Payee, category, amount, dates, document and evidence. Approve, dispute or void with a reason.
Rules: R-04, R-20, R-24, G-08
Test: a company cost cannot carry a job. A repeated document number warns.
Proves: BA-21

## 12.4 Partner payments
Route: `/finance/settlements`, `/finance/settlements/[id]`
Who: Finance. FinanceManager approves
Goal: Pay partners against what is owed, in parts if needed.
Ops: `/settlements/**`, `GET /expenses`, `GET /providers/{id}/commercial`
Build: advance or settlement matched to expenses. Approve, pay with proof, reverse with the two-seat exception. Per partner: owed, paid, disputed, unallocated advance.
Rules: R-01, R-04, R-05
Test: one expense paid in two parts falls twice and is counted as cost once.
Proves: BA-21

## 12.5 Reports
Route: `/reports`, `/reports/[key]`
Who: Executive, Manager, Finance
Goal: Answers with their numerator, denominator and date, not decoration.
Ops: `GET /reports/{report}`
Build: the charts of `shared/ui/plots.tsx` (plain SVG and HTML; `recharts` was removed, it weighed 100KB). Pages for funnel, response, operations, backlog, quotations, quality, callbacks, satisfaction, finance, payables, profitability, workforce, accountant. Period and department filters. Every chart has its table one key away.
Look: chart colours in fixed order, never recycled; a seventh series becomes "Other". One axis per chart. The headline number is `text-3xl font-bold`, with its unit and period in words.
Rules: R-01, R-11, R-24, G-09
Test: no data shows no rate. Provisional figures say so. Each chart equals its table. Manager evaluation and measured output stay apart.
Proves: BA-22

## 12.6 Exports
Route: `/reports/exports`
Who: Executive, Manager, Finance
Goal: Ask for a file, keep working, download it when it is ready.
Ops: `POST /exports`, `GET /exports/{id}/status`, `GET /files/{id}/access`
Build: format and filters taken from the report. Progress by polling. Download through a fresh link. Expired files offer "Export again".
Rules: R-12, R-23, OP-17
Test: a permission lost in the meantime gives the denied state. The list keeps only ids for the session.
Proves: BA-22

## 12.7 Audit trail
Route: `/settings/audit`
Who: SA
Goal: Who changed what, when, and from what to what.
Ops: `/audit-events/**`
Build: list by time and actor. Detail shows before and after, only changed fields. Correlation id copies with one click. Read only.
Rules: R-21, R-23
Test: hidden values stay hidden and are marked as such.
Proves: BA-12
