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

/** Both languages are required: a customer reads whichever their app is set to. */
export const bothLanguages = (m: { message_ar: string; message_en: string }) =>
  !!m.message_ar.trim() && !!m.message_en.trim();

/** What was sent, so a second identical send in a row can be questioned first. */
export const signature = (m: {
  code: string;
  message_ar: string;
  message_en: string;
  eta?: string | null;
  evidence?: string[];
}) =>
  JSON.stringify([
    m.code.trim(),
    m.message_ar.trim(),
    m.message_en.trim(),
    m.eta ?? '',
    [...(m.evidence ?? [])].sort(),
  ]);

export type Step = 'work' | 'quality' | 'money' | 'return';
export type StepState = 'done' | 'open' | 'na';

/**
 * The closing list: what the records say now, for the person to read. It is a preview (R-17). The server checks
 * again when Operations presses close, and lists every blocker it finds.
 */
export function closingList(input: {
  work: { id: string; state: string }[];
  reports: { work: string; result: string }[];
  invoices: { state: string }[];
  custody: boolean;
  returned: boolean;
}): { step: Step; state: StepState }[] {
  const live = input.work.filter((w) => w.state !== 'cancelled');
  const passed = (id: string) =>
    input.reports.some((r) => r.work === id && (r.result === 'pass' || r.result === 'conditional'));
  const standing = input.invoices.filter((i) => i.state !== 'superseded');
  return [
    // A job with no work order yet, or a tow alone, has no work that could look done.
    { step: 'work', state: live.length === 0 ? 'na' : live.every((w) => w.state === 'completed') ? 'done' : 'open' }, // prettier-ignore
    { step: 'quality', state: live.length === 0 ? 'na' : live.every((w) => passed(w.id)) ? 'done' : 'open' },
    {
      step: 'money',
      state: standing.length > 0 && standing.every((i) => i.state === 'settled') ? 'done' : 'open',
    },
    { step: 'return', state: input.custody ? (input.returned ? 'done' : 'open') : 'na' },
  ];
}

/** The next permitted action of a job for a role. Terminate and the other menu actions follow separately. */
export function primaryAction(
  job: { state: string; custody?: string | null },
  roles: string[],
): 'release' | 'close' | null {
  if (!roles.includes('Ops')) return null;
  if (job.state === 'ready' && !job.custody) return 'release';
  if (job.state === 'released' || (job.state === 'ready' && job.custody)) return 'close';
  return null;
}

export const menuActions = (job: { state: string }, roles: string[]) => {
  const open = job.state !== 'closed' && job.state !== 'terminated';
  const ops = roles.includes('Ops');
  return {
    terminate: ops && open,
    reclassify: ops && open,
    linked:
      ops &&
      (job.state === 'closed' || job.state === 'released' || job.state === 'active' || job.state === 'ready'),
    reopen: roles.includes('Manager') && job.state === 'closed',
  };
};
