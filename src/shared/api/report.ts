import { ApiProblem } from './problem';

/** What may leave the browser about a failure: the code and the correlation id. Never the message, the stack or any data. */
export type ErrorReport = { code: string; correlation?: string };

export function toReport(error: unknown): ErrorReport {
  if (error instanceof ApiProblem) return { code: error.code, correlation: error.correlation };
  const digest = (error as { digest?: unknown } | null)?.digest;
  return { code: 'ui_error', correlation: typeof digest === 'string' ? digest : undefined };
}

/** The one place a failure is reported. The contract has no operation for client errors yet, so it goes to the console
 *  as the two fields only; when the backend names one, only this function changes. */
export function reportError(error: unknown) {
  const { code, correlation } = toReport(error);
  console.error(`[autoserve] ${code}${correlation ? ` ${correlation}` : ''}`);
}
