import { auth, usesEmulators } from '../lib';
import { expertLabel, SAMPLE_FOUNDER_EMAIL, SAMPLE_PASSWORD, SAMPLE_STAFF } from '@fast-start/core';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import './journey.css';

// Email and password to start with. Google sign-in or email links are a provider switch in Firebase Auth.

/** A few random lowercase letters and digits. */
function randomId(n: number) {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('');
}

/** A new, valid demo account for sign-up. Local emulators only. */
function newDemoAccount() {
  return { email: `founder-${randomId(6)}@demo.test`, password: `demo-${randomId(8)}` };
}

export function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [filled, setFilled] = useState<{ email: string; password: string } | null>(null);
  const switchMode = () => {
    const next = mode === 'in' ? 'up' : 'in';
    setMode(next);
    setError('');
    if (next === 'up' && usesEmulators) {
      const account = newDemoAccount();
      setEmail(account.email);
      setPassword(account.password);
      setFilled(account);
    } else {
      setFilled(null);
    }
  };
  const demo = (e: string) => {
    setFilled(null);
    setMode('in');
    setEmail(e);
    setPassword(SAMPLE_PASSWORD);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'up') await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message.replace('Firebase: ', '') : 'Sign-in failed.');
    }
  }

  return (
    <>
      <header className="top" style={{ paddingBottom: 14 }}>
        <div className="bar"><span className="brand">Founders Journey</span></div>
      </header>
      <form className="form-page" onSubmit={submit}>
        <h1>{mode === 'in' ? 'Welcome back' : 'Start your route'}</h1>
        <p className="lead">
          From idea to running company in Munich. We tell you what's due, and experts check every step. Experts and admins sign in here too.
        </p>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={8} required
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {filled && mode === 'up' && (
          <p className="note">
            Filled in a new demo account. To sign in to it again later, use password <code>{filled.password}</code>.
          </p>
        )}
        {error && <p className="err">{error}</p>}
        <div className="actions">
          <button type="button" className="lnk" onClick={switchMode}>
            {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
          <button className="btn">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
        </div>
        {usesEmulators && (
          <div className="hint">
            Local emulators (after <code>npm run seed</code>). Fill in a demo account:
            <ul className="demo-accounts">
              <li>
                <button type="button" className="lnk" onClick={() => demo(SAMPLE_FOUNDER_EMAIL)}>Fritz Founder</button> (founder)
              </li>
              {Object.values(SAMPLE_STAFF).map((s) => (
                <li key={s.email}>
                  <button type="button" className="lnk" onClick={() => demo(s.email)}>{s.name}</button>{' '}
                  ({s.roles.includes('expert') ? s.expertise.map((e) => expertLabel(e).toLowerCase()).join(', ') : s.roles.join(', ')})
                </li>
              ))}
            </ul>
            Or create a new account to try onboarding.
          </div>
        )}
      </form>
    </>
  );
}
