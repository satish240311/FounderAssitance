// Area A (founder journey): the full roadmap.
import { DueList } from './DueList';
import { Header, PageTitle } from './Header';
import { useFounder } from './data';
import './journey.css';

export function Roadmap() {
  const { plan } = useFounder();
  if (!plan) return null;
  return (
    <>
      <Header><PageTitle title="Your roadmap" lead="Every step on your route, by station. Steps appear as soon as your answers call for them." /></Header>
      <div className="wrap single">
        <main>
          {plan.stages.map((s, n) => {
            const items = plan.items.filter((i) => i.stage === s.id);
            const done = items.filter((i) => i.doneOn).length;
            return (
              <section className="stage" key={s.id}>
                <h2>
                  {n + 1}. {s.label} {items.length > 0 && <small>{done} of {items.length} done</small>}
                </h2>
                {items.length ? <DueList title="" items={items} /> : <p className="note">{s.state === 'done' ? 'Done.' : 'Nothing here for you yet. Questions for this stage come later.'}</p>}
              </section>
            );
          })}
        </main>
      </div>
    </>
  );
}
