// Area B (trust and content).
import { makeReview, today, type PublishedRule, type ReviewLogEntry, type RuleDraft, type StaffMember } from '@fast-start/core';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { db } from './init';

/**
 * An expert approves or sends back a rule. The only way a rule reaches founders.
 * Enforces: reviewer is an expert in the rule's field, did not make the last change,
 * and saw exactly the revision being approved.
 */
export const reviewRule = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { ruleId, revision, decision, comment = '' } = (req.data ?? {}) as Record<string, unknown>;
  if (typeof ruleId !== 'string' || typeof revision !== 'number' || typeof comment !== 'string')
    throw new HttpsError('invalid-argument', 'ruleId, revision and comment are required.');
  if (decision !== 'approve' && decision !== 'changes') throw new HttpsError('invalid-argument', 'Unknown decision.');
  if (decision === 'changes' && !comment.trim()) throw new HttpsError('invalid-argument', 'Say what needs to change.');

  const me = (await db.doc(`staff/${uid}`).get()).data() as StaffMember | undefined;
  if (!me?.roles.includes('expert')) throw new HttpsError('permission-denied', 'Only experts review rules.');

  return db.runTransaction(async (tx) => {
    const ref = db.doc(`rules/${ruleId}`);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'No such rule.');
    const draft = snap.data() as RuleDraft;
    if (draft.status !== 'in_review') throw new HttpsError('failed-precondition', 'This rule is not in review.');
    if (draft.revision !== revision)
      throw new HttpsError('failed-precondition', 'The rule changed while you were reviewing it. Reload and check again.');
    if (!me.expertise.includes(draft.content.domain))
      throw new HttpsError('permission-denied', 'This rule needs an expert in another field.');
    if (draft.authorUid === uid)
      throw new HttpsError('permission-denied', 'You made the last change, so someone else has to review it.');

    let version: number | null = null;
    if (decision === 'approve') {
      version = (draft.publishedVersion ?? 0) + 1;
      const review = makeReview({ uid, ...me }, draft.content.domain, draft.content.reviewEveryDays, today());
      const published: PublishedRule = { ...draft.content, id: ruleId, version, review };
      tx.set(db.doc(`publishedRules/${ruleId}`), published);
      tx.update(ref, { status: 'published', publishedVersion: version });
    } else {
      tx.update(ref, { status: 'changes_requested' });
    }
    const entry: ReviewLogEntry = {
      ruleId,
      revision,
      version,
      action: decision === 'approve' ? 'approved' : 'changes_requested',
      reviewerUid: uid,
      reviewerName: me.name,
      domain: draft.content.domain,
      comment: comment.trim(),
      at: new Date().toISOString(),
      content: draft.content,
    };
    tx.set(db.collection('reviews').doc(), entry);
    return { version };
  });
});
