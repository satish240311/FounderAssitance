import { db, functions } from '../lib';
import type { RuleContent, RuleDraft, StaffMember } from '@fast-start/core';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

// Writes from the review app. Editors write drafts directly (security rules check the shape);
// approvals go through the reviewRule function, which enforces the four-eyes principle.

export type Me = StaffMember & { uid: string };

const now = () => new Date().toISOString();

export function createDraft(id: string, content: RuleContent, me: Me) {
  const draft: RuleDraft = {
    content,
    status: 'draft',
    authorUid: me.uid,
    authorName: me.name,
    revision: 1,
    publishedVersion: null,
    updatedAt: now(),
  };
  return setDoc(doc(db, `rules/${id}`), draft);
}

/** Saves an edit, or (status 'in_review') sends the current text to an expert. */
export function updateDraft(id: string, current: RuleDraft, content: RuleContent, status: 'draft' | 'in_review', me: Me) {
  return updateDoc(doc(db, `rules/${id}`), {
    content,
    status,
    authorUid: me.uid,
    authorName: me.name,
    revision: current.revision + 1,
    updatedAt: now(),
  });
}

export type Decision = 'approve' | 'changes';
export function reviewRule(ruleId: string, revision: number, decision: Decision, comment: string) {
  return httpsCallable<{ ruleId: string; revision: number; decision: Decision; comment: string }, { version: number | null }>(
    functions,
    'reviewRule',
  )({ ruleId, revision, decision, comment });
}

/** Why `me` may or may not review this draft. null: may review. */
export function cannotReview(draft: RuleDraft, me: Me): string | null {
  if (draft.status !== 'in_review') return 'Not submitted for review.';
  if (!me.roles.includes('expert')) return 'Only experts review rules.';
  if (!me.expertise.includes(draft.content.domain)) return 'Needs an expert in this field.';
  if (draft.authorUid === me.uid) return 'You made the last change, so someone else has to review it.';
  return null;
}

/** Top-level fields that differ between two versions of a rule. */
export function changedFields(a: RuleContent | null, b: RuleContent): (keyof RuleContent)[] {
  if (!a) return [];
  return (Object.keys(b) as (keyof RuleContent)[]).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}
