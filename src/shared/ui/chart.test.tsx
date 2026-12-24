import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { BarChartCard, type ChartRow, MAX_SERIES, withOther } from './chart';

const rows = (n: number): ChartRow[] =>
  Array.from({ length: n }, (_, i) => ({ name: `S${i + 1}`, value: i + 1 }));

test('up to six series keep their own place; a seventh and later become one "Other"', () => {
  expect(withOther(rows(6), 'Other')).toHaveLength(6);
  const seven = withOther(rows(7), 'Other');
  expect(seven).toHaveLength(MAX_SERIES);
  expect(seven.at(-1)).toEqual({ name: 'Other', value: 6 + 7 });
  expect(seven.slice(0, 5).map((r) => r.name)).toEqual(['S1', 'S2', 'S3', 'S4', 'S5']);
});

test('the table is one press away and holds exactly the chart’s rows', async () => {
  renderApp(<BarChartCard rows={rows(3)} label="Response" format={(n) => `${n} min`} />);
  const chart = screen.getByRole('img', { name: /Response: S1 1 min, S2 2 min, S3 3 min/ });
  expect(chart).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Show as a table' }));
  const table = screen.getByRole('table', { name: 'Response · table' });
  expect(
    within(table)
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.textContent),
  ).toEqual(['S11 min', 'S22 min', 'S33 min']);
});
