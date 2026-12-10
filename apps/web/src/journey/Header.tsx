import { auth } from '../lib';
import { formatShortDay, type Plan } from '@fast-start/core';
import { signOut } from 'firebase/auth';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { MODULES } from '../modules';
import { useFounder } from './data';
import './journey.css';

// Module menu items come from the module registry (src/modules), so modules don't edit this file.
// Built at render time: module pages import this file, so MODULES isn't ready when it loads.
const menu = (): [string, string][] => [
  ['/', 'Home'],
  ['/roadmap', 'Roadmap'],
  ...MODULES.map((m): [string, string] => [m.path, m.label]),
  ['/experts', 'Experts'],
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function Header({ children }: { children?: ReactNode }) {
  const { profile, user, isStaff } = useFounder();
  return (
    <header className="top">
      <div className="bar">
        <Link className="brand" to="/">Fast Start</Link>
        <nav className="menu" aria-label="Main">
          {menu().map(([to, label]) => (
            <NavLink key={to} to={to} end>{label}</NavLink>
          ))}
          {isStaff && <NavLink to="/review">Review</NavLink>}
        </nav>
        <button
          className="me"
          type="button"
          title={`Signed in as ${user.email}. Click to sign out.`}
          aria-label="Sign out"
          onClick={() => confirm('Sign out?') && signOut(auth)}
        >
          {initials(profile?.name || user.email || '?')}
        </button>
      </div>
      {children}
    </header>
  );
}

export function PageTitle({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="hd">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
    </div>
  );
}

export function RouteLine({ plan }: { plan: Plan }) {
  return (
    <div className="route" role="list" aria-label="Your route">
      <div className="fill" style={{ width: `${plan.routeProgress * 80}%` }} />
      {plan.stages.map((s, i) => (
        <div key={s.id} role="listitem" className={`st ${s.state === 'next' ? '' : s.state}`} aria-current={s.state === 'on' ? 'step' : undefined}>
          <i>{i + 1}</i>
          <span>{s.label}</span>
          <small>
            {s.state === 'done'
              ? s.lastDoneOn ? `done ${formatShortDay(s.lastDoneOn)}` : 'done'
              : s.state === 'on'
                ? `${s.done} of ${s.total} steps`
                : s.hint}
          </small>
        </div>
      ))}
    </div>
  );
}
