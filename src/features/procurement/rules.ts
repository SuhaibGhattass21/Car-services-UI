/** Procurement writes the directory; Operations reads it. Finance reads terms only. */
export const mayWrite = (roles: string[]) => roles.includes('Proc');
export const mayReadCommercial = (roles: string[]) => roles.includes('Finance') || roles.includes('Proc');

/** Capabilities arrive as free JSON (a list of words or of {name} objects). Show whatever words they hold. */
export function capabilitiesOf(value: unknown): string[] {
  if (Array.isArray(value))
    return value.flatMap((v) =>
      typeof v === 'string'
        ? [v]
        : v && typeof v === 'object' && 'name' in v
          ? [String((v as { name: unknown }).name)]
          : [],
    );
  if (value && typeof value === 'object') return Object.keys(value as object);
  return [];
}

export const kinds = ['workshop', 'supplier', 'tow'] as const;
export const byKind = <P extends { kind: string }>(items: P[]) =>
  kinds.map((k) => ({ kind: k, items: items.filter((p) => p.kind === k) })).filter((g) => g.items.length > 0);

export type PartState =
  'requested' | 'sourcing' | 'unavailable' | 'available' | 'ordered' | 'issued' | 'cancelled';
/** What Procurement may still say about a request: only sourcing, available or unavailable ones can be marked. */
export const mayMark = (state: PartState, to: 'available' | 'unavailable') =>
  to === 'available'
    ? ['sourcing', 'unavailable'].includes(state)
    : ['sourcing', 'available'].includes(state);
export const mayCancel = (state: PartState) =>
  ['requested', 'sourcing', 'available', 'unavailable'].includes(state);
export const mayRequest = (roles: string[]) => roles.includes('Technical');
export const maySource = (roles: string[]) => roles.includes('Proc');

/** An offer is valid today when it has no end date or the date has not passed. The server decides at ordering. */
export const stillValid = (offer: { valid_until?: string | null }, now: number) =>
  !offer.valid_until || new Date(offer.valid_until).getTime() >= now;

export type Gate = 'customer' | 'deposit' | 'authorization';
export type GateState = 'met' | 'open' | 'unknown';

/**
 * The three gates of a job purchase. Authorisation is read from the order's own state. The other two are the
 * customer's and Finance's: Procurement cannot read them, so they stay "checked when you order" until the server
 * names one in a refusal (R-20).
 */
export function gates(
  purchase: { kind: string; state: string },
  refused: string[],
): Record<Gate, GateState> | null {
  if (purchase.kind !== 'job') return null;
  const named = (g: Gate) => refused.some((r) => r.split(':')[0] === g);
  const ordered = ['ordered', 'partial', 'received', 'closed'].includes(purchase.state);
  return {
    customer: ordered ? 'met' : named('customer') ? 'open' : 'unknown',
    deposit: ordered ? 'met' : named('deposit') ? 'open' : 'unknown',
    authorization: purchase.state !== 'draft' ? 'met' : 'open',
  };
}

export const mayAuthorize = (roles: string[], state: string) =>
  roles.includes('ProcManager') && state === 'draft';
export const mayOrder = (roles: string[], state: string) => roles.includes('Proc') && state === 'approved';
export const mayRevise = (roles: string[], state: string) =>
  roles.includes('Proc') && ['draft', 'approved'].includes(state);
export const mayCancelPurchase = (roles: string[], state: string) =>
  roles.includes('ProcManager') && state === 'draft';
export const mayClose = (roles: string[], state: string) =>
  roles.includes('Proc') && ['ordered', 'partial', 'received'].includes(state);
/** ProcManager reads through the manager view only, unless they also hold the base role (G-08). */
export const readsManagerView = (roles: string[]) => !roles.includes('Proc') && roles.includes('ProcManager');

/** An internal order carries no customer, job or quote line. */
export const cleanFor = (
  kind: 'job' | 'internal',
  lines: { quote_line?: string; description: string; qty: number; unit: string; cost: number }[],
) =>
  kind === 'internal'
    ? lines.map((l) => ({ description: l.description, qty: l.qty, unit: l.unit, cost: l.cost }))
    : lines;

export const movementKinds = ['receive', 'issue', 'return', 'replacement', 'reverse_issue'] as const;
/** Kinds that must say why, and kinds that point at an earlier movement. */
export const needsReason = (kind: string) => kind === 'return' || kind === 'reverse_issue';
export const needsOriginal = (kind: string) => kind === 'reverse_issue';

/** Which way goods go, as source and destination words the person does not have to invent. */
export const defaultsOf = (kind: (typeof movementKinds)[number]) =>
  ({
    receive: { source: 'supplier', destination: 'stock' },
    issue: { source: 'stock', destination: 'work' },
    return: { source: 'stock', destination: 'supplier' },
    replacement: { source: 'supplier', destination: 'stock' },
    reverse_issue: { source: 'work', destination: 'stock' },
  })[kind];

/** Issues that can still be reversed: not themselves reversed already. */
export const reversible = <M extends { id: string; kind: string; original?: string | null }>(
  movements: M[],
) => {
  const reversed = new Set(movements.filter((m) => m.kind === 'reverse_issue').map((m) => m.original));
  return movements.filter((m) => m.kind === 'issue' && !reversed.has(m.id));
};

/** Unit marks for the line: at most `cap` of each count, so a large line still fits. The counts are the server's. */
export const marks = (n: number, cap = 12) => Math.min(Math.max(0, Math.floor(n)), cap);
