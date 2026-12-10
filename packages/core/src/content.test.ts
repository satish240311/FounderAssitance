import { describe, expect, it } from 'vitest';
import { condQuestions, DEMO_QUESTION_IDS, QUESTION_SET, type Cond, type TodoDef } from './questions';
import { EXPERT_DOMAINS } from './experts';
import { STAGES } from './profile';

// Checks content/questions.json and content/demo.json, which people edit by hand. Run with `npm test`.

const QUESTIONS = QUESTION_SET.questions;

const ids = QUESTIONS.map((q) => q.id);
const OPS = new Set(['question', 'equals', 'not_equals', 'in', 'includes_any', 'not_includes_any']);

function answerIdsIn(c: Cond): [string, string[]][] {
  if ('all' in c) return c.all.flatMap(answerIdsIn);
  if ('any' in c) return c.any.flatMap(answerIdsIn);
  for (const k of Object.keys(c)) expect(OPS, `unknown operator "${k}"`).toContain(k);
  const vals = [c.equals, c.not_equals, ...(c.in ?? []), ...(c.includes_any ?? []), ...(c.not_includes_any ?? [])];
  return [[c.question, vals.filter((v): v is string => v !== undefined)]];
}

function checkCond(c: Cond) {
  for (const [qid, answerIds] of answerIdsIn(c)) {
    const q = QUESTIONS.find((x) => x.id === qid);
    expect(q, `condition refers to unknown question ${qid}`).toBeDefined();
    for (const a of answerIds) expect(q!.answers.map((x) => x.id), `${qid} has no answer ${a}`).toContain(a);
  }
}

const allTodos: TodoDef[] = [
  ...QUESTIONS.flatMap((q) => [...(q.todos_always ?? []), ...q.answers.flatMap((a) => a.todos)]),
  ...QUESTION_SET.cross_rules.flatMap((r) => r.then.todos),
];
const allActions = [
  ...QUESTIONS.flatMap((q) => q.answers.flatMap((a) => a.expert_actions)),
  ...QUESTION_SET.cross_rules.flatMap((r) => r.then.expert_actions),
];

it('question ids are unique', () => {
  expect(new Set(ids).size).toBe(ids.length);
});

it('stages match the route the app draws', () => {
  expect(QUESTION_SET.config.stages).toEqual(STAGES.map((s) => s.id));
});

describe.each(QUESTIONS.map((q) => [q.id, q] as const))('question %s', (_, q) => {
  it('has text, a known type and stage, and unique answer ids', () => {
    expect(q.text.trim()).not.toBe('');
    expect(['single', 'multi', 'text']).toContain(q.type);
    expect(STAGES.map((s) => s.id)).toContain(q.stage);
    const answerIds = q.answers.map((a) => a.id);
    expect(new Set(answerIds).size).toBe(answerIds.length);
    if (q.type !== 'text') expect(answerIds.length).toBeGreaterThan(1);
  });

  it('refers only to questions and answers that exist', () => {
    if (q.parent) expect(ids).toContain(q.parent);
    if (q.show_if) checkCond(q.show_if);
    for (const a of q.answers) for (const r of a.show_questions ?? []) expect(ids).toContain(r);
  });

  it('comes after the questions it depends on', () => {
    const at = ids.indexOf(q.id);
    for (const dep of q.show_if ? condQuestions(q.show_if) : []) expect(ids.indexOf(dep)).toBeLessThan(at);
  });

  it('sets only known stages', () => {
    for (const a of q.answers) if (a.sets_stage) expect(STAGES.map((s) => s.id)).toContain(a.sets_stage);
  });
});

it('cross rules refer to questions and answers that exist', () => {
  for (const r of QUESTION_SET.cross_rules) checkCond(r.if);
});

it('every todo is complete and has a deadline', () => {
  for (const t of allTodos) {
    expect(t.id).toMatch(/^T-[A-Za-z0-9-]+$/);
    expect(t.title.trim()).not.toBe('');
    expect(['high', 'medium', 'low']).toContain(t.priority);
    expect(t.due_in_days).toBeGreaterThan(0);
  }
});

it('a todo id means the same todo wherever it appears', () => {
  const first = new Map<string, TodoDef>();
  for (const t of allTodos) {
    const seen = first.get(t.id);
    if (seen) expect({ id: t.id, title: t.title }).toEqual({ id: seen.id, title: seen.title });
    else first.set(t.id, t);
  }
});

it('expert actions go to known experts and say what to do', () => {
  for (const a of allActions) {
    expect(Object.keys(EXPERT_DOMAINS)).toContain(a.expert);
    expect(a.action.trim()).not.toBe('');
    expect(a.reason.trim()).not.toBe('');
  }
});

it('the stage gate names questions and todos that exist', () => {
  const g = QUESTION_SET.stage_gate;
  for (const id of g.required_questions) expect(ids).toContain(id);
  for (const id of g.required_todo_ids) expect(allTodos.map((t) => t.id)).toContain(id);
});

describe('the demo selection', () => {
  const demo = DEMO_QUESTION_IDS.map((id) => QUESTIONS.find((q) => q.id === id)!);

  it('names questions that exist, once each', () => {
    for (const id of DEMO_QUESTION_IDS) expect(ids).toContain(id);
    expect(new Set(DEMO_QUESTION_IDS).size).toBe(DEMO_QUESTION_IDS.length);
  });

  it('only has questions that show without questions left out', () => {
    for (const q of demo) for (const dep of q.show_if ? condQuestions(q.show_if) : []) expect(DEMO_QUESTION_IDS).toContain(dep);
  });

  it('only has questions that give the founder todos', () => {
    for (const q of demo) expect(q.answers.some((a) => a.todos.length) || !!q.todos_always?.length, q.id).toBe(true);
  });
});
