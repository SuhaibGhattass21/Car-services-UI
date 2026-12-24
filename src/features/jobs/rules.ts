import type { Role } from '@/domain/roles';

/** Roles the contract lets place or clear a hold. */
export const holdRoles: Role[] = ['Ops', 'Proc', 'Finance', 'QC', 'Technical'];

/**
 * Only the owning department clears a hold. `hold.department` is read as a role name when it is one; when it is
 * an id we cannot read (backend-questions Q34) every role the contract allows is offered the button and the
 * server refuses the wrong one with the owner named.
 */
export function canClear(hold: { department: string; cleared?: string | null }, roles: string[]) {
  if (hold.cleared) return false;
  const named = holdRoles.find((r) => r === hold.department);
  return named ? roles.includes(named) : holdRoles.some((r) => roles.includes(r));
}

export const openHolds = <H extends { cleared?: string | null }>(holds: H[]) =>
  holds.filter((h) => !h.cleared);
