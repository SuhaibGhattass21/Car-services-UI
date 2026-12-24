import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { DistrictsPage } from './districts-page';

vi.mock('@/shared/map/map', () => ({
  Map: ({ shapes }: { shapes: { id: string; kind?: string }[] }) => (
    <div data-testid="map">{shapes.map((s) => `${s.kind ?? 'saved'}:${s.id}`).join(',')}</div>
  ),
}));

const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['SA'], permissions: [], expires_at: '' }}>
      <DistrictsPage />
    </SessionProvider>,
  );
const file = (text: string) => new File([text], 'boundary.geojson', { type: 'application/geo+json' });
const ring = [
  [29.9, 31.1],
  [30, 31.1],
  [30, 31.2],
  [29.9, 31.2],
  [29.9, 31.1],
];

test('everything on the map is also in the list', async () => {
  app();
  const list = await screen.findByRole('list', { name: 'Districts' });
  const names = within(list)
    .getAllByRole('listitem')
    .map((li) => li.textContent);
  expect(names.join('|')).toMatch(/Alexandria East/);
  expect(names.join('|')).toMatch(/Alexandria West/);
  expect(screen.getByTestId('map').textContent!.split(',')).toHaveLength(2);
});

test('a file that is not a closed polygon is refused with the reason', async () => {
  app();
  const input = await screen.findByLabelText(/GeoJSON file/);
  await userEvent.upload(input, file(JSON.stringify({ type: 'Polygon', coordinates: [ring.slice(0, 4)] })));
  expect(await screen.findByText('A boundary ring must end where it starts.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Save district' })).toBeDisabled();
  await userEvent.upload(input, file(JSON.stringify({ type: 'Point', coordinates: [1, 2] })));
  expect(await screen.findByText(/must hold a Polygon or MultiPolygon/)).toBeVisible();
});

test('a good file is previewed on the map and in the list before saving', async () => {
  app();
  await userEvent.upload(
    await screen.findByLabelText(/GeoJSON file/),
    file(JSON.stringify({ type: 'Polygon', coordinates: [ring] })),
  );
  await waitFor(() => expect(screen.getByTestId('map').textContent).toContain('preview:preview'));
  expect(screen.getByText(/Preview: 4 boundary points/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Save district' })).toBeEnabled();
});

test('the map code is only in the districts page and the live map', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) =>
      statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)],
    );
  const importers = files('src')
    .filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('.test.'))
    .filter((f) =>
      /from '(@\/shared\/map\/map|maplibre-gl)'|import\('maplibre-gl'\)/.test(readFileSync(f, 'utf8')),
    )
    .map((f) => f.split(sep).join('/'));
  expect(importers.sort()).toEqual([
    'src/features/dispatch/ui/districts-page.tsx',
    'src/features/tracking/ui/live-map.tsx',
    'src/shared/map/map.tsx',
  ]);
});
