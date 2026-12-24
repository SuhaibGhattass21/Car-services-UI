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

/** Skills are free JSON in the contract: a list of strings is read, anything else shows as none. */
export const skillsOf = (team: Pick<Team, 'skills'>): string[] =>
  Array.isArray(team.skills) ? team.skills.filter((s): s is string => typeof s === 'string') : [];
