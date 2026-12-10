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

  // Added in the second onboarding round. Profiles saved before it don't have these fields:
  // undefined means "not asked yet", null means the founder answered "Not sure" or "Prefer not to say".
  // Rules see both as null (see buildFacts), so a rule never applies on a guess.

  /** What else takes the founder's time besides the startup. */
  situation?: Situation | null;
  /** Only asked when situation is 'employed'. A side business may need the employer's consent. */
  employerInformed?: boolean | null;
  university?: UniversityLink | null;
  /** Only asked when university is not 'none'. */
  universityName?: UniversityName | null;
  /** EU, EEA or Swiss citizen. Others need a residence permit that allows self-employment. */
  euCitizen?: boolean | null;
  /** Trade, liberal profession or craft: decides trade registration and which chamber. */
  activity?: Activity | null;
  customers?: Customers | null;
}

export const SITUATIONS = ['employed', 'studying', 'unemployed', 'self_employed', 'none'] as const;
export type Situation = (typeof SITUATIONS)[number];

export const UNIVERSITY_LINKS = ['none', 'student', 'graduate', 'staff'] as const;
export type UniversityLink = (typeof UNIVERSITY_LINKS)[number];

export const UNIVERSITY_NAMES = ['tum', 'lmu', 'hm', 'other_bavaria', 'other'] as const;
export type UniversityName = (typeof UNIVERSITY_NAMES)[number];

export const ACTIVITIES = ['trade', 'freelance', 'craft'] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const CUSTOMERS = ['businesses', 'consumers', 'both'] as const;
export type Customers = (typeof CUSTOMERS)[number];

/** users/{uid}/progress/{ruleId}: the founder marked this rule's item done. */
export interface Progress {
  doneOn: IsoDay;
}
