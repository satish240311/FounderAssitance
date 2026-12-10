import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { sampleProfile, SAMPLE_STAFF, type ExpertTask } from '@fast-start/core';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const profile = sampleProfile('2026-12-10');
const task: ExpertTask = {
  founderUid: 'alice',
  founderName: 'Alice',
  founderEmail: 'alice@example.com',
  key: 'A2.employer_overlap.legal.0',
  expert: 'legal',
  action: 'Review employer rights',
  reason: 'Overlap can give the employer rights',
  condition: null,
  triggerMode: 'hard',
  minLevel: 2,
  question: 'Are you employed?',
  answer: 'The idea overlaps',
  createdOn: '2026-12-10',
  assigneeUid: 'expert-lawyer',
  assigneeName: 'Lisa Lawyer',
  assigneeInitials: 'LL',
  status: 'open',
  doneOn: null,
  doneBy: null,
  doneByName: null,
};
const TASK = 'expertTasks/alice_A2.employer_overlap.legal.0';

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
    await setDoc(doc(db, 'staff/expert-tax'), SAMPLE_STAFF['expert-tax']!);
    await setDoc(doc(db, 'users/alice'), { profile });
    await setDoc(doc(db, TASK), task);
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe('founders', () => {
  it('read and write only their own answers and progress', async () => {
    await assertSucceeds(getDoc(doc(as('alice'), 'users/alice')));
    await assertSucceeds(setDoc(doc(as('alice'), 'users/alice'), { profile }));
    await assertSucceeds(setDoc(doc(as('alice'), 'users/alice/progress/T-PROBLEM-STATEMENT'), { doneOn: '2026-12-10' }));
    await assertSucceeds(deleteDoc(doc(as('alice'), 'users/alice/progress/T-PROBLEM-STATEMENT')));
    await assertFails(getDoc(doc(as('bob'), 'users/alice')));
    await assertFails(setDoc(doc(as('bob'), 'users/alice/progress/T-PROBLEM-STATEMENT'), { doneOn: '2026-12-10' }));
  });

  it('cannot store unknown fields', async () => {
    await assertFails(setDoc(doc(as('alice'), 'users/alice'), { profile, isAdmin: true }));
    await assertFails(setDoc(doc(as('alice'), 'users/alice'), { profile: { ...profile, role: 'admin' } }));
    await assertFails(setDoc(doc(as('alice'), 'users/alice/progress/x'), { doneOn: '2026-12-10', note: 'hi' }));
  });

  it('see the expert tasks about them, and only those', async () => {
    await assertSucceeds(getDocs(query(collection(as('alice'), 'expertTasks'), where('founderUid', '==', 'alice'))));
    await assertFails(getDocs(query(collection(as('bob'), 'expertTasks'), where('founderUid', '==', 'alice'))));
    await assertFails(getDocs(collection(as('alice'), 'expertTasks')));
  });

  it('cannot create, change or close expert tasks', async () => {
    await assertFails(setDoc(doc(as('alice'), 'expertTasks/alice_x'), task));
    await assertFails(updateDoc(doc(as('alice'), TASK), { status: 'withdrawn' }));
  });

  it('cannot see staff', async () => {
    await assertFails(getDoc(doc(as('alice'), 'staff/editor')));
  });
});

describe('review team', () => {
  it('experts read founders\' answers and progress to work on their tasks', async () => {
    await assertSucceeds(getDoc(doc(as('expert-lawyer'), 'users/alice')));
    await assertSucceeds(getDocs(collection(as('expert-lawyer'), 'users/alice/progress')));
    await assertFails(setDoc(doc(as('expert-lawyer'), 'users/alice'), { profile }));
  });

  it('an expert in the field marks a task done and reopens it', async () => {
    const ref = doc(as('expert-lawyer'), TASK);
    await assertSucceeds(updateDoc(ref, { status: 'done', doneOn: '2026-12-10', doneBy: 'expert-lawyer', doneByName: 'Lisa Lawyer' }));
    await assertSucceeds(updateDoc(ref, { status: 'open', doneOn: null, doneBy: null, doneByName: null }));
  });

  it('nobody else closes it, and nobody rewrites what it asks', async () => {
    await assertFails(updateDoc(doc(as('expert-tax'), TASK), { status: 'done', doneOn: '2026-12-10', doneBy: 'expert-tax', doneByName: 'x' }));
    await assertFails(updateDoc(doc(as('editor'), TASK), { status: 'done', doneOn: '2026-12-10', doneBy: 'editor', doneByName: 'x' }));
    await assertFails(updateDoc(doc(as('expert-lawyer'), TASK), { status: 'done', doneOn: '2026-12-10', doneBy: 'someone-else', doneByName: 'x' }));
    await assertFails(updateDoc(doc(as('expert-lawyer'), TASK), { action: 'Nothing to do' }));
    await assertFails(updateDoc(doc(as('expert-lawyer'), TASK), { status: 'withdrawn' }));
  });

  it('admins read tasks but do not work on them', async () => {
    await assertSucceeds(getDoc(doc(as('editor'), TASK)));
    await assertFails(getDoc(doc(as('editor'), 'users/alice')));
  });

  it('nobody writes staff from the client', async () => {
    await assertFails(setDoc(doc(as('editor'), 'staff/alice'), { roles: ['admin'] }));
  });
});
