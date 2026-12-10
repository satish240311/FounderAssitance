import { usesEmulators } from '../lib';
import { PROGRAMME_DAYS } from '@fast-start/core';
import { ComingUp, DueList } from './DueList';
import { Header, RouteLine } from './Header';
import { NameCheckBox } from '../modules/namecheck/NameCheckBox';
import { ModuleTiles } from '../modules/Tiles';
import { ProfileBox, TrustBox } from './Panels';
import { useFounder } from './data';
import './journey.css';
import { dueHeadline, summary } from './labels';

export function Home() {
  const { plan, profile } = useFounder();
  if (!plan || !profile) return null;
  return (
    <>
      <Header>
        <div className="hd">
          <div>
            <h1>{dueHeadline(plan.dueThisWeek)}</h1>
            <p>
              Your route is planned from your profile: {summary(profile)}. You don't need to know what comes next.
              We'll tell you.
            </p>
          </div>
          <div className="stat">
            <div><b>Day {plan.day}</b>of {PROGRAMME_DAYS}</div>
            <div><b>{plan.openCount}</b>open items</div>
            <div><b>{Math.round(plan.reviewedShare * 100)}%</b>expert-reviewed</div>
          </div>
        </div>
        <RouteLine plan={plan} />
      </Header>

      <div className="wrap">
        <main>
          <DueList items={plan.items} />
          {usesEmulators && <p className="note">Local emulator data. Rules shown are simplified samples.</p>}
          <ComingUp items={plan.later} title="Coming up, once you've founded" />
        </main>
        <aside className="side">
          <ProfileBox />
          <NameCheckBox />
          <TrustBox plan={plan} />
        </aside>
      </div>

      <ModuleTiles plan={plan} />
    </>
  );
}
