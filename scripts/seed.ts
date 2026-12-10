// Resets the local emulators to the demo data from the mockup: one founder, the review team, rules.
// Usage: npm run emulators (in one terminal), then npm run seed.
// Only ever talks to the emulators.

import {
  addDays,
  sampleNameCheck,
  sampleProfile,
  samplePublishedRules,
  SAMPLE_FOUNDER_EMAIL,
  SAMPLE_PASSWORD,
  SAMPLE_RULES,
  SAMPLE_STAFF,
  today,
  type ReviewLogEntry,
  type RuleContent,
  type RuleDraft,
} from '@fast-start/core';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const PROJECT = 'demo-fast-start';
const FIRESTORE = '127.0.0.1:8080';
const AUTH = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH;

initializeApp({ projectId: PROJECT });
const db = getFirestore();
const auth = getAuth();
const day = today();
const at = (daysAgo: number) => `${addDays(day, -daysAgo)}T09:00:00.000Z`;

async function wipe() {
  const ok = await Promise.all([
    fetch(`http://${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' }),
    fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' }),
  ]).catch(() => null);
  if (!ok?.every((r) => r.ok)) throw new Error('Emulators not reachable. Start them with: npm run emulators');
}

async function user(uid: string, email: string, displayName: string) {
  await auth.createUser({ uid, email, password: SAMPLE_PASSWORD, displayName, emailVerified: true });
}

async function main() {
  await wipe();
  const batch = db.batch();

  // Review team
  for (const [uid, { email, ...member }] of Object.entries(SAMPLE_STAFF)) {
    await user(uid, email, member.name);
    batch.set(db.doc(`staff/${uid}`), member);
  }
  const editor = SAMPLE_STAFF.editor!;

  // Published rules, each with its working copy and the approval in the log
  for (const rule of samplePublishedRules(day)) {
    const { id, version, review, ...content } = rule;
    batch.set(db.doc(`publishedRules/${id}`), rule);
    const draft: RuleDraft = {
      content,
      status: 'published',
      authorUid: 'editor',
      authorName: editor.name,
      revision: 2,
      publishedVersion: version,
      updatedAt: `${review.reviewedOn}T08:00:00.000Z`,
    };
    batch.set(db.doc(`rules/${id}`), draft);
    const entry: ReviewLogEntry = {
      ruleId: id,
      revision: 2,
      version,
      action: 'approved',
      reviewerUid: review.reviewerUid,
      reviewerName: review.reviewerName,
      domain: review.domain,
      comment: '',
      at: `${review.reviewedOn}T10:00:00.000Z`,
      content,
    };
    batch.set(db.collection('reviews').doc(), entry);
  }

  // Work in progress for the review queue
  const vat: RuleContent = {
    title: 'Decide whether to use the small-business VAT rule',
    track: 'Company',
    stage: 'run',
    why: "With the Kleinunternehmerregelung you don't charge VAT, but you can't reclaim VAT on what you buy either. You state your choice in the tax registration questionnaire.",
    source: 'Rule: VAT basics',
    when: [],
    after: [],
    due: { kind: 'sinceFounded', days: 21 },
    domain: 'tax_advisor',
    reviewEveryDays: 365,
  };
  batch.set(db.doc('rules/vat-small-business'), {
    content: vat, status: 'in_review', authorUid: 'editor', authorName: editor.name,
    revision: 3, publishedVersion: null, updatedAt: at(1),
  } satisfies RuleDraft);

  const agreement: RuleContent = {
    title: "Sign a founders' agreement with vesting",
    track: 'Company',
    stage: 'found',
    why: 'Who owns what, what happens if someone leaves, and who decides. Angels ask for it.',
    source: 'Rule: team basics',
    when: [{ fact: 'solo', op: 'eq', value: false }],
    after: [],
    due: { kind: 'sinceStart', days: 60 },
    domain: 'lawyer',
    reviewEveryDays: 365,
  };
  batch.set(db.doc('rules/founders-agreement'), {
    content: agreement, status: 'changes_requested', authorUid: 'editor', authorName: editor.name,
    revision: 2, publishedVersion: null, updatedAt: at(3),
  } satisfies RuleDraft);
  batch.set(db.collection('reviews').doc(), {
    ruleId: 'founders-agreement', revision: 2, version: null, action: 'changes_requested',
    reviewerUid: 'expert-lawyer', reviewerName: SAMPLE_STAFF['expert-lawyer']!.name, domain: 'lawyer',
    comment: 'Mention that transferring GmbH shares needs a notary, so vesting has to be set up at founding.',
    at: at(2), content: agreement,
  } satisfies ReviewLogEntry);

  // The founder from the mockup
  await user('demo-founder', SAMPLE_FOUNDER_EMAIL, 'Jonas Becker');
  const profile = sampleProfile(day);
  batch.set(db.doc('users/demo-founder'), { profile, updatedAt: new Date() });
  batch.set(db.doc('users/demo-founder/progress/problem-statement'), { doneOn: addDays(profile.startedOn, 14) });
  batch.set(db.doc('users/demo-founder/progress/angel-intro-call'), { doneOn: addDays(day, -2) });
  batch.set(db.doc('users/demo-founder/nameChecks/latest'), sampleNameCheck(profile.projectName, at(5)));

  await batch.commit();
  console.log(`Seeded ${Object.keys(SAMPLE_RULES).length + 2} rules, ${Object.keys(SAMPLE_STAFF).length} staff, 1 founder.`);
  console.log(`App http://localhost:5173`);
  console.log(`  founder: ${SAMPLE_FOUNDER_EMAIL}`);
  console.log(`  review team (/review): ${Object.values(SAMPLE_STAFF).map((s) => s.email).join(', ')}`);
  console.log('Password for all: see SAMPLE_PASSWORD in packages/core/src/sample.ts');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
