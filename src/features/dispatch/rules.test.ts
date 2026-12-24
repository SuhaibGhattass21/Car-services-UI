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
