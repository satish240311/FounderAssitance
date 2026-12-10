// Resets the local emulators to the demo data: one founder with answers, and the review team.
// Usage: npm run dev (in one terminal), then npm run seed. Only ever talks to the emulators.
// Each area seeds its own data in scripts/seed/<area>.ts.

import { SAMPLE_FOUNDER_EMAIL, SAMPLE_STAFF } from '@fast-start/core';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { makeContext } from './seed/context';
import { seed as journey } from './seed/journey';
import { seed as trust } from './seed/trust';

const PROJECT = 'demo-fast-start';
const FIRESTORE = '127.0.0.1:8080';
const AUTH = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH;

async function wipe() {
  const ok = await Promise.all([
    fetch(`http://${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' }),
    fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' }),
  ]).catch(() => null);
  if (!ok?.every((r) => r.ok)) throw new Error('Emulators not reachable. Start them with: npm run dev');
}

async function main() {
  initializeApp({ projectId: PROJECT });
  await wipe();
  const ctx = makeContext(getFirestore(), getAuth());
  await trust(ctx);
  await journey(ctx);
  await ctx.batch.commit();
  console.log('Seeded the emulators.');
  console.log('App http://localhost:5173');
  console.log(`  founder: ${SAMPLE_FOUNDER_EMAIL}`);
  console.log('Expert tasks appear once the syncExpertTasks function has run (a few seconds).');
  console.log(`  review team (/review): ${Object.values(SAMPLE_STAFF).map((s) => s.email).join(', ')}`);
  console.log('Password for all: see SAMPLE_PASSWORD in packages/core/src/sample.ts');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
