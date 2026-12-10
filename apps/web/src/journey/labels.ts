import { expertLabel, type ExpertDomain, type Profile, type Urgency } from '@fast-start/core';

export const ROLE = { technical: 'Technical founder', business: 'Business founder', both: 'Technical and business' } as const;
export const COMPANY = { none: 'Not founded yet', ug: 'UG (haftungsbeschränkt)', gmbh: 'GmbH' } as const;
export const FUNDING = {
  none: 'No funding yet',
  savings: 'Own savings',
  angels: 'Angel investors',
  grant: 'Grant',
  vc: 'Venture capital',
} as const;

// Second onboarding round. [main label, one-line explanation] where the option needs it.
export const SITUATION = {
  employed: ['A job', 'Employed, part-time or full-time'],
  studying: ['Studies', 'Enrolled at a university or college'],
  unemployed: ['Unemployment benefit', 'You receive Arbeitslosengeld I'],
  self_employed: ['Other self-employed work', 'Freelancing or another business'],
  none: ['Nothing else', 'The startup is all you do'],
} as const;

export const UNIVERSITY = {
  none: 'No',
  student: ['Yes, I study there', 'Enrolled now'],
  graduate: ['Yes, I graduated there', 'Bachelor, master or PhD'],
  staff: ['Yes, I work or research there', 'Staff, researcher, PhD position'],
} as const;

export const UNIVERSITY_NAME = {
  tum: 'TUM (Technical University of Munich)',
  lmu: 'LMU Munich',
  hm: 'Munich University of Applied Sciences (HM)',
  other_bavaria: 'Another university in Bavaria',
  other: 'A university outside Bavaria',
} as const;

export const ACTIVITY = {
  trade: ['Selling products or services', 'Software, shop, agency, app and most other businesses'],
  freelance: ['A liberal profession', 'For example consulting engineer, designer, journalist, doctor'],
  craft: ['A skilled craft', 'For example electrician, baker, carpenter'],
} as const;

export const CUSTOMER = {
  businesses: ['Businesses', 'Companies, freelancers, public bodies'],
  consumers: ['Private customers', 'People buying for themselves'],
  both: 'Both',
} as const;

export const STATES = [
  'Baden-Württemberg', 'Bavaria', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hesse', 'Lower Saxony',
  'Mecklenburg-Vorpommern', 'North Rhine-Westphalia', 'Rhineland-Palatinate', 'Saarland', 'Saxony',
  'Saxony-Anhalt', 'Schleswig-Holstein', 'Thuringia',
];

const month = (d: string) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(d));

export function team(p: Profile): string {
  const founders = p.cofounders === 0 ? 'Solo' : `${p.cofounders + 1} founders`;
  return p.advisors ? `${founders}, ${p.advisors} advisor${p.advisors > 1 ? 's' : ''}` : founders;
}

export function time(p: Profile): string {
  if (p.commitment === 'fulltime') return 'Full-time';
  return p.fulltimeFrom ? `Side project, full-time from ${month(p.fulltimeFrom)}` : 'Side project';
}

/** "solo technical founder in Munich, no company yet, no funding" */
export function summary(p: Profile): string {
  const who = p.cofounders === 0 ? `solo ${ROLE[p.role].toLowerCase()}` : `team of ${p.cofounders + 1} founders`;
  const company = p.company === 'none' ? 'no company yet' : `a ${COMPANY[p.company]}`;
  const funding = p.funding === 'none' || p.funding === 'savings' ? 'no funding' : `funded by ${FUNDING[p.funding].toLowerCase()}`;
  return `${who} in ${p.city}, ${company}, ${funding}`;
}

const NUMBERS = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things', 'Six things', 'Seven things', 'Eight things', 'Nine things', 'Ten things'];
export function dueHeadline(n: number): string {
  const what = NUMBERS[n] ?? `${n} things`;
  return `${what} ${n === 1 || n === 0 ? 'is' : 'are'} due this week`;
}

export function dotClass(u: Urgency): string {
  return u === 'overdue' || u === 'urgent' ? 'd0' : u === 'soon' ? 'd1' : 'd2';
}

export function expert(domain: ExpertDomain): string {
  return expertLabel(domain);
}

export function withArticle(noun: string): string {
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}
