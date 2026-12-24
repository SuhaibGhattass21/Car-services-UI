/** A period (instants, end optional) is active only from its start up to, not including, its end. */
export const activeAt = (period: { starts: string; ends?: string | null }, now: number) =>
  now >= Date.parse(period.starts) && (!period.ends || now < Date.parse(period.ends));
