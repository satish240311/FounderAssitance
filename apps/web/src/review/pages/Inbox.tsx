import { expertLabel } from '@fast-start/core';
import { Link } from 'react-router';
import { useAdmin } from '../context';
import { canWorkOn, type Me } from '../data';
import { TaskTable } from './TaskTable';

const fieldsOf = (me: Me) => (me.expertise.length ? me.expertise.map(expertLabel).join(', ') : 'your field');

/** Open tasks in the expert's fields. Marking one done moves it to Done. */
export function Inbox() {
  const { me, tasks, loading } = useAdmin();
  const open = tasks.filter((t) => t.status === 'open' && canWorkOn(t, me));
  return (
    <>
      <div className="head"><h1>Inbox ({open.length})</h1></div>
      <p className="sub">
        When a founder's answer calls for an expert in {fieldsOf(me)}, it lands here. Contact the founder by email, then mark
        the task done: it moves to <Link to="/review/done">Done</Link>. If the founder changes the answer first, the task is withdrawn.
      </p>
      {!me.roles.includes('expert') ? (
        <p className="empty">You're not an expert in any field, so nothing lands here. <Link to="/review/tasks">All tasks</Link> shows what the experts work on.</p>
      ) : loading ? (
        <p className="sub">Loading…</p>
      ) : (
        <TaskTable rows={open} empty={`Nothing waiting for you. New tasks appear here as soon as a founder's answer calls for ${fieldsOf(me)}.`} />
      )}
    </>
  );
}

/** Done tasks in the expert's fields, most recently done first. Reopening one moves it back to the inbox. */
export function Done() {
  const { me, tasks, loading } = useAdmin();
  const done = tasks
    .filter((t) => t.status === 'done' && canWorkOn(t, me))
    .sort((a, b) => (b.doneOn ?? '').localeCompare(a.doneOn ?? ''));
  return (
    <>
      <div className="head"><h1>Done ({done.length})</h1></div>
      <p className="sub">Tasks in {fieldsOf(me)} that you or a colleague marked done. Reopen one to move it back to the inbox.</p>
      {!me.roles.includes('expert') ? (
        <p className="empty">You're not an expert in any field. <Link to="/review/tasks">All tasks</Link> shows what the experts work on.</p>
      ) : loading ? (
        <p className="sub">Loading…</p>
      ) : (
        <TaskTable rows={done} empty="Nothing done yet. Tasks you mark done in the inbox land here." />
      )}
    </>
  );
}
