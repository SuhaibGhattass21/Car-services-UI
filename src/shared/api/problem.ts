import type { components } from './schema';

type Body = components['schemas']['Problem'];

/** The one error type the portal throws. UI translates `code`; it never shows `message` raw. */
export class ApiProblem extends Error {
  readonly status: number;
  readonly code: string;
  readonly correlation?: string;
  readonly fields: string[];

  constructor(status: number, body?: Partial<Body>) {
    super(body?.message ?? `HTTP ${status}`);
    this.name = 'ApiProblem';
    this.status = status;
    this.code = body?.code ?? `http_${status}`;
    this.correlation = body?.correlation;
    this.fields = body?.errors ?? [];
  }

  /** 412: someone changed the record. Reload, keep the draft, ask for a fresh review. Never resubmit. */
  get isStale() {
    return this.status === 412;
  }
  /** 422: a business gate is not met. Show the exact unmet condition. */
  get isBlocked() {
    return this.status === 422;
  }
  get isRetryable() {
    return this.status === 429 || this.status === 503;
  }
}
