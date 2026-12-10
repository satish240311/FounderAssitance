import type { Profile } from '@fast-start/core';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { runNameCheck } from '../modules/namecheck/NameCheckBox';
import { saveProfile, useFounder } from './data';
import { ACTIVITY, COMPANY, CUSTOMER, FUNDING, ROLE, SITUATION, STATES, UNIVERSITY, UNIVERSITY_NAME } from './labels';
import './journey.css';

// One question per screen. Every answer is a fact the rules engine can use (see buildFacts in core).
// Newer questions can be answered with "Not sure" or "Prefer not to say": we store null, and rules
// treat it like a missing answer, so nothing applies on a guess.

const UNKNOWN = 'unknown';
type Unknown = typeof UNKNOWN;

/** Radio value for an optional answer: undefined = not answered yet, null = "Not sure". */
function radio<T extends string>(v: T | null | undefined): T | Unknown | undefined {
  return v === null ? UNKNOWN : v;
}
function fromRadio<T extends string>(v: T | Unknown): T | null {
  return v === UNKNOWN ? null : v;
}
function yesNo(v: boolean | null | undefined): 'yes' | 'no' | Unknown | undefined {
  return v === undefined ? undefined : v === null ? UNKNOWN : v ? 'yes' : 'no';
}
function fromYesNo(v: 'yes' | 'no' | Unknown): boolean | null {
  return v === UNKNOWN ? null : v === 'yes';
}

/** Firestore refuses undefined, and follow-up answers only count when their question was shown. */
function complete(p: Profile): Profile {
  const employed = p.situation === 'employed';
  const atUniversity = p.university != null && p.university !== 'none';
  return {
    ...p,
    situation: p.situation ?? null,
    employerInformed: employed ? (p.employerInformed ?? null) : null,
    university: p.university ?? null,
    universityName: atUniversity ? (p.universityName ?? null) : null,
    euCitizen: p.euCitizen ?? null,
    activity: p.activity ?? null,
    customers: p.customers ?? null,
  };
}

const DEFAULTS: Omit<Profile, 'startedOn'> = {
  name: '',
  role: 'technical',
  cofounders: 0,
  advisors: 0,
  company: 'none',
  foundedOn: null,
  funding: 'none',
  commitment: 'side',
  fulltimeFrom: null,
  city: 'Munich',
  state: 'Bavaria',
  projectName: '',
  storesPersonalData: false,
};

type Set = (patch: Partial<Profile>) => void;
interface Step {
  title: string;
  lead?: string;
  ok: (p: Profile) => boolean;
  body: (p: Profile, set: Set) => ReactNode;
}

function Choices<K extends string>({ name, value, options, onChange }: {
  name: string;
  /** undefined: nothing picked yet. */
  value: K | undefined;
  options: Record<K, string | readonly [string, string]>;
  onChange: (v: K) => void;
}) {
  return (
    <div className="choices" role="radiogroup">
      {(Object.entries(options) as [K, string | readonly [string, string]][]).map(([k, label]) => {
        const [main, sub] = typeof label === 'string' ? [label, ''] : label;
        return (
          <label className="choice" key={k}>
            <input type="radio" name={name} checked={value === k} onChange={() => onChange(k)} />
            <span>{main}{sub && <small>{sub}</small>}</span>
          </label>
        );
      })}
    </div>
  );
}

const STEPS: Step[] = [
  {
    title: "Welcome. What's your name?",
    lead: 'A few questions, and we plan your route. You can change every answer later.',
    ok: (p) => p.name.trim().length > 0,
    body: (p, set) => (
      <div className="field">
        <label htmlFor="name">Your name</label>
        <input id="name" autoFocus autoComplete="name" value={p.name} onChange={(e) => set({ name: e.target.value })} />
      </div>
    ),
  },
  {
    title: 'What do you bring to the company?',
    ok: () => true,
    body: (p, set) => (
      <Choices name="role" value={p.role} onChange={(role) => set({ role })} options={{
        technical: [ROLE.technical, 'You build the product'],
        business: [ROLE.business, 'You sell, raise money, run operations'],
        both: [ROLE.both, 'A bit of everything'],
      }} />
    ),
  },
  {
    title: "Who's on the team?",
    ok: (p) => p.cofounders >= 0 && p.advisors >= 0,
    body: (p, set) => (
      <>
        <div className="field">
          <label htmlFor="cof">Co-founders besides you</label>
          <input id="cof" type="number" min={0} max={9} value={p.cofounders} onChange={(e) => set({ cofounders: Math.max(0, +e.target.value) })} />
        </div>
        <div className="field">
          <label htmlFor="adv">Advisors or mentors</label>
          <input id="adv" type="number" min={0} max={20} value={p.advisors} onChange={(e) => set({ advisors: Math.max(0, +e.target.value) })} />
        </div>
      </>
    ),
  },
  {
    title: 'What else takes your time besides the startup?',
    lead: 'Some support depends on this, and a side business may need your employer’s consent.',
    ok: (p) => p.situation !== undefined && (p.situation !== 'employed' || p.employerInformed !== undefined),
    body: (p, set) => (
      <>
        <Choices name="situation" value={radio(p.situation)}
          options={{ ...SITUATION, [UNKNOWN]: 'Prefer not to say' }}
          onChange={(v) => set({ situation: fromRadio(v) })} />
        {p.situation === 'employed' && (
          <fieldset className="field" style={{ marginTop: 18 }}>
            <legend>Does your employer know about the startup?</legend>
            <Choices name="employer" value={yesNo(p.employerInformed)}
              options={{ yes: 'Yes, they know', no: 'Not yet', [UNKNOWN]: 'Not sure' }}
              onChange={(v) => set({ employerInformed: fromYesNo(v) })} />
          </fieldset>
        )}
      </>
    ),
  },
  {
    title: 'Are you connected to a university?',
    lead: 'Students, graduates and researchers can use university incubators and programmes such as EXIST.',
    ok: (p) =>
      p.university !== undefined &&
      (p.university === null || p.university === 'none' || p.universityName !== undefined),
    body: (p, set) => (
      <>
        <Choices name="university" value={radio(p.university)}
          options={{ ...UNIVERSITY, [UNKNOWN]: 'Prefer not to say' }}
          onChange={(v) => set({ university: fromRadio(v) })} />
        {p.university != null && p.university !== 'none' && (
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="uni">Which university?</label>
            <select id="uni" value={p.universityName ?? ''}
              onChange={(e) => set({ universityName: (e.target.value || undefined) as Profile['universityName'] })}>
              <option value="" disabled>Choose one</option>
              {Object.entries(UNIVERSITY_NAME).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
        )}
      </>
    ),
  },
  {
    title: 'Do you have EU, EEA or Swiss citizenship?',
    lead: 'Founders without it need a residence permit that allows self-employment.',
    ok: (p) => p.euCitizen !== undefined,
    body: (p, set) => (
      <Choices name="eu" value={yesNo(p.euCitizen)}
        options={{ yes: 'Yes', no: 'No', [UNKNOWN]: 'Prefer not to say' }}
        onChange={(v) => set({ euCitizen: fromYesNo(v) })} />
    ),
  },
  {
    title: 'Do you have a company yet?',
    ok: (p) => p.company === 'none' || !!p.foundedOn,
    body: (p, set) => (
      <>
        <Choices name="company" value={p.company} options={COMPANY}
          onChange={(company) => set({ company, foundedOn: company === 'none' ? null : p.foundedOn })} />
        {p.company !== 'none' && (
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="founded">Registered on</label>
            <input id="founded" type="date" value={p.foundedOn ?? ''} onChange={(e) => set({ foundedOn: e.target.value || null })} />
          </div>
        )}
      </>
    ),
  },
  {
    title: 'What kind of business is it?',
    lead: 'This decides whether you register a trade with the city and which chamber you belong to.',
    ok: (p) => p.activity !== undefined,
    body: (p, set) => (
      <Choices name="activity" value={radio(p.activity)}
        options={{ ...ACTIVITY, [UNKNOWN]: 'Not sure yet' }}
        onChange={(v) => set({ activity: fromRadio(v) })} />
    ),
  },
  {
    title: 'Who will buy from you?',
    lead: 'VAT and privacy rules differ for business and private customers.',
    ok: (p) => p.customers !== undefined,
    body: (p, set) => (
      <Choices name="customers" value={radio(p.customers)}
        options={{ ...CUSTOMER, [UNKNOWN]: 'Not sure yet' }}
        onChange={(v) => set({ customers: fromRadio(v) })} />
    ),
  },
  {
    title: 'How are you funded?',
    ok: () => true,
    body: (p, set) => <Choices name="funding" value={p.funding} options={FUNDING} onChange={(funding) => set({ funding })} />,
  },
  {
    title: 'How much time do you put in?',
    ok: () => true,
    body: (p, set) => (
      <>
        <Choices name="time" value={p.commitment} onChange={(commitment) => set({ commitment })}
          options={{ side: 'Side project, next to a job or studies', fulltime: 'Full-time' }} />
        {p.commitment === 'side' && (
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="ft">Going full-time from (optional)</label>
            <input id="ft" type="date" value={p.fulltimeFrom ?? ''} onChange={(e) => set({ fulltimeFrom: e.target.value || null })} />
          </div>
        )}
      </>
    ),
  },
  {
    title: 'Where are you based?',
    lead: 'Registrations, taxes and grants depend on your city and state.',
    ok: (p) => p.city.trim().length > 0,
    body: (p, set) => (
      <>
        <div className="field">
          <label htmlFor="city">City</label>
          <input id="city" value={p.city} onChange={(e) => set({ city: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="state">State</label>
          <select id="state" value={p.state} onChange={(e) => set({ state: e.target.value })}>
            {STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </>
    ),
  },
  {
    title: 'What is your project called?',
    lead: "We check trade marks, the commercial register and domains for this name. A working title is fine.",
    ok: (p) => p.projectName.trim().length > 1,
    body: (p, set) => (
      <>
        <div className="field">
          <label htmlFor="pn">Project or company name</label>
          <input id="pn" value={p.projectName} onChange={(e) => set({ projectName: e.target.value })} />
        </div>
        <fieldset className="field">
          <legend>Does your prototype store personal data of real users?</legend>
          <Choices name="pd" value={p.storesPersonalData ? 'yes' : 'no'}
            onChange={(v) => set({ storesPersonalData: v === 'yes' })}
            options={{ yes: ['Yes', 'Names, emails, photos, anything about a person'], no: 'No, or not yet' }} />
        </fieldset>
      </>
    ),
  },
];

export function Onboarding() {
  const { user, profile, today, isStaff } = useFounder();
  const navigate = useNavigate();
  const [p, setP] = useState<Profile>(profile ?? { ...DEFAULTS, startedOn: today });
  const [n, setN] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const step = STEPS[n]!;
  const last = n === STEPS.length - 1;

  async function finish() {
    setSaving(true);
    try {
      const clean = complete({ ...p, name: p.name.trim(), city: p.city.trim(), projectName: p.projectName.trim() });
      await saveProfile(user.uid, clean);
      if (clean.projectName !== profile?.projectName) {
        // Runs in the background; the home screen shows the result when it arrives.
        runNameCheck(clean.projectName).catch(() => {});
      }
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
      setSaving(false);
    }
  }

  return (
    <>
      <header className="top" style={{ paddingBottom: 14 }}>
        <div className="bar"><span className="brand">Fast Start</span></div>
      </header>
      <form
        className="form-page"
        onSubmit={(e) => {
          e.preventDefault();
          if (!step.ok(p)) return;
          if (last) finish();
          else setN(n + 1);
        }}
      >
        <div className="steps" aria-label={`Question ${n + 1} of ${STEPS.length}`}>
          {STEPS.map((_, i) => <i key={i} className={i <= n ? 'on' : ''} />)}
        </div>
        <h1>{step.title}</h1>
        {step.lead && <p className="lead">{step.lead}</p>}
        {step.body(p, (patch) => setP({ ...p, ...patch }))}
        {error && <p className="err">{error}</p>}
        <div className="actions">
          {n > 0 ? (
            <button type="button" className="btn ghost" onClick={() => setN(n - 1)}>Back</button>
          ) : profile || isStaff ? (
            <button type="button" className="btn ghost" onClick={() => navigate(profile ? '/' : '/review')}>Cancel</button>
          ) : <span />}
          <button className="btn" disabled={!step.ok(p) || saving}>
            {last ? (profile ? 'Save and replan' : 'Plan my route') : 'Continue'}
          </button>
        </div>
      </form>
    </>
  );
}
