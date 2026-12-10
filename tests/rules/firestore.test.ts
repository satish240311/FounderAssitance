import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { SAMPLE_RULES, sampleProfile, SAMPLE_STAFF } from '@fast-start/core';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const content = SAMPLE_RULES['legal-form']!;
const draft = (uid: string, extra: object = {}) => ({
  content,
  status: 'draft',
  authorUid: uid,
  authorName: 'x',
  revision: 1,
  publishedVersion: null,
  updatedAt: '2026-12-10T00:00:00Z',
  ...extra,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-fast-start',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'staff/editor'), SAMPLE_STAFF.editor!);
    await setDoc(doc(db, 'staff/expert-lawyer'), SAMPLE_STAFF['expert-lawyer']!);
    await setDoc(doc(db, 'rules/legal-form'), draft('editor', { status: 'published', revision: 2, publishedVersion: 1 }));
    await setDoc(doc(db, 'publishedRules/legal-form'), { ...content, id: 'legal-form', version: 1 });
    await setDoc(doc(db, 'users/alice'), { profile: sampleProfile('2026-12-10') });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe('founders', () => {
  it('read and write only their own data', async () => {
    await assertSucceeds(getDoc(doc(as('alice'), 'users/alice')));
    await assertSucceeds(setDoc(doc(as('alice'), 'users/alice'), { profile: sampleProfile('2026-12-10') }));
    await assertSucceeds(setDoc(doc(as('alice'), 'users/alice/progress/legal-form'), { doneOn: '2026-12-10' }));
    await assertSucceeds(deleteDoc(doc(as('alice'), 'users/alice/progress/legal-form')));
    await assertFails(getDoc(doc(as('bob'), 'users/alice')));
    await assertFails(setDoc(doc(as('bob'), 'users/alice/progress/legal-form'), { doneOn: '2026-12-10' }));
  });

  it('write facts for their own modules only', async () => {
    await assertSucceeds(setDoc(doc(as('alice'), 'users/alice/facts/idea'), { interviewsLogged: 6 }));
    await assertSucceeds(getDoc(doc(as('alice'), 'users/alice/facts/idea')));
    await assertFails(setDoc(doc(as('bob'), 'users/alice/facts/idea'), { interviewsLogged: 10 }));
    await assertFails(getDoc(doc(as('bob'), 'users/alice/facts/idea')));
  });

  it('cannot store unknown fields', async () => {
    await assertFails(setDoc(doc(as('alice'), 'users/alice'), { profile: sampleProfile('2026-12-10'), isAdmin: true }));
    await assertFails(setDoc(doc(as('alice'), 'users/alice/progress/x'), { doneOn: '2026-12-10', note: 'hi' }));
  });

  it('read published rules but never write them, nor name checks', async () => {
    await assertSucceeds(getDoc(doc(as('alice'), 'publishedRules/legal-form')));
    await assertFails(setDoc(doc(as('alice'), 'publishedRules/legal-form'), { title: 'Hacked' }));
    await assertFails(setDoc(doc(as('alice'), 'users/alice/nameChecks/latest'), { results: [] }));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'publishedRules/legal-form')));
  });

  it('cannot see drafts, staff or the review log', async () => {
    await assertFails(getDoc(doc(as('alice'), 'rules/legal-form')));
    await assertFails(getDoc(doc(as('alice'), 'staff/editor')));
    await assertFails(getDoc(doc(as('alice'), 'reviews/any')));
  });
});

describe('review team', () => {
  it('experts create drafts in their own name only', async () => {
    await assertSucceeds(setDoc(doc(as('expert-lawyer'), 'rules/new-rule'), draft('expert-lawyer')));
    await assertFails(setDoc(doc(as('expert-lawyer'), 'rules/other'), draft('editor')));
    await assertFails(setDoc(doc(as('expert-lawyer'), 'rules/sneaky'), draft('expert-lawyer', { status: 'published' })));
  });

  it('experts edit with a new revision and can send for review, but cannot publish', async () => {
    const ref = doc(as('expert-lawyer'), 'rules/legal-form');
    await assertSucceeds(updateDoc(ref, { status: 'in_review', revision: 3, authorUid: 'expert-lawyer' }));
    await assertFails(updateDoc(ref, { status: 'in_review', revision: 3, authorUid: 'expert-lawyer' }));
    await assertFails(updateDoc(ref, { status: 'published', revision: 4, authorUid: 'expert-lawyer' }));
    await assertFails(updateDoc(ref, { revision: 4, publishedVersion: 9, authorUid: 'expert-lawyer' }));
  });

  it('staff without the expert role cannot change drafts', async () => {
    await assertSucceeds(getDoc(doc(as('editor'), 'rules/legal-form')));
    await assertFails(updateDoc(doc(as('editor'), 'rules/legal-form'), { status: 'in_review', revision: 3, authorUid: 'editor' }));
    await assertFails(setDoc(doc(as('editor'), 'rules/new-rule'), draft('editor')));
  });

  it('nobody writes publishedRules, reviews or staff from the client', async () => {
    await assertFails(setDoc(doc(as('expert-lawyer'), 'publishedRules/legal-form'), { title: 'x' }));
    await assertFails(setDoc(doc(as('expert-lawyer'), 'reviews/x'), { ruleId: 'legal-form' }));
    await assertFails(setDoc(doc(as('editor'), 'staff/alice'), { roles: ['admin'] }));
  });
});
