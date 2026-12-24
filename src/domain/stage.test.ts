import { stageOf } from './stage';

const ids = (s: ReturnType<typeof stageOf>) => s.stops[s.at];

test('roadside job moves confirmed, active, ready, released, closed', () => {
  expect(ids(stageOf({ job: 'confirmed' }))).toBe('confirmed');
  const active = stageOf({ job: 'active' });
  expect([ids(active), active.moving]).toEqual(['active', true]);
  expect(ids(stageOf({ job: 'ready' }))).toBe('ready');
  expect(ids(stageOf({ job: 'released' }))).toBe('released');
  expect(ids(stageOf({ job: 'closed' }))).toBe('closed');
  expect(stageOf({ job: 'active' }).kind).toBe('roadside');
});

test('a tow-in job follows custody and work orders', () => {
  expect(stageOf({ job: 'confirmed', custody: 'pending' }).kind).toBe('tow');
  expect(ids(stageOf({ job: 'confirmed', custody: 'pending' }))).toBe('confirmed');
  const held = stageOf({ job: 'active', custody: 'held', workOrders: ['pending'] });
  expect([ids(held), held.moving]).toEqual(['received', false]);
  const repair = stageOf({ job: 'active', custody: 'held', workOrders: ['completed', 'in_progress'] });
  expect([ids(repair), repair.moving]).toEqual(['repair', true]);
  expect(ids(stageOf({ job: 'ready', custody: 'held', workOrders: ['completed'] }))).toBe('ready');
  expect(ids(stageOf({ job: 'closed', custody: 'returned' }))).toBe('closed');
});

test('a terminated job stands still at the last stop the other states prove', () => {
  const roadside = stageOf({ job: 'terminated' });
  expect([ids(roadside), roadside.moving, roadside.note]).toEqual(['confirmed', false, 'terminated']);
  const tow = stageOf({ job: 'terminated', custody: 'held', workOrders: ['in_progress'] });
  expect([ids(tow), tow.moving, tow.note]).toEqual(['repair', false, 'terminated']);
});

test('a reopened job goes back to work and says so', () => {
  const roadside = stageOf({ job: 'active', reopened: true });
  expect([ids(roadside), roadside.moving, roadside.note]).toEqual(['active', true, 'reopened']);
  const tow = stageOf({ job: 'active', custody: 'held', workOrders: ['completed'], reopened: true });
  expect([ids(tow), tow.note]).toEqual(['received', 'reopened']);
});

test('an unknown state never moves the position forward', () => {
  expect(ids(stageOf({ job: 'something_new' }))).toBe('confirmed');
  expect(ids(stageOf({ job: 'something_new', custody: 'held' }))).toBe('received');
  expect(ids(stageOf({ job: 'something_new', custody: 'odd', workOrders: ['weird'] }))).toBe('confirmed');
});

test('a held job keeps its stop but its track stands still', () => {
  const held = stageOf({ job: 'active', custody: 'held', workOrders: ['in_progress'], held: true });
  expect([ids(held), held.moving]).toEqual(['repair', false]);
  expect(stageOf({ job: 'active', held: false }).moving).toBe(true);
});
