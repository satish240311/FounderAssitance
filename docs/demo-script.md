# Demo script: two minutes

One story, two people: Fritz, a first-time founder, and Lisa, the lawyer on our expert team. The audience sees a founder get a clear plan, then watches a single answer change both the plan and an expert's inbox.

About 300 spoken words. **Say** is spoken. **Do** is what the person at the keyboard does at the same time.

## Before you start (5 minutes)

1. `npm run dev`, then `npm run seed`. Reseed before every run: the demo changes Fritz's answers.
2. **Window 1** (normal): http://localhost:5173. Sign in as **Fritz Founder** (demo account button). Leave it on Home.
3. **Window 2** (private window, so the sign-in is separate): http://localhost:5173. Sign in as **Lisa Lawyer**. Leave it on the Inbox. It should show **Open (1)**.
4. Put Window 1 in front. Zoom the browser to about 125% so the room can read it.

## The script

### 0:00 to 0:15: the problem

**Say:** "A first-time founder in Munich has a job, an idea and a hundred open questions. Do I have to tell my employer? Which legal form? When do I talk to angels? They don't need more information. They need to know what to do this week, and that someone who knows has checked it."

**Do:** nothing yet. Window 1 on Home.

### 0:15 to 0:45: the founder's plan

**Say:** "This is Fritz, ten days in. He answered five questions. From those, Founders Journey built his plan: four things due this week, each with a real date. Here's his route from idea to going live, and what stands between him and the next stage."

**Do:** point at the headline, the route, then the "To move on to Validate" panel.

**Say:** "Every step says why. This one is due because he told us he only has an idea so far. And on the right: five experts are on his case. Not a directory to browse. Each one was brought in by a specific answer."

**Do:** open "What to do and why" on *Write the one-page hypothesis sheet*. Point at "Experts on your case".

### 0:45 to 1:15: one answer changes the plan

**Say:** "Now Fritz realises his idea overlaps with his employer's business. That's a real risk, and most founders don't know it."

**Do:** click **your answers** in the header text. Click **Change** on the employment question. Tick *The idea overlaps with my employer's field of business*. Click **Save and replan**.

**Say:** "The plan updates right away. New step, due in three days: stop using his employer's time and equipment. And because he also wants investors, the app connects the two answers: get a signed release from your employer before any investor conversation. And the lawyer comes in now, at the moment Fritz needs one, not three months later when an investor asks."

**Do:** point at the new top item, then *Obtain a signed employer release…* under Coming up, then "Experts on your case" (Legal went from 1 to 3).

### 1:15 to 1:45: the expert side

**Say:** "Here's the other half. This is Lisa, a lawyer on our expert team."

**Do:** switch to Window 2. The inbox now shows **Open (3)**. If it still shows 1, wait a second.

**Say:** "Fritz's change landed in her inbox: review his employer's rights and draft the clearance request, and a priority on the release. She sees exactly which answer triggered each task. Her job: review Fritz's critical steps and decisions, and add her own steps to his plan where the rules don't go far enough. If he changes his answer first, the task withdraws itself."

**Do:** point at the "Because the founder answered" column and the *Call* and *Support* labels. Click **Mark done** on one task.

### 1:45 to 2:00: close

**Say:** "Practitioners write these rules: lawyers, tax advisers, angels, former founders. Founders Journey turns them into a short, dated plan for each founder, brings in the right expert at the right moment, and that expert reviews the critical steps and adds their own. Founders never have to know what comes next. That's our job."

## If something goes wrong

- **The inbox doesn't change:** the function that creates expert tasks runs in the emulators. Check that `npm run dev` is still running, then reload Window 2.
- **Fritz's plan looks different from the script:** you didn't reseed after the last run. Run `npm run seed` and sign in again.
- **Signed in as the wrong person:** the avatar at the top right opens Settings, with Sign out at the bottom.

## Be careful what you claim

**Experts adding their own steps** isn't built yet, and neither is a screen where they review a founder's steps. Today an expert sees the task, contacts the founder and marks it done. Say it as what experts do, and don't click around looking for it. If someone asks to see it: "That's next on our list."

The questions and rules are a **draft for the demo** (see `content/questions.json`, `meta.notes`). Our experts haven't reviewed them yet. Say "practitioners write these rules", not "this advice was checked by a lawyer". If someone asks, say it plainly: "This content is a draft. Before launch, every rule is approved by an expert in its field."
