import { setupWorker } from 'msw/browser';
import { demo } from './demo';
import { handlers } from './handlers';

export const worker = setupWorker(...demo, ...handlers);
