import { http, HttpResponse } from 'msw';

const assets = new Map<string, { type: string; polls: number }>();
let links = 0;
/** Tests read this to count how many access links were asked for. */
export const accessCount = () => links;
export const resetFiles = () => {
  assets.clear();
  links = 0;
};

const uuid = () => crypto.randomUUID();

/** Uploads become clean after one more look. A Windows executable is turned down by the "safety check". */
export const files = [
  http.post('*/api/v1/files/start', async ({ request }) => {
    const body = (await request.json()) as { media_type: string };
    const id = uuid();
    assets.set(id, { type: body.media_type, polls: 0 });
    return HttpResponse.json({
      asset_id: id,
      upload_url: `${new URL(request.url).origin}/mock-upload/${id}`,
      expires_at: new Date(Date.now() + 600_000).toISOString(),
    });
  }),
  http.put('*/mock-upload/:id', () => new HttpResponse(null, { status: 200 })),
  http.post('*/api/v1/files/:id/complete', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: uuid() }),
  ),
  http.get('*/api/v1/files/:id/status', ({ params }) => {
    const asset = assets.get(String(params.id));
    if (!asset) return HttpResponse.json({ id: params.id, state: 'clean' });
    asset.polls += 1;
    const state =
      asset.type === 'application/x-msdownload' ? 'rejected' : asset.polls < 2 ? 'quarantined' : 'clean';
    return HttpResponse.json({ id: params.id, state });
  }),
  http.get('*/api/v1/files/:id/access', ({ params, request }) => {
    links += 1;
    return HttpResponse.json({
      url: `${new URL(request.url).origin}/mock-file/${params.id}?n=${links}`,
      expires_at: new Date(Date.now() + 120_000).toISOString(),
    });
  }),
];
