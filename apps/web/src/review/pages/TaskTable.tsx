import { expertLabel, formatLongDay, QUESTION_SET, type TaskStatus } from '@fast-start/core';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAdmin, type TaskRow } from '../context';
import { canWorkOn, markDone, reopen } from '../data';

const STATUS: Record<TaskStatus, string> = { open: 'Open', done: 'Done', withdrawn: 'Withdrawn' };

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`badge b-${status}`}>{STATUS[status]}</span>;
}

/** "Call" for level 2, from the escalation levels in questions.json. */
function level(n: number | null) {
  const text = n == null ? undefined : QUESTION_SET.config.escalation_levels[String(n)];
  return text ? text.split(':')[0] : null;
}

export function TaskTable({ rows, empty, founder = true }: { rows: TaskRow[]; empty: string; founder?: boolean }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <table className={founder ? 'task-table' : 'task-table no-founder'}>
      <thead>
        <tr>
          {founder && <th>Founder</th>}
          <th>Field</th>
          <th>What to do</th>
          <th>Because the founder answered</th>
          <th>Since</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>{rows.map((t) => <Row key={t.id} t={t} founder={founder} />)}</tbody>
    </table>
  );
}

function Row({ t, founder }: { t: TaskRow; founder: boolean }) {
  const { me, today } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mine = canWorkOn(t, me);
  const lvl = t.triggerMode === 'hard' ? level(t.minLevel) : null;

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr className={t.status === 'open' ? '' : 'muted'}>
      {founder && (
        <td className="c-founder">
          <Link to={`/review/founders/${t.founderUid}`}><b>{t.founderName}</b></Link>
          {t.founderEmail && <><br /><a href={`mailto:${t.founderEmail}`}>{t.founderEmail}</a></>}
        </td>
      )}
      <td className="c-field">{expertLabel(t.expert)}</td>
      <td className="c-action">
        <b>{t.action}</b>
        {lvl && <> <span className="badge b-hard" title={`Hard trigger, at least level ${t.minLevel}`}>{lvl}</span></>}
        <div className="sub">{t.reason}.</div>
        {t.condition && <div className="sub">Only if: {t.condition}.</div>}
      </td>
      <td className="c-answer" data-label="Because the founder answered">
        <div className="sub">{t.question}</div>
        {t.answer && <div>“{t.answer}”</div>}
      </td>
      <td className="c-since" data-label="Since">{formatLongDay(t.createdOn)}</td>
      <td className="c-status">
        <StatusBadge status={t.status} />
        {t.status === 'done' && t.doneOn && <div className="sub">{formatLongDay(t.doneOn)}{t.doneByName && `, ${t.doneByName}`}</div>}
        {mine && t.status === 'open' && (
          <div><button className="btn ok" disabled={busy} onClick={() => run(() => markDone(t.id, me, today))}>Mark done</button></div>
        )}
        {mine && t.status === 'done' && (
          <div><button className="btn" disabled={busy} onClick={() => run(() => reopen(t.id))}>Reopen</button></div>
        )}
        {error && <div className="err">{error}</div>}
      </td>
    </tr>
  );
}
