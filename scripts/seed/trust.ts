// Area B (trust and content): the review team, published rules with their review log, and work in progress.
import { samplePublishedRules, SAMPLE_STAFF, type ReviewLogEntry, type RuleContent, type RuleDraft } from '@fast-start/core';
import type { SeedContext } from './context';

export async function seed({ db, batch, day, at, user }: SeedContext) {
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
}
