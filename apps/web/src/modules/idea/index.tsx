// Area C (modules): Idea lab.
import type { ModuleDef } from '../registry';
import { ModuleLayout } from '../ModuleLayout';

function Page() {
  // TODO: interview log that writes the fact idea.interviewsLogged, and the commit-or-stop decision.
  return <ModuleLayout module={idea} />;
}

export const idea: ModuleDef = {
  id: 'idea',
  path: '/idea',
  label: 'Idea',
  track: 'Idea',
  title: 'Idea lab',
  text: 'Sharpen the problem, test it with interviews, decide whether to commit.',
  Page,
};
