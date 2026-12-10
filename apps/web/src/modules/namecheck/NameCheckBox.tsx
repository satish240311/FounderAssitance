// Area C (modules): the name and brand check panel on the home screen.
import type { CheckStatus } from '@fast-start/core';
import { httpsCallable } from 'firebase/functions';
import { useState } from 'react';
import { useFounder } from '../../journey/data';
import { functions } from '../../lib';

/** Runs the name and brand check; the result arrives through users/{uid}/nameChecks/latest. */
export function runNameCheck(name: string) {
  return httpsCallable<{ name: string }, void>(functions, 'checkName')({ name });
}

const DOT: Record<CheckStatus, string> = { clear: 'd2', warn: 'd1', conflict: 'd0', unknown: '' };

export function NameCheckBox() {
  const { profile, nameCheck } = useFounder();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!profile) return null;
  const name = profile.projectName;
  const stale = !nameCheck || nameCheck.name !== name;

  async function check() {
    setBusy(true);
    setError('');
    try {
      await runNameCheck(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The check failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="box">
      <h3>Name and brand check: {name}</h3>
      {stale ? (
        <p className="note">{busy ? 'Checking trade marks, the commercial register and domains…' : 'Not checked yet.'}</p>
      ) : (
        <ul className="checks">
          {nameCheck.results.map((r) => (
            <li key={r.id}>
              <i className={`dot ${DOT[r.status]}`} />
              {r.label}
              <span>{r.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="err">{error}</p>}
      <button className="lnk" type="button" onClick={check} disabled={busy}>
        {stale ? 'Run the check' : 'Check again'}
      </button>
    </div>
  );
}
