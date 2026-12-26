import { http, HttpResponse } from 'msw';

// The proposed operations for unit tests and for browsers that chose a role with the `mock-roles` cookie: honest, empty
// answers. The demo company (src/mocks/demo) answers them in full.
export const proposedMock = [
  http.get('*/api/v1/directory', () => HttpResponse.json({ items: [] })),
  http.get('*/api/v1/me/notices', () => HttpResponse.json({ items: [], unread: 0 })),
  http.get('*/api/v1/access/people', () => HttpResponse.json({ items: [] })),
  http.get('*/api/v1/access/requests', () => HttpResponse.json({ items: [] })),
  http.get('*/api/v1/home', () =>
    HttpResponse.json({ tiles: [], needs: [], jobs: [], people: [], charts: [] }),
  ),
];
