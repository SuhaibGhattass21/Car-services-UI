import { api, unwrap } from '@/shared/api/client';
import { ApiProblem } from '@/shared/api/problem';
import { ifMatchOf } from '@/shared/api/use-command';
import { target } from '@/shared/api/version';

export type UploadPhase = 'hashing' | 'uploading' | 'checking';
export interface UploadProgress {
  phase: UploadPhase;
  /** 0 to 1 while uploading, otherwise absent. */
  fraction?: number;
}
export interface UploadOptions {
  /** What the file is for, as the contract's `purpose`. */
  purpose: string;
  target?: string;
  /** The asset this one replaces, so the old one keeps its history (R-21). */
  previous?: string;
  onProgress?: (p: UploadProgress) => void;
  /** Milliseconds between status checks. */
  pollEvery?: number;
}

/** The safety check turned the file down. The API gives no reason (see backend-questions Q6). */
export class UploadRejected extends Error {
  constructor(readonly assetId: string) {
    super('rejected');
    this.name = 'UploadRejected';
  }
}
export class UploadCancelled extends Error {
  constructor() {
    super('cancelled');
    this.name = 'UploadCancelled';
  }
}

export async function sha256(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const key = () => ({ 'Idempotency-Key': crypto.randomUUID() });
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new UploadCancelled());
      },
      { once: true },
    );
  });

/** The one place bytes leave the browser: XMLHttpRequest, because only it reports upload progress. */
function put(url: string, file: File, signal: AbortSignal, onFraction: (f: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onFraction(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ApiProblem(xhr.status || 0));
    xhr.onerror = () => reject(new ApiProblem(0));
    xhr.onabort = () => reject(new UploadCancelled());
    signal.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

/**
 * Hash in the browser, ask for an upload grant, PUT the bytes, say it is complete, then ask until the safety
 * check says `clean` or `rejected`. Resolves with the asset id only when clean. Cancel stops at any step.
 */
export function uploadFile(file: File, opts: UploadOptions) {
  const controller = new AbortController();
  const { signal } = controller;
  const report = (p: UploadProgress) => opts.onProgress?.(p);
  const run = async (): Promise<string> => {
    report({ phase: 'hashing' });
    const checksum = await sha256(await file.arrayBuffer());
    if (signal.aborted) throw new UploadCancelled();
    const grant = await unwrap(
      api.POST('/files/start', {
        params: { header: key() },
        body: {
          media_type: file.type,
          bytes: file.size,
          checksum,
          purpose: opts.purpose,
          target: opts.target,
          previous: opts.previous,
        },
        signal,
      }),
    );
    report({ phase: 'uploading', fraction: 0 });
    await put(grant.upload_url, file, signal, (fraction) => report({ phase: 'uploading', fraction }));
    const { version } = await unwrap(
      api.GET('/records/{id}/version', {
        params: { path: { id: grant.asset_id }, query: { target_type: target.file } },
        signal,
      }),
    );
    await unwrap(
      api.POST('/files/{id}/complete', {
        params: { path: { id: grant.asset_id }, header: { ...key(), ...ifMatchOf(version) } },
        body: { checksum },
        signal,
      }),
    );
    report({ phase: 'checking' });
    for (;;) {
      const { state } = await unwrap(
        api.GET('/files/{id}/status', { params: { path: { id: grant.asset_id } }, signal }),
      );
      if (state === 'clean') return grant.asset_id;
      if (state === 'rejected') throw new UploadRejected(grant.asset_id);
      await wait(opts.pollEvery ?? 1_500, signal);
    }
  };
  return { promise: run(), cancel: () => controller.abort() };
}
