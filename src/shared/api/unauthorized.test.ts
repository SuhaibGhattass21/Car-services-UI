import { QueryClient } from '@tanstack/react-query';
import { forgetPerson, handleUnauthorized, startLeaving } from './unauthorized';

const at = (path: string) => {
  const go = vi.fn();
  const client = new QueryClient();
  client.setQueryData(['customers'], 'somebody');
  handleUnauthorized(client, { path, go });
  return { go, kept: client.getQueryData(['customers']) };
};

test('a lost session forgets every record and leads to sign-in, with the way back', () => {
  const { go, kept } = at('/jobs?state=active');
  expect(go).toHaveBeenCalledWith('/sign-in?next=%2Fjobs%3Fstate%3Dactive');
  expect(kept).toBeUndefined();
});

test.each(['/sign-in', '/activate', '/recover', '/reset', '/identity'])('%s stays where it is', (path) => {
  expect(at(path).go).not.toHaveBeenCalled();
});

test('signing out is not a lost session: no reload, no way back for the next person, and nothing is kept', () => {
  const go = vi.fn();
  const client = new QueryClient();
  client.setQueryData(['customers'], 'somebody');
  startLeaving(client);
  handleUnauthorized(client, { path: '/jobs/7', go });
  expect(go).not.toHaveBeenCalled();
  forgetPerson(client);
  expect(client.getQueryData(['customers'])).toBeUndefined();
  handleUnauthorized(client, { path: '/jobs/7', go });
  expect(go).toHaveBeenCalledWith('/sign-in?next=%2Fjobs%2F7');
});
