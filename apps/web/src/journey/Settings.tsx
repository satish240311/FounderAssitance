// Area A (founder journey): the founder's settings, reached from the initials in the header.
import { signOut } from 'firebase/auth';
import { auth } from '../lib';
import { Header, PageTitle } from './Header';
import { AnswersBox } from './Panels';
import { useFounder } from './data';
import './journey.css';

export function Settings() {
  const { user } = useFounder();
  return (
    <>
      <Header><PageTitle title="Settings" lead="Your answers from onboarding. Change them any time; your plan and the experts' list update with them." /></Header>
      <div className="wrap single">
        <main className="side">
          <AnswersBox />
          <div className="box">
            <h3>Account</h3>
            <p className="note">Signed in as {user.email}.</p>
            <button className="lnk" type="button" onClick={() => signOut(auth)}>Sign out</button>
          </div>
        </main>
      </div>
    </>
  );
}
