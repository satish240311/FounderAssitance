// Area B (trust and content): the onboarding questions and what each answer triggers.
// Everything comes from content/questions.json. This file only reads it; it holds no content.
import raw from '../../../content/questions.json';
import demo from '../../../content/demo.json';
import type { Answers, IsoDay, StageId } from './profile';
import { addDays } from './dates';

export type ExpertKey = 'legal' | 'former_founder' | 'data' | 'tax' | 'investor';
export type Priority = 'high' | 'medium' | 'low';

export interface TodoDef {
  id: string;
  title: string;
  description: string;
  owner: 'founder';
  blocking: boolean;
  priority: Priority;
  due_in_days: number;
}

export interface ExpertActionDef {
  expert: ExpertKey;
  trigger_mode: 'soft' | 'hard';
  points?: number;
  min_level?: number;
  /** When the action is only needed under a further condition the founder hasn't told us yet. */
  condition?: string;
  action: string;
  reason: string;
}

export interface AnswerDef {
  id: string;
  label: string;
  /** In a multi question: selecting it clears the others. */
  exclusive?: boolean;
  todos: TodoDef[];
  expert_actions: ExpertActionDef[];
  show_questions?: string[];
  sets_stage?: StageId;
  stage_adjustment?: number;
  path?: string;
}

/** Leaf: one question compared with one operator. Or a group with all/any. */
export type Cond =
  | { all: Cond[] }
  | { any: Cond[] }
  | {
      question: string;
      equals?: string;
      not_equals?: string;
      in?: string[];
      includes_any?: string[];
      not_includes_any?: string[];
    };

export interface QuestionDef {
  id: string;
  stage: StageId;
  text: string;
  type: 'single' | 'multi' | 'text';
  block: string;
  help?: string;
  free_text_hint?: string;
  parent?: string;
  required?: boolean;
  show_if?: Cond;
  todos_always?: TodoDef[];
  answers: AnswerDef[];
}

export interface CrossRule {
  id: string;
  description: string;
  if: Cond;
  then: { todos: TodoDef[]; expert_actions: ExpertActionDef[] };
}

export interface StageGate {
  id: string;
  from_stage: StageId;
  to_stage: StageId;
  required_questions: string[];
  required_todo_ids: string[];
}

export interface QuestionSet {
  meta: { name: string; version: string; date: string; status: string; notes: string[] };
  config: { expert_roles: Record<ExpertKey, string>; stages: StageId[]; escalation_levels: Record<string, string> };
  stage_gate: StageGate;
  questions: QuestionDef[];
  cross_rules: CrossRule[];
}

export const QUESTION_SET = raw as unknown as QuestionSet;

/** The questions the demo asks (content/demo.json). Empty: all of them. */
export const DEMO_QUESTION_IDS: string[] = demo.questions;
const active = DEMO_QUESTION_IDS.length ? new Set(DEMO_QUESTION_IDS) : null;

/** The questions this app asks: the demo selection, or all. Other questions never show and trigger nothing. */
export const QUESTIONS = QUESTION_SET.questions.filter((q) => !active || active.has(q.id));
const BY_ID = new Map(QUESTION_SET.questions.map((q) => [q.id, q]));

export function question(id: string): QuestionDef | undefined {
  return BY_ID.get(id);
}

/** The answer ids chosen for a question ([] if unanswered or free text). */
export function chosenIds(q: QuestionDef, answers: Answers): string[] {
  const v = answers[q.id];
  if (q.type === 'text' || v == null) return [];
  return Array.isArray(v) ? v : [v];
}

export function chosen(q: QuestionDef, answers: Answers): AnswerDef[] {
  const ids = chosenIds(q, answers);
  return q.answers.filter((a) => ids.includes(a.id));
}

export function isAnswered(q: QuestionDef, answers: Answers): boolean {
  const v = answers[q.id];
  if (q.type === 'text') return typeof v === 'string' && v.trim() !== '';
  return chosenIds(q, answers).length > 0;
}

/** Unanswered questions never match, so a follow-up only appears once its trigger is answered. */
export function test(c: Cond, answers: Answers): boolean {
  if ('all' in c) return c.all.every((x) => test(x, answers));
  if ('any' in c) return c.any.some((x) => test(x, answers));
  const q = question(c.question);
  if (!q || !isAnswered(q, answers)) return false;
  const ids = chosenIds(q, answers);
  if (c.equals !== undefined) return ids.length === 1 && ids[0] === c.equals;
  if (c.not_equals !== undefined) return !ids.includes(c.not_equals);
  if (c.in) return ids.some((id) => c.in!.includes(id));
  if (c.includes_any) return ids.some((id) => c.includes_any!.includes(id));
  if (c.not_includes_any) return !ids.some((id) => c.not_includes_any!.includes(id));
  return false;
}

/** Question ids a condition looks at. */
export function condQuestions(c: Cond): string[] {
  if ('all' in c) return c.all.flatMap(condQuestions);
  if ('any' in c) return c.any.flatMap(condQuestions);
  return [c.question];
}

/** A question with show_if appears when the condition holds, or when a chosen answer reveals it. */
export function isVisible(q: QuestionDef, answers: Answers): boolean {
  if (active && !active.has(q.id)) return false;
  if (!q.show_if) return true;
  if (test(q.show_if, answers)) return true;
  return QUESTIONS.some((other) => chosen(other, answers).some((a) => a.show_questions?.includes(q.id)));
}

/** The questions to ask, in order, given the answers so far. */
export function visibleQuestions(answers: Answers): QuestionDef[] {
  return QUESTIONS.filter((q) => isVisible(q, answers));
}

/** Only the answers to questions that are still shown. Hidden ones would trigger nothing and aren't stored. */
export function relevantAnswers(answers: Answers): Answers {
  const visible = new Set(visibleQuestions(answers).map((q) => q.id));
  return Object.fromEntries(Object.entries(answers).filter(([id]) => visible.has(id)));
}

/** Human-readable answer: the labels of the chosen answers, or the free text. */
export function answerText(q: QuestionDef, answers: Answers): string {
  if (q.type === 'text') return String(answers[q.id] ?? '').trim();
  return chosen(q, answers).map((a) => a.label).join('; ');
}

/** Where a todo or an expert action comes from. */
export interface Source {
  /** Question id, or the cross rule id. */
  id: string;
  questionId: string | null;
  answerId: string | null;
  /** The question text, or the cross rule's description. */
  question: string;
  /** What the founder answered ("" for todos every founder gets on that question). */
  answer: string;
}

export interface Triggered<T> {
  def: T;
  source: Source;
  /** The day the answers behind it were given. Deadlines count from here. */
  since: IsoDay;
  /** Stage of the question behind it (for a cross rule: of the first question it looks at). */
  stage: StageId;
}

/**
 * Everything the founder's answers trigger: founder todos (with duplicates, one per source) and
 * expert actions. Only answers to visible questions count.
 */
export function triggered(
  answers: Answers,
  answeredOn: Record<string, IsoDay>,
  startedOn: IsoDay,
): { todos: Triggered<TodoDef>[]; actions: (Triggered<ExpertActionDef> & { key: string })[] } {
  // Stored answers to questions that aren't shown (any more) count for nothing, cross rules included.
  answers = relevantAnswers(answers);
  const todos: Triggered<TodoDef>[] = [];
  const actions: (Triggered<ExpertActionDef> & { key: string })[] = [];
  const on = (qid: string) => answeredOn[qid] ?? startedOn;

  for (const q of visibleQuestions(answers)) {
    for (const def of q.todos_always ?? []) {
      todos.push({ def, since: on(q.id), stage: q.stage, source: { id: q.id, questionId: q.id, answerId: null, question: q.text, answer: '' } });
    }
    for (const a of chosen(q, answers)) {
      const source: Source = { id: q.id, questionId: q.id, answerId: a.id, question: q.text, answer: a.label };
      for (const def of a.todos) todos.push({ def, source, since: on(q.id), stage: q.stage });
      a.expert_actions.forEach((def, i) =>
        actions.push({ def, source, since: on(q.id), stage: q.stage, key: `${q.id}.${a.id}.${def.expert}.${i}` }),
      );
    }
  }

  for (const r of QUESTION_SET.cross_rules) {
    if (!test(r.if, answers)) continue;
    const looksAt = condQuestions(r.if);
    const since = looksAt.map(on).sort().at(-1) ?? startedOn;
    const stage = question(looksAt[0]!)?.stage ?? 'idea';
    const source: Source = { id: r.id, questionId: null, answerId: null, question: r.description, answer: '' };
    for (const def of r.then.todos) todos.push({ def, source, since, stage });
    r.then.expert_actions.forEach((def, i) => actions.push({ def, source, since, stage, key: `${r.id}.${def.expert}.${i}` }));
  }
  return { todos, actions };
}

/** Deadline of a triggered todo. */
export function dueOf(t: Triggered<TodoDef>): IsoDay {
  return addDays(t.since, t.def.due_in_days);
}
