import { addDays, daysBetween } from './dates';
import {
  chosen,
  isAnswered,
  question,
  QUESTION_SET,
  triggered,
  visibleQuestions,
  STAGES,
  type ExpertKey,
  type IsoDay,
  type Priority,
  type Profile,
  type Progress,
  type Source,
  type StageId,
} from './types';

// The plan: the founder's answers + content/questions.json + progress -> what to do, by when.
// Pure and synchronous, so the founder app, the reminder job and tests all compute the same plan.

export const PROGRAMME_DAYS = 90;

export type Urgency = 'overdue' | 'urgent' | 'soon' | 'ok' | 'done';

export function urgency(dueOn: IsoDay, today: IsoDay): Exclude<Urgency, 'done'> {
  const d = daysBetween(today, dueOn);
  if (d < 0) return 'overdue';
  if (d <= 3) return 'urgent';
  if (d <= 21) return 'soon';
  return 'ok';
}

/** One founder todo. Several answers can ask for the same todo: it appears once, with all its sources. */
export interface PlanItem {
  id: string;
  title: string;
  description: string;
  blocking: boolean;
  priority: Priority;
  stage: StageId;
  /** The earliest deadline any of its sources sets. */
  dueOn: IsoDay;
  urgency: Urgency;
  doneOn: IsoDay | null;
  sources: Source[];
  /** Needed to pass the current stage gate. */
  gate: boolean;
}

export interface StageProgress {
  id: StageId;
  label: string;
  hint: string;
  state: 'done' | 'on' | 'next';
  /** For the current stage: gate requirements met, of total. */
  done: number;
  total: number;
}

export interface Gate {
  to: StageId;
  questions: { id: string; text: string; answered: boolean }[];
  todos: { id: string; title: string; done: boolean }[];
  done: number;
  total: number;
}

export interface Plan {
  /** Open items by due date (blocking first on the same day), then done ones, most recent first. */
  items: PlanItem[];
  stage: StageId;
  stages: StageProgress[];
  /** 0..1 along the route line, for drawing it. */
  routeProgress: number;
  /** What it takes to reach the next stage, when the questions define a gate for the current one. */
  gate: Gate | null;
  openCount: number;
  dueThisWeek: number;
  /** Day N of the programme, starting at 1. */
  day: number;
  /** Fields of the experts the founder's answers involve. */
  experts: ExpertKey[];
}

export interface PlanInput {
  profile: Profile;
  progress: Record<string, Progress>;
}

const PRIORITY: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Stage from the answers: what the founder says (B3), corrected by their evidence (B3a). */
export function answeredStage(profile: Profile): number {
  let i = 0;
  for (const q of visibleQuestions(profile.answers)) {
    for (const a of chosen(q, profile.answers)) {
      if (a.sets_stage) i = STAGES.findIndex((s) => s.id === a.sets_stage);
      if (a.stage_adjustment) i += a.stage_adjustment;
    }
  }
  return Math.max(0, Math.min(STAGES.length - 1, i));
}

export function planFor({ profile, progress }: PlanInput, today: IsoDay): Plan {
  const { todos, actions } = triggered(profile.answers, profile.answeredOn, profile.startedOn);

  const byId = new Map<string, PlanItem>();
  for (const t of todos) {
    const dueOn = addDays(t.since, t.def.due_in_days);
    const seen = byId.get(t.def.id);
    if (seen) {
      if (!seen.sources.some((s) => s.id === t.source.id && s.answerId === t.source.answerId)) seen.sources.push(t.source);
      if (dueOn < seen.dueOn) seen.dueOn = dueOn;
      seen.blocking ||= t.def.blocking;
      if (PRIORITY[t.def.priority] < PRIORITY[seen.priority]) seen.priority = t.def.priority;
      continue;
    }
    byId.set(t.def.id, {
      id: t.def.id,
      title: t.def.title,
      description: t.def.description,
      blocking: t.def.blocking,
      priority: t.def.priority,
      stage: t.stage,
      dueOn,
      urgency: 'ok',
      doneOn: progress[t.def.id]?.doneOn ?? null,
      sources: [t.source],
      gate: false,
    });
  }
  const all = [...byId.values()];
  for (const i of all) i.urgency = i.doneOn ? 'done' : urgency(i.dueOn, today);

  // Stage and gate. The gate opens when its questions are answered and its todos (and every
  // blocking todo of this stage) are done.
  let stageIndex = answeredStage(profile);
  const g = QUESTION_SET.stage_gate;
  let gate: Gate | null = null;
  if (STAGES[stageIndex]!.id === g.from_stage) {
    const visible = new Set(visibleQuestions(profile.answers).map((q) => q.id));
    const qs = g.required_questions
      .filter((id) => visible.has(id))
      .map((id) => {
        const q = question(id)!;
        return { id, text: q.text, answered: isAnswered(q, profile.answers) };
      });
    const needed = all.filter((i) => g.required_todo_ids.includes(i.id) || (i.blocking && i.stage === g.from_stage));
    for (const i of needed) i.gate = true;
    const ts = needed.map((i) => ({ id: i.id, title: i.title, done: !!i.doneOn }));
    const done = qs.filter((q) => q.answered).length + ts.filter((t) => t.done).length;
    const total = qs.length + ts.length;
    if (done === total) stageIndex += 1;
    else gate = { to: g.to_stage, questions: qs, todos: ts, done, total };
  }

  const stages: StageProgress[] = STAGES.map((s, i) => ({
    id: s.id,
    label: s.label,
    hint: s.hint,
    state: i < stageIndex ? 'done' : i === stageIndex ? 'on' : 'next',
    done: i === stageIndex && gate ? gate.done : 0,
    total: i === stageIndex && gate ? gate.total : 0,
  }));
  const partial = gate && gate.total ? gate.done / gate.total : 0;

  const items = all.sort((a, b) => {
    if (!!a.doneOn !== !!b.doneOn) return a.doneOn ? 1 : -1;
    if (a.doneOn && b.doneOn) return b.doneOn.localeCompare(a.doneOn);
    return a.dueOn.localeCompare(b.dueOn) || Number(b.blocking) - Number(a.blocking) || PRIORITY[a.priority] - PRIORITY[b.priority];
  });
  const open = items.filter((i) => !i.doneOn);

  return {
    items,
    stage: STAGES[stageIndex]!.id,
    stages,
    routeProgress: Math.min(1, (stageIndex + partial) / (STAGES.length - 1)),
    gate,
    openCount: open.length,
    dueThisWeek: open.filter((i) => daysBetween(today, i.dueOn) <= 7).length,
    day: daysBetween(profile.startedOn, today) + 1,
    experts: [...new Set(actions.map((a) => a.def.expert))],
  };
}
