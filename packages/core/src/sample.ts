import company from '../../../content/rules/company.json';
import funding from '../../../content/rules/funding.json';
import idea from '../../../content/rules/idea.json';
import { addDays } from './dates';
import { makeReview } from './engine';
import type { NameCheck, Profile, PublishedRule, RuleContent, StaffMember } from './types';

// Sample data for the emulators and tests. Rule content lives in content/rules/*.json (one file per
// track) so it can be edited as text; it is placeholder content until real experts write the rules.

/** A rule as stored in content/rules: its content, plus who "reviewed" it in the demo data. */
export interface ContentRule extends RuleContent {
  id: string;
  sampleReview: { by: string; daysAgo: number };
}

export const CONTENT_RULES = [...idea, ...company, ...funding] as ContentRule[];

export const SAMPLE_RULES: Record<string, RuleContent> = Object.fromEntries(
  CONTENT_RULES.map(({ id, sampleReview: _, ...content }) => [id, content]),
);

/** Days before `today` each sample rule was last reviewed, and by whom. */
export const SAMPLE_REVIEWS: Record<string, { by: string; daysAgo: number }> = Object.fromEntries(
  CONTENT_RULES.map((r) => [r.id, r.sampleReview]),
);

export const SAMPLE_STAFF: Record<string, StaffMember & { email: string }> = {
  editor: { email: 'editor@demo.test', name: 'Eva Editor', initials: 'EE', roles: ['editor', 'admin'], expertise: [] },
  'expert-lawyer': { email: 'lawyer@demo.test', name: 'Anna Schmid', initials: 'AS', roles: ['expert'], expertise: ['lawyer'] },
  'expert-founder': {
    email: 'founder-expert@demo.test',
    name: 'Lukas Huber',
    initials: 'LH',
    roles: ['expert', 'editor'],
    expertise: ['former_founder'],
  },
  'expert-angel': { email: 'angel@demo.test', name: 'Maria Krause', initials: 'MK', roles: ['expert'], expertise: ['angel_investor'] },
  'expert-privacy': { email: 'privacy@demo.test', name: 'Tobias Roth', initials: 'TR', roles: ['expert'], expertise: ['data_privacy'] },
  'expert-tax': { email: 'tax@demo.test', name: 'Petra Wolf', initials: 'PW', roles: ['expert'], expertise: ['tax_advisor'] },
};

export function sampleProfile(today: string): Profile {
  return {
    name: 'Jonas Becker',
    role: 'technical',
    cofounders: 0,
    advisors: 1,
    company: 'none',
    foundedOn: null,
    funding: 'savings',
    commitment: 'side',
    fulltimeFrom: '2027-04-01',
    city: 'Munich',
    state: 'Bavaria',
    projectName: 'Fotobeleg',
    storesPersonalData: true,
    startedOn: addDays(today, -40),
  };
}

export function sampleNameCheck(name: string, checkedAt: string): NameCheck {
  return {
    name,
    checkedAt,
    results: [
      { id: 'dpma', label: 'German trade marks (DPMA)', status: 'warn', detail: '1 similar mark in a related class. Lawyer review booked.' },
      { id: 'euipo', label: 'EU trade marks (EUIPO)', status: 'clear', detail: 'No conflict found' },
      { id: 'register', label: 'Commercial register', status: 'clear', detail: 'No company with this name' },
      { id: 'domains', label: 'Domains', status: 'warn', detail: '.de free, .com taken' },
    ],
  };
}

export function samplePublishedRules(today: string): PublishedRule[] {
  return Object.entries(SAMPLE_RULES).map(([id, content]) => {
    const r = SAMPLE_REVIEWS[id]!;
    const s = SAMPLE_STAFF[r.by]!;
    const review = makeReview({ uid: r.by, ...s }, content.domain, content.reviewEveryDays, addDays(today, -r.daysAgo));
    return { ...content, id, version: 1, review };
  });
}

/** Password of every seeded account. Local emulators only. */
export const SAMPLE_PASSWORD = 'demo-password-1';
export const SAMPLE_FOUNDER_EMAIL = 'jb@demo.test';
