// Area B (trust and content): the review team and the tasks founders' answers create for them.
import type { IsoDay } from './profile';
import { QUESTION_SET, type ExpertKey } from './questions';

/** Fields of expertise, as named in content/questions.json (config.expert_roles). */
export const EXPERT_DOMAINS: Record<ExpertKey, string> = QUESTION_SET.config.expert_roles;
export type ExpertDomain = ExpertKey;

/** Label for a field of expertise. Stored data can name a field that was since removed: show it rather than crash. */
export function expertLabel(domain: string): string {
  const known = (EXPERT_DOMAINS as Record<string, string>)[domain];
  if (known) return known;
  const words = domain.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Experts work on the tasks in their fields. Admins manage the team. */
export type StaffRole = 'expert' | 'admin';

/** staff/{uid}: who may use the review section (/review). Managed by admins, read by security rules. */
export interface StaffMember {
  name: string;
  initials: string;
  roles: StaffRole[];
  expertise: ExpertDomain[];
}

export type TaskStatus = 'open' | 'done' | 'withdrawn';

/**
 * expertTasks/{founderUid}_{key}: one expert action a founder's answer triggered.
 * Written by the syncExpertTasks function whenever the founder's answers change; experts set status.
 */
export interface ExpertTask {
  founderUid: string;
  founderName: string;
  founderEmail: string | null;
  /** Stable within a founder: question.answer.expert.index, or crossRule.expert.index. */
  key: string;
  expert: ExpertDomain;
  action: string;
  reason: string;
  /** Extra condition from the question set, e.g. "Contract contains a non-compete clause". */
  condition: string | null;
  triggerMode: 'soft' | 'hard';
  /** Hard triggers: the minimum escalation level (2: call, 3: support). */
  minLevel: number | null;
  /** The question and answer (or cross rule) behind it. */
  question: string;
  answer: string;
  createdOn: IsoDay;
  /** The expert in that field who takes it, shown to the founder. null: nobody on the team has that field yet. */
  assigneeUid: string | null;
  assigneeName: string | null;
  assigneeInitials: string | null;
  /** open: to do. withdrawn: the founder changed the answer before an expert got to it. */
  status: TaskStatus;
  doneOn: IsoDay | null;
  doneBy: string | null;
  doneByName: string | null;
}
