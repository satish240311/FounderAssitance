# Founders Journey

Guides early-stage founders in Munich from idea to running company. Founders answer the onboarding questions in [content/questions.json](content/questions.json); their answers decide what they have to do (founder todos) and which experts look at their case (expert tasks). Everything founders see comes from that one file.

One web app (`apps/web`) for everyone, with one sign-in:

- **Founders** see onboarding, their plan, their todos and the experts on their case.
- **The review team** (experts and admins) also get a **Review** menu item: the `/review` section, an inbox of the tasks founders' answers created for their field. It has its own denser look. Who is on the team is stored in `staff/{uid}`, and the security rules enforce what each person can do.

## Getting started

Needs Node 22+ and Java 21+ (for the Firebase emulators; `brew install openjdk@21` works, `scripts/with-java.sh` finds it).

```bash
npm install
npm run dev     # emulators + functions watcher + the app
npm run seed    # in a second terminal: reset the emulators to demo data
```

- App: http://localhost:5173. The sign-in page has a link that signs in as Lisa Lawyer, a demo expert. The other demo accounts are in `packages/core/src/sample.ts` (password `demo-password-1`), for example the founder `jb@demo.test`.
- Emulator UI (data, users, function logs): http://localhost:4000

No real Firebase project is needed for local work: the project id `demo-fast-start` makes the emulators run offline. Data is saved to `.emulator-data/` when the emulators stop.

| Command | What |
|---|---|
| `npm test` | Rules-engine unit tests |
| `npm run test:rules` | Firestore security rules tests (starts its own emulator) |
| `npm run typecheck` | TypeScript across all packages |
| `npm run build` | Production build of the app and the functions |

## Stack

- **React + TypeScript + Vite**, React Router. Plain CSS, ported from the mockup.
- **Firebase**: Auth (email and password for now), Firestore, Cloud Functions (2nd gen, `europe-west3` Frankfurt so data stays in the EU), Hosting.
- **npm workspaces** monorepo. Vitest for tests, esbuild bundles the functions.

## Layout

The code is split into three areas so teams can work in parallel; see [docs/team-plan.md](docs/team-plan.md).

```
apps/web/src/journey   Founder journey: onboarding, home, plan, roadmap, sign-in.
apps/web/src/review    Review section for experts and admins (/review).
apps/web/src/modules   Module pages (Idea lab, Funding, Company), registered in modules/index.ts.
apps/web/src/styles    Shared styles. apps/web/src/lib: Firebase setup and live-data hooks.
packages/core          Types, reading questions.json, the plan engine, sample data. No Firebase, no React.
content/questions.json The questions, and the todos and expert actions each answer triggers.
functions/src          reminders.ts, expertTasks.ts.
firestore.rules        Who may read and write what. Tested in tests/rules.
scripts/seed           Demo data for the emulators, one file per area.
```

## How it works

**One source of content.** [content/questions.json](content/questions.json) holds the onboarding questions, and for each answer the founder todos and expert actions it triggers, plus cross rules that combine answers and the gate from the Idea to the Validate stage. There is no rule editor: change the file in a pull request. `npm test` checks it (ids, references, operators, that a todo id always means the same todo). `packages/core/src/questions.ts` reads it; it holds no content itself.

**Demo selection.** [content/demo.json](content/demo.json) lists the questions the app asks (currently 5, chosen so every expert field, two cross rules and the stage gate come up). Questions left out never show and trigger nothing. An empty list asks all of them.

**Onboarding** asks one question per screen, in file order. A question with `show_if` appears when its condition holds or when a chosen answer lists it in `show_questions`. Answers to questions that are no longer shown are dropped. Each answer is stored with the day it was given.

**The plan is computed, not stored.** `planFor()` in `packages/core/src/engine.ts` takes the founder's answers and what they marked done, and returns everything the home screen shows: todos (one per id, with every answer that asked for it), each due `due_in_days` after the answer behind it, the stage (from "Where do you stand today?", lowered when there's no proof) and what is left to pass the stage gate. The same function runs in the browser, in the review section and in the daily reminder job.

**Expert tasks.** Every expert action an answer triggers becomes one task for that field (`expertTasks/{founderUid}_{key}`), with the founder's name and email and the question and answer behind it. The `syncExpertTasks` function keeps them in step whenever a founder's answers change: new actions add tasks, open tasks the answers no longer trigger are withdrawn, and finished tasks stay. Experts see their field's tasks in `/review`, open the founder's answers and todos, contact the founder by email, and mark the task done. Founders see which fields are looking at their case.

### Firestore

| Path | Written by | Read by |
|---|---|---|
| `users/{uid}` `{ profile: { answers, answeredOn, startedOn } }` | the founder | the founder, experts |
| `users/{uid}/progress/{todoId}` `{ doneOn }` | the founder | the founder, experts |
| `expertTasks/{founderUid}_{key}` | `syncExpertTasks`; experts in that field set `status` | staff; the founder it is about |
| `staff/{uid}` `{ roles, expertise }` | admins (console for now) | staff |

## Not built yet

- **Later stages**: questions.json only covers the Idea stage. Questions for Validate and later stages will add todos to the other module pages.
- **Escalation levels**: the file's scoring (soft points, levels 0 to 3) isn't applied; every expert action is its own task. Hard triggers show their minimum level.
- **Founder names**: tasks show the account name, or the email for founders who signed up themselves.
- **Reminders** are computed every morning but only logged. Sending (e-mail via the Trigger Email extension, or push) is open.
- **Module screens** (Idea lab, Funding, Company) list the founder's steps; their own tools (interview log, angel readiness score, grant finder) are to come.
- **Sign-in** is email and password. Add Google or email links in Firebase Auth.
- **Team management** has no screen; edit `staff/{uid}` in the console.
- **Account deletion** (GDPR) needs a function that deletes `users/{uid}` and its subcollections.
- **Deploying**: create a Firebase project, put its config in `apps/web/.env.local` (`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`), set it as the default in `.firebaserc`, then `firebase deploy`.
- **Deploying to Cloud Run** (the `Dockerfile`): `.env.local` is not part of the image; the container reads `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID` and `FIREBASE_APP_ID` from the service's environment and writes them to `/firebase-config.js` at start. Without them the site falls back to emulators and sign-in fails with `auth/network-request-failed`. Use the script: `cp .env.cloudrun.example .env.cloudrun`, fill it in (git ignores it), then `./scripts/deploy-cloudrun.sh` to build and deploy, or `./scripts/deploy-cloudrun.sh --env-only` to only set the values on the running service. In the Firebase console, enable Email/Password sign-in and add the Cloud Run domain under Authentication → Settings → Authorized domains. The demo accounts exist only in the emulators: create real users in Firebase Authentication, add `staff/{uid}` for experts, and deploy the backend with `firebase deploy --only firestore,functions` (Blaze plan).
