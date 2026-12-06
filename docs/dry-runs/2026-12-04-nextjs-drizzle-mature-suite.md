# Measurement — trial of `test-an-ai-built-app` v2 on a gym-management dashboard

Full step-by-step log: `local/trial/2026-12-04-test-skill-v2-log.md` (same folder). This file answers
the work order's A-H.

## A. Shape chosen, proven or unproven

Shape **(c), full-stack framework** (Next.js App Router — no `buildApp(deps)` anywhere; the framework
itself turns a file into a handler). The skill's own shape file,
`reference/shapes/fullstack-framework.md`, opens by marking itself **"Unproven — walk before
claiming"**: "Nothing in the map this skill is built from has walked Next.js, Remix, SvelteKit or a
similar framework end to end." This project is a direct test of exactly the one shape the skill
admits it has never walked.

```
$ grep -n "buildApp" -r . --include="*.ts" | grep -v node_modules
(no output)
$ grep -n "^  \"next\"\|^  \"drizzle-orm\"\|^  \"pg\"" package.json
    "next": "^16.2.10",
    "drizzle-orm": "^0.45.2",
    "pg": "^8.22.0",
```

## B. Hand red/green proof (Step 3)

Flow: a member joins the waitlist for a class that is already full. Entry point:
`lib/platform/waitlist.ts`'s `joinWaitlist(tenantId, sessionId, contactId)` — the real function the
production "join waitlist" action calls, one layer below the login-gated server action (see F).

Done before any new runner was installed (Vitest/Playwright were both already in this project, so
"before any runner" did not literally apply — see F). Red (sabotaged): commented out the
`tx.insert(waitlistEntries).values(...)` call; `joinWaitlist` still returned `{"id":"..."}` as if it
had succeeded, but:

```
waitlist_entries rows for c_b: []
STEP3 RESULT: FAIL — response claimed success but no row was written
```

Green (reverted, `git diff --stat` empty afterward):

```
response from joinWaitlist: {"id":"01a24154-d636-7000-b87e-4b4937671570"}
waitlist_entries rows for c_b: [{"id":"01a24154-d636-7000-b87e-4b4937671570","state":"waiting"}]
STEP3 RESULT: PASS — response ok AND the row is really in the database
```

The bug this caught is exactly the skill's own illustrative example: "a response that says 'saved'
while nothing was written." The database never lied about what it had — the row-count check did the
catching, not the function's own return value.

## C. Tests produced, and pre-change vs. post-change

Two persistent tests, `lib/platform/waitlist-trial-flow.test.ts`:
1. `a member joins the waitlist for a class that is already full, and the row is really written`
2. `refuses to queue a member for a class that still has room` (Step 9's denial test)

Run against today's code on `trial/test-skill-v2` (commit `a76ab9c77`):

```
npx vitest run lib/platform/waitlist-trial-flow.test.ts --reporter=dot
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

Run against the unmodified commit the branch started from (`fff6a8dbc`, a second worktree,
`.claude/worktrees/wtrial-baseline`, since git refuses two worktrees on one branch name):

```
npx vitest run lib/platform/waitlist-trial-flow.test.ts --reporter=dot
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

**Both pass — a finding against the skill, by its own stated rule, but with a specific cause worth
being honest about:** this trial shipped no production fix or feature. The only production-code edit
made anywhere in this trial (Step 3's sabotage) was reverted before anything was committed, so
"before this suite's changes started" and "after" are the same code. Step 9's revert-check is written
assuming the new tests are added *alongside* a real bug fix, giving it a genuine "before" to fail
against. Run on a project where nothing was actually fixed, the check cannot do anything else — it is
not that these two tests are decoration; it is that the revert-check as specified has no footing in a
trial like this one. The only real red/green evidence in this whole trial is B above (the hand
sabotage), which did discriminate correctly.

## D. Did any produced test catch a real defect the existing suite misses?

**No — said plainly.** The chosen flow (`joinWaitlist`) already works correctly in the current
codebase; nothing was broken to find. The project's own `scripts/prove-waitlist.ts` already exercises
this exact flow, more thoroughly (idempotent joins, queue order, offer-to-first-in-line, the C6 grace
window) than either test this trial produced, and it already existed before this trial started —
independent of the skill. Checked whether the existing suite covers the specific bug class Step 3's
hand sabotage demonstrated (a function returning success while silently not writing): grepped
`lib/platform/waitlist.test.ts` style unit coverage and found the project tests `joinWaitlist`'s
return value and queue state together in several places (e.g. `prove-waitlist.ts`'s own checks), so
the "response lies" bug class was already guarded against by the existing suite's own assertions —
this trial did not add coverage the project lacked. No Playwright spec runs this flow at all (grep of
`e2e/*.spec.ts` found nothing mentioning "waitlist"), which is a real, if minor, gap this trial
surfaced — but it is a gap in E2E breadth, not something the skill's procedure itself caught; it
followed from just reading the e2e folder in Step 2.

## E. Real-data safety

`DATABASE_URL`/`POSTGRES_*`/Supabase/Neon env check, printed before every database-touching command
in this trial (five separate checks across Steps 3, 4, 9): no such variable was ever set in the
shell, and no `.env.local` existed in the worktree (only the committed `.env.example`). Every
database used was a Docker container `scripts/throwaway-pg.ts` created and destroyed itself, always
printed as `127.0.0.1:<ephemeral port>` — confirmed in every run's own output, never guessed. Row
counts: captured inside each script/test run (Steps 3 and 9 of the log) — zero across `contacts`,
`member_trainers`, `waitlist_entries`, `session_attendees`, `tenants` on every fresh container before
seeding, non-zero only after seeding, zero again once the container was removed. This checking was
done because **this work order's own safety rule required it** — the skill's text does not itself
instruct a reader to print env var hosts before running anything; its Step 5 and the disposable-
database reference build the *guards* (host must look disposable, etc.) into the lifecycle script
itself, which is a stronger, automatic version of the same idea, already present in this project's
own `throwaway-pg.ts` independent of the skill. No non-local database was ever connected to.

## F. Intervention count (13 steps)

- **Completed exactly as written:** 1 (name the shape and read its file — including its own
  "unproven" admission), 2 (state report), 12 (phone app — correctly "not applicable").
- **Needed a deviation, named in the log:** 3 (entry point picked one layer below what the skill
  phrases as ideal, because this shape has no clean HTTP boundary to curl without seeding a real
  session), 4 (runner already installed with version ranges, not the fresh pinned install the step
  assumes), 5 (database lifecycle already built, to a different but not weaker design than the
  skill's own), 6 (login not actually walked through — tested beneath the gate, recorded as unproven
  rather than assumed), 7 (the real seam uses an env var the skill's own rule 2 names as forbidden),
  8 (neither documented model port matches the project's actual agentic tool-use call shape — the
  reference file itself predicts this gap for shape (c)), 9 (revert-check vacuous with no real fix in
  play, see C), 10 (the project's own E2E config deliberately reuses a local server, the opposite of
  the step's rule, for a documented multi-session-on-one-Mac reason), 13 (scenario registry file not
  written — out of this trial's own file map).
- **Impossible, skill's own "say so" path followed:** 0 — nothing in this trial hit a hard refusal;
  every step had *something* real to compare against, even where the comparison was "already built,
  differently."
- One line per deviation is above; 3 of 13 steps needed none.

## G. Comparison with the earlier review

`local/review/test-suite-review.html` and `test-suite-plan.html` measure a different axis entirely:
suite *size and cost* (3,007+ test files, 50,104 cases, 17-minute full runs, 80% of time spent
re-loading imports, no shared test kit, hundreds of duplicated hand-rolled database-transaction
fakes). Neither review asks whether the database is real, whether login is faked, or whether a test
can lie — the skill's whole focus. **Overlap: none directly** — the skill's run never touched suite
size, and the earlier review never touched whether any given test's assertions are honest.
**What the skill's run found that the review did not:** the project's own disposable-database and
model-call-seam infrastructure (`throwaway-pg.ts`, `lib/agent/providers.ts`) already independently
satisfies most of what the skill tries to build, in a different shape than the skill prescribes; the
absence of an enforced (not just conventional) clock-injection guard; the Playwright config's
deliberate server-reuse, which is exactly the skill's Trap 1, kept on purpose for a reason specific to
this team's workflow. **What the review found that the skill's run did not and structurally
cannot:** that 275+ files hand-build the same fake database transaction object, that one incident
reliably produces one new test file instead of a line in an existing one, and that most of the
suite's real cost is import-loading, not test execution — none of this is something a 13-step,
one-flow procedure like this skill is built to see.

## H. Verdict for the owner

Marginal on this project, not useless and not a clear win. This project already does, on its own,
most of what the skill tries to teach from zero: a real Postgres the test suite creates and drops
itself, a real fake for the one model call, and a hand-written sabotage script for the exact flow I
picked (`prove-waitlist.ts`), all built before this trial started, to a standard as strict as the
skill's own or stricter in places. The clearest proof the skill is not pulling much extra weight
here: the one check built to show a new test actually catches a bug (run it against the code before
the change, watch it fail) came back green on both sides, because nothing was actually broken for it
to catch — the flow already worked. What the skill did add, it added in two small, specific places:
it is the reason anyone noticed this project checks real clocks by convention but has no rule
stopping a future test from reading the real clock, and the reason anyone noticed the model call here
(a back-and-forth tool-using loop) doesn't match either pattern the skill knows how to fake. Both are
real, narrow gaps worth a ticket each, not a sign this app needs a testing floor laid under it.
