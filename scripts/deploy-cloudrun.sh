#!/bin/sh
# Deploy the web app to Cloud Run with the Firebase settings it needs.
#
#   cp .env.cloudrun.example .env.cloudrun   # once, then fill it in
#   ./scripts/deploy-cloudrun.sh             # build from source and deploy
#   ./scripts/deploy-cloudrun.sh --env-only  # only set the Firebase settings on the running service (no rebuild)
#
# Without these settings the deployed site falls back to the local emulators and
# sign-in fails with auth/network-request-failed (see apps/web/src/lib/firebase.ts).
set -eu
cd "$(dirname "$0")/.."

ENV_FILE=${ENV_FILE:-.env.cloudrun}
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE. Run: cp .env.cloudrun.example $ENV_FILE  and fill in the values." >&2
  exit 1
fi
set -a; . "./$ENV_FILE"; set +a

missing=""
for v in GCP_PROJECT REGION SERVICE FIREBASE_API_KEY FIREBASE_AUTH_DOMAIN FIREBASE_PROJECT_ID FIREBASE_APP_ID; do
  eval "val=\${$v:-}"
  [ -n "$val" ] || missing="$missing $v"
done
if [ -n "$missing" ]; then
  echo "Empty in $ENV_FILE:$missing" >&2
  exit 1
fi
case "$FIREBASE_PROJECT_ID" in demo-*) echo "FIREBASE_PROJECT_ID starts with demo-: that is the offline emulator project, not a real one." >&2; exit 1;; esac

VARS="FIREBASE_API_KEY=$FIREBASE_API_KEY,FIREBASE_AUTH_DOMAIN=$FIREBASE_AUTH_DOMAIN,FIREBASE_PROJECT_ID=$FIREBASE_PROJECT_ID,FIREBASE_APP_ID=$FIREBASE_APP_ID"

if [ "${1:-}" = "--env-only" ]; then
  gcloud run services update "$SERVICE" --project "$GCP_PROJECT" --region "$REGION" --update-env-vars "$VARS"
else
  gcloud run deploy "$SERVICE" --project "$GCP_PROJECT" --region "$REGION" --source . \
    --allow-unauthenticated --port 8080 --set-env-vars "$VARS"
fi

URL=$(gcloud run services describe "$SERVICE" --project "$GCP_PROJECT" --region "$REGION" --format 'value(status.url)')
echo
echo "Deployed: $URL"
echo "Check:    curl -s $URL/firebase-config.js   (should show your project id, not empty strings)"
echo "Then in the Firebase console: Authentication > Sign-in method > enable Email/Password,"
echo "and Authentication > Settings > Authorized domains > add ${URL#https://}"
