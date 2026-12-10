import { EXPERT_DOMAINS, formatLongDay, type RuleStatus } from '@fast-start/core';
import { Link } from 'react-router';
import { useAdmin } from '../context';

const STATUS: Record<RuleStatus, string> = {
  draft: 'Draft',
  in_review: 'In review',
  changes_requested: 'Changes requested',
  published: 'Published',
};

export function StatusBadge({ status }: { status: RuleStatus }) {
  return <span className={`badge b-${status}`}>{STATUS[status]}</span>;
}

export function Rules() {
  const { drafts, published, today } = useAdmin();
  const ids = [...new Set([...Object.keys(drafts), ...Object.keys(published)])].sort();
  return (
    <>
      <div className="head">
        <h1>All rules ({ids.length})</h1>
        <Link className="btn primary" to="/review/rules/new">New rule</Link>
      </div>
      <p className="sub">The working copy and, if there is one, the version founders see.</p>
      <table>
        <thead>
          <tr><th>Rule</th><th>Track / stage</th><th>Field</th><th>Working copy</th><th>Live version</th><th>Next review</th></tr>
        </thead>
        <tbody>
          {ids.map((id) => {
            const d = drafts[id];
            const p = published[id];
            const title = d?.content.title ?? p?.title ?? id;
            const c = d?.content ?? p;
            return (
              <tr key={id}>
                <td><Link to={`/review/rules/${id}`}>{title}</Link><br /><code>{id}</code></td>
                <td>{c?.track} / {c?.stage}</td>
                <td>{c && EXPERT_DOMAINS[c.domain]}</td>
                <td>{d ? <StatusBadge status={d.status} /> : '–'}</td>
                <td>{p ? <>v{p.version}, {p.review.reviewerName}</> : <span className="sub">not live</span>}</td>
                <td>
                  {p && (
                    <span className={p.review.nextReviewOn < today ? 'badge b-stale' : ''}>
                      {formatLongDay(p.review.nextReviewOn)}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
