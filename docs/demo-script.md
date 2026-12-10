# Demo script

**Length: about 3:45.** One presenter talking, one driving, or one person doing both. About 450 spoken words at a calm pace, plus time for clicks and pauses. To fit 2:30, see "Shorter version" at the end.

The story: we sign up a new founder live. Five answers later they have a plan, four named experts on their case, and the lawyer next to them already has two new tasks. Then we show the rules file that drives all of it.

**Say** is spoken. **Do** is what happens on screen at the same time.

## Setup (10 minutes before)

1. `npm run dev`, then `npm run seed`. Reseed before every rehearsal and before the real run, so the lawyer's inbox starts clean.
2. **Two browser windows side by side**, each half the screen:
   - **Left, founder** (normal window): http://localhost:5173, then click "New here? Create an account". The form fills in a fresh demo account. Don't click Create yet.
   - **Right, lawyer** (private window, so the sign-ins stay apart): http://localhost:5173. Click "Sign in as Lisa Lawyer, demo expert" under the form. Leave it on the Inbox.
3. Zoom both windows to about 90% so the founder's home screen still shows the route and the experts at half width.
4. **Editor** in the background: `code -g content/questions.json:174`. That's the answer "The idea overlaps with my employer's field of business", with its todos and the lawyer's task.
5. Do one full rehearsal, then reseed.

## The script

### 0:00 to 0:30: the value

**Say:** "First-time founders have a job, an idea and a hundred open questions. Do I have to tell my employer? Which legal form? When do I talk to angels? Founders Journey takes them from idea to go-live and tells them what's due, when, and why.

What makes it different: human experts in the loop. Lawyers, tax advisers, angels and former founders write the rules and work the cases that need a professional."

**Do:** nothing yet. Both windows visible.

### 0:30 to 1:30: sign up as a founder

**Say:** "Let's be a founder. I sign up, and the app asks five questions, one per screen. Each one only exists because a rule needs the answer."

**Do:** left window: **Create account**. Then answer, saying each answer out loud as you click:

| Question | Answer | Say |
|---|---|---|
| Employed? | *The idea overlaps with my employer's field of business* | "I have a job, and the idea is close to my employer's business." |
| Goal | *A scalable startup with outside investors* | "I want investors." |
| Where do you stand? | *I only have an idea* | |
| Technology | *AI through an external API* | "Built on an AI API." |
| Money needed | *100,000 to 500,000 EUR* | |

**Do:** click **Plan my route**.

Allow about 10 seconds per question. Don't read the answer options aloud.

### 1:30 to 2:15: the founder's screen

**Say:** "Here's the plan. Three things on this screen.

Where I am: the idea stage, the first of five, from Idea to Go live. Before I can move on to Validate, these five steps must be done.

Who's on my case: four experts, by name. I didn't pick them. My answers brought each of them in, at the moment I need them. The lawyer is here because my idea overlaps with my employer's business.

What to do now: one step this week, with a date. Stop using my employer's laptop and time for this, by Sunday. Every step says why. The other nine wait under Coming up. I don't need to think about them yet."

**Do:** point at the route, then the "To move on to Validate" panel, then the experts panel (Lisa Lawyer, 2 open). Open **What to do and why** on the step in Due now. Point at Coming up.

### 2:15 to 2:55: the lawyer's inbox

**Say:** "Now the other side. This is Lisa, a lawyer on our expert team. The moment our founder finished onboarding, two tasks landed in her inbox.

First: review the employer's rights and draft the clearance request. Second, a priority: the founder wants investors, and unclear ownership of the idea blocks investment. The app connected two answers there.

Next to each task: the exact answer that triggered it. Lisa contacts the founder, reviews their critical steps and decisions, and adds her own steps where the rules don't go far enough. When she's done, she marks it done."

**Do:** point at the right window. Point at the first task, then at "Employer rights plus venture goal", then at the "Because the founder answered" column. Click **Mark done** on the first task.

### 2:55 to 3:35: it's all rules

**Say:** "None of this is hard-coded. The whole system runs on rules in one file. Here's the answer our founder just gave: 'the idea overlaps with my employer's field'. Below it, the two steps the founder got, with their deadlines. And here, the task for the lawyer, and why.

The experts own this file. They write a rule once, and every founder who gives that answer gets the right steps and the right expert. Our tests check every change, so a typo can't break a founder's plan."

**Do:** switch to the editor at line 174. Point at `"label"`, then `"todos"` (with `"due_in_days"`), then `"expert_actions"`.

### 3:35 to 3:45: close

**Say:** "A short, dated plan for every founder, the right expert at the right moment, and rules the experts own. That's Founders Journey."

## If something goes wrong

- **Lisa's inbox stays empty:** a background function creates the tasks. Check that `npm run dev` is still running, then reload the right window. It normally takes about a second.
- **Lisa's inbox shows old tasks:** you didn't reseed. It still works, but say "the two new ones at the top".
- **The founder lands on someone else's plan:** the left window was still signed in. Avatar (top right), then Sign out at the bottom, then "Create an account" again.
- **The screen is cramped at half width:** zoom out a step further. The order on the founder's screen stays: route, then due list, then the rest.

## Be careful what you claim

- **The rules are a draft for the demo.** `content/questions.json` (`meta.notes`) says the thresholds and legal references are from model knowledge and must be confirmed by Legal and Tax. Our experts haven't reviewed them yet. Say "experts write the rules", not "a lawyer checked this advice". If asked: "This content is a draft. Before launch, every rule is approved by an expert in its field."
- **"Experts own the file" is the model, not the tooling yet.** Today the file lives in the code repository, and editing it means a pull request. If asked: "Today they write it with us. Next, they edit it in the review section."
- **Experts adding their own steps** isn't built yet, and neither is a screen for reviewing a founder's steps. Today Lisa contacts the founder and marks the task done. Say it as what experts do, and don't click around looking for it. If asked: "That's next on our list."
- **The founder shows as an email** in Lisa's inbox, because demo sign-up doesn't ask for a name. Say "our founder", not a name.

## Shorter version (about 2:30)

- Value: one sentence each for "idea to go-live" and "experts in the loop" (15s).
- Sign-up: don't say anything about the individual answers (45s).
- Founder screen: route and experts panel only. Skip "What to do and why" (30s).
- Lawyer: the first task and "Because the founder answered" only. Skip Mark done (25s).
- Rules: show the file, one sentence on what it is, one on who owns it (25s).
- Close (10s).
