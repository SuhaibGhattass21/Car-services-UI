import type { RequestHandler } from 'msw';
import { session } from './session';

// Each feature owns src/mocks/<feature>.ts and is spread in here.
export const handlers: RequestHandler[] = [...session];
