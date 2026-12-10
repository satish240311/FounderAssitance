import { daysBetween } from '@fast-start/core';
import { usesEmulators } from '../lib';
import { ComingUp, DueList } from './DueList';
import { Header, RouteLine } from './Header';
import { ExpertsPanel, GateBox } from './Panels';
import { useFounder } from './data';
import './journey.css';

/** Open items due within this many days are "due now"; later ones go under "Coming up", one line each. */
const NOW_DAYS = 7;

export function Home() {
  const { plan, today } = useFounder();
  if (!plan) return null;
  const now = plan.items.filter((i) => i.doneOn || daysBetween(today, i.dueOn) <= NOW_DAYS);
  const later = plan.items.filter((i) => !i.doneOn && daysBetween(today, i.dueOn) > NOW_DAYS);
  const nextUp = later[0];
  return (
    <>
      <Header>
        <h1 className="sr-only">Your plan</h1>
        <div className="hero">
          <section className="journey-box" aria-labelledby="journey-title">
            <h2 id="journey-title">Your journey</h2>
            <RouteLine plan={plan} />
          </section>
          <ExpertsPanel />
        </div>
      </Header>

      <div className="wrap">
        <main>
          <DueList
            items={now}
            empty={nextUp ? `Nothing due this week. Next: ${nextUp.title}.` : 'Nothing open. Change an answer in your settings if your situation changes.'}
          />
          {usesEmulators && <p className="note">Local emulator data. The questions are a draft for the demo.</p>}
          <ComingUp items={later} title="Coming up" />
        </main>
        <aside className="side">
          <GateBox plan={plan} />
        </aside>
      </div>
    </>
  );
}
