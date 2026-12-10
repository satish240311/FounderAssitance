import { addDays, type PublishedRule, type RuleDraft } from '@fast-start/core';
import { createContext, useContext } from 'react';
import type { Me } from './data';

export interface AdminData {
  me: Me;
  loading: boolean;
  drafts: Record<string, RuleDraft>;
  published: Record<string, PublishedRule>;
  today: string;
}
export const Ctx = createContext<AdminData | null>(null);
export function useAdmin() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin outside provider');
  return v;
}

/** Published rules whose next review is due within two weeks. */
export function dueForReReview(published: Record<string, PublishedRule>, day: string) {
  return Object.values(published).filter((r) => r.review.nextReviewOn <= addDays(day, 14));
}

