import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { renderApp } from '@/mocks/render';
import RouteError from './error';

afterEach(() => vi.restoreAllMocks());

it('says what happened without the raw text, shows the reference, reports two fields and retries on request', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const retry = vi.fn();
  const error = Object.assign(new Error('secret plate 123'), { digest: 'd-9' });
  renderApp(<RouteError error={error} reset={retry} />);
  expect(screen.getByRole('alert')).toHaveTextContent(/went wrong on this page/i);
  expect(screen.getByText('d-9')).toBeVisible();
  expect(screen.queryByText(/secret plate/)).toBeNull();
  expect(log).toHaveBeenCalledWith('[autoserve] ui_error d-9');
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retry).toHaveBeenCalledTimes(1);
});
