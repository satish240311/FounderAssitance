// Area B (trust and content): rules, expert reviews and the review team.
import type { IsoDay, StageId, Track } from './profile';

/** Fields of expertise. Every rule names the one that must review it. */
export const EXPERT_DOMAINS = {
  lawyer: 'Lawyer',
  tax_advisor: 'Tax advisor',
  angel_investor: 'Angel investor',
  data_privacy: 'Data privacy expert',
  tech_lead: 'Tech lead',
} as const;
export type ExpertDomain = keyof typeof EXPERT_DOMAINS;

/** Label for a field of expertise. Stored data can name a field that was since removed: show it rather than crash. */
export function expertLabel(domain: string): string {
  const known = (EXPERT_DOMAINS as Record<string, string>)[domain];
  if (known) return known;
  const words = domain.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export type FactValue = string | number | boolean | null;
export type Facts = Record<string, FactValue>;

export interface Condition {
  fact: string;
  /** gte / lte compare numbers, e.g. idea.interviewsLogged gte 10. */
  op: 'eq' | 'neq' | 'in' | 'gte' | 'lte';
  value: FactValue | FactValue[];
}

export type DueSpec =
  /** A fixed calendar deadline, e.g. a programme that ends. */
  | { kind: 'date'; date: IsoDay }
  /** N days after the founder started the programme. */
  | { kind: 'sinceStart'; days: number }
  /** N days after the company was founded. Until then the item shows under "Coming up". */
  | { kind: 'sinceFounded'; days: number };

/** What an expert writes and another expert in the rule's field reviews. */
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

/** Experts write rules and approve them in their field (never their own change). Admins manage the team. */
export type StaffRole = 'expert' | 'admin';

/** staff/{uid}: who may use the review section (/review). Managed by admins, read by security rules. */
export interface StaffMember {
  name: string;
  initials: string;
  roles: StaffRole[];
  expertise: ExpertDomain[];
}
