import { EXPERT_DOMAINS, formatLongDay, type RuleDraft } from '@fast-start/core';
import { Link } from 'react-router';
import { dueForReReview, useAdmin } from '../context';
import { cannotReview } from '../data';
import { StatusBadge } from './Rules';

function DraftTable({ rows, empty }: { rows: [string, RuleDraft][]; empty: string }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <table>
      <thead>
        <tr><th>Rule</th><th>Field</th><th>Status</th><th>Last change</th></tr>
      </thead>
      <tbody>
        {rows.map(([id, d]) => (
          <tr key={id}>
            <td><Link to={`/review/rules/${id}`}>{d.content.title}</Link><br /><code>{id}</code></td>
            <td>{EXPERT_DOMAINS[d.content.domain]}</td>
            <td><StatusBadge status={d.status} /></td>
            <td>{d.authorName}<br /><span className="sub">{formatLongDay(d.updatedAt.slice(0, 10))}, rev. {d.revision}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Queue() {
  const { me, drafts, published, today } = useAdmin();
  const all = Object.entries(drafts);
  const mine = all.filter(([, d]) => !cannotReview(d, me));
  const waiting = all.filter(([, d]) => d.status === 'in_review' && cannotReview(d, me));
  const back = all.filter(([, d]) => d.status === 'changes_requested' || d.status === 'draft');
  const stale = dueForReReview(published, today)
    .filter((r) => me.roles.includes('editor') || me.expertise.includes(r.domain))
    .filter((r) => drafts[r.id]?.status === 'published');

  return (
    <>
      <div className="head"><h1>Review queue</h1></div>
      <p className="sub">
        Founders only ever see approved rules. Each change needs an expert in its field who did not write it.
      </p>

      {me.roles.includes('expert') && (
        <>
          <h2>Waiting for your review ({mine.length})</h2>
          <DraftTable rows={mine} empty="Nothing waiting for you." />
        </>
      )}

      <h2>Due for re-review in the next 14 days ({stale.length})</h2>
      {stale.length ? (
        <table>
          <thead><tr><th>Rule</th><th>Field</th><th>Last review</th><th>Due</th></tr></thead>
          <tbody>
            {stale.map((r) => (
              <tr key={r.id}>
                <td><Link to={`/review/rules/${r.id}`}>{r.title}</Link><br /><code>{r.id}</code></td>
                <td>{EXPERT_DOMAINS[r.domain]}</td>
                <td>{r.review.reviewerName}, {formatLongDay(r.review.reviewedOn)}</td>
                <td>
                  <span className={`badge ${r.review.nextReviewOn < today ? 'b-stale' : 'b-changes_requested'}`}>
                    {formatLongDay(r.review.nextReviewOn)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="empty">All reviews are current.</p>}

      {me.roles.includes('editor') && (
        <>
          <h2>Drafts and changes requested ({back.length})</h2>
          <DraftTable rows={back} empty="No open drafts." />
        </>
      )}

      <h2>In review with someone else ({waiting.length})</h2>
      <DraftTable rows={waiting} empty="Nothing in review." />
    </>
  );
}
