import { formatDay, type PlanItem, type Source } from '@fast-start/core';
import { setDone, useFounder } from './data';
import { dotClass } from './labels';

export function DueList({ items, title = 'Due now', empty = 'Nothing due here.' }: { items: PlanItem[]; title?: string; empty?: string }) {
  return (
    <>
      {title && <div className="sec"><h2>{title}</h2></div>}
      <div>
        {items.map((i) => <Item key={i.id} item={i} />)}
        {!items.length && <p>{empty}</p>}
      </div>
    </>
  );
}

function from(s: Source) {
  return s.answer ? <>You answered “{s.answer}” to “{s.question}”</> : s.questionId ? <>Everyone who answers “{s.question}” gets this.</> : <>{s.question}.</>;
}

function Item({ item: i }: { item: PlanItem }) {
  const { user, today, plan } = useFounder();
  const done = !!i.doneOn;
  const next = plan?.gate ? plan.stages.find((s) => s.id === plan.gate!.to)?.label : null;
  return (
    <div className={`item${done ? ' isdone' : ''}`}>
      <button
        className="chk"
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Mark done: ${i.title}`}
        onClick={() => setDone(user.uid, i.id, !done, today)}
      />
      <div>
        <h3>{i.title}</h3>
        <div className="meta">
          {i.gate && next ? <span className="tag must">Needed to move on to {next}</span> : i.blocking && <span className="tag must">Do this before you build further</span>}
          {i.priority === 'high' && !i.blocking && <span className="tag">High priority</span>}
        </div>
      </div>
      <div className="due">
        <i className={`dot ${dotClass(i.urgency)}`} />
        {done ? 'Done' : i.urgency === 'overdue' ? `Overdue, ${formatDay(i.dueOn)}` : formatDay(i.dueOn)}
      </div>
      <details>
        <summary>What to do and why</summary>
        <p>{i.description}</p>
        {i.sources.map((s) => <p className="src" key={`${s.id}.${s.answerId}`}>{from(s)}</p>)}
      </details>
    </div>
  );
}

/** Steps after this week, folded into one line: how many, and which comes first. They can wait. */
export function ComingUp({ items, title }: { items: PlanItem[]; title: string }) {
  if (!items.length) return null;
  const first = items[0]!;
  const steps = items.length === 1 ? 'step' : 'steps';
  return (
    <section className="later" aria-label={title}>
      <h2>{title}</h2>
      <p className="later-sum">
        {items.length} more {steps} after this week. None of them needs you yet.
        First up: <b>{first.title}</b>, {formatDay(first.dueOn)}.
      </p>
      <details className="more">
        <summary>
          <span className="when-closed">Show all {items.length}</span>
          <span className="when-open">Hide</span>
        </summary>
        <ol className="tl">
          {items.map((l) => (
            <li key={l.id}>
              <time>{formatDay(l.dueOn)}</time>
              <div><b>{l.title}</b></div>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
