import { answerText, formatLongDay, isAnswered, planFor, STAGES, visibleQuestions, type Profile, type Progress } from '@fast-start/core';
import { Link, useParams } from 'react-router';
import { useCollection, useDoc } from '../../lib';
import { useAdmin } from '../context';
import { canWorkOn } from '../data';
import { TaskTable } from './TaskTable';

/** Founders with at least one expert task, most open tasks first. */
export function Founders() {
  const { me, tasks } = useAdmin();
  const founders = [...new Map(tasks.map((t) => [t.founderUid, t])).values()]
    .map((t) => {
      const theirs = tasks.filter((x) => x.founderUid === t.founderUid);
      return {
        uid: t.founderUid,
        name: t.founderName,
        email: t.founderEmail,
        open: theirs.filter((x) => x.status === 'open').length,
        mine: theirs.filter((x) => x.status === 'open' && canWorkOn(x, me)).length,
        since: theirs.map((x) => x.createdOn).sort()[0]!,
      };
    })
    .sort((a, b) => b.mine - a.mine || b.open - a.open || a.name.localeCompare(b.name));
  return (
    <>
      <div className="head"><h1>Founders ({founders.length})</h1></div>
      <p className="sub">Everyone whose answers have called for an expert.</p>
      {founders.length ? (
        <table>
          <thead><tr><th>Founder</th><th>Open tasks</th><th>For you</th><th>First task</th></tr></thead>
          <tbody>
            {founders.map((f) => (
              <tr key={f.uid}>
                <td>
                  <Link to={`/review/founders/${f.uid}`}><b>{f.name}</b></Link>
                  {f.email && <><br /><a href={`mailto:${f.email}`}>{f.email}</a></>}
                </td>
                <td data-label="Open tasks">{f.open}</td>
                <td data-label="For you">{f.mine || '–'}</td>
                <td data-label="First task">{formatLongDay(f.since)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="empty">No founder's answers have called for an expert yet.</p>}
    </>
  );
}

/** One founder: what experts are doing for them, their plan, and all their answers. */
export function Founder() {
  const { uid } = useParams();
  const { tasks, today } = useAdmin();
  const user = useDoc<{ profile: Profile }>(`users/${uid}`);
  const progress = useCollection<Progress>(`users/${uid}/progress`);
  const theirs = tasks.filter((t) => t.founderUid === uid);
  const name = theirs[0]?.founderName ?? uid;
  const email = theirs[0]?.founderEmail;
  const profile = user.data?.profile?.answers ? user.data.profile : undefined;
  const plan = profile ? planFor({ profile, progress: progress.data }, today) : null;

  return (
    <>
      <div className="head"><h1>{name}</h1></div>
      <p className="sub">
        {email && <><a href={`mailto:${email}`}>{email}</a> · </>}
        {plan ? <>{STAGES.find((s) => s.id === plan.stage)!.label} stage, day {plan.day} · {plan.openCount} open todos</> : null}
      </p>

      <h2>Expert tasks</h2>
      <TaskTable rows={theirs} founder={false} empty="None of this founder's answers called for an expert." />

      {user.error ? (
        <div className="notice warn" style={{ marginTop: 16 }}>Only experts can see a founder's answers and todos.</div>
      ) : user.loading ? (
        <p className="sub">Loading…</p>
      ) : !profile ? (
        <p className="empty">This founder hasn't finished onboarding.</p>
      ) : (
        <div className="cols" style={{ marginTop: 16 }}>
          <div className="card">
            <h3>Answers</h3>
            <dl className="qa">
              {visibleQuestions(profile.answers).filter((q) => isAnswered(q, profile.answers)).map((q) => (
                <div key={q.id}>
                  <dt>{q.text}</dt>
                  <dd>{answerText(q, profile.answers)} <span className="sub">· {profile.answeredOn[q.id] ? formatLongDay(profile.answeredOn[q.id]!) : ''}</span></dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card">
            <h3>Founder's todos</h3>
            <ul className="log">
              {plan!.items.map((i) => (
                <li key={i.id}>
                  <b style={i.doneOn ? { textDecoration: 'line-through' } : undefined}>{i.title}</b>
                  <div className="sub">
                    {i.doneOn ? `Done ${formatLongDay(i.doneOn)}` : `Due ${formatLongDay(i.dueOn)}`}
                    {i.blocking && ' · blocking'}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
