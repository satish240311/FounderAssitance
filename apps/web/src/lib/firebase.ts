import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';

// Where the Firebase config comes from, first match wins:
// 1. /firebase-config.js, written at container start from FIREBASE_* env vars (Cloud Run, see docker/firebase-config.sh).
// 2. VITE_FIREBASE_* from apps/web/.env.local at build time (see README).
// 3. Neither: the local emulators of the "demo-fast-start" project.

interface RuntimeConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  useEmulators?: string;
}

declare global {
  interface Window {
    __FIREBASE_CONFIG__?: RuntimeConfig;
  }
}

const env = import.meta.env;
const runtime: RuntimeConfig = (typeof window !== 'undefined' && window.__FIREBASE_CONFIG__) || {};
/** First non-empty value. */
const pick = (...values: (string | undefined)[]) => values.find((v) => v && v.trim())?.trim();

const projectId = pick(runtime.projectId, env.VITE_FIREBASE_PROJECT_ID) ?? 'demo-fast-start';
const authDomain = pick(runtime.authDomain, env.VITE_FIREBASE_AUTH_DOMAIN) ?? `${projectId}.firebaseapp.com`;

export const app = initializeApp({
  apiKey: pick(runtime.apiKey, env.VITE_FIREBASE_API_KEY) ?? 'demo-key',
  authDomain,
  projectId,
  appId: pick(runtime.appId, env.VITE_FIREBASE_APP_ID),
});

export const auth = getAuth(app);
export const db = getFirestore(app);
/** Frankfurt, so founder data stays in the EU. Must match the region in functions/src. */
export const functions = getFunctions(app, 'europe-west3');

export const usesEmulators =
  projectId.startsWith('demo-') || pick(runtime.useEmulators, env.VITE_USE_EMULATORS) === 'true';

const host = typeof location !== 'undefined' ? location.hostname : 'localhost';
const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host);

/**
 * True when a deployed site has no Firebase config and would try to reach emulators
 * that don't exist there. Every auth call would fail with auth/network-request-failed.
 */
export const missingConfig = usesEmulators && !isLocalHost;

if (missingConfig) {
  console.error(
    `[firebase] No Firebase config on ${host}: falling back to project "${projectId}" and local emulators, so sign-in will fail. ` +
      'Set FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID and FIREBASE_APP_ID on the Cloud Run service, ' +
      'or build with VITE_FIREBASE_* in apps/web/.env.local.',
  );
} else if (usesEmulators) {
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
  connectFunctionsEmulator(functions, host, 5001);
}

/**
 * Logs a failed auth call with enough context to debug it (never the API key or password)
 * and returns a message to show the person signing in.
 */
export function logAuthError(action: string, err: unknown): string {
  const code = (err as { code?: string } | null)?.code ?? 'unknown';
  console.error(`[auth] ${action} failed: ${code}`, {
    projectId,
    authDomain,
    usesEmulators,
    missingConfig,
    online: typeof navigator !== 'undefined' ? navigator.onLine : undefined,
    error: err,
  });

  if (missingConfig) return "Sign-in isn't set up on this site yet. The details are in the browser console for the team.";
  switch (code) {
    case 'auth/network-request-failed':
      return "We couldn't reach the sign-in service. Check your connection and try again.";
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "That email and password don't match. Check both, or create an account.";
    case 'auth/email-already-in-use':
      return 'There is already an account with this email. Sign in instead.';
    case 'auth/weak-password':
      return 'Choose a password with at least 8 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes, then try again.';
    case 'auth/operation-not-allowed':
      return "Email sign-in isn't enabled for this site yet. Please tell the team.";
    default:
      return err instanceof Error ? err.message.replace('Firebase: ', '') : 'Sign-in failed. Try again.';
  }
}
