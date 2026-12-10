import type { ReactNode } from 'react';
import { DueList } from '../journey/DueList';
import { Header, PageTitle } from '../journey/Header';
import { useFounder } from '../journey/data';
import type { ModuleDef } from './registry';
import './modules.css';

/** Page frame for a module: title, the founder's steps in its stages, then the module's own tools. */
export function ModuleLayout({ module, children }: { module: ModuleDef; children?: ReactNode }) {
  const { plan } = useFounder();
  if (!plan) return null;
  return (
    <>
      <Header><PageTitle title={module.title} lead={module.text} /></Header>
      <div className="wrap single">
        <main>
          {children}
          <DueList title="Your steps" items={plan.items.filter((i) => module.stages.includes(i.stage))}
            empty="Nothing here for you yet. Your answers so far raise no steps for this part of the route." />
        </main>
      </div>
    </>
  );
}
