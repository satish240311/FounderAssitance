// Firebase web config at runtime. Empty here, so local development uses
// apps/web/.env.local or the emulators. In the Cloud Run container,
// docker/firebase-config.sh overwrites this file from FIREBASE_* environment variables.
window.__FIREBASE_CONFIG__ = window.__FIREBASE_CONFIG__ || {};
