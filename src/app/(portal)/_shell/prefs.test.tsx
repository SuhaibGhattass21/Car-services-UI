import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { LanguageToggle, ThemeToggle } from './prefs';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

test('the theme applies to the page at once and is remembered in a cookie', async () => {
  document.documentElement.dataset.theme = 'light';
  renderApp(<ThemeToggle />);
  await userEvent.click(screen.getByRole('button', { name: /^Theme/ }));
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Dark' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(document.cookie).toContain('theme=dark');
  await userEvent.click(screen.getByRole('button', { name: /^Theme/ }));
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'System' }));
  expect(document.documentElement.dataset.theme).toBeUndefined();
});

test('the language flips direction at once and is remembered in a cookie', async () => {
  renderApp(<LanguageToggle />);
  await userEvent.click(screen.getByRole('button', { name: 'العربية' }));
  expect(document.documentElement.dir).toBe('rtl');
  expect(document.documentElement.lang).toBe('ar');
  expect(document.cookie).toContain('locale=ar');
});
