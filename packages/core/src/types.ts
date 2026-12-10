// Domain model shared by the founder app, the review app, Cloud Functions and the seed script.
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

/** Fields of expertise. Every rule names the one that must review it. */
export const EXPERT_DOMAINS = {
  lawyer: 'Lawyer',
  tax_advisor: 'Tax advisor',
  former_founder: 'Former founder',
  angel_investor: 'Angel investor',
  data_privacy: 'Data privacy expert',
  tech_lead: 'Tech lead',
} as const;
export type ExpertDomain = keyof typeof EXPERT_DOMAINS;

// ---------- Founder ----------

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

export type CheckStatus = 'clear' | 'warn' | 'conflict' | 'unknown';
export interface CheckResult {
  id: 'dpma' | 'euipo' | 'register' | 'domains';
  label: string;
  status: CheckStatus;
  detail: string;
}
/** users/{uid}/nameChecks/latest, written only by the checkName function. */
export interface NameCheck {
  name: string;
  checkedAt: string; // ISO timestamp
  results: CheckResult[];
}

// ---------- Rules ----------

export type FactValue = string | number | boolean | null;
export type Facts = Record<string, FactValue>;

export interface Condition {
  fact: string;
  op: 'eq' | 'neq' | 'in';
  value: FactValue | FactValue[];
}

export type DueSpec =
  /** A fixed calendar deadline, e.g. a programme that ends. */
  | { kind: 'date'; date: IsoDay }
  /** N days after the founder started the programme. */
  | { kind: 'sinceStart'; days: number }
  /** N days after the company was founded. Until then the item shows under "Coming up". */
  | { kind: 'sinceFounded'; days: number };

/** What an editor writes and an expert reviews. */
export interface RuleContent {
  /** May contain {projectName} or {city}. */
  title: string;
  track: Track;
  stage: StageId;
  /** "Why this is due", shown to the founder. */
  why: string;
  /** One line on where the rule comes from. */
  source: string;
  /** All must hold for the rule to apply. Empty: applies to everyone. */
  when: Condition[];
  /** Rule ids that must be done before this one shows up. */
  after: string[];
  due: DueSpec;
  /** Which expertise must review it. */
  domain: ExpertDomain;
  /** Re-review interval. */
  reviewEveryDays: number;
}

export interface Review {
  reviewerUid: string;
  reviewerName: string;
  reviewerInitials: string;
  domain: ExpertDomain;
  reviewedOn: IsoDay;
  nextReviewOn: IsoDay;
}

/** publishedRules/{id}: an approved, immutable snapshot. The only rules founders ever see. */
export interface PublishedRule extends RuleContent {
  id: string;
  version: number;
  review: Review;
}

export type RuleStatus = 'draft' | 'in_review' | 'changes_requested' | 'published';

/** rules/{id}: the working copy in the review app. */
export interface RuleDraft {
  content: RuleContent;
  status: RuleStatus;
  /** Last person who changed the content. Must not be the one who approves it. */
  authorUid: string;
  authorName: string;
  /** Increases with every edit, so an approval always refers to the exact text the expert saw. */
  revision: number;
  publishedVersion: number | null;
  updatedAt: string; // ISO timestamp
}

/** reviews/{auto}: append-only log, written only by Cloud Functions. */
export interface ReviewLogEntry {
  ruleId: string;
  revision: number;
  version: number | null;
  action: 'approved' | 'changes_requested';
  reviewerUid: string;
  reviewerName: string;
  domain: ExpertDomain;
  comment: string;
  at: string; // ISO timestamp
  /** The exact text that was approved or sent back. */
  content: RuleContent;
}

export type StaffRole = 'editor' | 'expert' | 'admin';

/** staff/{uid}: who may use the review section (/review). Managed by admins, read by security rules. */
export interface StaffMember {
  name: string;
  initials: string;
  roles: StaffRole[];
  expertise: ExpertDomain[];
}
