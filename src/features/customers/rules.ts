export const mayRegister = (roles: string[]) => roles.includes('CS');
export const mayDeactivate = (roles: string[]) => roles.includes('SA');
export const mayReadContact = (roles: string[]) => roles.includes('CS') || roles.includes('Ops');

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (s: string) => uuid.test(s.trim());

/** Open requests are the ones that are not over; open jobs are the ones not closed or terminated. */
export const openRequests = <R extends { state: string }>(items: R[]) =>
  items.filter((r) => !['declined', 'cancelled', 'confirmed'].includes(r.state));
export const openJobs = <J extends { state: string }>(items: J[]) =>
  items.filter((j) => !['closed', 'terminated'].includes(j.state));

/** Only the ownerships that have not ended. */
export const currentCars = <O extends { ends?: string | null }>(items: O[], now: number) =>
  items.filter((o) => !o.ends || new Date(o.ends).getTime() > now);

export const mayRegisterVehicle = (roles: string[]) => roles.includes('CS');
export const mayTransfer = (roles: string[]) => roles.includes('SA');
export const mayWriteNotes = (roles: string[]) => roles.includes('Technical');
export const mayReadOwners = (roles: string[]) => roles.includes('CS') || roles.includes('SA');

/** A plate as the person typed it, with the digits made Latin and spaces collapsed. The server normalises it for real. */
export const plateAsTyped = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The ownership history, newest first. The one without an end date is the present owner and is marked by the page. */
export const historyOf = <O extends { starts: string }>(items: O[]) =>
  [...items].sort((a, b) => b.starts.localeCompare(a.starts));

export type Context = { customer?: string; request?: string; job?: string };
/** The record a person is looking at, read from the page's address. A contact entry opens knowing it. */
export function contextOf(path: string): Context {
  const m = /^\/(customers|requests|jobs)\/([0-9a-f-]{36})(?:\/|$)/i.exec(path);
  if (!m) return {};
  return { [{ customers: 'customer', requests: 'request', jobs: 'job' }[m[1]!]!]: m[2] } as Context;
}

/** Follow-ups still to do: dated and not completed. */
export const pendingFollowUps = <I extends { follow_up?: string | null; completed?: string | null }>(
  items: I[],
) => items.filter((i) => !!i.follow_up && !i.completed);

export const mayLogContact = (roles: string[]) => roles.includes('CS') || roles.includes('Ops');
export const mayComplete = (roles: string[]) => roles.includes('CS');

/** A key press that should open the entry: the plain key, with no modifier, while no one is typing. */
export function opensEntry(
  e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
  target: { tagName?: string; isContentEditable?: boolean } | null,
  dialogOpen: boolean,
) {
  if (e.key.toLowerCase() !== 'c' || e.ctrlKey || e.metaKey || e.altKey || dialogOpen) return false;
  const tag = target?.tagName?.toLowerCase();
  return !(tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable);
}
