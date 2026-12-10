import { describe, expect, it } from 'vitest';
import { planFor } from './engine';
import { DEMO_QUESTION_IDS, triggered, visibleQuestions } from './questions';
import { demoProfile, sampleProfile } from './sample';

// The demo selection in content/demo.json, with the demo founder the seed script creates.

const TODAY = '2026-12-10';
const founder = demoProfile(TODAY);

describe.skipIf(!DEMO_QUESTION_IDS.length)('demo', () => {
  it('asks only the selected questions', () => {
    expect(visibleQuestions({}).map((q) => q.id)).toEqual(DEMO_QUESTION_IDS);
    expect(visibleQuestions(founder.answers).map((q) => q.id)).toEqual(DEMO_QUESTION_IDS);
  });

  it('gives the demo founder todos and tasks for every expert field', () => {
    const { actions } = triggered(founder.answers, founder.answeredOn, founder.startedOn);
    expect(new Set(actions.map((a) => a.def.expert))).toEqual(new Set(['legal', 'investor', 'data', 'former_founder', 'tax']));
    expect(actions.map((a) => a.key)).toContain('CR3.investor.0');
    const plan = planFor({ profile: founder, progress: {} }, TODAY);
    expect(plan.items.map((i) => i.id)).toEqual(expect.arrayContaining(['T-HYPOTHESIS-SHEET', 'T-PITCH-OUTLINE', 'T-HARDWARE-ESTIMATE']));
  });

  it('lets the demo founder reach Validate by doing the gate todos', () => {
    const plan = planFor({ profile: founder, progress: {} }, TODAY);
    expect(plan.stage).toBe('idea');
    expect(plan.gate?.questions.every((q) => q.answered)).toBe(true);
    const done = Object.fromEntries(plan.gate!.todos.map((t) => [t.id, { doneOn: TODAY }]));
    expect(planFor({ profile: founder, progress: done }, TODAY).stage).toBe('validate');
  });

  it('ignores stored answers to questions the demo leaves out', () => {
    const full = sampleProfile(TODAY); // answers B7a, which makes cross rule CR1 fire in the full set
    const { actions } = triggered(full.answers, full.answeredOn, full.startedOn);
    expect(actions.map((a) => a.key)).not.toContain('CR1.data.0');
  });
});
