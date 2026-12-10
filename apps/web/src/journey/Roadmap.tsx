// Area A (founder journey): the full roadmap and the experts behind the plan.
import { EXPERT_DOMAINS, formatLongDay } from '@fast-start/core';
import { ComingUp, DueList } from './DueList';
import { Header, PageTitle } from './Header';
import { useFounder } from './data';
import './journey.css';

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
