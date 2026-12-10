import { db } from '../lib';
import type { ExpertTask, StaffMember } from '@fast-start/core';
import { doc, updateDoc } from 'firebase/firestore';

// Writes from the review app. Tasks are created and withdrawn by the syncExpertTasks function;
// experts only mark them done or reopen them (the security rules allow nothing else).

export type Me = StaffMember & { uid: string };

export function canWorkOn(task: ExpertTask, me: Me): boolean {
  return me.roles.includes('expert') && me.expertise.includes(task.expert);
}

export function markDone(id: string, me: Me, day: string) {
  return updateDoc(doc(db, `expertTasks/${id}`), { status: 'done', doneOn: day, doneBy: me.uid, doneByName: me.name });
}

export function reopen(id: string) {
  return updateDoc(doc(db, `expertTasks/${id}`), { status: 'open', doneOn: null, doneBy: null, doneByName: null });
}
