// One JSON file per feature and locale. Add the import and the key in both objects.
import arCommon from './ar/common.json';
import arForm from './ar/form.json';
import arIdentity from './ar/identity.json';
import arStates from './ar/states.json';
import enCommon from './en/common.json';
import enForm from './en/form.json';
import enIdentity from './en/identity.json';
import enStates from './en/states.json';

const en = { common: enCommon, form: enForm, identity: enIdentity, states: enStates };
const ar: typeof en = { common: arCommon, form: arForm, identity: arIdentity, states: arStates };

export const messages = { ar, en };
