import { Check } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

interface Props {
  label: string;
  stops: { id: string; label: string; note?: string }[];
  /** Index of the current stop. */
  at: number;
  /** True only while someone is actively working on the job. A held or closed job stands still. */
  moving?: boolean;
  className?: string;
}

/** Where one job is. A row on wide screens, a column on narrow ones. Runs right to left in Arabic by itself. */
export function JobTrack({ label, stops, at, moving = false, className }: Props) {
  return (
    <div className={cn('track-box', className)}>
      <ol aria-label={label} className="track" data-moving={moving}>
        {stops.map((stop, i) => (
          <li
            key={stop.id}
            className="track-stop"
            data-state={i < at ? 'done' : i === at ? 'now' : 'ahead'}
            aria-current={i === at ? 'step' : undefined}
          >
            <span className="track-dot" aria-hidden>
              {i < at && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span>
              {stop.label}
              {stop.note && <span className="block font-normal text-subtle">{stop.note}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
