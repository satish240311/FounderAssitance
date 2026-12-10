# Fast Start

Guides early-stage founders in Munich from idea to running company. The app tells founders what is due, based on rules that practitioners (lawyers, tax advisors, angel investors, data privacy experts, tech leads) write and approve. Founders only ever see approved rules.

One web app (`apps/web`) for everyone, with one sign-in:

- **Founders** see onboarding, their plan, the checklist and the name check.
- **The review team** (experts and admins) also get a **Review** menu item: the `/review` section, where they write rules, review them and re-review them on schedule. It has its own denser look. Who is on the team is stored in `staff/{uid}`, and the security rules enforce what each person can do.

## Getting started

Needs Node 22+ and Java 21+ (for the Firebase emulators; `brew install openjdk@21` works, `scripts/with-java.sh` finds it).

```bash
npm install
npm run dev     # emulators + functions watcher + the app
npm run seed    # in a second terminal: reset the emulators to demo data
```

- App: http://localhost:5173. The sign-in page has links that fill in the demo founder or a demo review team member.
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
apps/web/src/modules   Module tools (Idea lab, Funding, Company, name check), registered in modules/index.ts.
apps/web/src/styles    Shared styles. apps/web/src/lib: Firebase setup and live-data hooks.
packages/core          Types, the rules engine, sample data. No Firebase, no React.
content/rules          Rule content as JSON, one file per track.
functions/src          reminders.ts, reviewRule.ts, nameCheck.ts.
firestore.rules        Who may read and write what. Tested in tests/rules.
scripts/seed           Demo data for the emulators, one file per area.
```

## How it works

**The plan is computed, not stored.** `planFor()` in `packages/core/src/engine.ts` takes the founder's profile, the published rules, what they have marked done and the latest name check, and returns everything the home screen shows: due items, the route, counts, "coming up". The same function runs in the browser and in the daily reminder job, so they always agree.

**A rule** says what to do, why, for whom (`when`: conditions on facts such as `company is none` or `idea.interviewsLogged at least 10`), after what (`after`: other rules), when it's due (fixed date, N days after start, or N days after founding), and which field of expert must review it. Titles can use `{projectName}` and `{city}`.

**Review flow** (the trust promise):

1. An expert writes or changes a rule in the review section (`rules/{id}`). Any expert may edit any rule. Every save bumps `revision`.
2. They send it for review.
3. Another expert in the rule's field approves or requests changes. This runs in the `reviewRule` function, which checks that the expert has that field, did not make the last change, and approves the exact revision they saw.
4. Approval copies the rule to `publishedRules/{id}` with the reviewer's name and the next review date, and appends to the `reviews` log with the approved text.
5. Rules due for re-review show up in the queue; founders see the share of their plan with a current review.

### Firestore

| Path | Written by | Read by |
|---|---|---|
| `users/{uid}` `{ profile }` | the founder | the founder |
| `users/{uid}/progress/{ruleId}` `{ doneOn }` | the founder | the founder |
| `users/{uid}/nameChecks/latest` | `checkName` | the founder |
| `users/{uid}/facts/{module}` (e.g. `{ interviewsLogged: 6 }`) | the founder, through a module | the founder; rules read it as `module.name` |
| `publishedRules/{id}` | `reviewRule` | any signed-in user |
| `rules/{id}` (working copies) | experts | staff |
| `reviews/{auto}` (audit log) | `reviewRule` | staff |
| `staff/{uid}` `{ roles, expertise }` | admins (console for now) | staff |

## Not built yet

- **Name check sources**: domains are checked live over RDAP; DPMA, EUIPO and the commercial register are placeholders (see `functions/src/nameCheck.ts` for options).
- **Reminders** are computed every morning but only logged. Sending (e-mail via the Trigger Email extension, or push) is open.
- **Module screens** (Idea lab, Funding, Company) list the founder's steps; their own tools (interview log, angel readiness score, grant finder) are to come.
- **Sign-in** is email and password. Add Google or email links in Firebase Auth.
- **Team management** has no screen; edit `staff/{uid}` in the console.
- **Account deletion** (GDPR) needs a function that deletes `users/{uid}` and its subcollections.
- **Deploying**: create a Firebase project, put its config in `apps/web/.env.local` (`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`), set it as the default in `.firebaserc`, then `firebase deploy`.
