# Business rules the interface must respect

`pnpm task` prints the ones a task needs. Source: BRD v1.1 and PRD v1.0.

- **R-01** The server decides. The UI never calculates a price, fee, margin, balance, entitlement or release. It shows what came back.
- **R-02** A blocked action names the exact unmet condition and the department that owns it. Never just "not allowed".
- **R-03** After a 412: refetch, keep the user's draft beside the new version, ask for a fresh review. Never resubmit, never merge silently.
- **R-04** Before an irreversible action the dialog states amount, service scope, vehicle and version, whichever apply.
- **R-05** Sensitive actions (refund, financial adjustment, reopening, missing signature, reversal of a paid settlement) need the relevant manager and Super Admin: two different people. Show both seats. A new revision clears earlier votes.
- **R-06** Hazard is its own flag. Never merge it with priority, never infer one from the other.
- **R-07** An unverified required deposit holds the request and alerts Operations. Nothing dispatches or cancels by itself.
- **R-08** Only teams of the request's own district can be dispatched. No local team means it waits and Operations updates the ETA. Never offer another district.
- **R-09** Agreeing to a tow is not agreeing to a repair. Two separate approvals, shown apart.
- **R-10** A quote is accepted by the customer in the customer app, for one exact version. The portal has no OTP or accept control for quotes. A change makes a new revision.
- **R-11** Cost, margin and company fee are for Finance. Other roles call their own narrower operation. Never fetch the full record and hide columns.
- **R-12** Workshop feedback is read by Operations Manager, designated Ops and Super Admin only. It never appears in search, exports, QC notes, notifications or customer text.
- **R-13** Nothing reaches the customer until Operations publishes a milestone. Say "Only staff see this" where it matters.
- **R-14** A location always shows its status and capture time. A field unit's position is never shown as the customer's car. A live reading never replaces a handover pin.
- **R-15** A handover is sealed, signed by customer and field employee separately, then verified by administration. Changed evidence means a new packet and new signatures. Nobody signs for someone else.
- **R-16** The QC reviewer is not the person who repaired. A safety-critical finding always blocks release. A non-critical one needs Technical, Operations and the customer.
- **R-17** A car leaves only when every job linked to its custody is settled. The release check is a preview. The server checks again at verification.
- **R-18** Cash and InstaPay only. Money counts after Finance verifies it. Warn about a duplicate reference, and let Finance decide.
- **R-19** The 14-day callback gives priority. It is not a warranty and not free work. Say so on the screen.
- **R-20** A job purchase needs the accepted quote, the verified deposit and an authorised order. An internal purchase is a separate flow and never touches a customer's charge.
- **R-21** Published versions never change. Old forms, prices and evidence keep the labels and revision they were made with.
- **R-22** Missing configuration shows "Not configured". Never prefill a rate, interval, threshold or checklist.
- **R-23** Phone numbers and coordinates come only from the operation meant for them. Never put them in a URL, a log or browser storage.
- **R-24** A figure that is still open is labelled provisional. A count of zero shows no rate.
- **R-25** Out of scope for this release: partner login, warehouse stock, general ledger, payroll, tax filing, recruitment, promo codes, several branches.
