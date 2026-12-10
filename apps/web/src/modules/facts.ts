import type { FactValue } from '@fast-start/core';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib';

/**
 * Reports facts about the founder from a module, e.g. setFacts(uid, 'idea', { interviewsLogged: 7 }).
 * Rules can then use "idea.interviewsLogged"; the plan updates live. Add new names to MODULE_FACT_NAMES
 * in packages/core/src/modules.ts so editors can pick them.
 */
export function setFacts(uid: string, moduleId: string, facts: Record<string, FactValue>) {
  return setDoc(doc(db, `users/${uid}/facts/${moduleId}`), facts, { merge: true });
}
