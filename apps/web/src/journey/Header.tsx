import type { Plan } from '@fast-start/core';
import type { CSSProperties, ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { MODULES } from '../modules';
import { displayName, useFounder } from './data';
import './journey.css';

// Module menu items come from the module registry (src/modules), so modules don't edit this file.
// Built at render time: module pages import this file, so MODULES isn't ready when it loads.
const menu = (): [string, string][] => [
  ['/', 'Home'],
  ['/roadmap', 'Roadmap'],
  ...MODULES.map((m): [string, string] => [m.path, m.label]),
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
  const { user, isStaff } = useFounder();
  return (
    <header className="top">
      <div className="bar">
        <Link className="brand" to="/">Founders Journey</Link>
        <nav className="menu" aria-label="Main">
          {menu().map(([to, label]) => (
            <NavLink key={to} to={to} end>{label}</NavLink>
          ))}
          {isStaff && <NavLink to="/review">Review</NavLink>}
        </nav>
        <Link className="me" to="/settings" title={`Signed in as ${user.email}`} aria-label="Settings">
          {initials(displayName(user))}
        </Link>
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
      {/* --p: share of the route travelled. The CSS draws it across, or down when the route stands upright. */}
      <div className="fill" style={{ '--p': plan.routeProgress } as CSSProperties} />
      {plan.stages.map((s, i) => (
        <div key={s.id} role="listitem" className={`st ${s.state === 'next' ? '' : s.state}`} aria-current={s.state === 'on' ? 'step' : undefined}>
          <i>{i + 1}</i>
          <span>{s.label}</span>
          <small>{s.state === 'done' ? 'done' : s.state === 'on' && s.total ? `${s.total - s.done} steps left` : s.hint}</small>
        </div>
      ))}
    </div>
  );
}
