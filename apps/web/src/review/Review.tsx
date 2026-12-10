import { today, type PublishedRule, type RuleDraft } from '@fast-start/core';
import { signOut } from 'firebase/auth';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router';
import { useFounder } from '../journey/data';
import { auth, useCollection } from '../lib';
import { Ctx } from './context';
import { cannotReview, type Me } from './data';
import { Queue } from './pages/Queue';
import { RuleEdit, RuleEditRoute } from './pages/RuleEdit';
import { Rules } from './pages/Rules';
import { Team } from './pages/Team';
import './review.css';

/** The review section at /review: staff only (main.tsx mounts it only for staff). */
export function Review({ me }: { me: Me }) {
  const drafts = useCollection<RuleDraft>('rules');
  const published = useCollection<PublishedRule>('publishedRules');
  const { profile } = useFounder();
  const day = today();
  const mine = Object.values(drafts.data).filter((d) => !cannotReview(d, me)).length;
  return (
    <Ctx.Provider value={{ me, drafts: drafts.data, published: published.data, loading: drafts.loading || published.loading, today: day }}>
      <div className="review shell">
        <nav className="nav" aria-label="Review">
          <div className="nav-brand">Fast Start<small>Rules and review</small></div>
          <NavLink to="/review" end>Review queue {mine > 0 && <span className="count">{mine}</span>}</NavLink>
          <NavLink to="/review/rules" end>All rules</NavLink>
          {me.roles.includes('expert') && <NavLink to="/review/rules/new">New rule</NavLink>}
          <NavLink to="/review/team">Team</NavLink>
          {profile ? <Link to="/">Founder view</Link> : <Link to="/onboarding">Try the founder view</Link>}
          <div className="nav-me">
            <b>{me.name}</b>
            {me.roles.join(', ')}
            {me.expertise.length > 0 && ` · ${me.expertise.join(', ')}`}
            <br />
            <button onClick={() => signOut(auth)}>Sign out</button>
          </div>
        </nav>
        <main className="main">
          <Routes>
            <Route index element={<Queue />} />
            <Route path="rules" element={<Rules />} />
            <Route path="rules/new" element={<RuleEdit key="new" />} />
            <Route path="rules/:id" element={<RuleEditRoute />} />
            <Route path="team" element={<Team />} />
            <Route path="*" element={<Navigate to="/review" replace />} />
          </Routes>
        </main>
      </div>
    </Ctx.Provider>
  );
}
