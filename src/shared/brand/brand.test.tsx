import { screen } from '@testing-library/react';
import { renderApp } from '@/mocks/render';
import { JobTrack } from './job-track';
import { LiveDot } from './live-dot';
import { Loader } from './loader';
import { Logo } from './logo';

test('the track marks exactly one current stop', () => {
  const stops = ['a', 'b', 'c'].map((id) => ({ id, label: id }));
  renderApp(<JobTrack label="Job" stops={stops} at={1} />);
  expect(screen.getByRole('list', { name: 'Job' })).toHaveAttribute('data-moving', 'false');
  const items = screen.getAllByRole('listitem');
  expect(items.map((li) => li.dataset.state)).toEqual(['done', 'now', 'ahead']);
  expect(items.filter((li) => li.getAttribute('aria-current') === 'step')).toHaveLength(1);
});

test('the loader says what is loading', () => {
  renderApp(<Loader label="Loading requests" />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading requests');
});

test('a position always carries words, not only a dot', () => {
  renderApp(<LiveDot status="stale" label="Last seen 14 minutes ago" />);
  expect(screen.getByText('Last seen 14 minutes ago')).toBeVisible();
});

test('the logo is named after the product in both languages', () => {
  renderApp(<Logo />, { locale: 'ar' });
  expect(screen.getByRole('img', { name: 'AutoServe' })).toBeInTheDocument();
});
