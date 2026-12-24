import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '@/mocks/server';

// Any request without a handler fails the test: no silent gaps in the mocks.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

// jsdom has no ResizeObserver; radix measures checkboxes and switches with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// msw cannot read the bytes of a jsdom Blob, so a test upload sends the PUT without its body. Nothing reads it.
const send = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.send = function (body) {
  return send.call(this, body instanceof Blob ? null : body);
};

// Vitest's createObjectURL cannot read a jsdom Blob. A preview address is all the components need.
URL.createObjectURL = () => 'blob:mock-preview';
URL.revokeObjectURL = () => {};
