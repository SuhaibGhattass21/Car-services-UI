import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { Adding } from './adding';

const page = (
  <>
    <Adding label="Add">
      {(close) => (
        <form>
          <input aria-label="Name" />
          <button type="button" onClick={close}>
            Save
          </button>
          <a href="/elsewhere">Elsewhere</a>
        </form>
      )}
    </Adding>
  </>
);
const leave = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
const follow = async () => {
  const link = screen.getByRole('link', { name: 'Elsewhere' });
  link.addEventListener('click', (e) => e.preventDefault());
  await userEvent.click(link);
};

test('typed work asks before it is lost, saved work and an untouched form do not', async () => {
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  renderApp(page);
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));
  await follow();
  expect(ask).not.toHaveBeenCalled();
  expect(leave()).toBe(true);

  await userEvent.type(screen.getByLabelText('Name'), 'Hala');
  await follow();
  expect(ask).toHaveBeenCalledWith('You have changes that are not saved. Leave without saving?');
  expect(leave()).toBe(false);

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(leave()).toBe(true);
});
