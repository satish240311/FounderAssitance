// Shared basics first, so each area's stylesheet can override them.
import './styles/base.css';
import type { StaffMember } from '@fast-start/core';
import type { User } from 'firebase/auth';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { FounderProvider, useFounder } from './journey/data';
import { Home } from './journey/Home';
import { Onboarding } from './journey/Onboarding';
import { Roadmap } from './journey/Roadmap';
import { Settings } from './journey/Settings';
import { SignIn } from './journey/SignIn';
import { useDoc, useUser } from './lib';
import { MODULES } from './modules';
import { Review } from './review/Review';

// One app for everyone. Founders see their plan; review team members (staff/{uid} exists)
// also get the review section at /review. Security rules enforce the split, not this file.
//
// Areas: src/journey (A), src/review (B), src/modules (C). Module routes come from the module
// registry, so teams rarely need to edit this file.

function App() {
  const user = useUser();
  if (user === undefined) return <p className="loading">Loading…</p>;
  if (!user) return <SignIn />;
  return <SignedIn user={user} key={user.uid} />;
}

function SignedIn({ user }: { user: User }) {
  const staff = useDoc<StaffMember>(`staff/${user.uid}`);
  if (staff.loading) return <p className="loading">Loading…</p>;
  const isStaff = !!staff.data;
  return (
    <FounderProvider user={user} isStaff={isStaff}>
      <Routes>
        {staff.data && <Route path="/review/*" element={<Review me={{ ...staff.data, uid: user.uid }} />} />}
        <Route path="*" element={<Founder />} />
      </Routes>
    </FounderProvider>
  );
}

function Founder() {
  const { profile, loading, isStaff } = useFounder();
  const { pathname } = useLocation();
  if (loading) return <p className="loading">Loading your plan…</p>;
  if (!profile) {
    // Review team members without a founder profile land in the review section,
    // unless they chose to try the founder side.
    if (isStaff && pathname !== '/onboarding') return <Navigate to="/review" replace />;
    // New founders go through onboarding before anything else.
    return <Onboarding />;
  }
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/roadmap" element={<Roadmap />} />
      {MODULES.map((m) => (
        <Route key={m.id} path={m.path} element={<m.Page />} />
      ))}
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
