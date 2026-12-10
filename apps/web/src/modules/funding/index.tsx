// Area C (modules): Funding.
import type { ModuleDef } from '../registry';
import { ModuleLayout } from '../ModuleLayout';

function Page() {
  // TODO: grants you qualify for, and the angel readiness check.
  return <ModuleLayout module={funding} />;
}

export const funding: ModuleDef = {
  id: 'funding',
  path: '/funding',
  label: 'Funding',
  stages: ['claim_grants_or_seeding'],
  title: 'Funding',
  text: 'Angels, grants and programmes you qualify for, and what unlocks the rest.',
  Page,
};
