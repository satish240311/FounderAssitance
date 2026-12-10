import { EXPERT_DOMAINS, type CheckStatus, type Plan } from '@fast-start/core';
import { useState } from 'react';
import { Link } from 'react-router';
import { runNameCheck, useFounder } from '../data';
import { COMPANY, FUNDING, ROLE, team, time } from '../labels';

export function ProfileBox() {
  const { profile: p } = useFounder();
  if (!p) return null;
  return (
    <div className="box">
      <h3>Your profile</h3>
      <dl className="prof">
        <dt>Role</dt><dd>{ROLE[p.role]}</dd>
        <dt>Team</dt><dd>{team(p)}</dd>
        <dt>Company</dt><dd>{COMPANY[p.company]}</dd>
        <dt>Funding</dt><dd>{FUNDING[p.funding]}</dd>
        <dt>Time</dt><dd>{time(p)}</dd>
        <dt>Location</dt><dd>{p.city}, {p.state}</dd>
      </dl>
      <Link className="lnk" to="/onboarding">Change answers and replan</Link>
    </div>
  );
}

const DOT: Record<CheckStatus, string> = { clear: 'd2', warn: 'd1', conflict: 'd0', unknown: '' };

export function NameCheckBox() {
  const { profile, nameCheck } = useFounder();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!profile) return null;
  const name = profile.projectName;
  const stale = !nameCheck || nameCheck.name !== name;

  async function check() {
    setBusy(true);
    setError('');
    try {
      await runNameCheck(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The check failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="box">
      <h3>Name and brand check: {name}</h3>
      {stale ? (
        <p className="note">{busy ? 'Checking trade marks, the commercial register and domains…' : 'Not checked yet.'}</p>
      ) : (
        <ul className="checks">
          {nameCheck.results.map((r) => (
            <li key={r.id}>
              <i className={`dot ${DOT[r.status]}`} />
              {r.label}
              <span>{r.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="err">{error}</p>}
      <button className="lnk" type="button" onClick={check} disabled={busy}>
        {stale ? 'Run the check' : 'Check again'}
      </button>
    </div>
  );
}

export function TrustBox({ plan }: { plan: Plan }) {
  const domains = [...new Set(plan.reviewers.map((r) => r.domain))];
  return (
    <div className="box trust">
      <h3>Why you can trust this</h3>
      <p>
        Every rule behind your roadmap is written or checked by a practitioner and re-reviewed on a fixed schedule.
        Each item shows who reviewed it and when. {plan.reviewers.length} experts reviewed your plan.
      </p>
      <div className="roles">
        {domains.map((d) => <span key={d}>{EXPERT_DOMAINS[d]}</span>)}
      </div>
    </div>
  );
}
