import { expertLabel, type ExpertDomain, type Urgency } from '@fast-start/core';

export function dotClass(u: Urgency): string {
  return u === 'overdue' || u === 'urgent' ? 'd0' : u === 'soon' ? 'd1' : 'd2';
}

export function expert(domain: ExpertDomain): string {
  return expertLabel(domain);
}

/** How founders know each kind of expert: their profession, spelled out. */
export const PROFESSION: Record<ExpertDomain, string> = {
  legal: 'Lawyer',
  former_founder: 'Former founder',
  data: 'Data protection expert',
  tax: 'Tax adviser',
  investor: 'Angel investor',
};
