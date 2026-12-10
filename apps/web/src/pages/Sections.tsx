import { EXPERT_DOMAINS, formatLongDay, type Track } from '@fast-start/core';
import { ComingUp, DueList } from '../components/DueList';
import { Header, PageTitle } from '../components/Header';
import { useFounder } from '../data';

// Starting points for the module screens. Each will grow its own tools (interview log, angel readiness score, …).

const LEADS: Record<Track, string> = {
  Idea: 'Sharpen the problem, test it with interviews, decide whether to commit.',
  Funding: 'Angels, grants and programmes you qualify for, and what unlocks the rest.',
  Company: 'Founding, registrations, tax and deadlines, in the right order.',
};

export function TrackPage({ track }: { track: Track }) {
  const { plan } = useFounder();
  if (!plan) return null;
  return (
    <>
      <Header><PageTitle title={track} lead={LEADS[track]} /></Header>
      <div className="wrap single">
        <main>
          <DueList title="Your steps" items={plan.items.filter((i) => i.track === track)} filters={false} />
          <ComingUp title="Once you've founded" items={plan.later.filter((l) => l.track === track)} />
        </main>
      </div>
    </>
  );
}

export function Roadmap() {
  const { plan } = useFounder();
  if (!plan) return null;
  return (
    <>
      <Header><PageTitle title="Your roadmap" lead="Every step on your route, by station. Steps appear as soon as they apply to you." /></Header>
      <div className="wrap single">
        <main>
          {plan.stages.map((s, n) => {
            const items = plan.items.filter((i) => i.stage === s.id);
            return (
              <section className="stage" key={s.id}>
                <h2>
                  {n + 1}. {s.label} <small>{s.done} of {s.total} done</small>
                </h2>
                {items.length ? <DueList title="" items={items} filters={false} /> : <p className="note">{s.total ? 'Unlocks later.' : 'Nothing here for you yet.'}</p>}
              </section>
            );
          })}
          <ComingUp title="Once you've founded" items={plan.later} />
        </main>
      </div>
    </>
  );
}

export function Experts() {
  const { plan } = useFounder();
  if (!plan) return null;
  return (
    <>
      <Header><PageTitle title="Who checked your plan" lead="Every rule behind your plan was approved by a practitioner in that field, and is re-reviewed on a fixed schedule." /></Header>
      <div className="wrap single">
        <main>
          <ul className="people">
            {plan.reviewers.map((r) => (
              <li key={r.reviewerUid}>
                <span className="av" aria-hidden="true">{r.reviewerInitials}</span>
                <div>
                  <b>{r.reviewerName}</b>
                  <span>{EXPERT_DOMAINS[r.domain]} · last review {formatLongDay(r.reviewedOn)}</span>
                </div>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </>
  );
}
