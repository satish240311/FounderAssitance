// Area C (modules): Company and paperwork.
import type { ModuleDef } from '../registry';
import { ModuleLayout } from '../ModuleLayout';

function Page() {
  // TODO: founding checklist with the documents each step needs.
  return <ModuleLayout module={company} />;
}

export const company: ModuleDef = {
  id: 'company',
  path: '/company',
  label: 'Company',
  stages: ['found_company', 'go_live'],
  title: 'Company and paperwork',
  text: 'Founding, registrations, tax and deadlines, in the right order.',
  Page,
};
