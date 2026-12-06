# Council: test-skill-v2-first-trial

- Date: 2026-12-04
- Cwd: `/Users/alexguberman/Projects/claude-skills`
- Seats: openai/gpt-6.1-sol, google/gemini-4-argon, x-ai/grok-4.7, moonshotai/kimi-k3
- Chairman: the calling Claude session

## Brief

# Brief: does the 13-step `test-an-ai-built-app` v2 skill survive contact with a real stranger's project?

## Context

`test-an-ai-built-app` is a public Claude skill (live release 1.4.1) that teaches someone who built
an app with an AI tool to put a trustworthy test floor under it: name the app's shape (one of five:
own-database server, browser-on-hosted-backend, full-stack framework, phone app, or platform-hosted —
refused outright), state the real condition of the project, prove one real flow red-then-green by
hand before installing any runner, pin a runner, use a real disposable database (never faked), use a
real seeded login session (never a faked auth client), open one seam and fake exactly one outside
call (the model), add a failure case plus a revert-check, make the run unable to lie, inject the
clock, and hand back a scenario registry. Version 2 (13 steps, unmerged, branch
`feat/test-an-ai-built-app-v2`) is a reorder/expansion of v1 (11 steps): it added the shape-naming
gate, moved the hand red/green proof earlier, added the login step, and added a second model-fake
pattern for calls with no natural schema.

Today v2 was trialled exactly as a stranger would run it — no insider shortcuts — against a real,
mature Next.js + Drizzle + Postgres project (`a gym-management dashboard (private)`) whose own test suite (2,455
test files, Playwright E2E, a hand-built disposable-database lifecycle, a real model-call seam with
its own fake, clock-injection by convention) was already written by Claude Code, independent of this
skill, before the trial started.

## The evidence

**Shape match.** The skill matched this project to shape (c), full-stack framework — and shape (c)'s
own reference file opens by marking itself "Unproven — walk before claiming": "Nothing in the map
this skill is built from has walked Next.js, Remix, SvelteKit or a similar framework end to end." The
one shape that matched a real stranger's project was the one shape the skill admits it has never
walked.

**Intervention count.** Of 13 steps: 3 ran exactly as written (Step 1 shape-naming, Step 2 state
report, Step 12 phone-app — correctly "not applicable"). 10 needed a named deviation. 0 hit a hard,
documented refusal. The 10 deviations:

- Step 3 (red/green proof): entry point picked one layer below the route/button the skill specifies,
  because this shape has no clean HTTP boundary to curl without seeding a real session.
- Step 4 (pin the runner): runner was already installed, pinned to a version *range*, not the fresh
  exact-pinned install the step assumes.
- Step 5 (disposable database): the project's own database lifecycle was already built, to a
  different (not weaker) design than the skill's reference — e.g. it overwrites-and-warns on a set
  connection var rather than refusing.
- Step 6 (login): login was not actually walked through; the flow was tested one layer beneath the
  session gate and recorded as "unproven," not assumed to work.
- Step 7 (the seam): the project's real seam selects its fake via an environment variable the
  skill's own rule 2 names explicitly as forbidden ("never an environment variable the app reads for
  itself").
- Step 8 (fake the model call): neither of the skill's two documented model-port patterns
  (`ai`-package `generateObject`-shaped, or hand-rolled `fetch` for free text) matches the project's
  actual multi-turn, tool-using agentic loop against the raw Anthropic SDK — the reference file
  itself predicts this gap for shape (c).
- Step 9 (revert-check): came back vacuous — passed on both the pre-trial commit and the post-trial
  commit — because this trial made no real production fix; nothing was broken for it to catch.
- Step 10 (run can't lie): the project's own Playwright config deliberately reuses a local dev
  server — the skill's own Trap 1, by name — for a documented reason (several concurrent AI coding
  sessions on one Mac sharing one preview server), not as an oversight.
- Step 13 (hand back): the scenario registry file was not written — out of this trial's own scope,
  not a skill failure, but still a step that did not complete as written.

**The red/green check (Step 3's whole mechanism).** It came back green on both sides: the chosen
flow (`joinWaitlist`) already worked correctly, and the project already had its own hand-built
sabotage script (`scripts/prove-waitlist.ts`) for the same flow, independent of the skill. The only
real red/green evidence in the entire trial was one piece of manual sabotage (commenting out an
insert, watching the row-count assertion catch it, reverting) — not anything the skill's revert-check
mechanism itself produced.

**Did the skill catch a real defect the existing suite missed? No.** Stated plainly in the trial
record: nothing was broken to find, and the project's own suite already guarded against the specific
bug class ("a response that says saved while nothing was written") that Step 3 is built to catch. The
skill's net new findings, across the whole 13-step run, were exactly two: it is the reason anyone
noticed this project enforces clock-injection only by convention, with no ESLint/CI guard, and the
reason anyone noticed the project's agentic tool-use model loop matches neither of the skill's two
documented fake patterns.

**Owner's verdict, quoted:** "Marginal on this project, not useless and not a clear win. This
project already does, on its own, most of what the skill tries to teach from zero... The clearest
proof the skill is not pulling much extra weight here: the one check built to show a new test
actually catches a bug... came back green on both sides, because nothing was actually broken for it
to catch."

**From an earlier review of the skill text itself (not this trial):** an app with no config seam can
leave the smoke test pointed at the real data file, and the skill does not guard against that on
every shape; one earlier dry run left stray rows in a database while still reporting green, caught
only because someone counted rows by hand; the phone-app and browser-on-hosted-backend shapes remain
untested end to end (same "unproven" status as the full-stack-framework shape this trial exercised).

## The question for the council

1. Given this evidence, is a 13-step linear procedure the right shape for a public skill meant to be
   run by a stranger on an *arbitrary* AI-built app — or should it be restructured, e.g. into a short
   diagnostic that first measures what the project already has (test runner, database lifecycle,
   model seam, clock discipline, server-sharing behaviour) and then routes the reader to only the
   steps that are actually missing, skipping or shortening the rest? If restructure, describe
   concretely what the diagnostic measures and how it routes.

2. Which *specific* changes to v2 would have turned this trial from "marginal" into "useful" on this
   project? Name them as edits to the skill's actual steps (step number, what text or check changes),
   not as general advice ("be more flexible," "detect existing infra").

3. Should the skill explicitly target projects with no real test suite — say so up front, and refuse
   or shorten itself on a project that already has one (like this one, with 2,455 test files and a
   working disposable-database lifecycle before the skill ever ran)? If yes, what should it actually
   check to detect "this project already has a real test suite" reliably, without just trusting a
   line in a README (the skill's own Step 2 already distrusts READMEs for the opposite claim)?

4. What guard should the skill itself carry — built into the lifecycle script or the step text, not
   left to the reader's own vigilance checking env vars by hand — so that a reader's real database or
   real data file can never be touched, on *every* one of the five shapes, including the no-engine
   flat-file case and the no-config-seam case the earlier text review flagged?

Give a clear recommendation per question, not a survey of options, plus the risk of your own
recommendation.


## Attachments

none

## Round 1: answers

### B = openai/gpt-6.1-sol

## Recommendation

**Restructure v2 before merging it as a general-purpose skill.** Keep the 13 steps as modules, not a compulsory itinerary. Put a short, evidence-based diagnostic and a mandatory isolation gate ahead of them.

This trial supports a narrow conclusion: **the skill’s principles mostly fit this project; its procedure and reference implementations did not.** It did not demonstrate incremental defect detection, authenticated end-to-end coverage, or a successful full-stack-framework walkthrough. Nor does one mature project establish that the skill is ineffective for its intended beginner audience.

## 1. Replace the linear procedure with diagnostic routing

The diagnostic should produce a small capability table. Each row must be **verified, missing, or unproven**, with a command, inspected artifact, or observed result as evidence.

| Capability | Evidence required | Route |
|---|---|---|
| App shape and execution boundary | Actual entry points, deployment/runtime configuration, persistence and external services | Select references; expose unsupported boundaries immediately |
| Runner | Dependency and lockfile resolution; execute one relevant test | Reuse if verified; install only if absent |
| Storage isolation | Lifecycle implementation, effective destination, fresh allocation, cleanup and safety checks | Adopt if safe; repair if deficient; block execution if uncertain |
| Authenticated flow | Real test identity/session reaching a protected route or UI | Skip setup if verified; otherwise implement or explicitly leave the flow incomplete |
| Model boundary | Actual SDK call path, fake selection mechanism, blocked live calls, representative protocol behavior | Reuse, repair, or add the appropriate adapter |
| Test sensitivity | A controlled sabotage makes the relevant assertion fail | Accept existing evidence or perform a targeted mutation |
| Run integrity | Server identity, readiness, process ownership, failure propagation | Reuse verified configuration or repair it |
| Clock discipline | Production clock call sites, injection points, automated enforcement | Add only the missing mechanism or enforcement |
| Handoff | Existing scenario inventory with evidence links | Update it rather than create a duplicate |

Give the diagnostic a bounded effort budget. If evidence cannot be established promptly, mark it **unproven** rather than undertaking an unlimited infrastructure audit.

Route to three outcomes:

- **Foundation:** missing capabilities; execute the relevant construction modules.
- **Gap audit:** substantial infrastructure exists; investigate only missing or unproven capabilities.
- **Blocked:** isolation or a required execution boundary cannot be established safely.

**Risk:** auditing existing infrastructure can become harder than installing new infrastructure. Bounded verification and explicit uncertainty are essential; “detected a config file” must not become “verified capability.”

## 2. Specific edits that would have improved this trial

These changes would have made the trial **more useful as a gap audit**, not guaranteed discovery of a production defect.

| Step | Concrete edit | Effect on this project |
|---|---|---|
| **1 — Shape** | Add: “An unproven shape is an experimental route, not a validated walkthrough. Identify unsupported auth, storage and model boundaries before proceeding.” | Would have exposed the framework and agent-loop gaps upfront instead of discovering them midway. |
| **2 — State report** | Require the capability table above and select Foundation or Gap audit mode. Do not use test-file count as a completion criterion. | Would have avoided rebuilding or ceremonially rechecking already-established infrastructure. |
| **3 — Hand proof** | Replace the universal repair narrative with two branches: **known defect → reproduce then repair**; **working flow → controlled sabotage then restore**. State that a lower-layer check does not prove the protected route or UI. | The insert sabotage becomes legitimate sensitivity evidence, while the authenticated flow remains honestly unproven. |
| **4 — Runner** | Add a reuse branch: inspect the lockfile’s resolved version and verify reproducible installation. Distinguish a manifest range from an unlocked dependency. Require exact pinning for a new installation, not automatic repinning of existing infrastructure. | Avoids treating an existing, potentially reproducible setup as a deviation merely because its manifest uses a range. |
| **5 — Disposable storage** | Replace “match this lifecycle implementation” with enforceable safety postconditions: fresh isolated storage, verified effective destination, restricted access, bounded cleanup and refusal on ambiguity. | Allows a different lifecycle design if it satisfies the safety contract. Overwrite-and-warn alone is not sufficient evidence either way. |
| **6 — Login** | Add an audit path that executes an existing seeded-session test through the protected boundary. If that cannot be done, report “authenticated coverage unproven”; never substitute a service-layer test. | Would have made the principal missing coverage explicit and actionable. It would not retroactively prove login. |
| **7 — Seam** | Replace the blanket environment-variable prohibition with: “Fake selection must be confined to an isolated test launch, must fail closed on missing fake configuration, and must not silently permit a real provider call.” Require evidence that production launch cannot accidentally select the fake. | Evaluates the actual risk of the existing seam instead of rejecting its selection mechanism by name. |
| **8 — Model fake** | Add an Anthropic SDK agent-loop adapter pattern. Exercise tool-use responses, tool-result feedback, a later response turn and a termination/error path. Assert tool arguments and resulting state; deny live provider access. | Directly addresses one of the trial’s two genuine new findings. |
| **9 — Revert-check** | Split **regression evidence** from **sensitivity evidence**. Use a pre-fix checkout only when a relevant production fix exists. Otherwise require a targeted mutation, failure for the intended reason, restoration, then green. | Eliminates the vacuous pre/post comparison. Report “no historical regression demonstrated,” not failure to invent one. |
| **10 — Run integrity** | Replace “never reuse a server” with “never trust an unidentified server.” Default to a fresh process; permit reuse only with verifiable build identity, test storage namespace and configuration, plus an exclusive lease or equivalent isolation. | Makes the shared-server arrangement assessable. If concurrent sessions can change code/config underneath it, this test still needs a dedicated instance. |
| **11 — Clock** | Add a check for automated enforcement of clock injection. Where the project uses injected clocks, add lint/static checks against direct production clock access outside approved adapters. | Turns the convention-only finding into an enforceable improvement. |
| **13 — Handoff** | Generate a compact capability/scenario report containing verified boundaries, mutations performed, unresolved gaps and reused infrastructure. Permit updating an existing registry. If omitted, label the run partial. | Produces a useful deliverable without pretending the trial completed every step. |

Step 12 needs no substantive change on this evidence.

**Risk:** more adapter patterns and exceptions can make the skill sprawling. Keep the main document short; put implementation patterns in references and require each exception to satisfy explicit invariants.

## 3. Explicitly target weakly tested projects—but shorten, do not refuse, mature ones

**Yes: state upfront that the primary audience is projects without a trustworthy test floor.** For mature projects, offer a bounded gap audit rather than refusing assistance or forcing the foundation sequence.

Detect maturity through observed capabilities, not repository size or README claims. At minimum:

1. Run an existing relevant test using the repository’s resolved dependencies.
2. Verify that it reaches real disposable persistence and checks a meaningful durable outcome.
3. Inspect and safely validate the storage lifecycle.
4. Verify real session handling if authenticated coverage is claimed.
5. Establish that a targeted mutation causes the expected failure, using existing reproducible sabotage tooling where available.
6. Check that the test command propagates failure and cannot silently use an unrelated server or real external provider.

A project can qualify for shortened routing while still having unproven rows. There is no need for a binary “real suite” certificate.

On this project, verified runner, lifecycle and sensitivity evidence would route directly to **auth-boundary proof, agent-loop support, clock enforcement and shared-server integrity**.

**Risk:** one strong flow does not validate 2,455 test files. Describe the result as “foundation verified for this scenario,” never “suite trustworthy everywhere.”

## 4. Make isolation mandatory and capability-based

**Do not promise that environment-variable checks can make real data untouchable.** An arbitrary app can ignore configuration, open a hard-coded file, inherit credentials or contact a remote service.

The mandatory rule should be:

> Before executing app code—including migrations, seed scripts, imports with side effects, or manual smoke checks—launch it inside a disposable boundary that lacks write access and credentials to real resources. If that boundary cannot be established, stop.

The launcher should enforce:

- **Files:** disposable workspace and home directory; no writable mounts of the original repository, real data directories, host home or credential stores. Copy fixtures rather than sharing writable files.
- **Databases:** freshly allocated database/instance with credentials authorized only for that allocation. No production credentials or privileged database socket.
- **Environment:** allowlisted variables, not wholesale inheritance.
- **Network:** deny outbound access by default; permit only disposable services and approved local fakes. Real authentication, email and hosted-backend credentials must not leak through.
- **Lifecycle:** record resource ownership; cleanup may destroy only resources created by that run.

Apply this to every supported shape:

- Own-database and full-stack apps: isolated database plus isolated filesystem.
- Flat-file/no-engine apps: disposable filesystem copy; original paths unavailable.
- Browser-on-hosted-backend: dedicated test tenant/project with scoped credentials and a verified target; otherwise stop.
- Phone apps: disposable emulator/simulator state and test backend; no personal device storage or production account.
- Platform-hosted apps: retain refusal unless equivalent isolation can actually be established.

**No configuration seam is not permission to use real data.** Supply an isolated filesystem layout, add a seam inside the isolated copy, or refuse execution.

**Risk:** this raises setup cost and will block some beginner projects. That is the honest trade-off. “Never touch real data” requires denied capabilities, not a warning followed by a green test.

### D = google/gemini-4-argon

### 1. Structure of the skill

**Recommendation:** Restructure the 13-step linear procedure into a **2-step Diagnostic Router (Steps 1–2) followed by two distinct execution modes: Bootstrap Mode (0-to-1) and Audit Mode (existing suite).** Do not force a mature codebase to execute bootstrap installation steps from scratch.

**Reasoning:** A linear 0-to-1 script collides with existing architecture, forcing 10 deviations out of 13 steps and rendering the output "marginal." However, the skill's underlying checklist *did* surface two real architectural gaps (convention-only clock discipline and an undocumented agentic model seam). Turning the skill into a diagnostic router preserves the 0-to-1 pedagogy for untested apps while turning steps into high-value verification checks for mature apps.

**Concrete Diagnostic & Routing:**
Expand Step 2 (State Report) to run an automated 5-point inspection before running Step 3:
1. **Runner & Test Count:** Count `*.test.*` / `*.spec.*` files and check `package.json` for a test runner.
   * *Route:* If 0 tests -> run **Step 4 (Pin Runner)**. If >0 tests -> skip Step 4; verify runner executes cleanly.
2. **DB Isolation:** Grep test setup files for database lifecycle hooks (e.g., `testcontainers`, ephemeral schema creation, transaction rollbacks, or test-specific `DATABASE_URL` overrides).
   * *Route:* If missing -> run **Step 5 (Build Disposable DB)**. If present -> run **Step 5-Audit** (verify prod-DB canary guard).
3. **Auth Seam:** Search existing tests for session seeding or auth-bypass helpers.
   * *Route:* If missing -> run **Step 6 (Build Login Seed)**. If present -> run **Step 3 at the HTTP/UI boundary** using the existing seed (preventing the layer-dropping deviation seen in the trial).
4. **Model Seam:** Grep for LLM SDK imports (`openai`, `@anthropic-ai/sdk`, `ai`) and check if test files inject fakes/mocks for them.
   * *Route:* If un-seamed -> run **Steps 7–8 (Open Seam & Fake Model)**. If seamed -> run **Steps 7–8-Audit** (verify no live network calls occur during test runs and check if the fake covers multi-turn/tool-use).
5. **Determinism & Server Guards:** Check linter config (`eslint`, `biome`) for banned `new Date()` / `Date.now()` rules, and check `playwright.config.*` for `reuseExistingServer`.
   * *Route:* Route directly to the failing sub-checks in **Step 10 (Run Can't Lie)** and **Step 11 (Inject Clock)**.

**Risk:** The diagnostic adds branching complexity to the prompt. If the diagnostic heuristics produce a false positive (e.g., detecting a mocked DB as a "real disposable DB"), the skill will skip building foundational infrastructure that the project actually lacks.

---

### 2. Specific changes to v2 to make it "useful" on this project

**Recommendation:** Make five specific surgical edits to Steps 2, 3, 6, 8, 9, and 11.

**Reasoning:** Every deviation and vacuous result in the trial stemmed from the skill assuming a greenfield state, lacking a pattern for Next.js server actions/agentic loops, or relying on a git-revert mechanism that only works when fixing a pre-existing bug.

**Specific Edits:**
* **Step 2 (State Report) & Step 9 (Revert-Check):** Replace the git-commit revert check when no bug is being fixed with a **Mandatory Mutation Check**. 
  * *Text change in Step 9:* "If the flow under test already passes before you write code, do not compare pre-trial and post-trial commits. Instead, introduce a deliberate 1-line sabotage in the production handler (e.g., comment out the `db.insert`/`db.update` statement or return early), run the test to prove it turns RED, and `git checkout -- <file>` to restore GREEN."
* **Step 3 (Red/Green Proof) & Step 6 (Login):** Swap their order for Shape (c) (Full-stack frameworks) OR explicitly permit Server Action / Service-layer entry points when session cookies block raw `curl`.
  * *Text change in Step 3:* "For Shape (c) apps where HTTP routes require an encrypted framework session cookie, either run Step 6 (Seed Login) *before* Step 3, or invoke the exported Server Action / controller function directly in a 10-line runner script with a seeded user ID, recording the HTTP cookie layer as deferred to Step 6."
* **Step 7 (The Seam) & Step 8 (Fake the Model Call):** Add **Pattern 3: Stateful Agentic / Tool-Use Loop** and relax Rule 2 for process-isolated E2E tests.
  * *Text change in Step 7:* "Exception to Rule 2: In Shape (c) E2E tests where Playwright boots a separate server process, selecting a fake adapter at server boot via a dedicated test-only env var (e.g., `AI_ADAPTER=fake`) is permitted *only* if the production entry point throws a fatal error if `AI_ADAPTER=fake` when `NODE_ENV === 'production'`."
  * *Text change in Step 8:* "Add Pattern 3 (Multi-turn Tool-Use SDKs): Define a scriptable turn-queue fake (`FakeAgentStream`) that takes an array of canned assistant responses (`[{ type: 'tool_use', name, input }, { type: 'text', text }]`) and asserts against the accumulated message history array passed on each turn."
* **Step 11 (Inject the Clock):** Add an automated linter enforcement step.
  * *Text change in Step 11:* "After injecting the clock, add an ESLint `no-restricted-globals` / `no-restricted-properties` rule (or Biome equivalent) banning direct calls to `Date.now()` and `new Date()` inside `src/` (excluding the clock helper file), and verify the linter fails when a raw `Date.now()` is added."

**Risk:** Adding Pattern 3 (Agentic tool-use fakes) and Next.js Server Action rules increases the token footprint of the skill, potentially diluting the model's attention on simpler apps.

---

### 3. Targeting and detecting existing test suites

**Recommendation:** Do **not** refuse projects with existing test suites; instead, **explicitly declare two modes up front** ("Bootstrap from Zero" vs. "Audit & Harden Existing Suite") and automatically switch to Audit Mode when a real suite is detected.

**Reasoning:** AI-built apps frequently have *partial* or *lying* test suites (e.g., 500 unit tests where the database is completely mocked with `vi.mock`, giving false confidence). Refusing a project just because it has test files abandons the user when they might have a completely fake test floor. However, running Bootstrap Mode on a mature suite wastes time. Detecting the *reality* of the suite allows the skill to switch to Audit Mode.

**Concrete Detection Mechanism (in Step 2):**
Do not read the README. Execute four concrete mechanical checks:
1. **File & Execution Check:** Find `*.test.*` / `*.spec.*` files. Run the test script in a single file with `--run`. Does a real runner execute and exit 0?
2. **Anti-Mock DB Check:** Grep the test directory for `vi.mock` / `jest.mock` targeting the database client or ORM (`drizzle`, `prisma`, `pg`, `supabase`). Confirm the test setup connects to a local port, socket, or ephemeral file.
3. **Mutation Smoke Check:** Pick one existing integration test, comment out the core side-effect line in the production file it tests, and re-run that single test. If the test **fails**, the suite is real.
4. **Routing Rule:** If Check 1, 2, and 3 pass (and test count > 10), announce: *"Real test suite detected. Switching from Bootstrap Mode to Audit Mode"* and skip straight to auditing the seams (Steps 7, 8, 10, 11) and adding one net-new scenario (Step 9).

**Risk:** Running a mutation check on an unfamiliar existing test suite during Step 2 can fail to revert cleanly if the agent crashes mid-step, leaving a dirty working tree. The skill must enforce `git status --porcelain` cleanliness before starting.

---

### 4. Built-in guard against touching real databases or data files

**Recommendation:** Mandate a **Pre-Flight File Fingerprint & Network/Canary Sandbox Guard** executed by a wrapper script *before* any test or Step 3 hand-proof runs.

**Reasoning:** Relying on the app to respect `DATABASE_URL` fails when an app has no config seam (hardcoded file paths or `.env` loaded internally with `override: true`). Only an external OS/filesystem-level check paired with an positive in-band canary check guarantees safety across all five shapes.

**Concrete Guard Implementation (built into Step 3 and Step 5):**
Require the skill to drop a 30-line `scripts/test-guard.mjs` wrapper that wraps the test runner and performs three non-negotiable checks:
1. **Pre/Post Filesystem Hash (protects flat-file / SQLite / no-config-seam apps):**
   Before running any test command, the wrapper scans the project tree for `.db`, `.sqlite`, `.sqlite3`, `.json` (in data dirs), and `.env*` files, recording their `mtime` and `SHA-256` hashes. Immediately after the test finishes, it re-hashes them. If any non-test data file changed, the script aborts in RED and prints the mutated file path.
2. **Positive Canary Table Check (protects client-server DBs: Postgres/MySQL):**
   The test setup script must write a single row into a table named `__test_sandbox_canary__` at the start of the run. Before running migrations or truncating tables, the teardown/setup script checks two things:
   * The connection hostname MUST resolve to `127.0.0.1`, `localhost`, or a local unix socket (hard-abort if it resolves to `*.supabase.co`, `*.neon.tech`, `*.rds.amazonaws.com`, etc.).
   * The database name MUST end in `_test` or match an ephemeral container ID, AND must not contain production marker tables without the `__test_sandbox_canary__` table already present.
3. **Process Env Scrubbing:**
   The wrapper spawns the test runner with a scrubbed environment (`env -i` equivalent in Node `child_process.spawn`), explicitly deleting production keys (`PROD_DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, live `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`) before the app process boots, ensuring that even if the app ignores the test seam, any attempt to reach production credentials fails closed with an authentication/connection error.

**Risk:** If an app explicitly calls `dotenv.config({ path: '.env.local', override: true })` inside its own boot code, process env scrubbing alone will be bypassed by the `.env.local` file read. Therefore, the wrapper script must temporarily rename `.env` / `.env.local` (or bind-mount/symlink them to `.env.test`) for the duration of the test run, which risks leaving `.env.local` renamed if the Node wrapper process is killed with `SIGKILL` (`kill -9`).

### A = x-ai/grok-4.7

**1. Restructure. Do not keep a single 13-step line for an arbitrary stranger project.**

Keep the thirteen steps as modules. Put a short diagnostic in front that measures what is already true, then runs only the missing or unsafe modules. A linear script is the right shape only for a from-zero app. This trial was the common other case: 3 steps ran as written, 10 needed a named deviation, 0 hard refusals, and the only shape that matched (full-stack framework) is the one the skill itself marks unproven. A stranger will not know which deviations are allowed. The diagnostic has to decide.

Measure, by running checks, not by reading the README:

- Shape, including “no clean HTTP boundary without a session.”
- Runner present or not, and whether the pin is exact or a range.
- A disposable data target that is not the developer’s normal database or data file (prove by a canary write and an unchanged original, not by a comment in setup).
- A seeded login that actually passes the session gate, versus a test that stops one layer below it.
- How the model fake is selected (injected port, test-only env var the production entry refuses, or an env var the app reads for itself) and which call shape it is (`generateObject`, plain `fetch`, or a multi-turn tool loop on the raw SDK).
- Clock: convention only, or a lint/CI fail.
- Whether the runner starts its own server or reuses a shared dev server, and whether that server’s data target is the disposable one.
- Whether any guarded flow is currently red, or the suite is already green.

Route: no runner and no disposable data target → full linear path. Those exist and the canary proves isolation → audit path only: seam safety, unmatched model pattern, clock guard, lie-proofing, and a sabotage the skill itself performs and reverts. Do not reinstall, do not replace a lifecycle that already isolates, do not claim a flow proven at a layer you did not touch.

Risk: the diagnostic becomes a second skill, and a wrong “already fine” measurement skips a step the stranger needed. Mitigate by failing closed: if a measurement is inconclusive, run the module.

**2. These edits would have made this trial useful. General flexibility would not.**

- **Step 1 / shape (c) reference.** Delete the instruction to prescribe a curl at the route for this shape until a Next.js walk exists. Text: if the route sits behind a session and no seeded session exists yet, the first proof is the function the route calls; record the layer; do not call the HTTP flow proven. The reference file must gain a third model-fake pattern (below) or Step 1 must refuse to claim shape (c) coverage for agentic SDK loops.
- **Step 3.** The step itself performs the sabotage and reverts it: comment out the write, assert the row-count (or “saved but nothing written”) check goes red, restore, assert green. If a sabotage script already exists for that flow, run that script; do not invent a second one. Green-on-both-sides without a sabotage this session is a failed step, not a pass. If a suite already guards that bug class, say so and move the new work to the gaps below — do not pretend Step 3 found a defect.
- **Step 4.** If a runner is already installed, do not reinstall. Record pin form. A range pin is a deviation to close (exact version or lockfile hash in CI), not a fresh install.
- **Step 5.** Do not replace an existing lifecycle. Diff it against a checklist: test process cannot resolve the non-test URL; data is torn down; seed is real. Overwrite-and-warn versus hard refuse is a failed checklist item only if the non-test target is writable. Failed items are the work.
- **Step 6.** “Unproven” is not a completed step. Either walk a seeded session through the gate, or the hand-back must say authenticated flows are uncovered. No silent pass one layer down.
- **Step 7.** Replace the blanket env-var ban. Forbidden: an env var the production entry will honor, or any var that can select the real database. Allowed: a test-only selector that the production entry throws on if set. The check is: start the production entry with the fake selector set and assert it refuses. That turns this project’s deviation into the actual safety finding.
- **Step 8.** Add the pattern the reference already predicts and this project hit: fake the agent function or `messages.create` used by a multi-turn tool loop; script `tool_use` then end; assert tool order. Do not force `generateObject` or a one-shot `fetch` onto that loop.
- **Step 9.** Run the revert-check on the Step 3 sabotage, not on two green commits. If both sides are green, the check did not run — fail the step.
- **Step 10.** Trap 1 is not cleared by a documented reason. Reuse of a local dev server passes only if startup asserts the disposable data target and a dedicated test port (or lock) stops another session attaching a different database. Otherwise fail.
- **Step 13.** No registry file means the run is incomplete. Minimum entry: flow, layer actually proven, sabotage diff that went red then green.

On this project those edits yield four real results instead of a marginal replay: pin is a range, clock is convention-only, the model loop matches neither documented fake, and Trap 1 is only safe if the shared server is proven to be the disposable database.

Risk: mandatory sabotage can be left in the tree if the session dies before restore. The step must restore in a `finally` / trap, and Step 9 must fail if the sabotage diff is still present.

**3. Say the from-zero audience up front. Do not refuse a project that already has a suite. Shorten to the audit path.**

Refusing this project would have thrown away the only two findings the trial produced. A public skill that only works on empty apps should say that in the first screen — and then still audit, because “we have tests” is the claim Step 2 already refuses to trust from a README.

“Real suite” is not a file count and not a README line. All three must hold, each by execution:

- A test script runs and exits 0 (time-boxed). Generated junk that does not run does not count.
- At least one test asserts a persisted side effect, not a mocked return.
- A canary write during that test leaves the developer’s normal database or data file unchanged, and a one-line sabotage of that write makes the test go red.

If all three hold, audit path only. If tests exist but are mock-only, or the canary touches the real file, do not shorten — that is the dangerous case, and it must take the full data-target modules.

Risk: a large mock-heavy suite plus one real DB test will be classified as “real” and skip modules the mocks still need. Accept that. The hazard you must not skip is a green suite pointed at real data, which the canary catches. File count (2,455 or otherwise) must not be an input.

**4. The skill owns a preflight and a postflight. The reader’s vigilance is not the guard.**

Ship one script the lifecycle runs before the app process and one after, on every shape. Do not trust the project’s lifecycle; wrap it.

Preflight resolves the data target the test process will actually use (URL or file path). Refuse to start if it equals the non-test `DATABASE_URL` / `.env` value, a non-local host, a device store, or the app’s real data file (same path or same inode). Hard refuse, not overwrite-and-warn. Platform-hosted stays refused. Phone: emulator fixture only, else refuse. Browser-on-hosted-backend: refuse write tests against any URL that is not local and created this session — that refusal must be mechanical, because this trial never hit a documented hard refusal.

No-config-seam and no-engine flat-file: do not point the smoke test at the real file. Copy the file (or the project tree) to a temp dir and run against the copy. If there is no seam and a copy cannot be made the thing the app opens, refuse the run. Do not “try anyway.”

Postflight hashes the original file or counts rows on the non-test database. If the original changed, the run is red even when every test exited 0. That is the guard the earlier dry run lacked when stray rows survived a green report.

Risk: a temp copy can still be the real file if resolution follows a symlink, and a hosted DB with no local twin cannot be copied. Both must refuse, not fall through. A wrapper the project’s scripts never invoke is also no guard — the skill’s run command has to be the only entry, and a green result the wrapper did not produce does not count.

### C = moonshotai/kimi-k3

**1. Linear procedure vs. diagnostic-first**

**Recommendation: restructure — but keep the linear path as one of the routes.** The skill's real product is six floor components (runner, red/green capability, disposable data, real auth, model seam, clock/honest run), each of which is either MISSING, PRESENT-UNPROVEN, or PRESENT-PROVEN in a given project. The trial ran the install-half of all six on a project that needed the verify-half of most. A diagnostic front-end that classifies each component, then routes, fixes exactly this.

The diagnostic measures behaviorally, never declaratively:

- **Runner:** run the existing suite; check exact-pinned vs. range; inject a deliberately failing assertion in a scratch test and confirm red, then delete. A suite that can't go red isn't a suite.
- **Database lifecycle:** diff the connection the tests use against dev; run the suite twice and confirm no row accumulation; point tests at the dev connection in a scratch run and confirm refusal or redirection.
- **Auth:** does any test create a session through the real login path, or only beneath the gate?
- **Model seam:** grep for SDK imports; classify the call shape (single-shot structured / free-text / multi-turn tool-use); run model-path tests with egress to the model host blocked.
- **Clock:** grep for direct `Date.now()`/`new Date()`; is there a mechanical guard (lint/CI) or only convention?
- **Run honesty:** check for `reuseExistingServer`, dev-port baseURLs, order dependencies.

Routing rule: MISSING → run the full step. PRESENT-UNPROVEN → run only the step's verification half. PRESENT-PROVEN → skip, but the verification result goes in the registry. The critical design move: **every step must be decomposed into an install-half and a verify-half, and the verify-half is mandatory regardless of route.** That is what distinguishes a legitimate deviation (different lifecycle design, Step 5) from a trap wearing a justification (Trap 1, Step 10) — the trial couldn't tell those apart from inside a linear run.

*Risk:* a diagnostic is itself a procedure that can misclassify, and "presence" is far easier to measure than "adequacy" — adequacy measurement is most of the skill's value, and a shallow diagnostic manufactures confidence. Mitigate by making every diagnostic check an action (run, break, block, count), never a file-exists test. Second risk: the front door gets harder for the true zero-floor novice, who benefits from linearity. Keep "all six MISSING" as the default fast path so that reader barely notices the diagnostic.

**2. Specific edits that would have flipped this trial**

- **Step 2:** extend the state report to inventory existing test infrastructure as first-class output (runner + pin status, suite pass/fail, DB lifecycle, seam shape, clock guard, server config). This becomes the Q1 diagnostic; Step 2 already exists and already distrusts READMEs, so the extension is natural.
- **Step 3:** three edits. (a) Require the chosen flow to be one the existing suite does *not* cover — the trial picked an already-covered flow, guaranteeing green-both-sides and making the step vacuous by construction. (b) Bless entry one layer below the HTTP boundary for shape (c), with the forfeits (session, middleware) recorded as unproven. (c) If the project already has a sabotage proof for the flow (this one had `prove-waitlist.ts`), run theirs instead of building a duplicate.
- **Step 5:** replace "build the reference lifecycle" with a property-based acceptance test for a pre-existing one: tests can never reach dev/prod (prove by pointing them at it), reset works (prove by running twice and counting), create/destroy works (prove by dropping). Judge properties, not resemblance to the reference.
- **Step 7:** rewrite rule 2. The trial exposed a genuine contradiction: the rule bans env-var-selected fakes, but well-built real projects use exactly that. State the actual invariant — *production must be structurally unable to reach the fake* — and accept any mechanism that enforces it (env var read only in the test entry point, plus a boot-time hard assert on the test environment). The mechanism list becomes subordinate to the invariant.
- **Step 8:** add the classification as a required step output, and a third pattern for multi-turn tool-use loops: fake at the transport boundary with a scriptable endpoint that returns canned `tool_use` blocks so the loop runs for real between turns, plus pinned termination (max turns). If that pattern isn't walkable yet, mark it "unproven" in the step — the skill already does this honestly in the reference file; the step text should match. Notably, this classification was one of the trial's only two net-new findings; formalizing it converts luck into mechanism.
- **Step 9:** replace "revert the fix" with "break the code under test on purpose in the way your test claims to guard" — deliberate sabotage, mandatory, not conditional on there being a fix to revert. Add a decision line: passes-on-both-commits means either regression-floor (fine, say so) or vacuous (not fine); sabotage is how you tell. The trial's single piece of real red/green evidence was manual sabotage done *outside* the skill's mechanism — adopt it as the mechanism.
- **Step 10:** keep Trap 1 as default, add a documented exception: a reused server is acceptable if it provably serves the commit under test (build-ID/SHA endpoint check), uses the disposable database, and the reason is written into the registry. Test the danger (stale code, wrong DB), not the mechanism (reused server).

*Risk:* each branch and exception multiplies the skill's surface, and every added path is a path never walked — the skill already carries three "unproven" shape admissions. The Step 9 sabotage requirement also raises cost on projects where nothing is broken; but that is precisely the trial condition where the current step produces false signal, so the cost is justified.

**3. Target zero-suite projects and shorten on mature ones?**

**Recommendation: yes to declared targeting and shortening; no to outright refusal.** The two net-new findings — clock-injection enforced only by convention, and a model-loop class neither fake pattern covers — existed *because* the skill ran on a mature project. Refusal would have destroyed the skill's best remaining value on exactly this project class. The right move is to say the audience up front ("built for apps with no test floor; on an app that has one, this is an audit, not a build") and route mature projects to audit mode: verify-halves only, plus the registry.

Detection of "already has a real suite," all behavioral:

1. Suite exists, passes, exits non-zero on an injected failure.
2. Sabotage one write path (comment out the insert): some existing test goes red. Revert.
3. Suite run twice leaves no row accumulation; pointing tests at the dev connection is refused or redirected.
4. Model-path tests pass with model-host egress blocked.
5. No dev-server reuse without commit-identity proof.

Checks 1–3 passing with sabotage-proven red = real floor → audit mode. Any failure = test theater → full linear path for the failed components. This mirrors Step 2's existing distrust of READMEs: every check is an act, not a claim.

*Risk:* misclassification in both directions — a suite can pass all five checks and still cover only trivial paths (false "mature"), and audit mode inherits that error. The mandatory verify-halves are the backstop. Also, the skill becomes two products (builder + auditor), doubling the paths that need walking when three shapes are already unproven.

**4. The guard the skill must carry**

**Recommendation: ship a fail-closed preflight script per shape, embedded in the lifecycle code the skill provides — not a checklist.** Four mechanisms, in order:

1. **Allowlist preflight.** Before any test runs, the script resolves the actual connection target or file path the app will use and asserts it is disposable: localhost only, database name or path under a mandated test prefix/temp root. Unknown or unresolvable = refuse to run. Fail closed.
2. **Sandbox redirection for the no-seam cases.** If the app has no config seam to repoint, the harness runs the whole app with `HOME`/`XDG`/cwd redirected to a temp directory, so even hardcoded relative paths resolve into the sandbox. Tests run against a *copy*; preflight asserts the resolved path is under the temp root. If an app hardcodes an absolute path to real data, that is a genuine hard boundary — make it the skill's second documented refusal.
3. **Active denial, not just redirection.** The real connection string is unset in the test env; where network is involved, egress to non-localhost database hosts and production backend URLs is blocked at the harness level. For browser-on-hosted-backend, preflight pings the backend and asserts an environment marker before proceeding; the real tenant is unreachable by construction.
4. **Post-run reconciliation.** After the suite: assert row counts/file hashes on the real target are unchanged (mechanizing the hand row-count that caught the earlier dry-run failure), then drop the disposable target so accumulation is impossible across runs.

Per shape: (a) connection allowlist + create/drop; (b) environment-marker ping + egress denial; (c) (a) plus commit-identity check on any reused server; (d) emulator-only, wiped image, preflight asserts no physical device; (e) refusal stands — there is no enforceable boundary, which is the correct guard; flat-file/no-engine: redirection + copy + hash check.

The principle to state in the skill text: *"did I touch real data" must be something the run proves, not something the reader remembers to check.*

*Risk:* preflight scripts are the most platform-fragile code the skill would ship (path semantics across OSes, per-vendor hosted backends), and a guard with a fail-open bug is worse than no guard because it manufactures certainty — hence fail-closed on any ambiguity, and keep the hand-check as a documented backstop rather than deleting it. It also widens the unproven-shape problem: the guard for a shape never walked end-to-end is itself unproven, and the skill should say so per shape, as it already does for shape (c).

**Net position:** v2's content is mostly sound; its architecture is wrong for the population it will actually meet, which increasingly includes AI-built apps with AI-written test suites. Convert Step 2 into a behavioral diagnostic, decompose every step into install/verify halves, fix the Step 7 contradiction and the Step 9 vacuity mechanism directly, add the third model pattern, declare the zero-floor audience, and ship the isolation guard as fail-closed code.

## Round 2: rankings

| Reviewer | Ranking (best to worst) |
|---|---|
| openai/gpt-6.1-sol | ranking abstained (HTTP 402) |
| google/gemini-4-argon | A: Most precise and grounded in the trial evidence; covers all 10 deviations in Q2, avoids relying on test file counts in Q1/Q3, and gives a concrete preflight/postflight plus temp-copy guard for Q4.; C: Strong architectural framing (install-half vs. verify-half) and behavioral checks throughout, with thorough coverage of the trial's specific failure modes and all five shapes in Q4.; B: Comprehensive and systematically addresses every deviated step in Q2 and all shapes in Q4, though slightly more abstract in its diagnostic and sandbox prescriptions.; D: Well-structured and concrete, but uses test file counts as a diagnostic/routing gate in Q1 and Q3 and relies on post-facto file hashing rather than preventing writes to no-seam files in Q4. |
| x-ai/grok-4.7 | B: Most correct and usable: evidence-based routing, step-level edits for every trial gap including clock and agent loop, no binary refusal, and a capability-denial guard that prevents touching real data on all shapes.; A: Nearly as actionable and tightly mapped to the trial, with fail-closed audit routing and precise step text, but isolation still trusts resolved config plus a postflight check that can touch real data before failing.; C: Strong install/verify split and behavioral detection, but misses a concrete Step 11 clock-enforcement edit for one of the two real findings and still relies partly on after-the-fact reconciliation.; D: Concrete modes and a mutation check, but routes on file counts and greps the evidence rejects, and the canary/hash/.env-rename guard can write production or leave the tree damaged. |
| moonshotai/kimi-k3 | C: Best structural answer: MISSING/PRESENT-UNPROVEN/PRESENT-PROVEN trichotomy with mandatory verify-halves explains all 10 deviations, uniquely fixes the vacuous trial by requiring an uncovered flow and adopting sabotage as the Step 9 mechanism, and ships the most complete per-shape fail-closed guard with honest unproven-shape caveats.; A: Tightest executable edits across 10 steps (production-entry fake-refusal check, sabotage-or-fail Step 3, preflight/postflight with sole-entry enforcement) plus strong canary-based suite detection, but routing is coarser and Step 11/clock enforcement is left implicit.; B: Most comprehensive step coverage (including the Step 11 lint edit) and the most principled capability-denial isolation model, but too many edits specify postconditions rather than concrete check text or shippable mechanism.; D: Most concrete code-level mechanisms (canary table, env scrubbing, FakeAgentStream) yet relies on file-count/grep heuristics the brief distrusts, omits Step 5/Step 10 text edits, and carries a minor internal inconsistency in its edit count. |

| Model | Label | Points | Mean position |
|---|---|---|---|
| x-ai/grok-4.7 | A | 10 | 1.67 |
| moonshotai/kimi-k3 | C | 9 | 2.00 |
| openai/gpt-6.1-sol | B | 8 | 2.33 |
| google/gemini-4-argon | D | 3 | 4.00 |

## Cost

| Seat | Prompt tokens | Completion tokens | USD |
|---|---|---|---|
| openai/gpt-6.1-sol | 1905 | 2160 | 0.0264 |
| google/gemini-4-argon | 13185 | 2777 | 0.1083 |
| x-ai/grok-4.7 | 15272 | 10191 | 0.0882 |
| moonshotai/kimi-k3 | 12808 | 13622 | 0.2189 |
| Total | 43170 | 28750 | 0.4418 |

## Trace

Trace: `/Users/alexguberman/.claude/council/logs/2026-12-04-test-skill-v2-first-trial.jsonl`

| Seat | Round | Response ID | Status | Latency (ms) |
|---|---|---|---|---|
| google/gemini-4-argon | 1 | gen-1796393078-4pQVSgQhwoCmGWtII3VQ | 200 | 67344 |
| x-ai/grok-4.7 | 1 | gen-1796393077-PkReCyAGtg8DrpBjH6GG | 200 | 71825 |
| openai/gpt-6.1-sol | 1 | gen-1796393077-qQxnADei5tbwu6EhOlnG | 200 | 73526 |
| moonshotai/kimi-k3 | 1 | gen-1796393078-vSvgHXJW2vizafvzFjSm | 200 | 78718 |
| google/gemini-4-argon | 2 | gen-1796393156-O4WTF6WS1X3ij6LMT5vV | 200 | 8282 |
| moonshotai/kimi-k3 | 2 | gen-1796393156-PwzX48BIcD3AIVPukAlJ | 200 | 63363 |
| x-ai/grok-4.7 | 2 | gen-1796393156-osQzmfcQ3WG6bVuyy78z | 200 | 84013 |

## Synthesis

**Agreement.** All four seats converge on the same four calls, independently of ranking order:

1. **Restructure, don't keep the 13 steps as one forced itinerary.** Every seat reads the 3-ran/10-deviated/0-refused split as proof the linear script is wrong for the *stranger-on-an-arbitrary-app* population, not proof the skill's content is wrong. The fix every seat proposes is the same shape: keep the 13 steps as modules, add a front-end diagnostic that measures each of six floor components (runner, red/green capability, disposable data, real auth, model seam, clock/honest run) as MISSING, UNPROVEN or PRESENT, then route — full module for MISSING, a verification-only pass for the rest. Kimi's framing (install-half vs. verify-half of every step, verify mandatory regardless of route) is the sharpest version of this and is why it ranked first on structure.
2. **Detection must be behavioral, never declarative.** All three top-ranked seats explicitly reject file counts, README lines, and "a config file exists" as evidence — the same distrust Step 2 already applies to READMEs in the other direction. The required evidence is: run the suite and watch it exit 0; sabotage one write path and watch an existing test (or a new one) turn red; run twice and confirm no row accumulation; point a test at the real connection/host and watch it get refused. Gemini's answer used test-file-count and grep-only checks as its routing gate, and that is specifically why every other seat ranked it last.
3. **Target zero-floor projects explicitly, but shorten rather than refuse a mature one.** Unanimous, with the same reasoning in every answer: refusing this project would have discarded the trial's only two real findings (clock discipline enforced by convention only, and a model loop that matches neither documented fake pattern). The skill should say its primary audience up front and switch to an audit mode — verify-halves plus one net-new scenario — when the behavioral checks in point 2 pass.
4. **The real-data guard belongs to the skill's own script, fail-closed, on every shape — not to the reader checking env vars.** Unanimous on the shape of the fix: resolve the actual data target the test process will use, refuse to start if it matches the real `DATABASE_URL`/file/host/device, and — for the no-config-seam and flat-file cases the earlier text review flagged — redirect into a sandboxed copy or refuse outright rather than "trying anyway." A postflight hash/row-count check is named by three of four seats as the backstop for exactly the failure mode the earlier dry run hit (stray rows, green report).

**Disagreement.** The sharpest split is over Step 9's revert-check. Kimi and Grok (ranked 1st and 2nd) want the sabotage made the step's unconditional mechanism — the step always breaks the flow on purpose and watches it go red, with no distinction between "fixing a real bug" and "nothing was broken," because this trial's own green-on-both-sides result came from treating the git-history revert-check as sufficient when it had no real regression to find. GPT-6.1-sol (ranked 3rd) and Gemini (ranked last) instead want a conditional, two-branch design — compare against the pre-session commit only when a real fix exists in that session, and fall back to a mutation/sabotage check only when it doesn't — treating "no fix, no regression to find" as a legitimate, nameable outcome rather than something the step should refuse to produce. The practical difference is small (both end up running sabotage in this trial's exact situation) but the design philosophies differ: mandatory self-sabotage as the one true mechanism, versus a branch that still trusts a historical-commit comparison when one is actually available.

**Recommendation.** Adopt the consensus structure (points 1-4) as the next edit to v2, using Grok's and Kimi's step-level text (both ranked above Gemini specifically for avoiding file-count/README heuristics, and above GPT-6.1-sol for naming a concrete, checkable mechanism per step rather than a postcondition). Concretely: turn Step 2 into the behavioral six-component inventory; make Step 3's flow-choice rule explicit ("pick a flow the existing suite does not already cover, or say plainly that no defect-finding claim can be made"); replace Step 7's blanket env-var ban with "production must structurally refuse the fake selector, proven by starting production with it set and watching it refuse"; add the third model-fake pattern for multi-turn tool-use loops to Step 8; make Step 9's sabotage the default mechanism (Kimi/Grok's reading) while keeping GPT-6.1-sol's regression-vs-sensitivity labeling in the hand-back so a reader knows which kind of evidence they got; and ship the fail-closed preflight/postflight guard (resolve target, refuse on match, sandbox-copy the no-seam case, hash-check afterward) as code the skill provides, not prose the reader follows.

**Confidence.** High that the diagnosis (wrong shape for this population) is correct — it is the one point with no dissent and it is independently reproduced by the trial's own numbers (10/13 deviated). Lower on the exact edit text: three of four seats wrote fluent, checkable mechanisms but none has been walked on a second real project, so "unproven — walk before claiming" applies to the council's own proposed fixes exactly as it applies to the skill's existing shape (c).

## Note (added 2026-12-04, after the council skill's brief-discipline fix)

This run's brief carried the asking session's own verdict ("marginal", "10 of 13
steps needed a deviation") and a leading question ("should it be restructured"). It
is kept here as a record of the method failing — a unanimous result produced by a
biased brief, not independent evidence — and is not cited as a ruling.
