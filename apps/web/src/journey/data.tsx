import { db, useCollection, useDoc } from '../lib';
import { planFor, today, type ExpertTask, type IsoDay, type Plan, type Profile, type Progress } from '@fast-start/core';
import type { User } from 'firebase/auth';
import { deleteDoc, doc, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

// Everything the founder screens read, loaded once and kept live.

interface FounderData {
  user: User;
  profile: Profile | null;
  plan: Plan | null;
  /** What experts are doing about this founder's answers. Withdrawn tasks are left out. */
  expertTasks: ExpertTask[];
  loading: boolean;
  today: IsoDay;
  /** Member of the review team: sees the Review menu item. */
  isStaff: boolean;
}

const Ctx = createContext<FounderData | null>(null);

export function FounderProvider({ user, isStaff, children }: { user: User; isStaff: boolean; children: ReactNode }) {
  const userDoc = useDoc<{ profile: Profile }>(`users/${user.uid}`);
  const progress = useCollection<Progress>(`users/${user.uid}/progress`);
  const tasks = useCollection<ExpertTask>('expertTasks', (q) => query(q, where('founderUid', '==', user.uid)));
  const day = today();
  // A profile from before the questions in content/questions.json has no answers: onboard again.
  const profile = userDoc.data?.profile?.answers ? userDoc.data.profile : null;

  const plan = useMemo(
    () => (profile ? planFor({ profile, progress: progress.data }, day) : null),
    [profile, progress.data, day],
  );
  const expertTasks = useMemo(
    () => Object.values(tasks.data).filter((t) => t.status !== 'withdrawn'),
    [tasks.data],
  );

  const value: FounderData = {
    user,
    profile,
    plan,
    expertTasks,
    loading: userDoc.loading || progress.loading,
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

export function setDone(uid: string, todoId: string, done: boolean, on: IsoDay) {
  const ref = doc(db, `users/${uid}/progress/${todoId}`);
  return done ? setDoc(ref, { doneOn: on } satisfies Progress) : deleteDoc(ref);
}

export function saveProfile(uid: string, profile: Profile) {
  return setDoc(doc(db, `users/${uid}`), { profile, updatedAt: serverTimestamp() });
}

/** The founder's name for display: the account name, or the email until there is one. */
export function displayName(user: User): string {
  return user.displayName || user.email || 'You';
}
