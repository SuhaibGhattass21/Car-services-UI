import createClient, { type Middleware } from 'openapi-fetch';
import { ApiProblem } from './problem';
import type { Proposed } from './proposed';
import type { paths } from './schema';

const csrf = () =>
  typeof document === 'undefined' ? undefined : document.cookie.match(/(?:^|; )csrf_token=([^;]+)/)?.[1];

const guard: Middleware = {
  onRequest({ request }) {
    const token = csrf();
    if (request.method !== 'GET' && token) request.headers.set('X-CSRF-Token', decodeURIComponent(token));
    // Names, titles and notices come in the reader's language (docs/contract/proposed.md P-07).
    if (typeof document !== 'undefined' && document.documentElement.lang)
      request.headers.set('Accept-Language', document.documentElement.lang);
    return request;
  },
  async onResponse({ response }) {
    if (response.ok) return response;
    const body = await response
      .clone()
      .json()
      .catch(() => undefined);
    throw new ApiProblem(response.status, body);
  },
};

export const api = createClient<paths & Proposed>({
  baseUrl: `${globalThis.location?.origin ?? 'http://localhost'}/api/v1`,
  credentials: 'same-origin',
  fetch: (request) => globalThis.fetch(request),
});
api.use(guard);

/** Non-2xx already threw in the middleware, so `data` is present here. */
export const unwrap = async <T>(call: Promise<{ data?: T }>): Promise<T> => (await call).data as T;
