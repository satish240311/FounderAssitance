import { auth, logAuthError, usesEmulators } from '../lib';
import { SAMPLE_PASSWORD, SAMPLE_STAFF } from '@fast-start/core';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import './journey.css';

// Email and password to start with. Google sign-in or email links are a provider switch in Firebase Auth.

/** A few random lowercase letters and digits. */
function randomId(n: number) {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('');
}

// The demo expert behind the link under the form (local emulators only, after npm run seed).
const LISA = SAMPLE_STAFF['expert-lawyer']!;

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

  async function run(action: string, fn: () => Promise<unknown>) {
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(logAuthError(action, err));
    }
  }
  const signInAs = (demoEmail: string) => run('demo sign-in', () => signInWithEmailAndPassword(auth, demoEmail, SAMPLE_PASSWORD));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(mode === 'up' ? 'sign-up' : 'sign-in', () => (mode === 'up' ? createUserWithEmailAndPassword(auth, email, password) : signInWithEmailAndPassword(auth, email, password)));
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
          <button type="button" className="lnk demo-link" onClick={() => signInAs(LISA.email)}>
            Sign in as {LISA.name}, demo expert
          </button>
        )}
      </form>
    </>
  );
}
