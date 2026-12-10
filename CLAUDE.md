# Founders Journey

Founders Journey guides first-time founders in Munich from an idea to a running company. Founders answer a few onboarding questions. The app then tells them what is due, when, and why, based on rules that practitioners write and approve: lawyers, tax advisors, angel investors, data privacy experts and tech leads. Founders never have to know what comes next. That is our job.

The promise that sets us apart: **everything a founder sees was checked by a human expert in that field.** Protect it in every change.

## Who we build for

First-time founders, often solo, often next to a job. They have too much on their plate and don't know what they need: which legal form to pick, when to register a trade, which grant fits, what an angel will ask. They are capable people who are new to this. They are not beginners at life.

What they need from us:
- **Less to think about.** A short list of what matters now, not everything that could matter.
- **Clear next steps.** What to do, by when, and why. Concrete enough to act on today.
- **Confidence.** To know the advice is right for their situation and was checked by someone who knows.

## UI guidelines (founder screens)

**One thing at a time.**
- Each screen has one main action. Secondary actions look secondary.
- The home screen answers "what do I do this week?" before anything else.
- Onboarding asks one question per screen. Every answer can be changed later, and we say so.

**Show what's due now; hold back the rest.**
- Items appear when they apply and when their prerequisites are done (`after` in a rule). Don't show locked or far-future work as open tasks.
- Later steps go under "Coming up", collapsed into one line each.
- If a screen needs more than roughly five open items to make sense, rethink the screen before adding scroll.

**Every item answers four questions**, in this order:
1. **What to do**: the title, starting with a verb. "Decide between UG and GmbH", not "Legal form".
2. **By when**: a real date ("Fri 12 Dec"). "Week 1" only for steps that wait on an event.
3. **Why**: one or two sentences behind "Why this is due". Name the consequence: what it unlocks, or what goes wrong without it.
4. **Who checked it**: reviewer, field, date. Always visible, never hidden in a tooltip.

**Never leave them stuck.**
- Every state has a next step: empty states say what happens next ("Nothing due this week. Next: …"), errors say what to try.
- When something waits on us or an expert (name check, lawyer review), say who has the ball and when they'll hear back.

**Urgency is rare and honest.**
- Coral only for overdue or due within 3 days, amber for the next three weeks, green for on track. Colour never stands alone; pair it with a date or word.
- No red badges, counters or streaks to create pressure. If everything is urgent, nothing is.

**Ask only what a rule needs.**
- Every onboarding question maps to a fact the rules engine uses (`buildFacts`). No fact, no question. This also keeps us GDPR-lean.
- Explain non-obvious questions in one line ("Registrations, taxes and grants depend on your city and state.").

**Basics:**
- Touch targets of at least 40px, visible focus, and support for reduced motion.
- On phones: route, then the due list, then the rest.
- Dates in en-GB format ("12 Dec 2026"). Amounts as "€25,000".

The review section (`/review`) is for staff and is deliberately denser: tables, forms, a sidebar. These guidelines are about founder-facing screens. They do apply to the *text of rules* that editors write there, because founders read it.

## Voice

Write like an experienced coach who has been through it: calm, direct, warm, specific. We respect founders' intelligence and don't assume their knowledge.

- **Talk to them.** "You", active voice, short sentences.
- **Say what to do, then why.** Lead with the action. Keep the reasoning to what helps them decide.
- **Be specific.** Numbers, dates, names of forms and offices. "Send the tax registration questionnaire through ELSTER within a month of starting" beats "Handle your tax registration".
- **Assume competence, explain the unfamiliar.** German terms they will meet (Gewerbeanmeldung, Kleinunternehmerregelung, Handelsregister) are fine. Explain each in plain words the first time.
- **Give permission to ignore things.** Telling them what can wait is as valuable as telling them what's due. "This can wait until you've founded."
- **Be honest about uncertainty.** If a programme may end or a rule is unclear, say so and say what we'll do: "A successor hasn't been announced yet. We'll update this item as soon as there is news."
- **Acknowledge the load without drama.** Calm, not cheerful. No hype, no exclamation marks, no emoji in the product.

Avoid:

| Don't | Why | Instead |
|---|---|---|
| "Simply register your trade." / "Just…" / "It's easy!" | Belittles. It isn't simple to them. | "Register your trade with the city. You can do it online." |
| "Don't worry!" | Dismisses a real concern. | Say what makes it manageable: "You can change this later: a UG can become a GmbH." |
| "Great job! 🎉" | Patronising, noisy. | Quiet confirmation: tick it off, update the route. |
| "You must…" / "Failure to comply…" | Lecturing, scary. | Name the consequence plainly: "Without it you can't invoice." |
| "Optimize your go-to-market motion" | Jargon they don't use. | "Find your first ten customers." |
| "As a beginner, you…" | Labels them. | Address the situation, not the person. |

## Product rules for code changes

- **One source of content.** Founder todos, expert actions and the onboarding questions come only from `content/questions.json`. Changes to it go through a pull request that an expert in the affected field reviews. Don't add another source of founder-facing guidance, and don't hard-code content in components.
- **The plan is computed, not stored.** `planFor()` in `packages/core/src/engine.ts` derives everything from the founder's answers and progress. Store facts once (the answers with their dates, `doneOn`); derive todos, dates, stage and status. Expert tasks are the exception, because experts work on them: only the `syncExpertTasks` function creates or withdraws them.
- **New behaviour belongs in the questions, not code.** Before adding founder-facing logic in a component, check whether it's an answer, a todo, a cross rule or a gate in `content/questions.json` that an expert should own.
- **Keep it simple.** One web app, one Firebase project, few dependencies. Prefer plain CSS and small components over new libraries.
- **EU data.** Functions run in `europe-west3`. Don't add services that move founder data outside the EU without discussing it.

## Project map

The code is split into three areas, each owned by one team (see `docs/team-plan.md` and `.github/CODEOWNERS`). Stay inside the area you're working on; for anything in another area, say so instead of editing it.

```
apps/web/src/journey   A: onboarding, home, plan, roadmap, sign-in, header (+ journey.css)
apps/web/src/review    B: the review section at /review (+ review.css)
apps/web/src/modules   C: one folder per module, registered in modules/index.ts (routes, menu)
apps/web/src/styles    Shared basics (base.css). apps/web/src/lib: Firebase setup and live-data hooks.
packages/core          Pure TypeScript: engine.ts and profile.ts (A), questions.ts and experts.ts (B).
content/questions.json Questions, todos, expert actions, cross rules, stage gate. Checked by npm test.
functions/src          One file per area: reminders.ts (A), expertTasks.ts (B).
firestore.rules        Access rules with a block per area. Change together with tests/rules.
scripts/seed/          Demo data per area; scripts/seed.ts runs them.
```

Module pages show the founder's todos for their stages (`stages` in each module's definition).

## Commands

```bash
npm run dev          # emulators + functions watcher + app on http://localhost:5173
npm run seed         # reset emulator data (second terminal)
npm test             # rules-engine tests
npm run test:rules   # Firestore security rules tests (starts its own emulator; stop npm run dev first)
npm run typecheck
npm run build
```

Before calling a change done: `npm run typecheck`, `npm test`, and `npm run test:rules` when `firestore.rules` or data shapes change. For UI changes, check the screen in the browser with the demo founder (jb@demo.test, password demo-password-1). The sign-in page has a link that signs in as Lisa Lawyer, a demo expert.
