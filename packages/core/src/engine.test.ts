import { describe, expect, it } from 'vitest';
import { addDays, relativeLabel } from './dates';
import { applies, buildFacts, planFor, urgency } from './engine';
import { sampleNameCheck, sampleProfile, samplePublishedRules } from './sample';
import type { ModuleFacts, NameCheck, Profile, Progress } from './types';

const TODAY = '2026-12-10';
const rules = samplePublishedRules(TODAY);
const nameCheck = sampleNameCheck('Fotobeleg', `${TODAY}T09:00:00Z`);
const progress: Record<string, Progress> = {
  'problem-statement': { doneOn: '2026-11-14' },
  'angel-intro-call': { doneOn: '2026-12-08' },
};
const plan = (p: Partial<Profile> = {}, prog = progress, nc: NameCheck | null = nameCheck) =>
  planFor({ profile: { ...sampleProfile(TODAY), ...p }, rules, progress: prog, nameCheck: nc }, TODAY);

describe('second-round onboarding facts', () => {
  const asked = buildFacts(sampleProfile(TODAY), null);
  // A profile saved before these questions existed.
  const {
    situation: _s, employerInformed: _e, university: _u, universityName: _n, euCitizen: _c, activity: _a, customers: _b,
    ...older
  } = sampleProfile(TODAY);
  const notAsked = buildFacts(older, null);

  it('exposes the answers as facts', () => {
    expect(asked).toMatchObject({
      situation: 'employed',
      employerInformed: false,
      university: 'graduate',
      universityName: 'tum',
      euCitizen: true,
      activity: 'trade',
      customers: 'both',
    });
  });

  it('treats questions not asked yet as null', () => {
    for (const f of ['situation', 'employerInformed', 'university', 'universityName', 'euCitizen', 'activity', 'customers']) {
      expect(notAsked[f]).toBeNull();
    }
  });

  it('never applies an eq rule on a missing or "Not sure" answer', () => {
    const rule = { when: [{ fact: 'euCitizen', op: 'eq' as const, value: false }] };
    expect(applies(rule, buildFacts({ ...sampleProfile(TODAY), euCitizen: false }, null))).toBe(true);
    expect(applies(rule, buildFacts({ ...sampleProfile(TODAY), euCitizen: null }, null))).toBe(false);
    expect(applies(rule, notAsked)).toBe(false);
  });
});

describe('planFor with the mockup founder', () => {
  const result = plan();

  it('lists open items by due date, then done ones', () => {
    expect(result.items.map((i) => [i.id, i.dueOn, i.urgency])).toEqual([
      ['problem-interviews', '2026-12-12', 'urgent'],
      ['legal-form', '2026-12-15', 'soon'],
      ['trademark-lawyer', '2026-12-17', 'soon'],
      ['invest-check', '2026-12-31', 'soon'],
      ['gdpr-record', '2027-01-09', 'ok'],
      ['angel-intro-call', '2026-12-10', 'done'],
      ['problem-statement', '2026-11-14', 'done'],
    ]);
  });

  it('fills in templates from the profile', () => {
    expect(result.items.find((i) => i.id === 'trademark-lawyer')?.title).toBe(
      'Answer the lawyer about the trade mark "Fotobeleg"',
    );
  });

  it('counts what matters this week', () => {
    expect(result.openCount).toBe(5);
    expect(result.dueThisWeek).toBe(3);
    expect(result.day).toBe(41);
    expect(result.reviewedShare).toBe(1);
  });

  it('keeps post-founding steps under "later" with relative labels', () => {
    expect(result.later.map((l) => [l.id, l.label])).toEqual([
      ['trade-registration', 'Week 1'],
      ['tax-questionnaire', 'Month 1'],
      ['bank-account', 'Month 1'],
      ['start-zuschuss', 'Month 2'],
      ['band-one-pager', 'Month 3'],
    ]);
  });

  it('puts the founder at the Validate station', () => {
    expect(result.stages.map((s) => s.state)).toEqual(['done', 'on', 'next', 'next', 'next']);
    expect(result.stages[0]?.lastDoneOn).toBe('2026-11-14');
    expect(result.routeProgress).toBe(0.25);
  });
});

describe('planFor reacts to the profile', () => {
  it('drops the legal-form decision and dates post-founding steps once founded', () => {
    const r = plan({ company: 'gmbh', foundedOn: '2026-12-01' });
    expect(r.items.some((i) => i.id === 'legal-form')).toBe(false);
    expect(r.later).toEqual([]);
    expect(r.items.find((i) => i.id === 'trade-registration')?.dueOn).toBe('2026-12-08');
  });

  it('drops angel steps for founders who already have angels', () => {
    const ids = plan({ funding: 'angels' }).items.map((i) => i.id);
    expect(ids).not.toContain('invest-check');
    expect(ids).not.toContain('angel-intro-call');
  });

  it('asks for the lawyer only when the name check found something', () => {
    expect(plan({}, progress, null).items.map((i) => i.id)).not.toContain('trademark-lawyer');
  });

  it('keeps a step hidden until the step before it is done', () => {
    expect(plan({}, {}).items.map((i) => i.id)).not.toContain('problem-interviews');
  });

  it('reports rules whose review is overdue', () => {
    const stale = rules.map((r) => (r.id === 'legal-form' ? { ...r, review: { ...r.review, nextReviewOn: addDays(TODAY, -1) } } : r));
    const r = planFor({ profile: sampleProfile(TODAY), rules: stale, progress, nameCheck }, TODAY);
    expect(r.reviewedShare).toBeCloseTo(11 / 12);
  });
});

describe('module facts', () => {
  const gate = { ...rules.find((r) => r.id === 'legal-form')!, id: 'gate', when: [{ fact: 'idea.interviewsLogged', op: 'gte' as const, value: 10 }] };
  const ids = (moduleFacts: ModuleFacts) =>
    planFor({ profile: sampleProfile(TODAY), rules: [gate], progress: {}, moduleFacts }, TODAY).items.map((i) => i.id);

  it('feed rules under the module name', () => {
    expect(ids({ idea: { interviewsLogged: 10 } })).toEqual(['gate']);
    expect(ids({ idea: { interviewsLogged: 6 } })).toEqual([]);
    expect(ids({})).toEqual([]);
  });

  it('cannot shadow profile facts', () => {
    expect(buildFacts(sampleProfile(TODAY), null, { company: { x: 1 } }).company).toBe('none');
  });
});

describe('date helpers', () => {
  it('rates urgency by days left', () => {
    expect(urgency('2026-12-09', TODAY)).toBe('overdue');
    expect(urgency('2026-12-13', TODAY)).toBe('urgent');
    expect(urgency('2026-12-31', TODAY)).toBe('soon');
    expect(urgency('2027-01-01', TODAY)).toBe('ok');
  });

  it('labels relative timing', () => {
    expect([1, 7, 8, 21, 22, 30, 31, 90].map(relativeLabel)).toEqual([
      'Week 1', 'Week 1', 'Week 2', 'Week 3', 'Month 1', 'Month 1', 'Month 2', 'Month 3',
    ]);
  });
});
