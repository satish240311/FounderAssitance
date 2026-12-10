// Area A (founder journey).
import { planFor, today, type Profile, type Progress } from '@fast-start/core';
import { logger } from 'firebase-functions/v2';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from './init';

/**
 * The proactive part: every morning, find what is about to be due for each founder.
 * TODO: send it (e-mail via the "Trigger Email" extension, or push), and remember what was sent.
 */
export const dailyReminders = onSchedule({ schedule: 'every day 07:00', timeZone: 'Europe/Berlin' }, async () => {
  const day = today();
  // TODO: paginate once there are more than a few thousand founders.
  const users = await db.collection('users').get();
  for (const u of users.docs) {
    const profile = u.get('profile') as Profile | undefined;
    if (!profile?.answers) continue;
    const progress = await u.ref.collection('progress').get();
    const plan = planFor({ profile, progress: Object.fromEntries(progress.docs.map((d) => [d.id, d.data() as Progress])) }, day);
    const soon = plan.items.filter((i) => !i.doneOn && (i.urgency === 'urgent' || i.urgency === 'overdue'));
    if (soon.length) logger.info('reminder', { uid: u.id, items: soon.map((i) => i.id) });
  }
});
