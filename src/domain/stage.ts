// Where a job is, read only from states the server already decided. Nothing here calculates or infers a business result.
import type { StateOf } from './states';

export type StopId = 'confirmed' | 'active' | 'received' | 'repair' | 'ready' | 'released' | 'closed';

export interface StageInput {
  job: StateOf<'job'> | (string & {});
  /** Present when the vehicle came into our custody (a tow-in job). */
  custody?: StateOf<'custody'> | (string & {}) | null;
  workOrders?: (StateOf<'work_order'> | (string & {}))[];
  /** The caller knows a finished job was opened again (a correction work order, a failed QC). */
  reopened?: boolean;
  /** An open hold stops the work: the position stays, the light does not run. */
  held?: boolean;
}

export interface Stage {
  kind: 'roadside' | 'tow';
  stops: StopId[];
  /** Index of the current stop. */
  at: number;
  /** Someone is working on it right now. A held, ready, closed or terminated job stands still. */
  moving: boolean;
  note?: 'terminated' | 'reopened';
}

const roadside: StopId[] = ['confirmed', 'active', 'ready', 'released', 'closed'];
const tow: StopId[] = ['confirmed', 'received', 'repair', 'ready', 'released', 'closed'];

/**
 * Turns a job, its work orders and its custody into the stops of the track. An unknown state never moves the
 * position forward: the track shows the last stop the other states make certain, and the first stop at worst.
 */
export function stageOf({
  job,
  custody,
  workOrders = [],
  reopened = false,
  held = false,
}: StageInput): Stage {
  const stage = stageWithoutHold({ job, custody, workOrders, reopened });
  return held ? { ...stage, moving: false } : stage;
}

function stageWithoutHold({ job, custody, workOrders = [], reopened = false }: StageInput): Stage {
  const kind = custody ? 'tow' : 'roadside';
  const stops = kind === 'tow' ? tow : roadside;
  const index = (id: StopId) => stops.indexOf(id);
  const working = workOrders.some((w) => w === 'authorized' || w === 'in_progress');
  const inProgress = workOrders.some((w) => w === 'in_progress');

  // What the job's own state proves.
  let at = 0;
  let moving = false;
  if (job === 'active') {
    at =
      kind === 'tow'
        ? working
          ? index('repair')
          : custody === 'held'
            ? index('received')
            : 0
        : index('active');
    moving = kind === 'tow' ? inProgress : true;
  } else if (job === 'ready') at = index('ready');
  else if (job === 'released') at = index('released');
  else if (job === 'closed') at = index('closed');
  else if (job === 'confirmed' || job === 'terminated') {
    // Terminated says nothing about how far it got: use what custody and work orders prove.
    if (kind === 'tow') at = working ? index('repair') : custody === 'held' ? index('received') : 0;
    else at = 0;
  } else {
    // Unknown job state: only the sub-states can be trusted.
    if (kind === 'tow') at = working ? index('repair') : custody === 'held' ? index('received') : 0;
  }

  if (job === 'terminated') return { kind, stops, at, moving: false, note: 'terminated' };
  if (reopened && (job === 'active' || job === 'ready')) {
    const back = kind === 'tow' ? index('repair') : index('active');
    return { kind, stops, at: Math.min(at, back), moving: job === 'active', note: 'reopened' };
  }
  return { kind, stops, at, moving };
}
