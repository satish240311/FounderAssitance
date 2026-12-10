import { addDays } from './dates';
import { makeReview } from './engine';
import type { NameCheck, Profile, PublishedRule, RuleContent, StaffMember } from './types';

// Sample data from the mockup, used by the seed script and the tests.
// Rules are simplified placeholders until real experts write them.

export const SAMPLE_RULES: Record<string, RuleContent> = {
  'problem-statement': {
    title: 'Write a one-page problem statement',
    track: 'Idea',
    stage: 'idea',
    why: 'Who has the problem, how often, and what they do about it today. Interviews and the angel One Pager both build on it.',
    source: 'Rule: idea basics, owned by the founder panel',
    when: [],
    after: [],
    due: { kind: 'sinceStart', days: 14 },
    domain: 'former_founder',
    reviewEveryDays: 180,
  },
  'problem-interviews': {
    title: 'Finish ten problem interviews',
    track: 'Idea',
    stage: 'validate',
    why: 'Your plan says you commit or stop after 10 interviews. Without this, the angel application and the founding steps stay locked.',
    source: 'Rule: validation gate, owned by the founder panel',
    when: [],
    after: ['problem-statement'],
    due: { kind: 'sinceStart', days: 42 },
    domain: 'former_founder',
    reviewEveryDays: 180,
  },
  'legal-form': {
    title: 'Decide between UG and GmbH',
    track: 'Company',
    stage: 'found',
    why: 'A UG can start with €1 of share capital; a GmbH needs €25,000, of which at least half is paid in at registration. Angels often prefer a GmbH; a UG must retain a quarter of its annual profit until it reaches GmbH capital. Your notary slot depends on this choice.',
    source: 'Rule: legal form, reviewed annually',
    when: [{ fact: 'company', op: 'eq', value: 'none' }],
    after: [],
    due: { kind: 'sinceStart', days: 45 },
    domain: 'lawyer',
    reviewEveryDays: 365,
  },
  'trademark-lawyer': {
    title: 'Answer the lawyer about the trade mark "{projectName}"',
    track: 'Company',
    stage: 'found',
    why: 'Our check found a similar mark. Before you print anything or register the domain, a lawyer looks at the risk. Two questions are waiting for you.',
    source: 'Triggered by: name and brand check',
    when: [{ fact: 'trademarkConflict', op: 'eq', value: true }],
    after: [],
    due: { kind: 'sinceStart', days: 47 },
    domain: 'lawyer',
    reviewEveryDays: 365,
  },
  'invest-check': {
    title: 'Check INVEST before talking to angels',
    track: 'Funding',
    stage: 'fund',
    why: "The INVEST guideline, which refunds angels part of their investment, runs until 31 December 2026. A successor hasn't been announced yet. We'll update this item as soon as there is news.",
    source: 'Rule: funding programs, re-checked monthly',
    when: [{ fact: 'funding', op: 'in', value: ['none', 'savings'] }],
    after: [],
    due: { kind: 'date', date: '2026-12-31' },
    domain: 'angel_investor',
    reviewEveryDays: 30,
  },
  'gdpr-record': {
    title: 'Write down what personal data the prototype stores',
    track: 'Company',
    stage: 'validate',
    why: "A short record of what you store, where and why is the first step to GDPR compliance and the first thing angels' due diligence asks about.",
    source: 'Rule: GDPR basics for prototypes with real users',
    when: [{ fact: 'storesPersonalData', op: 'eq', value: true }],
    after: [],
    due: { kind: 'sinceStart', days: 70 },
    domain: 'data_privacy',
    reviewEveryDays: 180,
  },
  'angel-intro-call': {
    title: 'Book a call with a {city} founder who raised from angels',
    track: 'Funding',
    stage: 'fund',
    why: 'Someone who did it recently tells you what angels here ask, and can introduce you.',
    source: 'Rule: warm-intro step before the BAND application',
    when: [{ fact: 'funding', op: 'neq', value: 'angels' }],
    after: [],
    due: { kind: 'sinceStart', days: 40 },
    domain: 'former_founder',
    reviewEveryDays: 180,
  },
  'trade-registration': {
    title: 'Register your trade with the city of {city}',
    track: 'Company',
    stage: 'run',
    why: 'Needed before you can invoice.',
    source: 'Rule: Gewerbeanmeldung',
    when: [],
    after: [],
    due: { kind: 'sinceFounded', days: 7 },
    domain: 'tax_advisor',
    reviewEveryDays: 365,
  },
  'tax-questionnaire': {
    title: 'Send the tax registration questionnaire through ELSTER',
    track: 'Company',
    stage: 'run',
    why: 'Due within one month of starting business.',
    source: 'Rule: Fragebogen zur steuerlichen Erfassung',
    when: [],
    after: [],
    due: { kind: 'sinceFounded', days: 30 },
    domain: 'tax_advisor',
    reviewEveryDays: 365,
  },
  'bank-account': {
    title: 'Open a business bank account and pay in share capital',
    track: 'Company',
    stage: 'found',
    why: 'Before the commercial register entry.',
    source: 'Rule: founding sequence',
    when: [],
    after: [],
    due: { kind: 'sinceFounded', days: 30 },
    domain: 'lawyer',
    reviewEveryDays: 365,
  },
  'start-zuschuss': {
    title: 'Apply for Start?Zuschuss! when the next round opens',
    track: 'Funding',
    stage: 'fund',
    why: 'A Bavarian grant for digital startups that covers part of your costs.',
    source: 'Rule: funding programs, re-checked monthly',
    when: [{ fact: 'state', op: 'eq', value: 'Bavaria' }],
    after: [],
    due: { kind: 'sinceFounded', days: 60 },
    domain: 'angel_investor',
    reviewEveryDays: 30,
  },
  'band-one-pager': {
    title: 'Submit the One Pager to BAND',
    track: 'Funding',
    stage: 'fund',
    why: 'Once your angel readiness reaches 80%.',
    source: 'Rule: angel application',
    when: [{ fact: 'funding', op: 'neq', value: 'angels' }],
    after: ['angel-intro-call'],
    due: { kind: 'sinceFounded', days: 90 },
    domain: 'angel_investor',
    reviewEveryDays: 180,
  },
};

/** Days before `today` each sample rule was last reviewed, and by whom. */
export const SAMPLE_REVIEWS: Record<string, { by: string; daysAgo: number }> = {
  'problem-statement': { by: 'expert-founder', daysAgo: 30 },
  'problem-interviews': { by: 'expert-founder', daysAgo: 12 },
  'legal-form': { by: 'expert-lawyer', daysAgo: 8 },
  'trademark-lawyer': { by: 'expert-lawyer', daysAgo: 1 },
  'invest-check': { by: 'expert-angel', daysAgo: 6 },
  'gdpr-record': { by: 'expert-privacy', daysAgo: 9 },
  'angel-intro-call': { by: 'expert-founder', daysAgo: 20 },
  'trade-registration': { by: 'expert-tax', daysAgo: 40 },
  'tax-questionnaire': { by: 'expert-tax', daysAgo: 40 },
  'bank-account': { by: 'expert-lawyer', daysAgo: 25 },
  'start-zuschuss': { by: 'expert-angel', daysAgo: 25 },
  'band-one-pager': { by: 'expert-angel', daysAgo: 15 },
};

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
