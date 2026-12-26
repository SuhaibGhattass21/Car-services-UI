import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiProblem } from './problem';
import { reportError, toReport } from './report';

describe('error reports carry a code and a correlation id only', () => {
  afterEach(() => vi.restoreAllMocks());

  it('takes both from an API problem and drops the message and the fields', () => {
    const p = new ApiProblem(422, {
      code: 'invoice_unpaid',
      message: 'Customer +201009998877 owes',
      correlation: 'c-42',
    });
    expect(toReport(p)).toEqual({ code: 'invoice_unpaid', correlation: 'c-42' });
  });

  it('uses the digest of a render error and never its message', () => {
    const e = Object.assign(new Error('secret plate 123'), { digest: 'd-9' });
    expect(toReport(e)).toEqual({ code: 'ui_error', correlation: 'd-9' });
  });

  it('prints one line with nothing else', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    reportError(Object.assign(new Error('secret plate 123'), { digest: 'd-9' }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('[autoserve] ui_error d-9');
  });
});
