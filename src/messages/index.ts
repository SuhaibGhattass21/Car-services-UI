// One JSON file per feature and locale. Add the import and the key in both objects.
import arAccess from './ar/access.json';
import arAccount from './ar/account.json';
import arApprovals from './ar/approvals.json';
import arAudit from './ar/audit.json';
import arAuth from './ar/auth.json';
import arBilling from './ar/billing.json';
import arCatalog from './ar/catalog.json';
import arCodes from './ar/codes.json';
import arCommon from './ar/common.json';
import arCustomers from './ar/customers.json';
import arCustody from './ar/custody.json';
import arDecision from './ar/decision.json';
import arDynamic from './ar/dynamic.json';
import arDiagnosis from './ar/diagnosis.json';
import arDispatch from './ar/dispatch.json';
import arDistricts from './ar/districts.json';
import arEvidence from './ar/evidence.json';
import arFeedback from './ar/feedback.json';
import arFees from './ar/fees.json';
import arFleet from './ar/fleet.json';
import arGuide from './ar/guide.json';
import arHome from './ar/home.json';
import arTeamAccess from './ar/team-access.json';
import arShell from './ar/shell.json';
import arForm from './ar/form.json';
import arIdentity from './ar/identity.json';
import arIntake from './ar/intake.json';
import arInvoices from './ar/invoices.json';
import arJobs from './ar/jobs.json';
import arMe from './ar/me.json';
import arMap from './ar/map.json';
import arNav from './ar/nav.json';
import arPage from './ar/page.json';
import arPeopleAccess from './ar/people-access.json';
import arPeople from './ar/people.json';
import arPickers from './ar/pickers.json';
import arPortal from './ar/portal.json';
import arProblems from './ar/problems.json';
import arProcurement from './ar/procurement.json';
import arQuality from './ar/quality.json';
import arQueue from './ar/queue.json';
import arQuotes from './ar/quotes.json';
import arRecord from './ar/record.json';
import arTeams from './ar/teams.json';
import arWorkshop from './ar/workshop.json';
import arUpdates from './ar/updates.json';
import arWork from './ar/work.json';
import arSupport from './ar/support.json';
import arTasks from './ar/tasks.json';
import arRevisions from './ar/revisions.json';
import arReports from './ar/reports.json';
import arRequests from './ar/requests.json';
import arScheduling from './ar/scheduling.json';
import arTow from './ar/tow.json';
import arStates from './ar/states.json';
import enAccess from './en/access.json';
import enAccount from './en/account.json';
import enApprovals from './en/approvals.json';
import enAudit from './en/audit.json';
import enAuth from './en/auth.json';
import enBilling from './en/billing.json';
import enCatalog from './en/catalog.json';
import enCodes from './en/codes.json';
import enCommon from './en/common.json';
import enCustomers from './en/customers.json';
import enCustody from './en/custody.json';
import enDecision from './en/decision.json';
import enDynamic from './en/dynamic.json';
import enDiagnosis from './en/diagnosis.json';
import enDispatch from './en/dispatch.json';
import enDistricts from './en/districts.json';
import enEvidence from './en/evidence.json';
import enFeedback from './en/feedback.json';
import enFees from './en/fees.json';
import enFleet from './en/fleet.json';
import enGuide from './en/guide.json';
import enHome from './en/home.json';
import enTeamAccess from './en/team-access.json';
import enShell from './en/shell.json';
import enForm from './en/form.json';
import enIdentity from './en/identity.json';
import enIntake from './en/intake.json';
import enInvoices from './en/invoices.json';
import enJobs from './en/jobs.json';
import enMe from './en/me.json';
import enMap from './en/map.json';
import enNav from './en/nav.json';
import enPage from './en/page.json';
import enPeopleAccess from './en/people-access.json';
import enPeople from './en/people.json';
import enPickers from './en/pickers.json';
import enPortal from './en/portal.json';
import enProblems from './en/problems.json';
import enProcurement from './en/procurement.json';
import enQuality from './en/quality.json';
import enQueue from './en/queue.json';
import enQuotes from './en/quotes.json';
import enRecord from './en/record.json';
import enTeams from './en/teams.json';
import enWorkshop from './en/workshop.json';
import enUpdates from './en/updates.json';
import enWork from './en/work.json';
import enSupport from './en/support.json';
import enTasks from './en/tasks.json';
import enRevisions from './en/revisions.json';
import enReports from './en/reports.json';
import enRequests from './en/requests.json';
import enScheduling from './en/scheduling.json';
import enTow from './en/tow.json';
import enStates from './en/states.json';

const en = {
  access: enAccess,
  account: enAccount,
  approvals: enApprovals,
  audit: enAudit,
  auth: enAuth,
  billing: enBilling,
  catalog: enCatalog,
  codes: enCodes,
  common: enCommon,
  customers: enCustomers,
  custody: enCustody,
  decision: enDecision,
  dynamic: enDynamic,
  diagnosis: enDiagnosis,
  dispatch: enDispatch,
  districts: enDistricts,
  evidence: enEvidence,
  feedback: enFeedback,
  fees: enFees,
  fleet: enFleet,
  form: enForm,
  shell: enShell,
  teamAccess: enTeamAccess,
  home: enHome,
  guide: enGuide,
  identity: enIdentity,
  intake: enIntake,
  invoices: enInvoices,
  jobs: enJobs,
  map: enMap,
  me: enMe,
  nav: enNav,
  page: enPage,
  peopleAccess: enPeopleAccess,
  people: enPeople,
  pickers: enPickers,
  portal: enPortal,
  problems: enProblems,
  procurement: enProcurement,
  quality: enQuality,
  queue: enQueue,
  reports: enReports,
  requests: enRequests,
  revisions: enRevisions,
  scheduling: enScheduling,
  quotes: enQuotes,
  record: enRecord,
  states: enStates,
  support: enSupport,
  tasks: enTasks,
  tow: enTow,
  updates: enUpdates,
  workshop: enWorkshop,
  work: enWork,
  teams: enTeams,
};
const ar: typeof en = {
  access: arAccess,
  account: arAccount,
  approvals: arApprovals,
  audit: arAudit,
  auth: arAuth,
  billing: arBilling,
  catalog: arCatalog,
  codes: arCodes,
  common: arCommon,
  customers: arCustomers,
  custody: arCustody,
  decision: arDecision,
  dynamic: arDynamic,
  diagnosis: arDiagnosis,
  dispatch: arDispatch,
  districts: arDistricts,
  evidence: arEvidence,
  feedback: arFeedback,
  fees: arFees,
  fleet: arFleet,
  form: arForm,
  shell: arShell,
  teamAccess: arTeamAccess,
  home: arHome,
  guide: arGuide,
  identity: arIdentity,
  intake: arIntake,
  invoices: arInvoices,
  jobs: arJobs,
  map: arMap,
  me: arMe,
  nav: arNav,
  page: arPage,
  peopleAccess: arPeopleAccess,
  people: arPeople,
  pickers: arPickers,
  portal: arPortal,
  problems: arProblems,
  procurement: arProcurement,
  quality: arQuality,
  queue: arQueue,
  reports: arReports,
  requests: arRequests,
  revisions: arRevisions,
  scheduling: arScheduling,
  quotes: arQuotes,
  record: arRecord,
  states: arStates,
  support: arSupport,
  tasks: arTasks,
  tow: arTow,
  updates: arUpdates,
  workshop: arWorkshop,
  work: arWork,
  teams: arTeams,
};

export const messages = { ar, en };
