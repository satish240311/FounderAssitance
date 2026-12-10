import { describe, expect, it, vi } from 'vitest';

// These tests cover the full question set; demo.test.ts covers the demo selection.
vi.mock('../../../content/demo.json', () => ({ default: { questions: [] } }));
import { planFor, urgency } from './engine';
import { isVisible, question, triggered, visibleQuestions } from './questions';
import { sampleProfile } from './sample';
import type { Answers, Profile, Progress } from './types';

const TODAY = '2026-12-10';
const base = sampleProfile(TODAY);
const plan = (answers: Partial<Answers> = {}, progress: Record<string, Progress> = {}) => {
  const merged = { ...base.answers, ...answers } as Answers;
  for (const [k, v] of Object.entries(answers)) if (v === undefined) delete merged[k];
  const profile: Profile = { ...base, answers: merged };
  return planFor({ profile, progress }, TODAY);
};

describe('which questions are asked', () => {
  it('shows follow-ups only once their trigger is answered', () => {
    expect(isVisible(question('B3a')!, {})).toBe(false);
    expect(isVisible(question('B3a')!, { B3: 'only_idea' })).toBe(false);
    expect(isVisible(question('B3a')!, { B3: 'prototype' })).toBe(true);
  });

  it('reveals a question through show_questions as well as show_if', () => {
    expect(isVisible(question('B8')!, { B2: ['software_saas'] })).toBe(false);
    expect(isVisible(question('B8')!, { B2: ['retail'] })).toBe(true);
    expect(isVisible(question('B8')!, { B2: ['software_saas'], B7: ['hardware'] })).toBe(true);
  });

  it('supports any/all groups', () => {
    expect(isVisible(question('B4a')!, { B4: ['domain'] })).toBe(false);
    expect(isVisible(question('B4a')!, { B4: ['domain'], B3: 'first_paying' })).toBe(true);
    expect(isVisible(question('B4a')!, { B4: ['invoices_issued'] })).toBe(true);
  });

  it('asks the sample founder no product-category questions', () => {
    const shown = visibleQuestions(base.answers).map((q) => q.id);
    expect(shown).not.toContain('B8');
    expect(shown).toContain('B7a');
  });
});

describe('planFor with the sample founder', () => {
  const result = plan();
  const ids = result.items.map((i) => i.id);

  it('turns answers into founder todos, each once', () => {
    expect(ids).toContain('T-CHECK-EMPLOYMENT-CONTRACT');
    expect(ids).toContain('T-PROBLEM-STATEMENT'); // todos_always
    expect(ids).toContain('T-AI-LEGAL-BASIS'); // cross rule CR1: AI and personal data
    expect(ids).toContain('T-BRIDGE-FUNDING-GAP'); // cross rule CR8: short runway, big need
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every source of a todo that several answers ask for', () => {
    const lists = plan({ B1d: ['unknown'], B10: 'none' }).items.find((i) => i.id === 'T-LIST-ALTERNATIVES')!;
    expect(lists.sources.map((s) => s.id)).toEqual(['B1d', 'B10']);
  });

  it('dates each todo from the day its answer was given', () => {
    const contract = result.items.find((i) => i.id === 'T-CHECK-EMPLOYMENT-CONTRACT')!;
    expect(contract.dueOn).toBe('2026-12-12'); // answered 5 Dec + 7 days
    expect(contract.urgency).toBe('urgent');
  });

  it('lists open items by due date, blocking first on the same day', () => {
    const open = result.items.filter((i) => !i.doneOn);
    const dues = open.map((i) => i.dueOn);
    expect(dues).toEqual([...dues].sort());
    const firstDay = open.filter((i) => i.dueOn === open[0]!.dueOn);
    expect(firstDay.map((i) => i.blocking)).toEqual([...firstDay.map((i) => i.blocking)].sort().reverse());
  });

  it('starts at the idea stage, with the gate to Validate', () => {
    expect(result.stage).toBe('idea');
    expect(result.gate?.to).toBe('validate');
    expect(result.gate?.todos.map((t) => t.id)).toEqual(
      expect.arrayContaining(['T-PROBLEM-STATEMENT', 'T-HYPOTHESIS-SHEET', 'T-SCHEDULE-INTERVIEWS', 'T-AI-LEGAL-BASIS']),
    );
    expect(result.items.find((i) => i.id === 'T-AI-LEGAL-BASIS')?.gate).toBe(true);
  });

  it('moves to Validate once the gate is met', () => {
    const progress = Object.fromEntries(result.gate!.todos.map((t) => [t.id, { doneOn: TODAY }]));
    const after = plan({}, progress);
    expect(after.stage).toBe('validate');
    expect(after.gate).toBeNull();
    expect(after.stages.map((s) => s.state)).toEqual(['done', 'on', 'next', 'next', 'next']);
  });

  it('holds the gate while a required question is unanswered', () => {
    const progress = Object.fromEntries(result.gate!.todos.map((t) => [t.id, { doneOn: TODAY }]));
    const after = plan({ B10: undefined }, progress);
    expect(after.stage).toBe('idea');
    expect(after.gate?.questions.find((q) => q.id === 'B10')?.answered).toBe(false);
  });

  it('takes the stage from the answers, lowered when there is no proof', () => {
    expect(plan({ B3: 'talked_to_customers', B3a: 'documented' }).stage).toBe('validate');
    expect(plan({ B3: 'first_paying', B3a: 'none' }).stage).toBe('validate');
  });

  it('names the experts involved', () => {
    expect(result.experts).toEqual(expect.arrayContaining(['legal', 'data', 'investor', 'former_founder']));
  });
});

describe('expert actions', () => {
  it('one per triggering answer, with a stable key', () => {
    const { actions } = triggered({ A2: ['employer_overlap'] }, {}, TODAY);
    expect(actions.map((a) => [a.key, a.def.expert, a.def.trigger_mode])).toEqual([
      ['A2.employer_overlap.legal.0', 'legal', 'hard'],
    ]);
  });

  it('includes cross rules', () => {
    const { actions } = triggered({ A2: ['employer_overlap'], A9: 'startup_investors' }, {}, TODAY);
    expect(actions.map((a) => a.key)).toContain('CR5.legal.0');
  });

  it('ignores answers to questions that are no longer shown', () => {
    const { actions } = triggered({ B3: 'only_idea', B3a: 'none' }, {}, TODAY);
    expect(actions.map((a) => a.key)).not.toContain('B3a.none.former_founder.0');
  });
});

describe('urgency', () => {
  it('is honest about time left', () => {
    expect(urgency('2026-12-09', TODAY)).toBe('overdue');
    expect(urgency('2026-12-13', TODAY)).toBe('urgent');
    expect(urgency('2026-12-31', TODAY)).toBe('soon');
    expect(urgency('2027-01-09', TODAY)).toBe('ok');
  });
});
