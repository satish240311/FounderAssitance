import { describe, expect, it } from 'vitest';
import { FACT_NAMES } from './engine';
import { CONTENT_RULES } from './sample';
import { EXPERT_DOMAINS, STAGES, TRACKS } from './types';

// Checks content/rules/*.json, which people edit by hand. Run with `npm test`.

const ids = CONTENT_RULES.map((r) => r.id);

describe.each(CONTENT_RULES.map((r) => [r.id, r] as const))('rule %s', (id, r) => {
  it('has a usable id, title and explanation', () => {
    expect(id).toMatch(/^[a-z0-9-]{3,}$/);
    expect(r.title.trim()).not.toBe('');
    expect(r.why.trim()).not.toBe('');
  });

  it('uses known tracks, stages, fields and facts', () => {
    expect(TRACKS).toContain(r.track);
    expect(STAGES.map((s) => s.id)).toContain(r.stage);
    expect(Object.keys(EXPERT_DOMAINS)).toContain(r.domain);
    for (const c of r.when) expect(FACT_NAMES).toContain(c.fact);
  });

  it('only waits for rules that exist', () => {
    for (const a of r.after) expect(ids).toContain(a);
  });

  it('has a valid due date and review interval', () => {
    if (r.due.kind === 'date') expect(r.due.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    else expect(r.due.days).toBeGreaterThanOrEqual(0);
    expect(r.reviewEveryDays).toBeGreaterThanOrEqual(7);
  });
});

it('rule ids are unique across all content files', () => {
  expect(new Set(ids).size).toBe(ids.length);
});
