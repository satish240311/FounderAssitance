## What and why

<!-- What changes for founders or experts, and why. Link the task in docs/team-plan.md or the issue. -->

## Area

- [ ] A: founder journey
- [ ] B: trust and content
- [ ] C: modules
- [ ] Shared files (routes, base styles, types, firestore.rules, dependencies): the owning pair is asked to review

## Checks

- [ ] `npm run typecheck` and `npm test` pass (CI runs them too)
- [ ] `npm run test:rules` passes, if `firestore.rules` or data shapes changed
- [ ] Checked in the browser with the demo accounts (`npm run seed`)
- [ ] Text founders read follows the voice guidelines in CLAUDE.md (reviewed by the non-technical partner)
- [ ] Founder-facing guidance still comes only from `content/questions.json`, and an expert in the field reviewed changes to it
