import type { RequestHandler } from 'msw';
import { catalog } from './catalog';
import { files } from './files';
import { pickers } from './pickers';
import { tasksMock } from './tasks';
import { session } from './session';

// Each feature owns src/mocks/<feature>.ts and is spread in here.
export const handlers: RequestHandler[] = [...session, ...files, ...pickers, ...tasksMock, ...catalog];
