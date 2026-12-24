'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from './button';

export interface ChartRow {
  name: string;
  value: number;
}

const colours = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];
export const MAX_SERIES = colours.length;

/** The first six series keep their place and colour; anything after them is one grey "Other". Never a recycled colour. */
export function withOther(rows: ChartRow[], other: string): ChartRow[] {
  if (rows.length <= MAX_SERIES) return rows;
  const rest = rows.slice(MAX_SERIES - 1);
  return [...rows.slice(0, MAX_SERIES - 1), { name: other, value: rest.reduce((n, r) => n + r.value, 0) }];
}

/**
 * One bar chart with one axis, and the very same rows as a table one press away. The chart and the table are drawn
 * from the same list, so they cannot differ. `format` writes a value in the page's language.
 */
export function BarChartCard({
  rows,
  label,
  format,
}: {
  rows: ChartRow[];
  label: string;
  format: (n: number) => string;
}) {
  const t = useTranslations('common.chart');
  const [table, setTable] = useState(false);
  const shown = withOther(rows, t('other'));
  return (
    <figure className="grid gap-3" aria-label={label}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{label}</span>
        <Button size="sm" aria-pressed={table} aria-keyshortcuts="T" onClick={() => setTable(!table)}>
          {table ? t('showChart') : t('showTable')}
        </Button>
      </figcaption>
      {table ? (
        <table className="w-full text-start" aria-label={`${label} · ${t('table')}`}>
          <thead>
            <tr className="text-sm text-muted">
              <th className="p-2 text-start font-semibold">{t('name')}</th>
              <th className="p-2 text-start font-semibold">{t('value')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-line">
                <th scope="row" className="p-2 text-start font-semibold">
                  {r.name}
                </th>
                <td className="p-2" dir="ltr">
                  {format(r.value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div
          className="h-64 w-full"
          dir="ltr"
          role="img"
          aria-label={`${label}: ${shown.map((r) => `${r.name} ${format(r.value)}`).join(', ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={shown} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                stroke="var(--line-strong)"
              />
              <YAxis
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                stroke="var(--line-strong)"
                tickFormatter={(n: number) => format(n)}
              />
              <Tooltip formatter={(n) => format(Number(n))} />
              <Bar dataKey="value" isAnimationActive={false}>
                {shown.map((r, i) => (
                  <Cell
                    key={r.name}
                    fill={i < MAX_SERIES - 1 || rows.length <= MAX_SERIES ? colours[i] : 'var(--line-strong)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </figure>
  );
}
