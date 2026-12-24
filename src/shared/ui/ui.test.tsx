import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { Button } from './button';
import { Age, Money, Plate } from './data';
import { HazardFlag, StatusBadge } from './status';

test('a busy button keeps its label and ignores a second press', async () => {
  const press = vi.fn();
  const { rerender } = renderApp(<Button onClick={press}>Accept request</Button>);
  await userEvent.click(screen.getByRole('button', { name: 'Accept request' }));
  rerender(
    <Button busy onClick={press}>
      Accept request
    </Button>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Accept request' }));
  expect(press).toHaveBeenCalledOnce();
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
});

test('a state uses its own word before the shared one', () => {
  renderApp(
    <>
      <StatusBadge entity="custody" state="held" />
      <StatusBadge entity="request" state="held" />
    </>,
  );
  expect(screen.getByText('In our custody')).toBeVisible();
  expect(screen.getByText('On hold')).toBeVisible();
});

test('amounts, plates and ages read the same in Arabic', () => {
  renderApp(
    <>
      <Money minor={125050} />
      <Plate>س ط ع 4821</Plate>
      <Age at={new Date(Date.now() - 5 * 60_000).toISOString()} />
      <HazardFlag />
    </>,
    { locale: 'ar' },
  );
  expect(screen.getByText(/1,250\.50/)).toBeVisible();
  expect(screen.getByText('س ط ع 4821').tagName).toBe('BDI');
  expect(screen.getByText(/5/, { selector: 'time' })).toHaveAttribute('title');
  expect(screen.getByText('خطر على الطريق')).toBeVisible();
});
