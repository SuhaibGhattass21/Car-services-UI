import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { BarsPlot, niceTop, type PlotPoint } from './plots';

const points = (n: number): PlotPoint[] =>
  Array.from({ length: n }, (_, i) => ({ name: `S${i + 1}`, value: i + 1 }));
const minutes = (n: number) => `${n} min`;

test('the top of an axis is a round number that holds the largest value', () => {
  expect(niceTop(0)).toBeGreaterThan(0);
  for (const max of [1, 7, 23, 99, 412, 5960]) expect(niceTop(max)).toBeGreaterThanOrEqual(max);
});

test('bars go from the largest down, unless their order means something', () => {
  const { unmount } = renderApp(
    <BarsPlot points={points(3)} label="Response" series="min" format={minutes} />,
  );
  const names = () =>
    within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .map((li) => li.title);
  expect(names()).toEqual(['S3: 3 min', 'S2: 2 min', 'S1: 1 min']);
  unmount();
  renderApp(<BarsPlot ordered points={points(3)} label="Funnel" series="min" format={minutes} />);
  expect(names()).toEqual(['S1: 1 min', 'S2: 2 min', 'S3: 3 min']);
});

test('the table is one press away and holds exactly the numbers of the plot', async () => {
  renderApp(<BarsPlot points={points(3)} label="Response" series="min" format={minutes} />);
  await userEvent.click(screen.getByRole('button', { name: 'Show as a table' }));
  const table = within(screen.getByRole('region', { name: 'Response · table' })).getByRole('table');
  expect(within(table).getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual(['S11 min', 'S22 min', 'S33 min']); // prettier-ignore
});
