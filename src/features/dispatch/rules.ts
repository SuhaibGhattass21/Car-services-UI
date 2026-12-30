import type { Team } from './api';

export const statuses: Team['status'][] = ['available', 'busy', 'returning', 'unavailable'];
export const statusTone = {
  available: 'success',
  busy: 'waiting',
  returning: 'progress',
  unavailable: 'neutral',
} as const;

/** Teams under their district, districts in name order, teams in name order. A team whose district is unknown goes last. */
export function groupByDistrict<T extends { id: string; district: string; name: string }>(
  teams: T[],
  districts: { id: string; name: string }[],
) {
  const names = new Map(districts.map((d) => [d.id, d.name]));
  const groups = new Map<string, T[]>();
  for (const t of teams) groups.set(t.district, [...(groups.get(t.district) ?? []), t]);
  return [...groups.entries()]
    .map(([district, list]) => ({
      district,
      name: names.get(district),
      teams: list.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => (a.name && b.name ? a.name.localeCompare(b.name) : a.name ? -1 : b.name ? 1 : 0));
}

/** Skills are a list of codes in the contract. Anything else shows as none. */
export const skillsOf = (team: { skills?: unknown }): string[] =>
  Array.isArray(team.skills) ? team.skills.filter((s): s is string => typeof s === 'string') : [];

import type { Dispatch, DispatchEvent, FleetEvent, FleetUnit } from './api';

export interface Due {
  kind: FleetEvent['kind'];
  at: string;
}

/**
 * The next thing due for a unit: for each kind, the latest event that names a due date counts; the soonest of those wins.
 * No event names a date: nothing is due, and the screen says so (R-22: no interval is invented).
 */
export function nextDue(events: Pick<FleetEvent, 'kind' | 'occurred' | 'next_due'>[]): Due | null {
  const latest = new Map<string, Pick<FleetEvent, 'kind' | 'occurred' | 'next_due'>>();
  for (const e of events) {
    if (!e.next_due) continue;
    const have = latest.get(e.kind);
    if (!have || e.occurred > have.occurred) latest.set(e.kind, e);
  }
  const due = [...latest.values()]
    .map((e) => ({ kind: e.kind, at: e.next_due! }))
    .sort((a, b) => a.at.localeCompare(b.at));
  return due[0] ?? null;
}

/** Units with something due first (soonest first), then the rest by plate. */
export function sortByDue<U extends Pick<FleetUnit, 'plate'> & { due: Due | null }>(units: U[]) {
  return [...units].sort((a, b) =>
    a.due && b.due
      ? a.due.at.localeCompare(b.due.at)
      : a.due
        ? -1
        : b.due
          ? 1
          : a.plate.localeCompare(b.plate),
  );
}

/** The highest odometer reading we know for a unit: its own, or any event's meter. */
export const lastOdometer = (unit: Pick<FleetUnit, 'odometer'>, events: Pick<FleetEvent, 'meter'>[]) =>
  Math.max(unit.odometer, ...events.map((e) => e.meter ?? 0));

/** A reading below the last one is probably a typing slip, so it asks for a deliberate confirmation. */
export const needsOdometerConfirmation = (meter: number | null, last: number) =>
  meter !== null && meter < last;

/** Hazard jobs first (R-06: it is its own flag, listed first but never mixed with priority), then the oldest waiting. */
export function boardOrder<J extends { id: string; created_at: string }>(
  jobs: J[],
  hazardOf: (job: J) => boolean,
) {
  return [...jobs].sort(
    (a, b) => Number(hazardOf(b)) - Number(hazardOf(a)) || a.created_at.localeCompare(b.created_at),
  );
}

/** Jobs grouped by district name order; a job whose district is unknown goes last under its own heading. */
export function boardGroups<J extends { id: string; created_at: string }>(
  jobs: J[],
  districtOf: (job: J) => string | undefined,
  hazardOf: (job: J) => boolean,
  names: Map<string, string>,
) {
  const groups = new Map<string | undefined, J[]>();
  for (const j of jobs) groups.set(districtOf(j), [...(groups.get(districtOf(j)) ?? []), j]);
  return [...groups.entries()]
    .map(([district, list]) => ({
      district,
      name: district ? names.get(district) : undefined,
      jobs: boardOrder(list, hazardOf),
    }))
    .sort((a, b) =>
      a.district && b.district
        ? (a.name ?? a.district).localeCompare(b.name ?? b.district)
        : a.district
          ? -1
          : b.district
            ? 1
            : 0,
    );
}

/** The attempts of a job, newest first. A failed or cancelled one stays in the list. */
export const attemptsOf = <D extends { job: string; assigned: string }>(all: D[], job: string) =>
  all.filter((d) => d.job === job).sort((a, b) => b.assigned.localeCompare(a.assigned));

/** The four confirmations the contract asks for (`DispatchChecks`), besides the checklist ids. */
export const readinessItems = ['qualifications', 'equipment', 'supplies', 'vehicle_ready'] as const;
export const allReady = (r: Record<string, boolean>) => readinessItems.every((k) => r[k] === true);

/** What can happen next to an attempt, the usual step first. A finished, failed or cancelled one never moves again. */
export const nextEvents = (state: Dispatch['state']): DispatchEvent[] =>
  state === 'assigned'
    ? ['accept', 'fail', 'cancel']
    : state === 'accepted'
      ? ['arrive', 'fail', 'cancel']
      : state === 'arrived'
        ? ['finish', 'fail']
        : [];
export const eventNeedsReason = (event: DispatchEvent) => event === 'fail' || event === 'cancel';
