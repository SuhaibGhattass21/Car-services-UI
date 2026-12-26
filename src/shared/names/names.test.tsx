import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { useWord } from '@/shared/i18n/word';
import { SessionProvider } from '@/shared/session';
import { Named } from './named';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const app = (ui: React.ReactElement, locale: 'en' | 'ar' = 'en') =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['SA'], permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
    { locale },
  );

test('many names on one page travel in one request, and an unknown id is still shown', async () => {
  const asked: string[] = [];
  server.use(
    http.get('*/api/v1/directory', ({ request }) => {
      const ids = new URL(request.url).searchParams.get('ids')!;
      asked.push(ids);
      return HttpResponse.json({
        items: ids
          .split(',')
          .filter((x) => x !== id(3))
          .map((x) => ({ id: x, kind: 'person', label: `Person ${Number(x.slice(-2))}` })),
      });
    }),
  );
  app(
    <>
      <Named id={id(1)} />
      <Named id={id(2)} />
      <Named id={id(3)} />
      <Named id={id(1)} />
    </>,
  );
  expect(await screen.findAllByText('Person 1')).toHaveLength(2);
  expect(screen.getByText('Person 2')).toBeVisible();
  expect(screen.getByText(id(3).slice(0, 8))).toBeVisible();
  expect(asked).toHaveLength(1);
  expect(asked[0]!.split(',')).toHaveLength(3);
});

const Say = ({ code }: { code: string }) => <p>{useWord()(code)}</p>;

test('a code reads as a word in both languages, and one nobody translated still reads as words', () => {
  app(<Say code="high" />, 'ar');
  expect(screen.queryByText('high')).toBeNull();
  app(<Say code="never_seen.before" />);
  expect(screen.getByText('Never seen before')).toBeVisible();
  app(<Say code="Peter Maher" />);
  expect(screen.getByText('Peter Maher')).toBeVisible();
});
