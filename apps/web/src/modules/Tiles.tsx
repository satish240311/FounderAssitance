// Area C (modules): the module tiles on the home screen, one per entry in MODULES.
import { formatDay, type Plan } from '@fast-start/core';
import { Link } from 'react-router';
import { dotClass } from '../journey/labels';
import { MODULES } from '.';
import './modules.css';

export function ModuleTiles({ plan }: { plan: Plan }) {
  return (
    <section className="mods" aria-label="Modules">
      <h2>Your workspace</h2>
      <div className="grid">
        {MODULES.map((m) => {
          const p = plan.tracks.find((x) => x.track === m.track)!;
          const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
          return (
            <Link className="mod" to={m.path} key={m.id}>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              <div className="meter" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.title} progress`}>
                <div style={{ width: `${pct}%` }} />
              </div>
              <span className="row">
                <i className={`dot ${p.next ? dotClass(p.next.urgency) : 'd2'}`} />
                {p.next ? `Next: ${formatDay(p.next.dueOn)}` : 'Nothing open'} · {p.done} of {p.total} done
              </span>
            </Link>
          );
        })}
        <Link className="mod" to="/experts">
          <h3>Experts</h3>
          <p>The practitioners who wrote and checked the rules behind your plan.</p>
          <span className="row">
            <i className={`dot ${plan.reviewedShare === 1 ? 'd2' : 'd1'}`} />
            {plan.reviewers.length} reviewers, {Math.round(plan.reviewedShare * 100)}% of rules current
          </span>
        </Link>
      </div>
    </section>
  );
}
