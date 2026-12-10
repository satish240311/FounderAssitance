import { db, functions, useCollection, useDoc } from './lib';
import {
  planFor,
  today,
  type IsoDay,
  type NameCheck,
  type Plan,
  type Profile,
  type Progress,
  type PublishedRule,
} from '@fast-start/core';
import type { User } from 'firebase/auth';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

// Everything the founder screens read, loaded once and kept live.

interface FounderData {
  user: User;
  profile: Profile | null;
  nameCheck: NameCheck | null;
  plan: Plan | null;
  loading: boolean;
  today: IsoDay;
  /** Member of the review team: sees the Review menu item. */
  isStaff: boolean;
}

const Ctx = createContext<FounderData | null>(null);

export function FounderProvider({ user, isStaff, children }: { user: User; isStaff: boolean; children: ReactNode }) {
  const userDoc = useDoc<{ profile: Profile }>(`users/${user.uid}`);
  const rules = useCollection<PublishedRule>('publishedRules');
  const progress = useCollection<Progress>(`users/${user.uid}/progress`);
  const nameCheck = useDoc<NameCheck>(`users/${user.uid}/nameChecks/latest`);
  const day = today();
  const profile = userDoc.data?.profile ?? null;

  const plan = useMemo(
    () => (profile ? planFor(profile, Object.values(rules.data), progress.data, nameCheck.data, day) : null),
    [profile, rules.data, progress.data, nameCheck.data, day],
  );

  const value: FounderData = {
    user,
    profile,
    nameCheck: nameCheck.data,
    plan,
    loading: userDoc.loading || rules.loading || progress.loading,
    today: day,
    isStaff,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFounder(): FounderData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFounder outside FounderProvider');
  return v;
}

export function setDone(uid: string, ruleId: string, done: boolean, on: IsoDay) {
  const ref = doc(db, `users/${uid}/progress/${ruleId}`);
  return done ? setDoc(ref, { doneOn: on } satisfies Progress) : deleteDoc(ref);
}

export function saveProfile(uid: string, profile: Profile) {
  return setDoc(doc(db, `users/${uid}`), { profile, updatedAt: serverTimestamp() }, { merge: true });
}

/** Runs the name and brand check; the result arrives through users/{uid}/nameChecks/latest. */
export function runNameCheck(name: string) {
  return httpsCallable<{ name: string }, void>(functions, 'checkName')({ name });
}
