# Team plan

How we split the work so that 2 to 3 pairs can build Founders Journey in parallel without stepping on each other. Each pair has a technical and a non-technical person. Read [CLAUDE.md](../CLAUDE.md) first for what the app is and how it should feel.

## The idea

We split by **area of the product**, and each area owns its own folders. A pair only edits its own folders. When it needs something from another area, it asks the owning pair, through a small PR or an issue, rather than editing their files.

| Area | What it's about | Owns (folders and files) |
|---|---|---|
| **A. Founder journey** | Onboarding, home, plan, route, reminders: everything that makes the app proactive | `apps/web/src/journey/`, `apps/web/src/styles/`, `packages/core/src/engine.ts`, `packages/core/src/profile.ts`, `functions/src/reminders.ts`, `scripts/seed/journey.ts` |
| **B. Trust and content** | The expert inbox, the questions and what they trigger, security rules | `apps/web/src/review/`, `content/questions.json`, `packages/core/src/questions.ts`, `packages/core/src/experts.ts`, `functions/src/expertTasks.ts`, `firestore.rules`, `tests/rules/`, `scripts/seed/trust.ts` |
| **C. Modules** | The module pages and their tools: Idea lab, Funding (angels, grants), Company paperwork | `apps/web/src/modules/` |

**With two teams:** Team 1 takes A and the Idea lab, Team 2 takes B, the name check and Funding. Company paperwork is mostly rules, so it goes to whoever has capacity, and it's written as content in B's review section.

**Shared files** have one owner, and others only ask for changes:

| File | Owner | Why it's shared |
|---|---|---|
| `apps/web/src/main.tsx` (routes) | A | Module routes come from the registry in `src/modules/index.ts`; this file rarely changes |
| `apps/web/src/styles/base.css` (colours, type, buttons) | A | Each area keeps its own CSS file next to its screens |
| `packages/core/src/types.ts` | nobody | Only re-exports `profile.ts`, `questions.ts`, `experts.ts` |
| `functions/src/index.ts`, `scripts/seed.ts` | nobody | Only list each area's functions and seed files; add a line for yours |
| `firestore.rules` | B | One file by Firebase design; each area has a marked block |
| `package.json`, `package-lock.json` | whoever adds a dependency, in a separate PR | Lockfile conflicts are the worst kind |

GitHub can enforce this. `.github/CODEOWNERS` lists the paths per area. Add your GitHub usernames there and uncomment the lines, and GitHub asks the owning pair to review any PR that touches their files.

### How areas talk to each other

- **Modules show the founder's todos for their stages** (`stages` in the module definition). Todos come from `content/questions.json`, never from module code.
- **Modules register themselves** in `apps/web/src/modules/index.ts`. The routes and the menu read that list.
- **Content** lives in `content/questions.json`, and `npm test` checks it: ids, references in conditions, operators, and that a todo id always means the same todo.

## Sprint 0: make the split real (done)

Done 2026-12-10:
- [x] Screens moved into area folders: `src/journey/` (A), `src/review/` (B), `src/modules/` (C).
- [x] Styles split: `styles/base.css` plus `journey.css`, `review.css` and `modules.css` next to their screens.
- [x] Module registry: routes, menu items and home tiles come from `src/modules/index.ts`. Each module has its own folder with a stub page.
- [x] Module facts: `users/{uid}/facts/{module}` feeds the rules engine, and conditions can compare numbers (`at least`, `at most`).
- [x] Types split into `profile.ts`, `rules.ts` and `modules.ts`.
- [x] Rule content moved to `content/rules/*.json`, with a test that checks it.
- [x] Cloud Functions split into one file per area, and the seed into `scripts/seed/<area>.ts`.
- [x] `CODEOWNERS` (to be completed with usernames), a pull request template, and CI on GitHub Actions (typecheck, tests, rules tests, build).

Still open:
- [ ] **Decide the UI language** (English, German or both) before the teams start building screens. Adding translation later touches every screen in every area at once. If both: add a small `t()` helper and per-area message files first.
- [ ] Fill in `CODEOWNERS` with GitHub usernames.
- [ ] Protect `main` on GitHub: require a pull request and green CI before merging.

## Area A: Founder journey

**Goal:** a founder signs up, answers questions, and within two minutes knows exactly what to do this week, then keeps getting nudged at the right time.

Technical:
- [ ] Onboarding: add the questions the new rules need (see "Refine now" below), with a one-line "why we ask" for each.
- [ ] Plan pace: date items by the founder's available time (side project vs full-time), not one fixed schedule.
- [ ] "Not now" and "Not relevant for me" on each item, with an optional reason. Reasons go to the rule's expert as feedback.
- [ ] Empty, loading and error states for every screen; "Nothing due this week" says what comes next.
- [ ] Reminders: send the morning digest by email (Firebase "Trigger Email" extension), with a weekly default and a per-founder setting.
- [ ] "What changed": when a rule a founder depends on gets a new version, show it on the home screen.
- [ ] Phone layout pass, and an accessibility pass (keyboard, screen reader, contrast).
- [ ] Easier sign-in: Google sign-in and email links.

Non-technical:
- [ ] Interview 5 to 8 first-time founders in Munich: what was overwhelming, what did they wish someone had told them, and when?
- [ ] Test onboarding and the home screen with 5 founders (watch them use it, don't explain), and turn findings into issues.
- [ ] Own the copy on journey screens: titles, empty states, reminder emails, following the voice guidelines in CLAUDE.md.
- [ ] Define the reminder rhythm: what gets an email, how often, and what never does.

## Area B: Trust and content

**Goal:** a growing set of correct, current rules, written and approved by real experts, with an expert workflow they enjoy using.

Technical:
- [ ] Team management screen in `/review/team`: invite an expert by email, set roles and fields (admins only, through a function).
- [ ] Re-review reminders for experts (weekly email of rules due), and a one-click "still correct" confirmation.
- [ ] Item feedback inbox: "not relevant" reasons and founder questions, grouped per rule.
- [ ] Ask an expert: a founder asks a question on an item, it lands in the expert queue, and the answer shows on the item. The mockup already promises this ("Two questions are waiting for you").
- [ ] Diff view between versions, and a full version history per rule.
- [ ] Account deletion and data export for founders (GDPR), as functions.

Non-technical:
- [ ] Recruit the first experts: one lawyer, one tax advisor, one angel investor, one data privacy expert. Agree how much of their time we need and what they get for it.
- [ ] With them, write the first 30 rules for the most common route (solo technical founder, no company, Munich, savings), from idea to first hire. Content goes into `content/rules/` or the review section.
- [ ] Define the review standard: what an expert checks, how often each type of rule is re-reviewed, and what happens when experts disagree.
- [ ] Legal check of our own positioning. Have a lawyer confirm how we must word and offer this guidance, given the German rules on legal and tax advice (Rechtsdienstleistungsgesetz, Steuerberatungsgesetz). Add disclaimers, a privacy policy and terms.

## Area C: Modules

**Goal:** the tiles become real tools that do part of the work for the founder, and feed facts back into the plan.

Technical:
- [ ] Idea lab: interview log (who, when, top problem quote), writes `interviewsLogged` as a fact, and a "commit or stop" decision screen after 10 interviews.
- [ ] Funding: a list of grants and programmes with eligibility checked against the profile ("you qualify now", "unlocks after founding").
- [ ] Funding: an angel readiness check, a short self-assessment that produces a score and the next step.
- [ ] Company: a founding checklist with documents to prepare per step (notary appointment, bank account, registrations), linked to the matching rules.
- [ ] Name check: connect real sources for DPMA, EUIPO and the commercial register (see `functions/src/nameCheck.ts`), and add a "check another name" option.

Non-technical:
- [ ] List the grants and programmes relevant to Munich founders, with eligibility, amounts, deadlines and a contact person each. They become rules, reviewed by B's experts.
- [ ] Research name-check providers: options, cost and data quality for trade marks and the commercial register, then pick one.
- [ ] Interview 3 angels from local networks: what do they want to see from a first-time founder? This shapes the readiness check.
- [ ] Write the interview guide shown in the Idea lab: good questions, and mistakes to avoid.

## Working agreements

- Branch per task (`a/onboarding-pace`, `b/expert-invites`, `c/interview-log`), a PR into `main`, and a review by your partner plus the owner of any shared file you touched.
- Small PRs, merged often (at least every two days). Rebase on `main` before opening.
- Contracts between areas are types in `packages/core` and Firestore paths. Change them in a PR of their own, announced to the other pairs.
- The non-technical person reviews every PR that changes what founders read, against the voice guidelines.
- Weekly 30-minute sync with all pairs: demo, what's next, which contracts change.

## Refine now (before or alongside Sprint 0)

The highest-value gaps in the current version:

1. **Onboarding misses questions that change the route a lot.** Examples:
   - Do you have a job, and does your employer know? A side business may need the employer's consent.
   - Are you an EU citizen? Others need a residence permit that allows self-employment.
   - Are you at a university? That opens programmes like EXIST and the university incubators.
   - Do you receive unemployment benefit? That affects start-up support from the employment agency.
   - B2B or B2C? That matters for VAT and for the privacy rules.

   Each needs an expert-reviewed rule behind it, or we don't ask.
2. **Rule content is placeholder.** The sample rules and due dates are made up. Real content with real experts (B) matters more than any feature.
3. **Fixed timing doesn't fit overloaded people.** Add pace by available time, plus "not now" and "not relevant", so the plan bends instead of piling up overdue items.
4. **The "proactive" promise isn't kept yet.** Reminders are only logged. Even a simple weekly email makes the product feel alive.
5. **Legal positioning.** Rule-based guidance on legal and tax topics touches regulated advice in Germany. Get this checked before real founders use it; it may shape the product, not just the disclaimer.
6. **Language.** Munich founders are German and international. Decide before the teams build screens (see Sprint 0).
7. **The questions promise.** The home screen promises "a lawyer has questions for you", but there is no way to ask or answer yet. Either build Ask an expert early, or change the copy.

## Changed 2026-12-10: questions.json replaces the rule editor

The rule editor, drafts, approvals, `publishedRules`, the `reviewRule` function, the name check and module facts are gone. Content comes only from `content/questions.json`; the review section is now the experts' inbox. Some tasks above still talk about rules, the review queue or the name check: read them as "questions and what they trigger" and re-plan them at the next sync.
