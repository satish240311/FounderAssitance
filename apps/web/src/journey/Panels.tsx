import { answerText, daysBetween, EXPERT_DOMAINS, formatLongDay, isAnswered, visibleQuestions, type ExpertDomain, type Plan } from '@fast-start/core';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useFounder } from './data';
import { ExpertIcon } from './ExpertIcon';
import { PROFESSION } from './labels';

/** What it takes to reach the next stage. */
export function GateBox({ plan }: { plan: Plan }) {
  const g = plan.gate;
  if (!g) return null;
  const to = plan.stages.find((s) => s.id === g.to)!.label;
  const missing = g.questions.filter((q) => !q.answered);
  return (
    <div className="box">
      <h3>To move on to {to}</h3>
      <p className="note">
        {g.total - g.done === 1 ? 'One step' : `${g.total - g.done} steps`} left. They make sure the basics hold before you put time into interviews.
      </p>
      <ul className="gate">
        {g.todos.map((t) => (
          <li key={t.id} className={t.done ? 'ok' : ''}>
            <i aria-hidden="true" />
            <span>{t.title}</span>
            <span className="sr-only">{t.done ? ', done' : ', open'}</span>
          </li>
        ))}
        {missing.map((q) => (
          <li key={q.id}>
            <i aria-hidden="true" />
            <span>Answer: <Link to={`/onboarding?q=${q.id}`}>{q.text}</Link></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The experts looking at the founder's answers: one row per field, with who takes it. Sits in the header.
 *  The pill opens what that expert works on: on hover, on keyboard focus and on tap. Escape or a tap elsewhere closes it. */
export function ExpertsPanel() {
  const { expertTasks } = useFounder();
  const [shown, setShown] = useState<ExpertDomain | null>(null);
  const panel = useRef<HTMLElement>(null);
  // A tap outside closes it on touch screens, where there is no hover to leave.
  useEffect(() => {
    if (!shown) return;
    const close = (e: PointerEvent) => !panel.current?.querySelector(`#xp-${shown}`)?.parentElement?.contains(e.target as Node) && setShown(null);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [shown]);
  const fields = (Object.keys(EXPERT_DOMAINS) as ExpertDomain[]).filter((f) => expertTasks.some((t) => t.expert === f));
  return (
    <section ref={panel} className="experts" aria-labelledby="experts-title" onKeyDown={(e) => e.key === 'Escape' && setShown(null)}>
      <h2 id="experts-title">Experts on your case</h2>
      {fields.length ? (
        <ul>
          {fields.map((f) => {
            const tasks = expertTasks
              .filter((t) => t.expert === f)
              .sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || a.createdOn.localeCompare(b.createdOn));
            const open = tasks.filter((t) => t.status === 'open').length;
            const name = tasks.find((t) => t.assigneeName)?.assigneeName;
            const popId = `xp-${f}`;
            return (
              <li
                key={f}
                onMouseLeave={() => setShown((s) => (s === f ? null : s))}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setShown((s) => (s === f ? null : s))}
              >
                <span className="icon"><ExpertIcon field={f} /></span>
                <span className="who">
                  <b>{name ?? PROFESSION[f]}</b>
                  <span>{name ? PROFESSION[f] : 'We are finding an expert'}</span>
                </span>
                <button
                  type="button"
                  className={`pts${open ? '' : ' ok'}`}
                  aria-expanded={shown === f}
                  aria-controls={popId}
                  onMouseEnter={() => setShown(f)}
                  onFocus={() => setShown(f)}
                  onClick={() => setShown(f)}
                >
                  {open ? `${open} open` : 'Done'}
                  <span className="sr-only">: what {name ?? 'the expert'} works on</span>
                </button>
                <div className="xp-pop" id={popId} hidden={shown !== f}>
                  <h3>{open ? `What ${name ?? 'the expert'} works on for you` : `What ${name ?? 'the expert'} looked at`}</h3>
                  <ul>
                    {tasks.map((t) => (
                      <li key={t.key} className={t.status === 'done' ? 'isdone' : ''}>
                        <b>{t.action}</b>
                        <span>{t.reason}.</span>
                        <small>
                          {t.status === 'done' ? `Done ${formatLongDay(t.doneOn!)}` : `Open since ${formatLongDay(t.createdOn)}`}
                          {t.answer && <> · because you answered “{t.answer}”</>}
                        </small>
                      </li>
                    ))}
                  </ul>
                  <p>{name ? `${name.split(' ')[0]} contacts you by email.` : 'The expert contacts you by email.'}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>None of your answers needs an expert right now. If you change an answer, we check again.</p>
      )}
    </section>
  );
}

/** The founder's answers, each with a way to change it. */
export function AnswersBox() {
  const { profile, today } = useFounder();
  if (!profile) return null;
  const qs = visibleQuestions(profile.answers);
  return (
    <div className="box">
      <h3>Your answers</h3>
      <p className="note">Your plan comes from these. Change any of them, and the plan changes with it.</p>
      <dl className="answers">
        {qs.map((q) => {
          const answered = isAnswered(q, profile.answers);
          const on = profile.answeredOn[q.id];
          return (
            <div key={q.id}>
              <dt>{q.text}</dt>
              <dd>
                {answered ? answerText(q, profile.answers) : <span className="note">Not answered yet</span>}
                {answered && on && daysBetween(on, today) > 0 && <span className="note"> · {daysBetween(on, today)} days ago</span>}
                {' '}<Link to={`/onboarding?q=${q.id}`}>{answered ? 'Change' : 'Answer'}</Link>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
