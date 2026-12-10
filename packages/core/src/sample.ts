import { addDays } from './dates';
import type { Profile, StaffMember } from './types';

// Sample data for the emulators and tests. The questions and what they trigger come from
// content/questions.json; this is only who is on the demo team and how the demo founder answered.

export const SAMPLE_STAFF: Record<string, StaffMember & { email: string }> = {
  editor: { email: 'editor@demo.test', name: 'Eva Editor', initials: 'EE', roles: ['admin'], expertise: [] },
  'expert-founder': { email: 'founder-expert@demo.test', name: 'Frieda Founder', initials: 'FF', roles: ['expert'], expertise: ['former_founder'] },
  'expert-lawyer': { email: 'lawyer@demo.test', name: 'Lisa Lawyer', initials: 'LL', roles: ['expert'], expertise: ['legal'] },
  'expert-angel': { email: 'angel@demo.test', name: 'Anna Angel', initials: 'AA', roles: ['expert'], expertise: ['investor'] },
  'expert-privacy': { email: 'privacy@demo.test', name: 'Dirk Data', initials: 'DD', roles: ['expert'], expertise: ['data'] },
  'expert-tax': { email: 'tax@demo.test', name: 'Sabine Steuer', initials: 'SS', roles: ['expert'], expertise: ['tax'] },
};

/** A solo technical founder with a job, at the idea stage, building a SaaS with an AI API. */
export function sampleProfile(today: string): Profile {
  const startedOn = addDays(today, -5);
  const answers: Profile['answers'] = {
    A2: ['employer_not_informed'],
    A8: '3_6',
    A9: 'startup_investors',
    B1: 'Office managers in small dental practices spend about two hours a week matching receipts to bank payments. They do it by hand in Excel and often miss the tax adviser deadline.',
    B1a: 'named_role',
    B1b: 'weekly',
    B1c: 'estimated',
    B1d: ['manual_or_agency'],
    B2: ['software_saas'],
    B2a: 'subscription',
    B3: 'only_idea',
    B4: ['domain'],
    B5: 'b2b',
    B6: ['none'],
    B7: ['external_ai_api'],
    B7a: 'personal_behavioural',
    B7b: 'no',
    B9: '25_100k',
    B9a: ['development'],
    B9b: ['savings', 'grant'],
    B10: 'one',
    B10a: ['speed'],
    B11: ['website'],
  };
  return { answers, answeredOn: Object.fromEntries(Object.keys(answers).map((id) => [id, startedOn])), startedOn };
}

/**
 * The demo founder (content/demo.json): employed, employer not told yet, wants investors, only an
 * idea so far, a SaaS on an AI API with some hardware, needs €100,000 to €500,000. Reaches every expert field.
 */
export function demoProfile(today: string): Profile {
  // Nine days in, so the 14-day todos fall due this week.
  const startedOn = addDays(today, -9);
  const answers: Profile['answers'] = {
    A2: ['employer_not_informed'],
    A9: 'startup_investors',
    B3: 'only_idea',
    B7: ['external_ai_api', 'hardware'],
    B9: '100_500k',
  };
  return { answers, answeredOn: Object.fromEntries(Object.keys(answers).map((id) => [id, startedOn])), startedOn };
}

/** Password of every seeded account. Local emulators only. */
export const SAMPLE_PASSWORD = 'demo-password-1';
export const SAMPLE_FOUNDER_EMAIL = 'jb@demo.test';
