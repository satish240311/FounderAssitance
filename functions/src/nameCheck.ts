// Area C (modules).
import type { CheckResult, NameCheck } from '@fast-start/core';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { db } from './init';

// Name and brand check. Domains are checked live over RDAP; the registers are placeholders
// until we pick providers. Each check fails soft: a broken source shows as "unknown", never as clear.

/** Checks trade marks, the commercial register and domains for a founder's project name. */
export const checkName = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const name = typeof req.data?.name === 'string' ? req.data.name.trim() : '';
  if (name.length < 2 || name.length > 80) throw new HttpsError('invalid-argument', 'Name must be 2 to 80 characters.');
  const result: NameCheck = { name, checkedAt: new Date().toISOString(), results: await runNameChecks(name) };
  await db.doc(`users/${uid}/nameChecks/latest`).set(result);
});

export async function runNameChecks(name: string): Promise<CheckResult[]> {
  return Promise.all([dpma(name), euipo(name), commercialRegister(name), domains(name)]);
}

async function dpma(_name: string): Promise<CheckResult> {
  // TODO: DPMAregister has no public search API. Options: a trade mark data vendor, or a lawyer
  // checks it by hand (the "trademark-lawyer" rule already routes founders there).
  return { id: 'dpma', label: 'German trade marks (DPMA)', status: 'unknown', detail: 'Not connected yet' };
}

async function euipo(_name: string): Promise<CheckResult> {
  // TODO: EUIPO offers a trade mark search API (registration with EUIPO needed).
  return { id: 'euipo', label: 'EU trade marks (EUIPO)', status: 'unknown', detail: 'Not connected yet' };
}

async function commercialRegister(_name: string): Promise<CheckResult> {
  // TODO: handelsregister.de has no official API; look at commercial data providers.
  return { id: 'register', label: 'Commercial register', status: 'unknown', detail: 'Not connected yet' };
}

/** "Fotobeleg GmbH" -> "fotobeleg-gmbh"; umlauts spelled out as DENIC does for ASCII names. */
export function domainLabel(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** true: registered, false: free, null: could not tell. RDAP answers 404 for unregistered names. */
async function registered(url: string): Promise<boolean | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { accept: 'application/rdap+json' } });
    if (res.status === 404) return false;
    if (res.ok) return true;
    return null;
  } catch {
    return null;
  }
}

async function domains(name: string): Promise<CheckResult> {
  const label = domainLabel(name);
  const [de, com] = await Promise.all([
    registered(`https://rdap.denic.de/domain/${label}.de`),
    registered(`https://rdap.verisign.com/com/v1/domain/${label}.com`),
  ]);
  const word = (taken: boolean | null) => (taken === null ? 'unknown' : taken ? 'taken' : 'free');
  const status = de === null || com === null ? 'unknown' : de && com ? 'conflict' : de || com ? 'warn' : 'clear';
  return { id: 'domains', label: 'Domains', status, detail: `.de ${word(de)}, .com ${word(com)}` };
}
