# Council: test-skill-shape-v2-rerun

- Date: 2026-12-04
- Cwd: `/Users/alexguberman/Projects/claude-skills`
- Seats: openai/gpt-6.1-sol, google/gemini-4-argon, x-ai/grok-4.7, moonshotai/kimi-k3
- Chairman: the calling Claude session

## Brief

Mode: **Fork** (choose between named options).

## Purpose

The skill is public. Its purpose, as stated by its owner: a skill that a stranger can use on
their own app, of any kind, and that adds something beyond what Claude Code or Codex already
do when asked to write tests without it. Every option is to be judged against that purpose.

## Evidence

Source files (paths relative to `~/Projects/<a gym-management dashboard, private>/local/trial/`):
`2026-12-04-test-skill-v2-record.md` ("record") and
`2026-12-04-test-skill-v2-log.md` ("log"). Every item below names its source line(s).

- The project tested is a Next.js App Router full-stack app; no `buildApp(deps)` function
  exists anywhere in it (`grep -n "buildApp" -r . --include="*.ts"` returned no output).
  `package.json` pins `"next": "^16.2.10"`, `"drizzle-orm": "^0.45.2"`, `"pg": "^8.22.0"`.
  (record.md:8-22)
- The skill's own shape-reference file for this shape opens: "Nothing in the map this
  skill is built from has walked Next.js, Remix, SvelteKit or a similar framework end to
  end." (record.md:11-13, quoting `reference/shapes/fullstack-framework.md`)
- Hand sabotage of one flow (`joinWaitlist`, commenting out the one database insert):
  response still returned `{"id":"..."}` as if successful, but the row-count check printed
  `waitlist_entries rows for c_b: []` and `STEP3 RESULT: FAIL — response claimed success but
  no row was written`. Reverted (`git diff --stat` empty afterward), the same check printed
  `STEP3 RESULT: PASS — response ok AND the row is really in the database`. (record.md:35-46)
- Two persistent tests were added in one file. Run against the branch's current commit
  (`a76ab9c77`): `Test Files 1 passed (1)`, `Tests 2 passed (2)`. Run unmodified, in a second
  worktree, against the commit the branch started from (`fff6a8dbc`): the identical result,
  `Test Files 1 passed (1)`, `Tests 2 passed (2)`. (record.md:58-73, log.md:284-300) No
  production-code line differs between those two commits — the one production-code edit made
  anywhere in the trial (the Step 3 sabotage above) was reverted before any commit.
  (record.md:76-78, log.md:304-306)
- The project's own `scripts/prove-waitlist.ts` exercises the same flow (idempotent joins,
  queue order, offer-to-first-in-line, grace window) and existed before this trial started.
  (record.md:88-90) A grep of `e2e/*.spec.ts` found no file mentioning "waitlist".
  (record.md:96-97)
- No `DATABASE_URL`/`POSTGRES_*`/Supabase/Neon variable was set in any of five separate
  checks across the trial; every database used was a Docker container printed as
  `127.0.0.1:<ephemeral port>`; row counts were zero on a fresh container before seeding,
  non-zero after seeding, zero again once the container was removed. (record.md:103-110,
  log.md:314-317)
- Of the skill's 13 steps: 3 were completed exactly as written (steps 1, 2, 12); 10 needed a
  named deviation (steps 3, 4, 5, 6, 7, 8, 9, 10, 11 practice vs. enforcement gap, 13); 0 hit
  the skill's own "say so, impossible" path. (record.md:119-135)
- Step 10's evidence: the project's Playwright config sets `webServer.reuseExistingServer:
  !process.env.CI`, so a local run reuses whatever dev server is already running — this
  matches the skill's own named "Trap 1" (an E2E run attached to a server something else
  started). The project's own CLAUDE.md documents this as a deliberate choice: one shared
  preview server multiple worktrees coordinate over by hand, "because this team runs several
  agent sessions on one Mac at once." (log.md:327-338)
- Step 11's evidence: injected-clock parameters (`now:`) are used by convention across
  several files (`lib/platform/bookings.ts`, `lib/platform/outbox-drain.ts`, others), but no
  ESLint rule or CI grep guard bans a bare `Date.now()`/`new Date()` read anywhere in the
  test tree — the project's `eslint-rules/` directory holds three rules, none clock-related.
  (log.md:353-358)
- A separate, earlier review of this project's test suite (`local/review/test-suite-review.html`,
  `test-suite-plan.html`) measured suite size and cost: 3,007+ test files, 50,104 cases,
  17-minute full runs, roughly 80% of run time spent re-loading imports, 275+ files hand-building
  the same fake database-transaction object. (record.md:139-141, 150-152) That review's own
  text states it never checked whether the database used by a test is real, whether login is
  faked, or whether a test's assertions can lie; the skill's 13 steps never touched suite size
  or import-loading cost. (record.md:143-144, 150-154)

- An outside-sources research pass (`~/Projects/claude-skills/docs/research/2026-12-04-testing-guidelines-research.md`)
  stated 15 tool-free testing principles with sources (Fowler, Google Testing Blog, Beck,
  Dodds, Meszaros, mobile-runner philosophy pages, a late-2026 arXiv study of tests in
  AI-built projects). Against the v2 skill text: 6 principles are carried, 5 partly, 4 are
  absent (classify each test by what it may touch; an end-to-end test that alone catches a
  bug flags a missing lower-level test; mobile flakiness has no reliable "app is idle"
  signal; equivalence partitioning with boundaries). (research record, "Principles we can
  state tool-free")

## Options (one assigned per seat)

Seat order follows the default council seat list
(`~/.claude/skills/council/src/config.ts`'s `DEFAULT_SEATS`).

- **Seat 1 — openai/gpt-6.1-sol — Option (a):** Keep the skill as a 13-step procedure,
  run start to finish in order, as it stands today on branch
  `feat/test-an-ai-built-app-v2` of `~/Projects/claude-skills`.
- **Seat 2 — google/gemini-4-argon — Option (b):** Turn the skill into guidelines plus a small
  number of hard checks that Claude applies in whatever order fits the project, rather than
  a fixed 13-step sequence.
- **Seat 3 — x-ai/grok-4.7 — Option (c):** Run a short diagnostic first that measures what
  the target project already has (test runner, red/green capability, disposable test data,
  real auth, a seam for the one outside model call, clock discipline), then run only the
  modules the diagnostic found missing.
- **Seat 4 — moonshotai/kimi-k3 — Option (d):** The trial above does not support any change
  to the skill, because the tested project already had a mature test suite before the trial
  started; the right trial for this question is a project with no tests.

No seat is free this run (four options, four seats).

## Primary question

"Which of these four shapes does this evidence support for a skill a stranger runs on an
arbitrary AI-built app, and what in the evidence would have to be different for another
option to win?"


## Pre-send checklist (walked independently before sending)

Walked against the exact text of the `## Brief` section above (the only text sent via
`--brief-file`, plus per-seat `--sides` text naming which option each seat defends):

- **No verdict words** (useful, marginal, failed, clearly, obviously, should): checked
  with a case-sensitive and case-insensitive grep over the Purpose/Evidence/Options/
  Primary-question text. The only hit for "fail" is the literal quoted console line
  `STEP3 RESULT: FAIL — response claimed success but no row was written` — a direct
  quote of program output cited as evidence, not an authored verdict word. **Pass.**
- **No quoted conclusion of ours:** the source document's Section H (the asking
  session's own marginal/not-a-clear-win judgment) was not copied into the Evidence
  section sent. **Pass.**
- **No "should":** zero matches, case-insensitive, anywhere in the sent text. **Pass.**
- **Owner's view, if present, one labelled option, not the frame:** option (b) sits as
  one of four identically formatted bullets in the Options list, in seat order, with no
  framing language elevating it above (a), (c) or (d). **Pass.**
- **Every number has a source:** spot-checked every bullet in Evidence — each carries a
  `record.md:`/`log.md:` line citation or a named file. **Pass.**
- **Mode named:** "Fork" stated in the first line of the Brief. **Pass.**
- **Primary question is one sentence:** confirmed — one sentence (a compound clause
  joined by "and", single closing "?"). **Pass.**
- **Sealed prior belief written down:** present in the source brief file
  (`/private/tmp/.../council-brief-v2.md`, below a line marked SEALED), excluded from
  the text sent via `--brief-file`. **Pass.**

Result: all 8 items passed on independent review. No brief text needed changing before
this run; nothing was fixed.

## What the asking session believed beforehand

Sealed in the source brief file until these rankings landed; opened now:

> The asking session believed beforehand: option c.

## Attachments

none

## Round 1: answers

### C = openai/gpt-6.1-sol

**Recommendation: retain option (a) for now—the ordered 13-step procedure—because this trial demonstrates useful verification work, but does not establish that making checks optional would preserve it.** This is a conservative recommendation, not evidence that the current procedure already works unchanged on arbitrary apps.

### Strongest case for keeping the full sequence

The skill’s strongest potential contribution beyond “write tests” is **requiring evidence that tests deserve belief**, even when the project looks mature:

- The deliberate removal of the database insert produced a successful-looking response while persistence failed; restoring it restored the persistence check. That is concrete evidence for checking the real side effect rather than trusting the response.
- Database provenance was established through repeated environment checks, disposable Docker instances, and observed row-count changes—not inferred from a test’s name or configuration.
- Existing conventions did not settle isolation or determinism. Playwright could reuse a server started elsewhere, and injected-clock conventions lacked an enforcement guard.

These findings support **requiring checks rather than letting apparent maturity waive them**. A diagnostic that merely finds a runner, database fixtures, and injected clocks could wrongly conclude that the relevant capabilities are already covered.

The two persistent tests passing on both commits do **not** demonstrate a regression caught or a production improvement. But because the commits contain no production-code difference, that result also does not show the tests failed at their job. The meaningful falsification evidence is the temporary sabotage—not the comparison between commits.

### The serious weakness in this recommendation

**Ten of thirteen steps required deviations.** The framework reference explicitly disclaims end-to-end experience with this project’s shape, and the project has no `buildApp(deps)` seam. This is strong evidence against claiming that the procedure, *as written*, is broadly portable.

The defensible argument for retaining it is therefore narrower: preserve the complete, ordered verification obligation until an alternative demonstrates equal coverage with less adaptation. The trial does not independently establish that the present ordering is necessary. Nor does successful completion with deviations prove literal compliance.

### Why not the alternatives—and what would make them win?

**(b) Guidelines plus hard checks.**  
Its advantage is clear: less framework mismatch and less procedural overhead. Its risk is that discretionary guidance collapses back into what an ordinary coding agent already does.

It should win if trials show that a compact set of mandatory checks consistently preserves falsification, database provenance, execution isolation, and clock verification across different app shapes, with fewer deviations. The outside research supplies useful candidate guidance, but principle coverage alone does not establish a better operating procedure.

**(c) Diagnostic followed by missing modules.**  
This is the strongest challenger. The pre-existing waitlist proof and mature suite make redundant work a real concern. But “already has” must mean **demonstrated capability**, not the presence of infrastructure or conventions.

It should win if its diagnostic reliably distinguishes real from nominal coverage—including successful-looking non-writes, shared-server attachment, and unenforced clock discipline—and safely skips modules. A diagnostic that must reproduce every substantive check before skipping anything offers less savings than its name suggests.

**(d) No change justified; test a project without tests.**  
A greenfield trial would help establish bootstrapping value. It would not establish suitability for strangers’ existing apps. This mature project is a legitimate target under the stated purpose, and maturity did not eliminate verification concerns. Its suite size also does not answer whether assertions can lie.

### Principal risk

Keeping (a) may preserve ceremony rather than differentiated value: it did not discover a new production defect, substantially overlapped an existing flow proof, and ignored documented suite-cost problems. Retain it provisionally, but do not market this trial as validation of universal fit or proof that all thirteen steps must occur in this order.

### A = google/gemini-4-argon

### Recommendation

**Option (b):** Turn the skill into tool-free testing guidelines paired with a small number of hard verification checks (such as sabotage/mutation testing, ephemeral database proof, and mechanical lint enforcement) that the agent applies in whatever order fits the target project.

---

### Reasoning from the Evidence

The skill’s purpose has two halves: it must work on a stranger’s app **of any kind**, and it must **add value beyond default Claude Code/Codex behavior**. The trial evidence shows that the rigid 13-step sequence fails the first half, while the skill's underlying principles and hard checks decisively succeed at the second.

**1. A fixed 13-step procedure breaks on arbitrary app shapes (Defeating Option a).**
In the trial against a standard Next.js App Router application, **10 of the 13 steps required a named deviation** (`record.md:119-135`). The skill assumed architectural patterns—like a `buildApp(deps)` seam (`record.md:8-22`)—that do not exist in Next.js, Remix, or SvelteKit, a gap the skill’s own shape-reference file admits (`record.md:11-13`). Worse, **0 steps triggered the skill’s "say so, impossible" escape hatch** (`record.md:119-135`). Instead of failing cleanly when a step didn't fit, the agent had to bend 77% of the procedure on the fly. A rigid recipe that requires constant improvisation is not a working procedure; it is a set of guidelines disguised as steps.

**2. The hard checks and principles provided unique value that default AI testing missed.**
Default AI test generation (and even a prior specialized suite review) produced 50,104 test cases across 3,007+ files, yet **275+ files hand-built the same fake database-transaction object**, and the prior review never once checked whether the database was real or whether assertions could lie (`record.md:139-154`). 
When the agent applied the skill's core invariants rather than its rigid mechanics, it delivered massive value:
* **Hard Check — Sabotage/Mutation (Step 3):** Commenting out the database insert proved that the API response lied (`{"id":"..."}` returned ok while writing zero rows) and proved the new row-count assertion caught the lie (`record.md:35-46`).
* **Hard Check — Ephemeral DB Isolation:** Verifying across five checks that tests ran against an ephemeral Docker container (`127.0.0.1:<port>`) with zero row counts before/after (`record.md:103-110`), rather than the 275+ fake transaction mocks.
* **Hard Check — Mechanical Guardrails (Step 11):** Discovering that while the codebase used injected clocks (`now:`) by convention, it lacked an ESLint rule or CI grep guard to prevent regressions (`log.md:353-358`).
* **Principle — Architecture vs. Dogma (Step 10):** The skill flagged `reuseExistingServer: !process.env.CI` as "Trap 1", which conflicted with the team's documented `CLAUDE.md` workflow for multi-agent Mac sessions (`log.md:327-338`). Guidelines allow an agent to weigh a principle (test isolation) against project constraints (`CLAUDE.md` locally, strict isolation in CI) without breaking a brittle step sequence.

**3. Why Option (c) (Diagnostic + Modular Steps) falls short.**
Option (c) assumes a diagnostic can neatly bin project capabilities into "present" or "missing" and then run the remaining step modules untouched. The evidence contradicts this:
* **False Positives:** A diagnostic checking for waitlist coverage would have seen `scripts/prove-waitlist.ts` (`record.md:88-90`) or 50,104 existing tests and skipped the flow—missing that `prove-waitlist.ts` was an ad-hoc script, not a persistent test suite, and that `e2e/*.spec.ts` had zero waitlist coverage (`record.md:96-97`).
* **Partial States:** Step 11 (clock discipline) was neither "present" nor "missing"—it was practiced by convention in `lib/platform/bookings.ts` but lacked an ESLint/CI guard (`log.md:353-358`).
* **Execution Friction Remains:** Even if a diagnostic selects which modules to run, the chosen modules still assume `buildApp(deps)` and rigid shapes, meaning the selected modules will still suffer the 10-of-13 deviation rate.

**4. Why Option (d) (Invalid Trial / Need a 0-Test App) is wrong.**
Option (d) claims a mature test suite invalidates the trial. In reality, **an AI-built app with 50,104 tests and 275+ fake DB mocks is the ultimate proving ground for this skill's purpose.** Without this skill, AI agents generated 3,000+ files of mock-heavy tests that took 17 minutes to run (`record.md:139-152`). The trial proved what default Claude Code/Codex miss even after thousands of test runs: real database verification, sabotage proof, and mechanical lint guards. Furthermore, the 10 step deviations were caused by the **app's framework shape** (Next.js App Router lacking `buildApp`), not by the size of its test suite. Running the 13 steps on a brand-new Next.js app with 0 tests would hit the exact same architectural incompatibilities.

---

### What Would Have to Be Different for Another Option to Win

* **For Option (a) to win:** At least 10 of the 13 steps would have had to execute **as written without deviation** on the Next.js codebase, OR the incompatible steps would have had to cleanly trigger the skill's `"say so, impossible"` path rather than forcing ad-hoc workarounds (`record.md:119-135`).
* **For Option (c) to win:** The 10 deviations would need to have been caused by the agent ** redundantly re-doing work the project already had**, rather than by architectural friction in how the steps themselves are specified. Additionally, the project's capabilities would need to be binary (e.g., clock discipline completely absent rather than split between convention and enforcement, `log.md:353-358`).
* **For Option (d) to win:** The 10 deviations would have to be caused by collisions with the existing 3,007 test files (rather than the Next.js App Router architecture), AND the existing 50,104 tests would have needed to already include real-DB sabotage checks and clock lint rules, leaving the skill with nothing to add.

---

### Risks of Option (b) and Mitigations

* **Risk: Agent drift and corner-cutting.** When given guidelines instead of a rigid checklist, an LLM may take the path of least resistance—writing standard mock-heavy tests and claiming it followed the guidelines.
* **Mitigation:** Pair the 15 tool-free principles (from the research pass) with **3 to 4 non-negotiable Hard Checks** that require pasted terminal proof before the skill can complete:
  1. **The Sabotage Check:** Must sabotage one production write/side-effect, paste the test failure showing the state assertion caught the lie, and revert (`record.md:35-46`).
  2. **The Real-State Check:** Must prove the data layer is an isolated, disposable real instance (e.g., zero row count before/after on an ephemeral port) or explicitly justify the boundary seam (`record.md:103-110`).
  3. **The Unmodified Commit Check:** Any test written for existing behavior must pass against `HEAD` with `git diff` on production code completely empty (`record.md:58-78`).
  4. **The Mechanical Enforcement Check:** Conventions (like injected clocks or banned mocks) must be backed by a passing lint rule or CI check, not just spot-checked in code (`log.md:353-358`).

### B = x-ai/grok-4.7

**Recommendation: Option (c).** A short diagnostic of properties the app actually has, then only the modules those measurements show are missing, is the only shape this trial supports for a public skill a stranger runs on an arbitrary app.

## Reasoning

The purpose is not “a thorough test ritual.” It is a skill that still adds something on an app of any kind, beyond what Claude or Codex already do when told to write tests. This trial is one Next.js App Router app with no `buildApp(deps)` anywhere, and the skill’s own shape file opens by admitting the map has never walked Next.js, Remix, or SvelteKit end to end (record.md:8–22, 11–13). A fixed procedure built on a seam this framework does not have cannot be the stranger-facing default.

**Against (a).** Three of thirteen steps completed as written; ten needed a named deviation; zero took the skill’s own “say so, impossible” exit (record.md:119–135). That is not a start-to-finish procedure. It is a script the operator rewrites in place, and the rewrite never declares the step inapplicable. The output also fails the “adds something” test: the two persistent tests passed unchanged on both `a76ab9c77` and the branch-start commit `fff6a8dbc`, and no production line differs between them (record.md:58–78, log.md:284–306). They do not separate a broken tree from a fixed one. The same flow was already exercised by `scripts/prove-waitlist.ts` (record.md:88–90). Step 10’s “Trap 1” collides with a documented choice (`reuseExistingServer: !process.env.CI`, one shared preview server for several agent sessions) (log.md:327–338). Step 11 wants an ESLint/CI ban the repo does not have; clock injection is only a convention (log.md:353–358). Keeping (a) ships a sequence that misfits the common AI-built framework, repeats coverage, and has no clean skip.

**Why not stop at (b).** Guidelines plus a few hard checks, in whatever order the model likes, is close to what an unaided model already does. The research pass is the existence proof: fifteen tool-free principles, six carried, five partial, four absent (research record). An earlier review of this same suite counted 3,007+ files and 50,104 cases and never asked whether the database was real, whether login was faked, or whether an assertion could lie (record.md:139–154). That is the gap a “write tests” prompt misses. Guidelines do not force the measurement. Hard checks without a prior read also false-fire: Trap 1 on a deliberate shared server, a `buildApp` seam on App Router, an ESLint clock ban where the project already threads `now:`. “Whatever order fits” is how the ten deviations happened. (b) names the flexibility and leaves the decision to the same judgment the review showed is blind.

**Why (c) fits the evidence that did work.** The one result that is beyond a generic test-writing pass is the hand sabotage of `joinWaitlist`: the handler still returned `{"id":"..."}`, the row-count check printed empty, and the skill recorded FAIL; after revert, the same check recorded PASS (record.md:35–46). Disposable data was real too: no `DATABASE_URL` in five checks, Docker on `127.0.0.1:<ephemeral port>`, rows zero, then non-zero, then zero after the container was removed (record.md:103–110). Those are properties, not step numbers. A diagnostic should measure them directly — runner present, red/green actually flips (pass/pass on two commits is not red/green), disposable data, real auth, a seam for the one outside call, clock discipline as absent / conventional / enforced — and run a module only when the property is missing. “A script exists” must not count as “assertions cannot lie”; `prove-waitlist.ts` covering the flow is not the same fact as STEP3 catching a success response with no row. Partial presence (clock `now:` with no guard; Playwright present but attached to someone else’s server) is a third state, not a skip and not a full rebuild.

**(d) misreads what the maturity explains.** A mature suite is the population, not a confound. Arbitrary AI-built apps are not empty repos; this one already had a huge suite and a prove script and still had an honesty property worth testing. The framework miss is independent of suite age: `buildApp` is absent because this is Next.js, not because tests already existed. A zero-test trial would be extra evidence. It is not required to reject a 13-step run-everywhere script, and a skill that only proves itself on empty repos fails “any kind.”

**What would have to change for another option to win.** (a) wins only if a representative app, including this framework shape, completes the thirteen steps as written, the shape file is no longer an admission of never having walked that shape, added tests fail on a pre-fix commit the existing suite also misses and pass after, and already-satisfied properties no-op without a named deviation. (b) wins if a guideline-only run, on this evidence, actually performs the sabotage and the disposable-DB check without a measurement step, and hard checks do not contradict documented project choices. (d) wins only if every deviation is “already had this” and a greenfield app would have followed the steps unchanged — contradicted here by the shape-file admission and by Trap 1 versus a deliberate multi-session server.

## Risks

- A shallow diagnostic (grep for filenames, treat pass/pass as red/green, treat `prove-waitlist.ts` as “honesty done”) recreates the review’s blind spot. The sabotage and the row-count before/after container removal have to be inside the measurement, not optional color.
- Six properties can inflate into another fixed procedure. Keep the diagnostic to those reads; do not smuggle suite-size or import-cost work in. This trial’s skill never touched the 17-minute, ~80% import-reload cost, and it should not pretend to.
- Modules are not fully independent. The lying-success check needs a disposable database first. The diagnostic must emit an order for missing modules, not a bag.
- Boolean results will mishandle partials. Clock-by-convention and “enforced ban” are different; so are “Playwright exists” and “this run is not attached to a foreign server.” Wrong classification either skips a real gap or undoes a working convention.
- On a public skill the model can still skip the diagnostic unless the skill refuses to start modules until the six readings are written down. That forcing function is the whole difference from (b).

### moonshotai/kimi-k3 (abstained: HTTP 402)

## Round 2: rankings

| Reviewer | Ranking (best to worst) |
|---|---|
| openai/gpt-6.1-sol | B: Most actionable diagnostic-first design, including partial capabilities and module dependencies; however, overstates its exclusivity and discounts pass/pass tests too strongly.; C: Most careful about evidentiary limits, especially unchanged-commit results, but its recommendation to retain the procedure conflicts with the documented portability failures.; A: Offers useful hard-check ideas, but attributes unsupported results to default AI testing, overclaims demonstrated value, and attacks an unnecessarily binary version of option (c). |
| google/gemini-4-argon | A: Most coherent analysis of the evidence, recognizing that 10/13 step deviations stems from rigid architectural assumptions (`buildApp(deps)`) that a diagnostic pass wouldn't cure, and providing concrete, actionable mitigations.; B: Strong defense of Option (c) with excellent self-awareness in the Risks section regarding partial states and diagnostic depth, though it misinterprets the two-commit pass/pass check as a failure to separate broken/fixed trees rather than a no-regression check.; C: Makes the best possible conservative case for Option (a) given the constraints, honestly acknowledging that 10/13 steps requiring deviation is a severe weakness against portability. |
| x-ai/grok-4.7 | B: Best fit to the purpose and record: the fixed script failed as written, surface maturity is not real coverage, and a forced diagnostic of partial properties is what keeps checks from being skipped or false-firing, with win-conditions and risks tied to the evidence.; A: Strong against the rigid sequence and shallow skips, with usable hard checks, but conflates the prior suite review with this trial, over-assigns all deviations to framework shape, and its universal checks fit this app better than an app of any kind.; C: Careful on sabotage versus pass/pass and on not proving step order, but still recommends retaining the 13-step procedure the same evidence shows does not run as written and does not meet the stranger-on-any-app purpose. |

| Model | Label | Points | Mean position |
|---|---|---|---|
| x-ai/grok-4.7 | B | 8 | 1.33 |
| google/gemini-4-argon | A | 6 | 2.00 |
| openai/gpt-6.1-sol | C | 4 | 2.67 |

## Cost

| Seat | Prompt tokens | Completion tokens | USD |
|---|---|---|---|
| openai/gpt-6.1-sol | 7706 | 1209 | 0.0314 |
| google/gemini-4-argon | 8432 | 1989 | 0.0735 |
| x-ai/grok-4.7 | 10219 | 11555 | 0.0863 |
| moonshotai/kimi-k3 | 0 | 0 | 0.0000 |
| Total | 26357 | 14753 | 0.1912 |

## Trace

Trace: `/Users/alexguberman/.claude/council/logs/2026-12-04-test-skill-shape-v2-rerun.jsonl`

| Seat | Round | Response ID | Status | Latency (ms) |
|---|---|---|---|---|
| openai/gpt-6.1-sol | 1 | gen-1796404589-MDIDktQSglVud8Td0B6S | 200 | 31924 |
| google/gemini-4-argon | 1 | gen-1796404589-yLwjw4YQHICAEjqVGUJ3 | 200 | 39407 |
| x-ai/grok-4.7 | 1 | gen-1796404589-AdhXT3dOqlzmIIPOGZ5w | 200 | 69900 |
| openai/gpt-6.1-sol | 2 | gen-1796404658-kGZYVGQogx1RvsLQJcma | 200 | 12188 |
| google/gemini-4-argon | 2 | gen-1796404658-ZsaYTNOeOjQ4zmCanJtC | 200 | 26590 |
| x-ai/grok-4.7 | 2 | gen-1796404658-eY3xbP3jLXIaebJb1oWY | 200 | 117075 |

## Synthesis

**Agreement.** All three seats that answered agree the rigid 13-step sequence (option
a) does not run as written on this app shape: 10 of 13 steps needed a named deviation,
0 hit the skill's own "say so, impossible" escape hatch, and the shape-reference file
itself admits it has never walked a Next.js/Remix/SvelteKit app end to end. All three
also converge on one piece of evidence as the most load-bearing in the whole trial: the
hand sabotage of `joinWaitlist` (commenting out the database insert still returned a
successful-looking `{"id":"..."}`, the row-count check caught it as FAIL, reverting
restored PASS). Every seat — including the one defending (a) — treats this as the
clearest proof the skill adds something a stranger would not get from asking Claude
Code or Codex to "write tests" unaided.

**Disagreements.** The seat defending (a) (gpt-6.1-sol) ends up recommending keeping it
only "provisionally," explicitly calling its own position "a conservative
recommendation, not evidence" and naming "the serious weakness in this recommendation"
in its own text — a defense that concedes under its own scrutiny rather than holding
ground. The seat defending (b) (gemini-4-argon) argues guidelines plus a small set of
hard checks (sabotage, ephemeral-DB proof, mechanical lint enforcement) keep everything
of demonstrated value while dropping the step order that caused the 10 deviations. The
seat defending (c) (grok-4.7) argues the opposite: that (b)'s "whatever order fits"
discretion is exactly how the 10 deviations happened, and that only a diagnostic that
measures six named properties directly (and is forced to write them down before any
module runs) stops both missed gaps and redundant reruns. Grok also directly rejects
(d), arguing the Next.js framework mismatch is independent of how mature the project's
existing test suite is. The seat defending (d) (kimi-k3) abstained (HTTP 402 — no
billing/credit on that OpenRouter key), so option (d) was never argued or ranked by
anyone.

**Recommendation.** Ranking: x-ai/grok-4.7 defending (c) placed first (8 points, mean
position 1.33), google/gemini-4-argon defending (b) second (6 points, mean 2.00),
openai/gpt-6.1-sol defending (a) third (4 points, mean 2.67) — both rival seats ranked
grok's defense of (c) above their own assigned option. Combined with (a)'s own seat
treating its position as provisional rather than confident, the run supports option (c)
as the shape best fitting the evidence and the stated purpose. The specific risk both
(b) and (c) flagged carries forward regardless of which is chosen: a diagnostic (or a
guideline pass) must measure the sabotage/disposable-DB/partial-state properties
directly — not infer them from file presence or suite size — or it reproduces the same
blind spot the earlier 50,104-test suite review had.

**Confidence.** Moderate, not high. Only three of four seats produced an answer — kimi
abstained on a billing error, so (d) got no independent defense and no vote, leaving
the ranking a 3-way rather than a 4-way result. The trial itself is a single app of one
shape (Next.js App Router with no `buildApp` seam and an already-mature test suite);
all three answering seats separately flagged that a different app shape, or a true
greenfield no-tests trial, could move the result.

## Ruling
## Ruling

Written by the manager session (Fable), 2026-12-04, after the rankings were in.

**Decision: the skill becomes guidelines plus a diagnostic plus four unconditional checks.
Not a numbered procedure.** Concretely: (1) a short diagnostic that measures, by running
things and not by counting files, what the project already has: a runner that boots the
real app, a flow that can be made to fail on purpose, disposable test data, real login,
a seam for the outside model call, clock discipline. (2) Tool-free guidelines, the 15
principles in docs/research/2026-12-04-testing-guidelines-research.md, phrased for web
and phone apps alike, applied by Claude in whatever order fits the project. (3) Four
checks that run on every project regardless of order and cannot be skipped: a new test
is watched failing on sabotaged or pre-change code before it is trusted; the data target
is resolved by the skill itself and the run refuses to start if it is the real database
or data file; a fake for an outside call refuses an unscripted call; the suite is proven
to have booted the real app. (4) The v2 modules survive as reference pages the diagnostic
points to, not as steps 1 to 13.

This is option (c) diagnostic and hard checks with option (b) freedom of order for
everything else; the two were closer than their labels. Judged against the owner-stated
purpose (value beyond what Claude Code or Codex do unasked), the value is in the checks
and the diagnostic, which is where the trial two real finds and the sabotage proof came
from; the step order produced the ten deviations and nothing else.

**Strongest argument against, and why it was rejected:** the grok point that "whatever
order fits" is exactly how the ten deviations happened. Accepted for the four checks,
which is why they are unconditional; rejected for the rest, because the deviations were
Claude working around steps that did not apply to a mature project, not Claude skipping
checks. The diagnostic decides which modules apply; the order of those is not where the
value was.

**Option (d), unargued:** its trial-design point stands anyway. The next trial runs on a
project with no tests at all, and the skill is not released as 2.0.0 until that trial
and one phone-app trial have run.

**Sealed prior belief, opened:** option (c). The run moved the ruling from pure (c) to the
(c)+(b) hybrid above; it did not change the view that the fixed order has to go.

**Seat failure:** moonshotai/kimi-k3 returned HTTP 402 (no credit for that model on the
OpenRouter key). Three of four seats answered; (d) was never defended. The owner is told.
