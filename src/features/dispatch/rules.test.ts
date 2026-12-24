import { groupByDistrict, skillsOf } from './rules';

test('teams are grouped under their district, districts and teams in name order', () => {
  const g = groupByDistrict(
    [
      { id: 't1', district: 'd2', name: 'West B' },
      { id: 't2', district: 'd1', name: 'East A' },
      { id: 't3', district: 'd2', name: 'West A' },
      { id: 't4', district: 'dx', name: 'Lost' },
    ],
    [
      { id: 'd1', name: 'East' },
      { id: 'd2', name: 'West' },
    ],
  );
  expect(g.map((x) => [x.name, x.teams.map((t) => t.name)])).toEqual([
    ['East', ['East A']],
    ['West', ['West A', 'West B']],
    [undefined, ['Lost']],
  ]);
});

test('skills read as a list of strings or as none', () => {
  expect(skillsOf({ skills: ['tow', 'battery', 3] })).toEqual(['tow', 'battery']);
  expect(skillsOf({ skills: { a: 1 } })).toEqual([]);
  expect(skillsOf({ skills: undefined })).toEqual([]);
});

import { lastOdometer, needsOdometerConfirmation, nextDue, sortByDue } from './rules';

test('the next due date is the soonest of the latest per kind', () => {
  const events = [
    { kind: 'insurance' as const, occurred: '2026-01-01', next_due: '2027-01-01' },
    { kind: 'insurance' as const, occurred: '2026-06-01', next_due: '2027-06-01' }, // the later insurance replaces the earlier one
    { kind: 'maintenance' as const, occurred: '2026-05-01', next_due: '2026-12-01' },
    { kind: 'fuel' as const, occurred: '2026-07-01' },
  ];
  expect(nextDue(events)).toEqual({ kind: 'maintenance', at: '2026-12-01' });
  expect(nextDue([{ kind: 'fuel', occurred: '2026-07-01' }])).toBeNull();
  expect(nextDue([])).toBeNull();
});

test('units with a due date sort first, soonest first, the rest by plate', () => {
  const units = [
    { plate: 'B', due: null },
    { plate: 'A', due: null },
    { plate: 'C', due: { kind: 'maintenance' as const, at: '2026-12-10' } },
    { plate: 'D', due: { kind: 'insurance' as const, at: '2026-11-01' } },
  ];
  expect(sortByDue(units).map((u) => u.plate)).toEqual(['D', 'C', 'A', 'B']);
});

test('an odometer lower than the last known reading asks for confirmation', () => {
  const last = lastOdometer({ odometer: 120_000 }, [{ meter: 121_500 }, { meter: undefined }]);
  expect(last).toBe(121_500);
  expect(needsOdometerConfirmation(121_000, last)).toBe(true);
  expect(needsOdometerConfirmation(121_500, last)).toBe(false);
  expect(needsOdometerConfirmation(130_000, last)).toBe(false);
  expect(needsOdometerConfirmation(null, last)).toBe(false);
});
