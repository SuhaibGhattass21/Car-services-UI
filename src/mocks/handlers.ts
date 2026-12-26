import type { RequestHandler } from 'msw';
import { access } from './access';
import { auditMock } from './audit';
import { billingMock } from './billing';
import { catalog } from './catalog';
import { customersMock } from './customers';
import { custodyMock } from './custody';
import { dispatchMock } from './dispatch';
import { intake } from './intake';
import { feesMock } from './fees';
import { files } from './files';
import { jobsMock } from './jobs';
import { journeyMock } from './journey';
import { peopleMock } from './people';
import { pickers } from './pickers';
import { proposedMock } from './proposed';
import { supportMock } from './support';
import { tasksMock } from './tasks';
import { procurementMock } from './procurement';
import { qualityMock } from './quality';
import { quotesMock } from './quotes';
import { reportsMock } from './reports';
import { requestsMock } from './requests';
import { schedulingMock } from './scheduling';
import { technicalMock } from './technical';
import { workshopMock } from './workshop';
import { trackingMock } from './tracking';
import { session } from './session';

// Each feature owns src/mocks/<feature>.ts and is spread in here.
export const handlers: RequestHandler[] = [
  ...journeyMock,
  ...session,
  ...files,
  ...pickers,
  ...proposedMock,
  ...tasksMock,
  ...catalog,
  ...access,
  ...dispatchMock,
  ...intake,
  ...requestsMock,
  ...feesMock,
  ...billingMock,
  ...schedulingMock,
  ...jobsMock,
  ...trackingMock,
  ...technicalMock,
  ...quotesMock,
  ...qualityMock,
  ...custodyMock,
  ...customersMock,
  ...supportMock,
  ...peopleMock,
  ...reportsMock,
  ...auditMock,
  ...workshopMock,
  ...procurementMock,
];
