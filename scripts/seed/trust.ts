// Area B (trust and content): the review team. Expert tasks are not seeded: the syncExpertTasks
// function creates them from the demo founder's answers (it runs in the emulators with npm run dev).
import { SAMPLE_STAFF } from '@fast-start/core';
import type { SeedContext } from './context';

export async function seed({ db, batch, user }: SeedContext) {
  for (const [uid, { email, ...member }] of Object.entries(SAMPLE_STAFF)) {
    await user(uid, email, member.name);
    batch.set(db.doc(`staff/${uid}`), member);
  }
}
