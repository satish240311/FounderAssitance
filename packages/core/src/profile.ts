// Area A (founder journey): the founder, their route and progress.
// Dates are ISO calendar days ("2026-12-10") unless a field says otherwise.

export type IsoDay = string;

export const TRACKS = ['Idea', 'Company', 'Funding'] as const;
export type Track = (typeof TRACKS)[number];

/** The stations of the founder's route, in order. */
export const STAGES = [
  { id: 'idea', label: 'Idea', hint: 'problem and solution' },
  { id: 'validate', label: 'Validate', hint: 'interviews, first users' },
  { id: 'found', label: 'Found company', hint: 'legal form, notary' },
  { id: 'fund', label: 'Fund', hint: 'angels, grants' },
  { id: 'run', label: 'Run', hint: 'tax, legal, hires' },
] as const;
export type StageId = (typeof STAGES)[number]['id'];

/** Onboarding answers. Stored once at users/{uid}.profile; everything else is derived from it. */
export interface Profile {
  name: string;
  role: 'technical' | 'business' | 'both';
  cofounders: number;
  advisors: number;
  company: 'none' | 'ug' | 'gmbh';
  foundedOn: IsoDay | null;
  funding: 'none' | 'savings' | 'angels' | 'grant' | 'vc';
  commitment: 'side' | 'fulltime';
  fulltimeFrom: IsoDay | null;
  city: string;
  state: string;
  projectName: string;
  storesPersonalData: boolean;
  /** Day 1 of the founder's 90-day programme. */
  startedOn: IsoDay;
}

/** users/{uid}/progress/{ruleId}: the founder marked this rule's item done. */
export interface Progress {
  doneOn: IsoDay;
}
