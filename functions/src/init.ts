import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';

// Shared setup, imported by every function file before it defines functions.
initializeApp();
// Frankfurt, so founder data stays in the EU. Must match apps/web/src/lib/firebase.ts.
setGlobalOptions({ region: 'europe-west3', maxInstances: 10 });
export const db = getFirestore();
