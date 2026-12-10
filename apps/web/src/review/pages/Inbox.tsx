import { expertLabel } from '@fast-start/core';
import { Link } from 'react-router';
import { useAdmin } from '../context';
import { canWorkOn } from '../data';
import { TaskTable } from './TaskTable';

export function Inbox() {
  const { me, tasks, loading } = useAdmin();
  const mine = tasks.filter((t) => canWorkOn(t, me));
  const open = mine.filter((t) => t.status === 'open');
  const done = mine.filter((t) => t.status === 'done' && t.doneBy === me.uid).slice(0, 20);
  return (
    <>
      <div className="head"><h1>Your inbox</h1></div>
      <p className="sub">
        When a founder's answer calls for an expert in {me.expertise.length ? me.expertise.map(expertLabel).join(', ') : 'your field'}, it lands here.
        Contact the founder by email, then mark the task done. If the founder changes the answer first, the task is withdrawn.
      </p>
      {!me.roles.includes('expert') ? (
        <p className="empty">You're not an expert in any field, so nothing lands here. <Link to="/review/tasks">All tasks</Link> shows what the experts work on.</p>
      ) : loading ? (
        <p className="sub">Loading…</p>
      ) : (
        <>
          <h2>Open ({open.length})</h2>
          <TaskTable rows={open} empty="Nothing waiting for you." />
          {done.length > 0 && (
            <>
              <h2>Recently done by you</h2>
              <TaskTable rows={done} empty="" />
            </>
          )}
        </>
      )}
    </>
  );
}
