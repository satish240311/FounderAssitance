import { addDays, SAMPLE_PASSWORD, today } from '@fast-start/core';
import type { Auth } from 'firebase-admin/auth';
import type { Firestore, WriteBatch } from 'firebase-admin/firestore';

/** What each area's seed function gets. Write documents into `batch`; scripts/seed.ts commits it. */
export interface SeedContext {
  db: Firestore;
  batch: WriteBatch;
  /** Today, as an ISO day. */
  day: string;
  /** An ISO timestamp N days ago, 09:00 UTC. */
  at: (daysAgo: number) => string;
  /** Creates a sign-in account with the shared demo password. */
  user: (uid: string, email: string, displayName: string) => Promise<void>;
}

export const DEMO_FOUNDER_UID = 'demo-founder';

export function makeContext(db: Firestore, auth: Auth): SeedContext {
  const day = today();
  return {
    db,
    batch: db.batch(),
    day,
    at: (daysAgo) => `${addDays(day, -daysAgo)}T09:00:00.000Z`,
    user: async (uid, email, displayName) => {
      await auth.createUser({ uid, email, password: SAMPLE_PASSWORD, displayName, emailVerified: true });
    },
  };
}
