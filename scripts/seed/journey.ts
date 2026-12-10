// Area A (founder journey): the demo founder, with onboarding answers and some progress.
import { demoProfile, SAMPLE_FOUNDER_EMAIL } from '@fast-start/core';
import { DEMO_FOUNDER_UID, type SeedContext } from './context';

export async function seed({ db, batch, day, user }: SeedContext) {
  await user(DEMO_FOUNDER_UID, SAMPLE_FOUNDER_EMAIL, 'Fritz Founder');
  const profile = demoProfile(day);
  const founder = `users/${DEMO_FOUNDER_UID}`;
  batch.set(db.doc(founder), { profile, updatedAt: new Date() });
  batch.set(db.doc(`${founder}/progress/T-CHECK-EMPLOYMENT-CONTRACT`), { doneOn: profile.startedOn });
}
