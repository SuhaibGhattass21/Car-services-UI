import { cn } from '@/shared/lib/cn';

/** The car line of the logo as one stroke that draws itself. Inside a button it takes the button's text colour. `still` is the car at rest, for empty states. `once` draws it a single time and leaves it whole. */
export function CarLine({ className, still, once }: { className?: string; still?: boolean; once?: boolean }) {
  const line =
    'M2 13.4C4.6 9 8 7.2 11.4 7 14 3.2 17.2 1.6 20.8 1.6c4.8 0 8 3.4 9.7 8.2-7.4-.5-16.5.1-24.5 4.6';
  return (
    <svg
      viewBox="0 0 32 16"
      className={cn('car-line', still && 'car-line-still', once && 'car-line-once', className)}
      aria-hidden
    >
      <path d={line} />
      <path d={line} pathLength={100} />
    </svg>
  );
}

/** The app's only loader. `label` says what is loading. */
export function Loader({ label, className }: { label: string; className?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-sm text-muted', className)}>
      <CarLine className="w-8 text-brand" />
      {label}
    </span>
  );
}
