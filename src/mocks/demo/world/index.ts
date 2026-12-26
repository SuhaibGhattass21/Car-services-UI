import { departmentRows, staffRows } from '../people';
import * as basics from './basics';
import { jobRecords, roleRows } from './records';
import { teamRecords } from './team';

type Row = { id: string; version: number; updated_at: string } & Record<string, unknown>;
/** Every collection of the demo company, by its name in the contract. Commands change these rows until the page is reloaded. */
export const db = {
  ...jobRecords,
  ...teamRecords,
  departments: departmentRows,
  staff: staffRows,
  roles: roleRows,
  lookups: basics.lookupRows,
  services: basics.serviceRows,
  templates: basics.templateRows,
  questions: basics.questionRows,
  policies: basics.policyRows,
  districts: basics.districtRows,
  providers: basics.providerRows,
  teams: basics.teamRows,
  'team-members': basics.memberRows,
  'fleet-units': basics.unitRows,
  'fleet-events': basics.fleetEventRows,
  customers: basics.customerRows,
  vehicles: basics.vehicleRows,
  ownerships: basics.ownershipRows,
};
export const rows = (name: string) => (db as unknown as Record<string, Row[]>)[name];
export const find = (name: string, of: unknown) => rows(name)?.find((r) => r.id === of);
export const change = (name: string, of: unknown, over: Record<string, unknown>) => {
  const row = find(name, of);
  if (row) Object.assign(row, over, { version: row.version + 1, updated_at: new Date().toISOString() });
  return row;
};
export const add = (name: string, over: Record<string, unknown>) => {
  const now = new Date().toISOString();
  const row = { version: 1, created_at: now, updated_at: now, id: crypto.randomUUID(), ...over } as Row;
  (rows(name) ?? ((db as unknown as Record<string, Row[]>)[name] = [])).unshift(row);
  return row;
};
