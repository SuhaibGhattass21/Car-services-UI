'use client';

import { ChartColumn, Table2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { cn } from '@/shared/lib/cn';

// Every plot of the portal, drawn with SVG and CSS, so no page loads a chart library. One series has one colour, two
// units never share an axis, and the same numbers are a table one press away: docs/brand/identity.md, "Charts".

export interface PlotPoint {
  name: string;
  value: number;
  compare?: number;
}
interface PlotProps {
  points: PlotPoint[];
  label: string;
  /** What the numbers are, for the legend and the tooltip. */
  series: string;
  compare?: string;
  format: (n: number) => string;
  /** Shorter form for the axis and the bar ends. */
  short?: (n: number) => string;
}

const key = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5', 'bg-chart-6'];

/** The frame every plot shares: a title, the legend when there are two series, and the same numbers as a table. */
function PlotCard({ points, label, series, compare, format, children }: PlotProps & { children: ReactNode }) {
  const t = useTranslations('common.chart');
  const [table, setTable] = useState(false);
  const Icon = table ? ChartColumn : Table2;
  return (
    <figure aria-label={label} className="grid h-full content-start gap-4">
      <figcaption className="flex items-start justify-between gap-3">
        <span className="grid gap-2">
          <span className="font-semibold">{label}</span>
          {compare && (
            <span className="flex flex-wrap gap-4 text-sm text-muted">
              {[series, compare].map((s, i) => (
                <span key={s} className="flex items-center gap-2">
                  <span aria-hidden className={cn('h-0.5 w-4 rounded-full', key[i])} />
                  {s}
                </span>
              ))}
            </span>
          )}
        </span>
        <button
          type="button"
          aria-label={table ? t('showChart') : t('showTable')}
          title={table ? t('showChart') : t('showTable')}
          onClick={() => setTable(!table)}
          className="grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
        >
          <Icon aria-hidden className="size-5" />
        </button>
      </figcaption>
      {table ? (
        <div
          className="max-h-56 overflow-y-auto"
          tabIndex={0}
          role="region"
          aria-label={`${label} · ${t('table')}`}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted">
                <th className="py-1.5 text-start font-semibold">{t('name')}</th>
                <th className="py-1.5 text-end font-semibold">{series}</th>
                {compare && <th className="py-1.5 text-end font-semibold">{compare}</th>}
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.name} className="border-t border-line">
                  <th scope="row" className="py-1.5 text-start font-medium">
                    {p.name}
                  </th>
                  <td className="py-1.5 text-end tabular-nums">{format(p.value)}</td>
                  {compare && <td className="py-1.5 text-end tabular-nums">{format(p.compare ?? 0)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </figure>
  );
}

/** A clean top for the axis: 1, 2, 2.5 or 5 times a power of ten. */
export const niceTop = (max: number) => {
  if (max <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((k) => k * step).find((v) => v >= max)!;
};

/** Change over days: a 2px line with a light wash, an optional second line, and a hairline that follows the pointer. */
export function LinePlot(props: PlotProps) {
  const { points, series, compare, format, short = format, label } = props;
  const [at, setAt] = useState<number | null>(null);
  const top = niceTop(Math.max(...points.flatMap((p) => [p.value, p.compare ?? 0])));
  const x = (i: number) => (points.length < 2 ? 50 : (i / (points.length - 1)) * 100);
  const y = (v: number) => 100 - (v / top) * 100;
  const line = (of: (p: PlotPoint) => number) =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(of(p))}`).join('');
  const main = line((p) => p.value);
  const shown = at === null ? null : points[at];
  const ticks = [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return (
    <PlotCard {...props}>
      <div dir="ltr" className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs text-muted">
        <div
          className="flex h-44 flex-col justify-between py-0 text-end leading-none tabular-nums"
          aria-hidden
        >
          <span>{short(top)}</span>
          <span>{short(top / 2)}</span>
          <span>{short(0)}</span>
        </div>
        <div
          role="img"
          aria-label={`${label}: ${points.map((p) => `${p.name} ${format(p.value)}`).join(', ')}`}
          className="relative h-44 touch-pan-y"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - box.left) / box.width) * (points.length - 1));
            setAt(Math.min(Math.max(i, 0), points.length - 1));
          }}
          onPointerLeave={() => setAt(null)}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="size-full overflow-visible"
            aria-hidden
          >
            {[0, 50, 100].map((v) => (
              <line
                key={v}
                x1="0"
                x2="100"
                y1={v}
                y2={v}
                className="stroke-line"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path
              d={`${main}L${x(points.length - 1)} 100L${x(0)} 100Z`}
              className="fill-chart-1 opacity-10"
            />
            {compare && (
              <path
                d={line((p) => p.compare ?? 0)}
                className="plot-line fill-none stroke-chart-2"
                strokeWidth="2"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
              />
            )}
            <path
              d={main}
              className="plot-line fill-none stroke-chart-1"
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
            />
          </svg>
          {[at ?? points.length - 1].map((i) => (
            <span key="mark" aria-hidden>
              {at !== null && (
                <span className="absolute inset-y-0 w-px bg-line-strong" style={{ left: `${x(i)}%` }} />
              )}
              {[
                ['bg-chart-1', points[i]!.value],
                ...(compare ? [['bg-chart-2', points[i]!.compare ?? 0] as const] : []),
              ].map(([tone, v]) => (
                <span
                  key={String(tone)}
                  className={cn(
                    'absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface',
                    String(tone),
                  )}
                  style={{ left: `${x(i)}%`, top: `${y(Number(v))}%` }}
                />
              ))}
            </span>
          ))}
          {shown && at !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 grid min-w-36 gap-1 rounded-md border border-line bg-raised px-3 py-2 text-sm text-ink shadow-float"
              style={
                at > points.length / 2
                  ? { right: `calc(${100 - x(at)}% + 12px)` }
                  : { left: `calc(${x(at)}% + 12px)` }
              }
            >
              <span className="text-xs text-muted">{shown.name}</span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden className="h-0.5 w-3 bg-chart-1" />
                <strong className="font-semibold">{format(shown.value)}</strong>
                <span className="text-muted">{series}</span>
              </span>
              {compare && (
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden className="h-0.5 w-3 bg-chart-2" />
                  <strong className="font-semibold">{format(shown.compare ?? 0)}</strong>
                  <span className="text-muted">{compare}</span>
                </span>
              )}
            </div>
          )}
        </div>
        <span />
        <div className="flex justify-between" aria-hidden>
          {ticks.map((i) => (
            <span key={i}>{points[i]?.name}</span>
          ))}
        </div>
      </div>
    </PlotCard>
  );
}

/** Magnitude by name: one colour, bars from one baseline, the number at the tip. Longest first unless the order means something. */
export function BarsPlot({ ordered, ...props }: PlotProps & { ordered?: boolean }) {
  const { points, format, short = format, label } = props;
  const top = Math.max(...points.map((p) => p.value), 1);
  const rows = ordered ? points : [...points].sort((a, b) => b.value - a.value);
  return (
    <PlotCard {...props}>
      <ul className="grid gap-3" aria-label={label}>
        {rows.map((p, i) => (
          <li
            key={p.name}
            title={`${p.name}: ${format(p.value)}`}
            className="group grid grid-cols-[minmax(5rem,30%)_1fr] items-center gap-3 text-sm"
          >
            <span className="truncate text-muted group-hover:text-ink">{p.name}</span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="plot-bar h-4 min-w-1 rounded-e-sm bg-chart-1 group-hover:opacity-80"
                style={{ inlineSize: `${(p.value / top) * 82}%`, animationDelay: `${i * 50}ms` }}
              />
              <span className="font-semibold tabular-nums">{short(p.value)}</span>
            </span>
          </li>
        ))}
      </ul>
    </PlotCard>
  );
}

/** One line in the corner of a number card: which way it went. The last day has a dot. Decoration beside the number. */
export function Spark({ points, className }: { points: number[]; className?: string }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const x = (i: number) => (i / (points.length - 1)) * 96 + 2;
  const y = (v: number) => 28 - ((v - min) / (max - min || 1)) * 24;
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  return (
    <span aria-hidden dir="ltr" className={cn('relative block h-8', className)}>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="size-full overflow-visible">
        <path
          d={d}
          className="plot-line fill-none stroke-chart-1"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
        />
      </svg>
      <span
        className="absolute size-2 -translate-1/2 rounded-full bg-chart-1 ring-2 ring-surface"
        style={{ left: `${x(points.length - 1)}%`, top: `${(y(points.at(-1)!) / 32) * 100}%` }}
      />
    </span>
  );
}
