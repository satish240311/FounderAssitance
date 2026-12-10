import { useCollection } from '../../lib';
import {
  buildFacts,
  EXPERT_DOMAINS,
  expertLabel,
  FACT_NAMES,
  fillTemplate,
  formatLongDay,
  sampleProfile,
  STAGES,
  TRACKS,
  type Condition,
  type DueSpec,
  type ExpertDomain,
  type FactValue,
  type PublishedRule,
  type ReviewLogEntry,
  type RuleContent,
} from '@fast-start/core';
import { query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAdmin } from '../context';
import { cannotReview, changedFields, createDraft, reviewRule, updateDraft } from '../data';
import { StatusBadge } from './Rules';

const BLANK: RuleContent = {
  title: '',
  track: 'Company',
  stage: 'found',
  why: '',
  source: '',
  when: [],
  after: [],
  due: { kind: 'sinceStart', days: 30 },
  domain: 'lawyer',
  reviewEveryDays: 365,
};

function contentOf(p: PublishedRule): RuleContent {
  const { title, track, stage, why, source, when, after, due, domain, reviewEveryDays } = p;
  return { title, track, stage, why, source, when, after, due, domain, reviewEveryDays };
}

function parseValue(s: string): FactValue {
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}
const showValue = (v: Condition['value']) => (Array.isArray(v) ? v.join(', ') : String(v));

/** Drops the empty entries that comma-separated inputs leave while typing. */
function clean(c: RuleContent): RuleContent {
  return {
    ...c,
    title: c.title.trim(),
    after: c.after.map((a) => a.trim()).filter(Boolean),
    when: c.when.map((w) => (Array.isArray(w.value) ? { ...w, value: w.value.filter((v) => v !== '') } : w)),
  };
}

export function RuleEditRoute() {
  const { id } = useParams();
  return <RuleEdit key={id} id={id} />;
}

export function RuleEdit({ id }: { id?: string }) {
  const { me, drafts, published, loading } = useAdmin();
  const navigate = useNavigate();
  const draft = id ? drafts[id] : undefined;
  const live = id ? published[id] : undefined;
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState<RuleContent>(draft?.content ?? BLANK);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Follow remote changes (e.g. someone approved it) unless we're mid-edit.
  useEffect(() => {
    if (draft && !dirty) setContent(draft.content);
  }, [draft?.revision]);

  if (id && loading) return <p className="sub">Loading…</p>;
  if (id && !draft) return <p className="sub">No rule with the id <code>{id}</code>.</p>;

  const canEdit = me.roles.includes('expert');
  const set = (patch: Partial<RuleContent>) => {
    setContent({ ...content, ...patch });
    setDirty(true);
  };
  const changed = new Set(changedFields(live ? contentOf(live) : null, content));
  const cls = (k: keyof RuleContent) => (changed.has(k) ? 'changed' : undefined);
  const blocked = draft ? cannotReview(draft, me) : 'Not saved yet.';
  const valid = content.title.trim() && content.why.trim() && (id || /^[a-z0-9-]{3,}$/.test(slug));

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ text: label });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Failed.', error: true });
    } finally {
      setBusy(false);
    }
  }

  const save = (status: 'draft' | 'in_review') =>
    run(status === 'draft' ? 'Saved.' : 'Sent for review.', async () => {
      const c = clean(content);
      if (!id) {
        if (drafts[slug] || published[slug]) throw new Error(`The id "${slug}" is taken.`);
        await createDraft(slug, c, me);
        if (status === 'in_review') await updateDraft(slug, { ...BLANK_DRAFT, revision: 1 }, c, 'in_review', me);
        navigate(`/review/rules/${slug}`);
      } else {
        await updateDraft(id, draft!, c, status, me);
      }
      setDirty(false);
    });

  const preview = buildFacts(sampleProfile(new Date().toISOString().slice(0, 10)), null);

  return (
    <>
      <div className="head">
        <h1>{id ? content.title || id : 'New rule'}</h1>
        {draft && <StatusBadge status={draft.status} />}
      </div>
      <p className="sub">
        {id && <><code>{id}</code> · revision {draft!.revision} by {draft!.authorName} · </>}
        {live ? `live version ${live.version}, approved by ${live.review.reviewerName} on ${formatLongDay(live.review.reviewedOn)}` : 'not live yet'}
        {changed.size > 0 && ` · ${changed.size} field${changed.size > 1 ? 's' : ''} differ from the live version (highlighted)`}
      </p>

      <div className="cols">
        <div className="card">
          {!canEdit && <div className="notice" style={{ marginBottom: 14 }}>Only experts change rule text. You can read it here.</div>}
          <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0 }}>
            <div className="form">
              {!id && (
                <>
                  <label htmlFor="slug">Id</label>
                  <input id="slug" className="mono" value={slug} placeholder="e.g. vat-registration"
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
                  <p className="help">Permanent. Founders' progress is stored under it.</p>
                </>
              )}
              <label htmlFor="title">Title</label>
              <input id="title" className={cls('title')} value={content.title} onChange={(e) => set({ title: e.target.value })} />
              <p className="help">What the founder should do. May use {'{projectName}'} and {'{city}'}.</p>

              <label htmlFor="why">Why it's due</label>
              <textarea id="why" className={cls('why')} value={content.why} onChange={(e) => set({ why: e.target.value })} />

              <label htmlFor="source">Source line</label>
              <input id="source" className={cls('source')} value={content.source} onChange={(e) => set({ source: e.target.value })} />

              <label htmlFor="track">Track and stage</label>
              <div className="row">
                <select id="track" className={cls('track')} value={content.track} onChange={(e) => set({ track: e.target.value as RuleContent['track'] })}>
                  {TRACKS.map((t) => <option key={t}>{t}</option>)}
                </select>
                <select aria-label="Stage" className={cls('stage')} value={content.stage} onChange={(e) => set({ stage: e.target.value as RuleContent['stage'] })}>
                  {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>

              <label>Applies when</label>
              <div className={`conds ${cls('when') ?? ''}`}>
                {content.when.map((c, i) => {
                  const put = (patch: Partial<Condition>) => set({ when: content.when.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                  return (
                    <div className="cond" key={i}>
                      <select aria-label="Fact" value={c.fact} onChange={(e) => put({ fact: e.target.value })}>
                        {FACT_NAMES.map((f) => <option key={f}>{f}</option>)}
                      </select>
                      <select aria-label="Operator" value={c.op}
                        onChange={(e) => {
                          const op = e.target.value as Condition['op'];
                          put({ op, value: op === 'in' ? [c.value].flat() : Array.isArray(c.value) ? (c.value[0] ?? '') : c.value });
                        }}>
                        <option value="eq">is</option>
                        <option value="neq">is not</option>
                        <option value="in">one of</option>
                        <option value="gte">at least</option>
                        <option value="lte">at most</option>
                      </select>
                      <input aria-label="Value" value={showValue(c.value)} placeholder={c.op === 'in' ? 'a, b' : 'value'}
                        onChange={(e) => put({ value: c.op === 'in' ? e.target.value.split(',').map((s) => parseValue(s.trim())) : parseValue(e.target.value) })} />
                      <button type="button" className="x" aria-label="Remove condition" onClick={() => set({ when: content.when.filter((_, j) => j !== i) })}>×</button>
                    </div>
                  );
                })}
                <div><button type="button" className="btn" onClick={() => set({ when: [...content.when, { fact: 'company', op: 'eq', value: 'none' }] })}>Add condition</button></div>
              </div>
              <p className="help">All must hold. No conditions: applies to every founder.</p>

              <label htmlFor="after">After</label>
              <input id="after" className={`mono ${cls('after') ?? ''}`} value={content.after.join(', ')} placeholder="rule ids, comma separated"
                onChange={(e) => set({ after: e.target.value.split(',').map((s) => s.trimStart()) })} />
              <p className="help">Hidden until these rules are done.</p>

              <label htmlFor="due">Due</label>
              <div className={`row ${cls('due') ?? ''}`}>
                <select id="due" value={content.due.kind}
                  onChange={(e) => {
                    const kind = e.target.value as DueSpec['kind'];
                    set({ due: kind === 'date' ? { kind, date: '2027-01-31' } : { kind, days: 'days' in content.due ? content.due.days : 30 } });
                  }}>
                  <option value="sinceStart">days after the founder starts</option>
                  <option value="sinceFounded">days after founding</option>
                  <option value="date">on a fixed date</option>
                </select>
                {content.due.kind === 'date' ? (
                  <input type="date" aria-label="Date" value={content.due.date} onChange={(e) => set({ due: { kind: 'date', date: e.target.value } })} />
                ) : (
                  <input type="number" aria-label="Days" min={0} style={{ width: 90 }} value={content.due.days}
                    onChange={(e) => set({ due: { kind: content.due.kind as 'sinceStart', days: +e.target.value } })} />
                )}
              </div>

              <label htmlFor="domain">Reviewed by</label>
              <div className="row">
                <select id="domain" className={cls('domain')} value={content.domain} onChange={(e) => set({ domain: e.target.value as ExpertDomain })}>
                  {Object.entries(EXPERT_DOMAINS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                every
                <input type="number" aria-label="Review interval in days" min={7} style={{ width: 80 }} className={cls('reviewEveryDays')}
                  value={content.reviewEveryDays} onChange={(e) => set({ reviewEveryDays: +e.target.value })} />
                days
              </div>
            </div>
          </fieldset>

          {canEdit && (
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn" disabled={busy || !dirty || !valid} onClick={() => save('draft')}>Save draft</button>
              <button className="btn primary" disabled={busy || !valid || (!dirty && draft?.status === 'in_review')} onClick={() => save('in_review')}>
                {draft?.status === 'published' && !dirty ? 'Ask for re-review' : 'Send for review'}
              </button>
              {msg && <span className={msg.error ? 'err' : 'sub'}>{msg.text}</span>}
            </div>
          )}
        </div>

        <div>
          {draft && <ReviewPanel id={id!} blocked={blocked} dirty={dirty} />}
          <div className="card">
            <h3>Founder preview</h3>
            <div className="preview">
              <b>{fillTemplate(content.title, preview) || 'Title'}</b>
              <p>{content.track} · Reviewed by {expertLabel(content.domain).toLowerCase()}</p>
              <p>{fillTemplate(content.why, preview)}</p>
            </div>
            <p className="sub" style={{ marginTop: 8 }}>With the demo founder's facts filled in.</p>
          </div>
          {id && <History id={id} />}
        </div>
      </div>
    </>
  );
}

const BLANK_DRAFT = { content: BLANK, status: 'draft', authorUid: '', authorName: '', revision: 1, publishedVersion: null, updatedAt: '' } as const;

function ReviewPanel({ id, blocked, dirty }: { id: string; blocked: string | null; dirty: boolean }) {
  const { drafts } = useAdmin();
  const draft = drafts[id]!;
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function decide(decision: 'approve' | 'changes') {
    setBusy(true);
    setMsg('');
    try {
      const r = await reviewRule(id, draft.revision, decision, comment);
      setMsg(decision === 'approve' ? `Approved. Version ${r.data.version} is live.` : 'Sent back to the author.');
      setComment('');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h3>Review</h3>
      {blocked ? (
        <div className={`notice ${draft.status === 'in_review' ? '' : 'warn'}`}>
          {draft.status === 'in_review' ? `Waiting for a ${expertLabel(draft.content.domain).toLowerCase()}. ${blocked}` : blocked}
        </div>
      ) : (
        <>
          <p className="sub" style={{ marginTop: 0 }}>
            You approve revision {draft.revision} exactly as shown. It goes live for every founder it applies to.
          </p>
          {dirty && <div className="notice warn">You have unsaved edits in the form. Reload to review the submitted text.</div>}
          <div className="form" style={{ gridTemplateColumns: '1fr' }}>
            <textarea aria-label="Comment" placeholder="Comment (required when requesting changes)" value={comment} onChange={(e) => setComment(e.target.value)} />
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn ok" disabled={busy || dirty} onClick={() => decide('approve')}>Approve and publish</button>
            <button className="btn warn" disabled={busy || !comment.trim()} onClick={() => decide('changes')}>Request changes</button>
          </div>
        </>
      )}
      {msg && <p className="sub">{msg}</p>}
    </div>
  );
}

function History({ id }: { id: string }) {
  const log = useCollection<ReviewLogEntry>('reviews', (q) => query(q, where('ruleId', '==', id)));
  const entries = Object.values(log.data).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="card">
      <h3>Review history</h3>
      {entries.length ? (
        <ul className="log">
          {entries.map((e) => (
            <li key={e.at}>
              <b>{e.action === 'approved' ? `Approved v${e.version}` : 'Changes requested'}</b> by {e.reviewerName} ·{' '}
              {formatLongDay(e.at.slice(0, 10))}
              {e.comment && <q>{e.comment}</q>}
            </li>
          ))}
        </ul>
      ) : <p className="sub" style={{ margin: 0 }}>No reviews yet.</p>}
    </div>
  );
}
