import { formatDay, type Plan, type Track } from '@fast-start/core';
import { Link } from 'react-router';
import { dotClass } from '../labels';

const TILES: { track: Track; to: string; title: string; text: string }[] = [
  { track: 'Idea', to: '/idea', title: 'Idea lab', text: 'Sharpen the problem, test it with interviews, decide whether to commit.' },
  { track: 'Funding', to: '/funding', title: 'Funding', text: 'Angels, grants and programmes you qualify for, and what unlocks the rest.' },
  { track: 'Company', to: '/company', title: 'Company and paperwork', text: 'Founding, registrations, tax and deadlines, in the right order.' },
];

export function Modules({ plan }: { plan: Plan }) {
  return (
    <section className="mods" aria-label="Modules">
      <h2>Your workspace</h2>
      <div className="grid">
        {TILES.map((t) => {
          const p = plan.tracks.find((x) => x.track === t.track)!;
          const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
          return (
            <Link className="mod" to={t.to} key={t.track}>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <div className="meter" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.title} progress`}>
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
