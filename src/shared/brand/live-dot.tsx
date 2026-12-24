import { cn } from '@/shared/lib/cn';

export type Freshness = 'live' | 'stale' | 'unavailable';

/** How fresh a position is. The ring spreads only for a live reading. `label` says the state and the time. */
export function LiveDot({
  status,
  label,
  className,
}: {
  status: Freshness;
  label: string;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm', className)}>
      <span className="live-dot" data-status={status} aria-hidden />
      <span className={status === 'live' ? 'text-ink' : 'text-muted'}>{label}</span>
    </span>
  );
}
