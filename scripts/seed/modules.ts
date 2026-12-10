// Area C (modules): what the demo founder's modules have produced so far.
import { sampleNameCheck, sampleProfile } from '@fast-start/core';
import { DEMO_FOUNDER_UID, type SeedContext } from './context';

export async function seed({ db, batch, day, at }: SeedContext) {
  const founder = `users/${DEMO_FOUNDER_UID}`;
  batch.set(db.doc(`${founder}/nameChecks/latest`), sampleNameCheck(sampleProfile(day).projectName, at(5)));
  // Facts a module reports, readable by rules as "idea.interviewsLogged".
  batch.set(db.doc(`${founder}/facts/idea`), { interviewsLogged: 6 });
}
