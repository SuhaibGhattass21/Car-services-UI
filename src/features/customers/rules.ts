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
