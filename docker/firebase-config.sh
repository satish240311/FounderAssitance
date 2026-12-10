#!/bin/sh
# Runs at container start (nginx image runs /docker-entrypoint.d/*.sh).
# Writes the public Firebase web config from Cloud Run env vars, so no config is baked into the image or repo.
# These are Firebase *web* config values (meant to be public in the browser), not secrets.
set -eu

OUT=/usr/share/nginx/html/firebase-config.js

# Escape backslashes and double quotes for a JS string.
esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }

if [ -z "${FIREBASE_PROJECT_ID:-}" ] || [ -z "${FIREBASE_API_KEY:-}" ]; then
  echo "firebase-config: FIREBASE_PROJECT_ID or FIREBASE_API_KEY is not set; sign-in will not work on this deployment." >&2
fi

cat > "$OUT" <<EOF
window.__FIREBASE_CONFIG__ = {
  apiKey: "$(esc "${FIREBASE_API_KEY:-}")",
  authDomain: "$(esc "${FIREBASE_AUTH_DOMAIN:-}")",
  projectId: "$(esc "${FIREBASE_PROJECT_ID:-}")",
  appId: "$(esc "${FIREBASE_APP_ID:-}")",
  useEmulators: "$(esc "${FIREBASE_USE_EMULATORS:-}")"
};
EOF

echo "firebase-config: wrote config for project '${FIREBASE_PROJECT_ID:-<unset>}'"
