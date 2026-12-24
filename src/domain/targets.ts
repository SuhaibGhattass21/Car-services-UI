// Where the work for a record is done. `target_type` names a record kind; the route is that kind's page.
// Unknown kinds return null and the caller falls back to the plain task page.
const routes: Record<string, (id: string) => string> = {
  request: (id) => `/requests/${id}`,
  job: (id) => `/jobs/${id}`,
  work_order: (id) => `/work-orders/${id}`,
  diagnosis: (id) => `/work-orders/${id}/diagnosis`,
  quotation: (id) => `/quotes/${id}`,
  quote: (id) => `/quotes/${id}`,
  qc_report: (id) => `/quality/${id}`,
  handover: (id) => `/handovers/${id}`,
  custody: (id) => `/custody/${id}`,
  delivery: () => '/custody/deliveries',
  invoice: (id) => `/finance/invoices/${id}`,
  payment: (id) => `/finance/payments/${id}`,
  adjustment: (id) => `/finance/adjustments/${id}`,
  expense: (id) => `/finance/expenses/${id}`,
  settlement: (id) => `/finance/settlements/${id}`,
  purchase: (id) => `/procurement/orders/${id}`,
  part_request: (id) => `/procurement/parts/${id}`,
  provider: (id) => `/procurement/partners/${id}`,
  support_case: (id) => `/support/${id}`,
  claim: (id) => `/support/claims/${id}`,
  customer: (id) => `/customers/${id}`,
  vehicle: (id) => `/vehicles/${id}`,
  staff: (id) => `/people/${id}`,
  leave_request: () => '/people/leave',
  attendance: () => '/people/attendance',
};

export const targetRoute = (targetType: string, id: string): string | null =>
  routes[targetType]?.(id) ?? null;
