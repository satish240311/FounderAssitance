// Area A (founder journey): the founder from the mockup, with a profile and some progress.
import { addDays, sampleProfile, SAMPLE_FOUNDER_EMAIL } from '@fast-start/core';
import { DEMO_FOUNDER_UID, type SeedContext } from './context';

export async function seed({ db, batch, day, user }: SeedContext) {
  await user(DEMO_FOUNDER_UID, SAMPLE_FOUNDER_EMAIL, 'Fritz Founder');
  const profile = sampleProfile(day);
  const founder = `users/${DEMO_FOUNDER_UID}`;
  batch.set(db.doc(founder), { profile, updatedAt: new Date() });
  batch.set(db.doc(`${founder}/progress/problem-statement`), { doneOn: addDays(profile.startedOn, 14) });
  batch.set(db.doc(`${founder}/progress/angel-intro-call`), { doneOn: addDays(day, -2) });
}
