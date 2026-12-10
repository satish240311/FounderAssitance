import { today, type ExpertTask } from '@fast-start/core';
import { signOut } from 'firebase/auth';
import { useMemo } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router';
import { useFounder } from '../journey/data';
import { auth, useCollection } from '../lib';
import { Ctx, type TaskRow } from './context';
import { canWorkOn, type Me } from './data';
import { Founder, Founders } from './pages/Founders';
import { Done, Inbox } from './pages/Inbox';
import { Tasks } from './pages/Tasks';
import { Team } from './pages/Team';
import { expertLabel } from '@fast-start/core';
import './review.css';

/** The review section at /review: staff only (main.tsx mounts it only for staff). */
export function Review({ me }: { me: Me }) {
  const raw = useCollection<ExpertTask>('expertTasks');
  const { profile } = useFounder();
  const tasks = useMemo<TaskRow[]>(
    () => Object.entries(raw.data).map(([id, t]) => ({ ...t, id })).sort((a, b) => b.createdOn.localeCompare(a.createdOn) || a.founderName.localeCompare(b.founderName)),
    [raw.data],
  );
  const mine = tasks.filter((t) => t.status === 'open' && canWorkOn(t, me)).length;
  return (
    <Ctx.Provider value={{ me, tasks, loading: raw.loading, today: today() }}>
      <div className="review shell">
        <nav className="nav" aria-label="Review">
          <div className="nav-brand">Founders Journey<small>Expert inbox</small></div>
          <div className="nav-links">
            <NavLink to="/review" end>Inbox {mine > 0 && <span className="count">{mine}</span>}</NavLink>
            <NavLink to="/review/done">Done</NavLink>
            <NavLink to="/review/tasks">All tasks</NavLink>
            <NavLink to="/review/founders">Founders</NavLink>
            <NavLink to="/review/team">Team</NavLink>
            {profile ? <Link to="/">Founder view</Link> : <Link to="/onboarding">Try the founder view</Link>}
          </div>
          <div className="nav-me">
            <b>{me.name}</b>
            <span className="nav-role">
              {me.roles.join(', ')}
              {me.expertise.length > 0 && ` · ${me.expertise.map(expertLabel).join(', ')}`}
            </span>
            <button onClick={() => signOut(auth)}>Sign out</button>
          </div>
        </nav>
        <main className="main">
          <Routes>
            <Route index element={<Inbox />} />
            <Route path="done" element={<Done />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="founders" element={<Founders />} />
            <Route path="founders/:uid" element={<Founder />} />
            <Route path="team" element={<Team />} />
            <Route path="*" element={<Navigate to="/review" replace />} />
          </Routes>
        </main>
      </div>
    </Ctx.Provider>
  );
}
