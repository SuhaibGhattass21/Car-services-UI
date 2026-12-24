// One JSON file per feature and locale. Add the import and the key in both objects.
import arAuth from './ar/auth.json';
import arCommon from './ar/common.json';
import arDecision from './ar/decision.json';
import arDynamic from './ar/dynamic.json';
import arEvidence from './ar/evidence.json';
import arForm from './ar/form.json';
import arIdentity from './ar/identity.json';
import arPage from './ar/page.json';
import arPickers from './ar/pickers.json';
import arPortal from './ar/portal.json';
import arProblems from './ar/problems.json';
import arQueue from './ar/queue.json';
import arRecord from './ar/record.json';
import arStates from './ar/states.json';
import enAuth from './en/auth.json';
import enCommon from './en/common.json';
import enDecision from './en/decision.json';
import enDynamic from './en/dynamic.json';
import enEvidence from './en/evidence.json';
import enForm from './en/form.json';
import enIdentity from './en/identity.json';
import enPage from './en/page.json';
import enPickers from './en/pickers.json';
import enPortal from './en/portal.json';
import enProblems from './en/problems.json';
import enQueue from './en/queue.json';
import enRecord from './en/record.json';
import enStates from './en/states.json';

const en = {
  auth: enAuth,
  common: enCommon,
  decision: enDecision,
  dynamic: enDynamic,
  evidence: enEvidence,
  form: enForm,
  identity: enIdentity,
  page: enPage,
  pickers: enPickers,
  portal: enPortal,
  problems: enProblems,
  queue: enQueue,
  record: enRecord,
  states: enStates,
};
const ar: typeof en = {
  auth: arAuth,
  common: arCommon,
  decision: arDecision,
  dynamic: arDynamic,
  evidence: arEvidence,
  form: arForm,
  identity: arIdentity,
  page: arPage,
  pickers: arPickers,
  portal: arPortal,
  problems: arProblems,
  queue: arQueue,
  record: arRecord,
  states: arStates,
};

export const messages = { ar, en };
