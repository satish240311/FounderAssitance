import {
  makeReview,
  planFor,
  today,
  type NameCheck,
  type Profile,
  type Progress,
  type PublishedRule,
  type ReviewLogEntry,
  type RuleDraft,
  type StaffMember,
} from '@fast-start/core';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { logger, setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { runNameChecks } from './nameCheck';

initializeApp();
// Frankfurt, so founder data stays in the EU. Must match apps/web/src/lib/firebase.ts.
setGlobalOptions({ region: 'europe-west3', maxInstances: 10 });
const db = getFirestore();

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

/** Checks trade marks, the commercial register and domains for a founder's project name. */
export const checkName = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const name = typeof req.data?.name === 'string' ? req.data.name.trim() : '';
  if (name.length < 2 || name.length > 80) throw new HttpsError('invalid-argument', 'Name must be 2 to 80 characters.');
  const result: NameCheck = { name, checkedAt: new Date().toISOString(), results: await runNameChecks(name) };
  await db.doc(`users/${uid}/nameChecks/latest`).set(result);
});

/**
 * The proactive part: every morning, find what is about to be due for each founder.
 * TODO: send it (e-mail via the "Trigger Email" extension, or push), and remember what was sent.
 */
export const dailyReminders = onSchedule({ schedule: 'every day 07:00', timeZone: 'Europe/Berlin' }, async () => {
  const day = today();
  const rules = (await db.collection('publishedRules').get()).docs.map((d) => d.data() as PublishedRule);
  // TODO: paginate once there are more than a few thousand founders.
  const users = await db.collection('users').get();
  for (const u of users.docs) {
    const profile = u.get('profile') as Profile | undefined;
    if (!profile) continue;
    const [progress, nameCheck] = await Promise.all([
      u.ref.collection('progress').get(),
      u.ref.collection('nameChecks').doc('latest').get(),
    ]);
    const plan = planFor(
      profile,
      rules,
      Object.fromEntries(progress.docs.map((d) => [d.id, d.data() as Progress])),
      (nameCheck.data() as NameCheck | undefined) ?? null,
      day,
    );
    const soon = plan.items.filter((i) => !i.doneOn && (i.urgency === 'urgent' || i.urgency === 'overdue'));
    if (soon.length) logger.info('reminder', { uid: u.id, items: soon.map((i) => i.id) });
  }
});
