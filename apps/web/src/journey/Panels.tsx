import { EXPERT_DOMAINS, type Plan } from '@fast-start/core';
import { Link } from 'react-router';
import { useFounder } from './data';
import { COMPANY, FUNDING, ROLE, team, time } from './labels';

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
