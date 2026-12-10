import { addDays, daysBetween, relativeLabel } from './dates';
import {
  STAGES,
  TRACKS,
  type Condition,
  type DueSpec,
  type Facts,
  type IsoDay,
  MODULE_FACT_NAMES,
  type ModuleFacts,
  type NameCheck,
  type Profile,
  type Progress,
  type PublishedRule,
  type Review,
  type StageId,
  type Track,
} from './types';

// The rules engine: profile + published rules + progress -> the founder's plan.
// Pure and synchronous, so the founder app, the reminder job and tests all compute the same plan.

export const PROGRAMME_DAYS = 90;

/** Facts the rule conditions can refer to. Editors pick from these names in the review section. */
export function buildFacts(profile: Profile, nameCheck: NameCheck | null, moduleFacts: ModuleFacts = {}): Facts {
  const marks = nameCheck?.results.filter((r) => r.id === 'dpma' || r.id === 'euipo') ?? [];
  const fromModules = Object.entries(moduleFacts).flatMap(([module, facts]) =>
    Object.entries(facts).map(([name, value]) => [`${module}.${name}`, value] as const),
  );
  return {
    ...Object.fromEntries(fromModules),
    role: profile.role,
    solo: profile.cofounders === 0,
    cofounders: profile.cofounders,
    company: profile.company,
    founded: profile.company !== 'none',
    funding: profile.funding,
    commitment: profile.commitment,
    city: profile.city,
    state: profile.state,
    projectName: profile.projectName,
    storesPersonalData: profile.storesPersonalData,
    trademarkConflict: marks.some((r) => r.status === 'warn' || r.status === 'conflict'),
    // Second onboarding round: missing (not asked yet) and "Not sure" are both null.
    situation: profile.situation ?? null,
    employerInformed: profile.employerInformed ?? null,
    university: profile.university ?? null,
    universityName: profile.universityName ?? null,
    euCitizen: profile.euCitizen ?? null,
    activity: profile.activity ?? null,
    customers: profile.customers ?? null,
  };
}

/** The fact names, for the condition editor. */
export const PROFILE_FACT_NAMES = [
  'role',
  'solo',
  'cofounders',
  'company',
  'founded',
  'funding',
  'commitment',
  'city',
  'state',
  'projectName',
  'storesPersonalData',
  'trademarkConflict',
  'situation',
  'employerInformed',
  'university',
  'universityName',
  'euCitizen',
  'activity',
  'customers',
];
export const FACT_NAMES: string[] = [...PROFILE_FACT_NAMES, ...MODULE_FACT_NAMES];

export function matches(c: Condition, facts: Facts): boolean {
  const v = facts[c.fact] ?? null;
  switch (c.op) {
    case 'eq':
      return v === c.value;
    case 'neq':
      return v !== c.value;
    case 'in':
      return Array.isArray(c.value) && c.value.includes(v);
    case 'gte':
      return typeof v === 'number' && typeof c.value === 'number' && v >= c.value;
    case 'lte':
      return typeof v === 'number' && typeof c.value === 'number' && v <= c.value;
  }
}

export function applies(rule: { when: Condition[] }, facts: Facts): boolean {
  return rule.when.every((c) => matches(c, facts));
}

/** Replaces {fact} placeholders, leaving unknown ones as they are. */
export function fillTemplate(text: string, facts: Facts): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (facts[k] == null ? m : String(facts[k])));
}

/** null: the date depends on an event that hasn't happened yet. */
export function dueDate(due: DueSpec, profile: Profile): IsoDay | null {
  switch (due.kind) {
    case 'date':
      return due.date;
    case 'sinceStart':
      return addDays(profile.startedOn, due.days);
    case 'sinceFounded':
      if (profile.company === 'none') return null;
      return addDays(profile.foundedOn ?? profile.startedOn, due.days);
  }
}

export type Urgency = 'overdue' | 'urgent' | 'soon' | 'ok' | 'done';

export function urgency(dueOn: IsoDay, today: IsoDay): Exclude<Urgency, 'done'> {
  const d = daysBetween(today, dueOn);
  if (d < 0) return 'overdue';
  if (d <= 3) return 'urgent';
  if (d <= 21) return 'soon';
  return 'ok';
}

export interface PlanItem {
  id: string;
  title: string;
  track: Track;
  stage: StageId;
  why: string;
  source: string;
  review: Review;
  dueOn: IsoDay;
  urgency: Urgency;
  doneOn: IsoDay | null;
}

export interface LaterItem {
  id: string;
  title: string;
  track: Track;
  stage: StageId;
  why: string;
  /** "Week 1", "Month 2" after founding. */
  label: string;
  days: number;
}

export interface StageProgress {
  id: StageId;
  label: string;
  hint: string;
  state: 'done' | 'on' | 'next';
  done: number;
  total: number;
  lastDoneOn: IsoDay | null;
}

export interface TrackProgress {
  track: Track;
  done: number;
  total: number;
  next: PlanItem | null;
}

export interface Plan {
  /** Unlocked items: open ones by due date, then done ones, most recent first. */
  items: PlanItem[];
  /** Items waiting for the company to be founded. */
  later: LaterItem[];
  stages: StageProgress[];
  /** 0..1 along the route line, for drawing it. */
  routeProgress: number;
  tracks: TrackProgress[];
  openCount: number;
  dueThisWeek: number;
  /** Day N of the programme, starting at 1. */
  day: number;
  /** Share of the rules behind this plan whose expert review is not overdue. */
  reviewedShare: number;
  /** Everyone who reviewed a rule in this plan. */
  reviewers: Review[];
}

/** Everything the plan depends on. Add new inputs here as optional fields. */
export interface PlanInput {
  profile: Profile;
  rules: PublishedRule[];
  progress: Record<string, Progress>;
  nameCheck?: NameCheck | null;
  moduleFacts?: ModuleFacts;
}

export function planFor({ profile, rules, progress, nameCheck = null, moduleFacts = {} }: PlanInput, today: IsoDay): Plan {
  const facts = buildFacts(profile, nameCheck, moduleFacts);
  const relevant = rules.filter((r) => applies(r, facts));
  const isDone = (id: string) => id in progress;

  const items: PlanItem[] = [];
  const later: LaterItem[] = [];
  for (const r of relevant) {
    const doneOn = progress[r.id]?.doneOn ?? null;
    const dueOn = dueDate(r.due, profile);
    const title = fillTemplate(r.title, facts);
    const why = fillTemplate(r.why, facts);
    if (dueOn === null) {
      const days = r.due.kind === 'sinceFounded' ? r.due.days : 0;
      later.push({ id: r.id, title, track: r.track, stage: r.stage, why, label: relativeLabel(days), days });
      continue;
    }
    const unlocked = r.after.every(isDone);
    if (!unlocked && !doneOn) continue;
    items.push({
      id: r.id,
      title,
      track: r.track,
      stage: r.stage,
      why,
      source: r.source,
      review: r.review,
      dueOn,
      urgency: doneOn ? 'done' : urgency(dueOn, today),
      doneOn,
    });
  }
  items.sort((a, b) => {
    if (!!a.doneOn !== !!b.doneOn) return a.doneOn ? 1 : -1;
    if (a.doneOn && b.doneOn) return b.doneOn.localeCompare(a.doneOn);
    return a.dueOn.localeCompare(b.dueOn);
  });
  later.sort((a, b) => a.days - b.days);

  // Route: every relevant rule counts toward its stage, also locked and later ones.
  const counts = STAGES.map((s) => {
    const inStage = relevant.filter((r) => r.stage === s.id);
    const doneDates = inStage.map((r) => progress[r.id]?.doneOn).filter((d): d is IsoDay => !!d);
    return { total: inStage.length, done: doneDates.length, lastDoneOn: doneDates.sort().at(-1) ?? null };
  });
  let current = counts.findIndex((c) => c.done < c.total);
  if (current === -1) current = STAGES.length;
  const stages: StageProgress[] = STAGES.map((s, i) => ({
    id: s.id,
    label: s.label,
    hint: s.hint,
    state: i < current ? 'done' : i === current ? 'on' : 'next',
    ...counts[i]!,
  }));
  const cur = counts[current];
  const partial = cur && cur.total ? cur.done / cur.total : 0;
  const routeProgress = Math.min(1, (current + partial) / (STAGES.length - 1));

  const tracks: TrackProgress[] = TRACKS.map((track) => {
    const inTrack = relevant.filter((r) => r.track === track);
    return {
      track,
      total: inTrack.length,
      done: inTrack.filter((r) => isDone(r.id)).length,
      next: items.find((i) => i.track === track && !i.doneOn) ?? null,
    };
  });

  const open = items.filter((i) => !i.doneOn);
  const reviewers = [...new Map(relevant.map((r) => [r.review.reviewerUid, r.review])).values()];

  return {
    items,
    later,
    stages,
    routeProgress,
    tracks,
    openCount: open.length,
    dueThisWeek: open.filter((i) => daysBetween(today, i.dueOn) <= 7).length,
    day: daysBetween(profile.startedOn, today) + 1,
    reviewedShare: relevant.length
      ? relevant.filter((r) => r.review.nextReviewOn >= today).length / relevant.length
      : 1,
    reviewers,
  };
}

/** The review stamp an expert's approval puts on a rule. */
export function makeReview(
  reviewer: { uid: string; name: string; initials: string },
  domain: Review['domain'],
  reviewEveryDays: number,
  reviewedOn: IsoDay,
): Review {
  return {
    reviewerUid: reviewer.uid,
    reviewerName: reviewer.name,
    reviewerInitials: reviewer.initials,
    domain,
    reviewedOn,
    nextReviewOn: addDays(reviewedOn, reviewEveryDays),
  };
}
