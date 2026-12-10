// Area A (founder journey): the founder, their route and progress.
// Dates are ISO calendar days ("2026-12-10") unless a field says otherwise.

export type IsoDay = string;

/** The stations of the founder's route, in order. The ids match config.stages in content/questions.json. */
export const STAGES = [
  { id: 'idea', label: 'Idea', hint: 'problem and customer' },
  { id: 'validate', label: 'Validate', hint: 'interviews, first users' },
  { id: 'found_company', label: 'Found company', hint: 'legal form, registrations' },
  { id: 'claim_grants_or_seeding', label: 'Grants or seed', hint: 'grants, angels' },
  { id: 'go_live', label: 'Go live', hint: 'customers, tax, hires' },
] as const;
export type StageId = (typeof STAGES)[number]['id'];

/** Onboarding answers by question id: an answer id (single), answer ids (multi) or free text. */
export type Answers = Record<string, string | string[]>;

/** users/{uid}.profile: the founder's answers. Everything else is derived from them. */
export interface Profile {
  answers: Answers;
  /** When each answer was last changed. Deadlines of the todos it triggers count from this day. */
  answeredOn: Record<string, IsoDay>;
  /** Day 1 of the founder's 90-day programme. */
  startedOn: IsoDay;
}

/** users/{uid}/progress/{todoId}: the founder marked this todo done. */
export interface Progress {
  doneOn: IsoDay;
}
