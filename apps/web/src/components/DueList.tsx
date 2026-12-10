import { formatDay, formatLongDay, TRACKS, type LaterItem, type PlanItem, type Track } from '@fast-start/core';
import { useState } from 'react';
import { setDone, useFounder } from '../data';
import { dotClass, expert } from '../labels';

export function DueList({ items, title = 'Due now', filters = true }: { items: PlanItem[]; title?: string; filters?: boolean }) {
  const [track, setTrack] = useState<Track | 'all'>('all');
  const shown = items.filter((i) => track === 'all' || i.track === track);
  return (
    <>
      {(title || filters) && <div className="sec">
        <h2>{title}</h2>
        {filters && (
          <div className="filt" role="group" aria-label="Filter">
            {(['all', ...TRACKS] as const).map((k) => (
              <button key={k} type="button" aria-pressed={track === k} onClick={() => setTrack(k)}>
                {k === 'all' ? 'All' : k}
              </button>
            ))}
          </div>
        )}
      </div>}
      <div>
        {shown.map((i) => <Item key={i.id} item={i} />)}
        {!shown.length && <p>Nothing due here.</p>}
      </div>
    </>
  );
}

function Item({ item: i }: { item: PlanItem }) {
  const { user, today } = useFounder();
  const done = !!i.doneOn;
  const r = i.review;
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
          <span className="tag">{i.track}</span>
          <span className="rev" title={`Next review due ${formatLongDay(r.nextReviewOn)}`}>
            <span className="av" aria-hidden="true">{r.reviewerInitials}</span>
            Reviewed by {r.reviewerName}, {expert(r.domain).toLowerCase()} · {formatLongDay(r.reviewedOn)}
          </span>
        </div>
      </div>
      <div className="due">
        <i className={`dot ${dotClass(i.urgency)}`} />
        {done ? 'Done' : i.urgency === 'overdue' ? `Overdue, ${formatDay(i.dueOn)}` : formatDay(i.dueOn)}
      </div>
      <details>
        <summary>Why this is due</summary>
        <p>{i.why}</p>
        <p className="src">{i.source}</p>
      </details>
    </div>
  );
}

export function ComingUp({ items, title }: { items: LaterItem[]; title: string }) {
  if (!items.length) return null;
  return (
    <section className="later" aria-label="Coming up">
      <h2>{title}</h2>
      <ol className="tl">
        {items.map((l) => (
          <li key={l.id}>
            <time>{l.label}</time>
            <div>
              <b>{l.title}</b>
              <br />
              <span>{l.why}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
