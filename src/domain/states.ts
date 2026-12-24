// Every record state in the contract: its tone and the states it may move to (System Diagrams T01 to T37).
// Tones follow the design system: scheduled = navy, progress = blue, waiting = amber, success = green, danger = red.
// The server decides. `next` is only used to hide actions that cannot succeed.
export type Tone = 'neutral' | 'scheduled' | 'progress' | 'waiting' | 'success' | 'danger';
type Machine = Record<string, readonly [Tone, ...string[]]>;

const define = <const M extends Record<string, Machine>>(m: M) => m;

export const machines = define({
  request: {
    submitted: ['waiting', 'review', 'cancelled'],
    review: ['progress', 'fees', 'declined', 'cancelled'],
    fees: ['waiting', 'held', 'confirmed', 'cancelled'],
    held: ['danger', 'fees', 'confirmed', 'cancelled'],
    confirmed: ['success'],
    declined: ['neutral'],
    cancelled: ['danger'],
  },
  job: {
    confirmed: ['scheduled', 'active', 'terminated'],
    active: ['progress', 'ready', 'terminated'],
    ready: ['waiting', 'released', 'active'],
    released: ['success', 'closed'],
    closed: ['neutral', 'active'],
    terminated: ['danger'],
  },
  task: {
    queued: ['waiting', 'claimed', 'cancelled'],
    claimed: ['progress', 'submitted', 'queued'],
    submitted: ['scheduled', 'approved', 'returned'],
    approved: ['success'],
    returned: ['danger', 'claimed'],
    cancelled: ['danger'],
  },
  quotation: {
    draft: ['neutral', 'review'],
    review: ['progress', 'approved', 'draft'],
    approved: ['scheduled', 'published'],
    published: ['waiting', 'accepted', 'declined', 'expired', 'invalidated'],
    accepted: ['success'],
    declined: ['danger'],
    expired: ['neutral'],
    invalidated: ['neutral'],
  },
  work_order: {
    pending: ['waiting', 'authorized', 'cancelled'],
    authorized: ['scheduled', 'in_progress', 'cancelled'],
    in_progress: ['progress', 'completed', 'cancelled'],
    completed: ['success'],
    cancelled: ['danger'],
  },
  dispatch: {
    assigned: ['waiting', 'accepted', 'cancelled', 'failed'],
    accepted: ['scheduled', 'arrived', 'failed'],
    arrived: ['progress', 'completed', 'failed'],
    completed: ['success'],
    failed: ['danger'],
    cancelled: ['danger'],
  },
  handover: {
    draft: ['neutral', 'pending'],
    pending: ['waiting', 'verified', 'returned'],
    verified: ['success'],
    returned: ['danger', 'draft'],
  },
  leg: {
    planned: ['neutral', 'authorized', 'cancelled'],
    authorized: ['scheduled', 'moving', 'cancelled'],
    moving: ['progress', 'arrived'],
    arrived: ['waiting', 'completed'],
    completed: ['success'],
    cancelled: ['danger'],
  },
  purchase: {
    draft: ['neutral', 'approved', 'cancelled'],
    approved: ['scheduled', 'ordered', 'draft'],
    ordered: ['progress', 'partial', 'received'],
    partial: ['waiting', 'received'],
    received: ['success', 'closed'],
    closed: ['neutral'],
    cancelled: ['danger'],
  },
  invoice: {
    draft: ['neutral', 'issued'],
    issued: ['waiting', 'settled', 'superseded'],
    settled: ['success'],
    superseded: ['neutral'],
  },
  payment: { pending: ['waiting', 'verified', 'rejected'], verified: ['success'], rejected: ['danger'] },
  adjustment: {
    requested: ['waiting', 'approved', 'rejected'],
    approved: ['scheduled', 'paid', 'applied'],
    paid: ['success'],
    applied: ['success'],
    rejected: ['danger'],
  },
  support_case: {
    open: ['waiting', 'review'],
    review: ['progress', 'resolved'],
    resolved: ['success', 'closed'],
    closed: ['neutral'],
  },
  tracking: {
    active: ['progress', 'interrupted', 'ended'],
    interrupted: ['danger', 'active', 'ended'],
    ended: ['neutral'],
  },
  principal: {
    pending: ['waiting', 'active'],
    active: ['success', 'suspended', 'closed'],
    suspended: ['danger', 'closed'],
    closed: ['neutral'],
  },
  shift: {
    planned: ['scheduled', 'active', 'cancelled'],
    active: ['progress', 'completed'],
    completed: ['success'],
    cancelled: ['danger'],
  },
  attendance: {
    open: ['progress', 'submitted'],
    submitted: ['waiting', 'approved', 'returned'],
    approved: ['success'],
    returned: ['danger', 'submitted'],
  },
  leave_request: {
    pending: ['waiting', 'approved', 'rejected', 'cancelled'],
    approved: ['success'],
    rejected: ['danger'],
    cancelled: ['danger'],
  },
  training: {
    assigned: ['waiting', 'completed'],
    completed: ['scheduled', 'verified'],
    verified: ['success', 'expired'],
    expired: ['danger'],
  },
  policy: {
    draft: ['neutral', 'approved', 'retired'],
    approved: ['success', 'retired'],
    retired: ['neutral'],
  },
  template: {
    draft: ['neutral', 'published', 'retired'],
    published: ['success', 'retired'],
    retired: ['neutral'],
  },
  fee_offer: {
    draft: ['neutral', 'approved', 'rejected', 'superseded'],
    approved: ['scheduled', 'published', 'superseded'],
    published: ['waiting', 'accepted', 'rejected', 'superseded'],
    accepted: ['success'],
    rejected: ['danger'],
    superseded: ['neutral'],
  },
  appointment: {
    requested: ['waiting', 'confirmed', 'cancelled'],
    confirmed: ['scheduled', 'rescheduled', 'completed', 'cancelled'],
    rescheduled: ['waiting', 'confirmed', 'cancelled'],
    completed: ['success'],
    cancelled: ['danger'],
  },
  exception_record: {
    pending: ['waiting', 'approved', 'rejected'],
    approved: ['scheduled', 'applied'],
    applied: ['success'],
    rejected: ['danger'],
  },
  custody: { pending: ['waiting', 'held'], held: ['progress', 'returned'], returned: ['success'] },
  reservation: {
    booked: ['scheduled', 'released', 'cancelled'],
    released: ['neutral'],
    cancelled: ['danger'],
  },
  diagnosis: {
    draft: ['neutral', 'submitted'],
    submitted: ['waiting', 'validated', 'returned', 'reassigned'],
    validated: ['success'],
    returned: ['danger', 'draft'],
    reassigned: ['neutral'],
  },
  part_request: {
    requested: ['waiting', 'sourcing', 'cancelled'],
    sourcing: ['progress', 'available', 'unavailable', 'cancelled'],
    available: ['scheduled', 'ordered', 'unavailable', 'cancelled'],
    unavailable: ['danger', 'available', 'cancelled'],
    ordered: ['progress', 'issued'],
    issued: ['success'],
    cancelled: ['danger'],
  },
  release_exception: {
    pending: ['waiting', 'accepted', 'declined'],
    accepted: ['success'],
    declined: ['danger'],
  },
  delivery: {
    planned: ['scheduled', 'completed', 'failed', 'rescheduled'],
    rescheduled: ['waiting', 'completed', 'failed'],
    failed: ['danger', 'rescheduled'],
    completed: ['success'],
  },
  cash_batch: {
    submitted: ['waiting', 'settled', 'disputed'],
    disputed: ['danger', 'settled'],
    settled: ['success'],
  },
  expense: {
    draft: ['neutral', 'approved', 'disputed', 'void'],
    disputed: ['danger', 'approved', 'void'],
    approved: ['success'],
    void: ['neutral'],
  },
  settlement: {
    pending: ['waiting', 'approved'],
    approved: ['scheduled', 'paid'],
    paid: ['success', 'reversed'],
    reversed: ['neutral'],
  },
  asset: {
    pending: ['progress', 'quarantined', 'rejected'],
    quarantined: ['waiting', 'clean', 'rejected'],
    clean: ['success', 'archived'],
    rejected: ['danger'],
    archived: ['neutral'],
  },
  notification: {
    pending: ['progress', 'sent', 'failed'],
    sent: ['success', 'read'],
    failed: ['danger', 'pending'],
    read: ['neutral'],
  },
  export_job: {
    queued: ['waiting', 'running'],
    running: ['progress', 'ready', 'failed'],
    ready: ['success', 'expired'],
    failed: ['danger'],
    expired: ['neutral'],
  },
});

// QC uses `result`, not `state` (T10).
export const qcTone = {
  draft: 'neutral',
  pass: 'success',
  fail: 'danger',
  conditional: 'waiting',
} as const satisfies Record<string, Tone>;

export type Entity = keyof typeof machines;
export type StateOf<E extends Entity> = keyof (typeof machines)[E] & string;

export const toneOf = <E extends Entity>(entity: E, state: StateOf<E>): Tone =>
  (machines[entity] as Machine)[state]?.[0] ?? 'neutral';

export const canMove = <E extends Entity>(entity: E, from: StateOf<E>, to: StateOf<E>): boolean =>
  (machines[entity] as Machine)[from]?.slice(1).includes(to) ?? false;
