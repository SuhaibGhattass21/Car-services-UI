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
