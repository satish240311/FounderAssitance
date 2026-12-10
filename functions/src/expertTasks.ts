// Area B (trust and content).
import { relevantAnswers, today, triggered, type ExpertDomain, type ExpertTask, type Profile, type StaffMember } from '@fast-start/core';
import { getAuth } from 'firebase-admin/auth';
import { logger } from 'firebase-functions/v2';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { db } from './init';

/**
 * Keeps expertTasks in step with a founder's answers. Every expert action an answer triggers in
 * content/questions.json becomes one task for that field. When the founder changes the answer, open
 * tasks it no longer triggers are withdrawn; tasks an expert finished stay as they are.
 */
export const syncExpertTasks = onDocumentWritten('users/{uid}', async (event) => {
  const uid = event.params.uid;
  const stored = event.data?.after.get('profile') as Profile | undefined;
  const profile = stored?.answers ? stored : undefined;
  const wanted = new Map(
    profile ? triggered(relevantAnswers(profile.answers), profile.answeredOn, profile.startedOn).actions.map((a) => [a.key, a]) : [],
  );

  const existing = await db.collection('expertTasks').where('founderUid', '==', uid).get();
  const have = new Map(existing.docs.map((d) => [d.get('key') as string, d]));

  let founderName = uid;
  let founderEmail: string | null = null;
  try {
    const u = await getAuth().getUser(uid);
    founderEmail = u.email ?? null;
    founderName = u.displayName || u.email || uid;
  } catch {
    logger.warn('founder has no account', { uid });
  }

  // Who takes a field's tasks: for now the first expert in it by name. TODO: spread the load once a field has several.
  const assignees = new Map<ExpertDomain, { uid: string } & StaffMember>();
  for (const field of new Set([...wanted.values()].map((a) => a.def.expert))) {
    const staff = await db.collection('staff').where('expertise', 'array-contains', field).get();
    const experts = staff.docs
      .map((d) => ({ uid: d.id, ...(d.data() as StaffMember) }))
      .filter((s) => s.roles.includes('expert'))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (experts[0]) assignees.set(field, experts[0]);
  }

  const batch = db.batch();
  const day = today();
  for (const [key, a] of wanted) {
    const doc = have.get(key);
    if (doc?.get('status') === 'open' || doc?.get('status') === 'done') continue;
    const task: ExpertTask = {
      founderUid: uid,
      founderName,
      founderEmail,
      key,
      expert: a.def.expert,
      action: a.def.action,
      reason: a.def.reason,
      condition: a.def.condition ?? null,
      triggerMode: a.def.trigger_mode,
      minLevel: a.def.min_level ?? null,
      question: a.source.question,
      answer: a.source.answer,
      createdOn: day,
      assigneeUid: assignees.get(a.def.expert)?.uid ?? null,
      assigneeName: assignees.get(a.def.expert)?.name ?? null,
      assigneeInitials: assignees.get(a.def.expert)?.initials ?? null,
      status: 'open',
      doneOn: null,
      doneBy: null,
      doneByName: null,
    };
    batch.set(db.doc(`expertTasks/${uid}_${key}`), task);
  }
  for (const [key, doc] of have) {
    if (!wanted.has(key) && doc.get('status') === 'open') batch.update(doc.ref, { status: 'withdrawn' });
  }
  await batch.commit();
});
