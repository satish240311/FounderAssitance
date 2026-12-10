import { question, relevantAnswers, visibleQuestions, type Answers, type AnswerDef, type Profile, type QuestionDef } from '@fast-start/core';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { saveProfile, useFounder } from './data';
import './journey.css';

// One question per screen, straight from content/questions.json. Follow-up questions appear when
// an answer calls for them. /onboarding?q=B3 starts at that question (from the settings page).

function Single({ q, value, onChange }: { q: QuestionDef; value: string | undefined; onChange: (v: string) => void }) {
  return (
    <div className="choices" role="radiogroup" aria-labelledby="q-title">
      {q.answers.map((a) => (
        <label className="choice" key={a.id}>
          <input type="radio" name={q.id} checked={value === a.id} onChange={() => onChange(a.id)} />
          <span>{a.label}</span>
        </label>
      ))}
    </div>
  );
}

function Multi({ q, value, onChange }: { q: QuestionDef; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (a: AnswerDef) => {
    if (value.includes(a.id)) return onChange(value.filter((id) => id !== a.id));
    if (a.exclusive) return onChange([a.id]);
    const exclusive = new Set(q.answers.filter((x) => x.exclusive).map((x) => x.id));
    onChange([...value.filter((id) => !exclusive.has(id)), a.id]);
  };
  return (
    <div className="choices" role="group" aria-labelledby="q-title">
      {q.answers.map((a) => (
        <label className="choice" key={a.id}>
          <input type="checkbox" checked={value.includes(a.id)} onChange={() => toggle(a)} />
          <span>{a.label}</span>
        </label>
      ))}
    </div>
  );
}

const hasAnswer = (q: QuestionDef, v: Answers[string] | undefined) =>
  q.type === 'text' ? typeof v === 'string' && v.trim() !== '' : Array.isArray(v) ? v.length > 0 : !!v;

export function Onboarding() {
  const { user, profile, today, isStaff } = useFounder();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [answers, setAnswers] = useState<Answers>(profile?.answers ?? {});
  const visible = visibleQuestions(answers);
  const [current, setCurrent] = useState(() => {
    const start = params.get('q');
    return start && visible.some((q) => q.id === start) ? start : visible[0]!.id;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = question(current)!;
  const n = visible.findIndex((x) => x.id === q.id);
  const last = n === visible.length - 1;
  const value = answers[q.id];
  const answered = hasAnswer(q, value);
  const set = (v: Answers[string] | undefined) => {
    const next = { ...answers };
    if (v === undefined || (Array.isArray(v) && !v.length)) delete next[q.id];
    else next[q.id] = v;
    setAnswers(next);
  };

  async function finish() {
    setSaving(true);
    try {
      const cleaned: Answers = Object.fromEntries(
        Object.entries(relevantAnswers(answers))
          .map(([id, v]) => [id, typeof v === 'string' ? v.trim() : v] as const)
          .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== '')),
      );
      const old = profile?.answers ?? {};
      const answeredOn = Object.fromEntries(
        Object.entries(cleaned).map(([id, v]) => {
          const same = JSON.stringify(old[id]) === JSON.stringify(v) && profile?.answeredOn[id];
          return [id, same ? profile!.answeredOn[id]! : today];
        }),
      );
      const next: Profile = { answers: cleaned, answeredOn, startedOn: profile?.startedOn ?? today };
      await saveProfile(user.uid, next);
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
      setSaving(false);
    }
  }

  function next() {
    // The list can change with this answer (a follow-up appears), so look the next one up again.
    const after = visibleQuestions(answers);
    const i = after.findIndex((x) => x.id === q.id);
    if (i === after.length - 1) finish();
    else setCurrent(after[i + 1]!.id);
  }

  const parent = q.parent ? question(q.parent) : undefined;
  const lead = q.help ?? q.free_text_hint ?? (n === 0 && !profile ? 'A few questions, and we plan your route. You can change every answer later.' : undefined);

  return (
    <>
      <header className="top" style={{ paddingBottom: 14 }}>
        <div className="bar"><span className="brand">Founders Journey</span></div>
      </header>
      <form
        className="form-page"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.required && !answered) return;
          next();
        }}
      >
        <div className="qbar" role="progressbar" aria-label="Onboarding progress" aria-valuemin={1} aria-valuemax={visible.length} aria-valuenow={n + 1}>
          <div style={{ width: `${((n + 1) / visible.length) * 100}%` }} />
        </div>
        <p className="qcount">
          Question {n + 1} of {visible.length}
          {parent && <> · about: {parent.text.split(/[:?]/)[0]}</>}
        </p>
        <h1 id="q-title">{q.text}</h1>
        {lead && <p className="lead">{lead}</p>}
        {q.type === 'single' && <Single q={q} value={value as string | undefined} onChange={set} />}
        {q.type === 'multi' && (
          <>
            {!/select all/i.test(lead ?? '') && <p className="note">Select all that apply.</p>}
            <Multi q={q} value={(value as string[] | undefined) ?? []} onChange={set} />
          </>
        )}
        {q.type === 'text' && (
          <div className="field">
            <label htmlFor="answer" className="sr-only">Your answer</label>
            <textarea id="answer" rows={5} autoFocus value={(value as string | undefined) ?? ''} onChange={(e) => set(e.target.value)} />
          </div>
        )}
        {error && <p className="err">{error}</p>}
        <div className="actions">
          {n > 0 ? (
            <button type="button" className="btn ghost" onClick={() => setCurrent(visible[n - 1]!.id)}>Back</button>
          ) : profile || isStaff ? (
            <button type="button" className="btn ghost" onClick={() => navigate(profile ? '/settings' : '/review')}>Cancel</button>
          ) : <span />}
          <span className="actions-right">
            {!q.required && !answered && <button type="button" className="lnk" onClick={next}>Skip for now</button>}
            {profile && !last && <button type="button" className="lnk" disabled={saving} onClick={finish}>Save and replan</button>}
            <button className="btn" disabled={(q.required && !answered) || saving}>
              {last ? (profile ? 'Save and replan' : 'Plan my route') : 'Continue'}
            </button>
          </span>
        </div>
      </form>
    </>
  );
}
