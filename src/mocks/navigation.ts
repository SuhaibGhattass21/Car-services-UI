// A small stand-in for next/navigation in component tests: the URL is real state, `replace` changes it.
// Use: vi.mock('next/navigation', () => import('@/mocks/navigation'));
import { useSyncExternalStore } from 'react';

let url = '/queue';
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const read = () => url;

export const setUrl = (next: string) => {
  url = next;
  listeners.forEach((l) => l());
};
export const currentUrl = () => url;

export const useSearchParams = () =>
  new URLSearchParams(useSyncExternalStore(subscribe, read).split('?')[1] ?? '');
export const usePathname = () => useSyncExternalStore(subscribe, read).split('?')[0]!;
export const useRouter = () => ({
  replace: setUrl,
  push: setUrl,
  back: () => {},
  refresh: () => {},
  prefetch: () => {},
});
