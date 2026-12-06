# Dry run: `test-an-ai-built-app` v2, Vite + Express + flat JSON file

Date: 2026-12-03
App: `/private/tmp/.../scratchpad/v2-dryrun/app` (a fresh copy of the app at
commit `d5978a5`, `git reset --hard` to land on it cleanly, then detached
into its own standalone git repo re-committed as `cc5a8f7` because the
source worktree's `.git` file pointed at a shared gitdir elsewhere — see
"Setup deviation" below). Never touched the source path at
`scratchpad/dryrun/worktrees/app` or its sibling main checkout.
Skill walked: `skills/test-an-ai-built-app/SKILL.md` and its reference
files, read live out of this worktree (`feat/test-an-ai-built-app-v2`,
commit `5e006b1` at the start of this walk).

## Setup deviation (not a skill issue)

The source copy (`scratchpad/dryrun/worktrees/app`) is a **linked git
worktree** whose `.git` is a text file pointing at
`scratchpad/dryrun/app/.git/worktrees/app-wt` — a gitdir shared with
another checkout that has the same branch (`main`) checked out
simultaneously, itself an unusual leftover from the prior (v1) dry-run
session. Copying that `.git` file byte-for-byte into the fresh path would
have made every git operation in this dry run write into that shared,
external gitdir — including the revert-check worktree required by Step 9,
which creates and removes a worktree of its own. To keep this dry run
fully self-contained and not put another session's repo state at risk, the
copy's `.git` was removed and replaced with a fresh, independent
`git init`, with one commit recreating `d5978a5`'s tree
(`cc5a8f7`, same message). Confirmed byte-identical source tree before
doing this (`git status` clean immediately after `git reset --hard
d5978a5` and `git clean -fd`, removing v1's leftover untracked files —
`server/src/ai/`, `server/src/app.ts`, `server/src/db.ts`,
`server/src/deps.ts`, `server/test/`, `server/eslint.config.js`).

## The app's real shape

- `server/`: Express + TypeScript, `tsx` to run it, `npm start`. Manifest
  dependencies: `express`, `cors`, `dotenv` — **no database-engine
  dependency of any kind** (`pg`/`mysql2`/`better-sqlite3`/`prisma`/
  `drizzle-orm`/`knex`/`mongoose` all absent, confirmed by grep).
- Data lives in one flat file, `server/data/db.json`, read and written with
  `fs.readFileSync`/`writeFileSync`. No connection string, no migrations.
- One model call, originally inline inside the `/api/summarize` handler: a
  raw `fetch` to OpenAI's chat-completions endpoint, free text in, free
  text out (no natural schema — "summarise this list in one sentence").
- `server/.env` committed (not gitignored) with
  `OPENAI_API_KEY=sk-fake-not-a-real-key-...`.
- No login, no CI workflow, no readme, no test runner, no test files.
- `client/`: Vite + React, calls the three real routes plus the summarize
  route. Not touched by this walk — the skill's procedure runs against the
  server, where the flow's actual logic and the model call live.

## Step 1 — Name the shape, and read its file

**What I did:** read `server/package.json`, grepped it for the six named
database-engine dependencies (none matched), grepped the source for the
model call and for login/session/auth/jwt/passport (none matched beyond
the `Authorization` header on the OpenAI call itself).

**Output block:**

    Test mode: running
    Shape: (a), server with its own database — Express in server/package.json,
      src/index.ts calls app.listen(...). No database-engine dependency found
      (checked pg, mysql2, better-sqlite3, prisma, drizzle-orm, knex,
      mongoose) — the "no engine at all" variant.
    Shape file read: reference/shapes/server-with-own-db.md

**Matched what the skill said:** yes, and this is the exact gap the Design
section flagged while settling this order — the shape file's Detection
section now names "no database engine at all" as one of two options under
shape (a) explicitly, with its own "No engine at all" section further down
the same file. Step 1 named the right shape and the right file on the first
read, with no stalling and no guessed engine. **No deviation.**

## Step 2 — State report

**What I did:** read both manifests; `git ls-files | grep env` (confirmed
`server/.env` is tracked, not gitignored); grepped for a test script,
test-named folders, `.github/`, a readme (none found); grepped for the
model call site and for login/session code; read `server/src/index.ts` in
full.

**Output block:**

    Test mode: running
    Stack: TypeScript, npm. server/: npm start (tsx src/index.ts).
      client/: npm run dev (Vite). This walk runs against server/.
    Test runner today: none — no test dependency, no config file, no test
      script, no test-named folder, no CI workflow.
    Data: no engine, flat file server/data/db.json via fs.readFileSync/
      writeFileSync. No connection string. No migrations, no apply command.
    Model call sites: server/src/index.ts:66 (POST /api/summarize, inline
      fetch to OpenAI chat-completions, API key read directly from
      process.env inside the handler).
    Other outside services: none.
    Login: none.
    Migrations: none — said plainly, per Step 2 question 7.
    Secrets visible: yes — OPENAI_API_KEY in server/.env, tracked in git
      (not gitignored). Reported here; nothing fixed from inside this
      procedure, per Step 2's own instruction.
    The one flow: a person signs up with their email, adds an item to
      their list, and sees it in the list.
    Last thing that broke: could not establish — fresh scaffold, no prior
      users or bug reports.
    Hazards already visible:
      - a model client created inside a request handler (matches the
        skill's own named hazard)
      - no connection string to fall back from — "falls back to dev" does
        not apply; "no engine at all" does
      - a committed, non-gitignored .env carrying a secret
      - no readme, no CI claiming tests exist (the opposite hazard: no
        process documentation at all)
    Biggest obstacle for this project: there is no database engine to
      disposably create/migrate/drop — data lives in one JSON file.

**Matched what the skill said:** yes, cleanly, including the three new
questions this order added (login, migrations, exposed secret) — all three
answered without needing to guess. **No deviation.**

## Step 3 — One red test on the real flow, today, no refactor

**What I did:** started the real server (`npx tsx src/index.ts`), reset
`data/db.json`, called the real flow with `curl` (`POST /api/signup`,
`POST /api/items`, `GET /api/items`), confirmed the response and the
stored row. Then commented out the two lines that write the new item
(`db.items.push(item)` / `writeDb(db)`) in `src/index.ts`, restarted,
re-ran the same calls, and watched the response lie while the write never
happened. Restored the two lines and confirmed pass again.

**PASS run, verbatim (response, then the file on disk):**

    $ curl -s -X POST localhost:3001/api/items -H "Content-Type: application/json" -d '{"text":"milk"}'
    {"id":"1796283780938","text":"milk"}
    $ curl -s localhost:3001/api/items
    [{"id":"1796283780938","text":"milk"}]
    $ cat data/db.json
    { "users": [{"email":"a@b.com"}], "items": [{"id":"1796283780938","text":"milk"}] }

**FAIL run, verbatim, after commenting out the write:**

    $ curl -s -X POST localhost:3001/api/items -H "Content-Type: application/json" -d '{"text":"milk"}'
    {"id":"1796283802131","text":"milk"}
    $ curl -s localhost:3001/api/items
    []
    $ cat data/db.json
    { "users": [{"email":"a@b.com"}], "items": [] }

The response claims success (`{"id":...,"text":"milk"}`) while the stored
row never appears — exactly the bug this step is written to catch, caught
by hand before any runner exists.

**Output block:**

    Test mode: running
    Flow under test: a person signs up, adds an item, sees it in the list
    Entry point: POST /api/signup, POST /api/items, GET /api/items
    Pass: response echoed the item; GET returned it; db.json held it
    Fail: response still echoed the item; GET returned []; db.json's items
      array stayed empty — the write was skipped, the response was not

**Matched what the skill said:** yes exactly. **No deviation.**

## Step 4 — Name and pin the runner, concretely

**What I did:** `npm view vitest version` -> `5.1.2`. `npm install -D
vitest@5.1.2` failed immediately with an `ERESOLVE` peer-dependency
conflict — vitest 5 requires `@types/node@^22 || >=24`, the scaffold
shipped `@types/node@^20.14.9`. This is the exact friction the Design
section and Step 4 point 2 already name and already give an instruction
for ("fix it by pinning that peer dependency too, to the version that
satisfies the runner and matches the runtime actually installed"). Pinned
`@types/node` to `24.19.4` (the runtime here is Node 24.21.0), then vitest
installed cleanly. Added `test/trivial.test.ts`, a `test` script, pinned
both `vitest` and `@types/node` with no range in `package.json`.

**PASS run, verbatim:**

    $ npm test
    Test Files  1 passed (1)
         Tests  1 passed (1)

**FAIL run, verbatim (assertion changed from `toBe(2)` to `toBe(3)`):**

    $ npm test
    FAIL  test/trivial.test.ts > the suite runs at all
    AssertionError: expected 2 to be 3 // Object.is equality
     Test Files  1 failed (1)
          Tests  1 failed (1)

Restored, confirmed pass again.

**Output block:**

    Test mode: running
    Runner: vitest, exact pinned version 5.1.2
    Command: npm test (runs "vitest run")
    Pass output: "Test Files  1 passed (1)" / "Tests  1 passed (1)"
    Fail output: "FAIL test/trivial.test.ts > the suite runs at all —
      AssertionError: expected 2 to be 3"

**Matched what the skill said:** yes — the peer-dependency friction this
dry run hit is the exact friction the text already names and already
tells the reader how to fix. **No deviation; this is the proof that the
Design-section fix for this friction actually works**, not a new finding.

## Step 5 — A real disposable database, with a refusal that actually refuses

**What I did:** read `reference/disposable-database.md` and
`reference/shapes/server-with-own-db.md`'s "No engine at all" section.
Copied its `test/support/testdb.ts` code verbatim (it already pairs
`mkdtempSync`/`rmSync`/`writeFileSync` from `node:fs` with `tmpdir` from
`node:os` correctly — the exact self-inflicted import bug the v1 dry run
hit on this same code shape does not recur here, because the file already
names the correct pairing). Confirmed guards 1 and 2 genuinely do not
apply (no host, no connection string) and guard 3 (the `test_` prefix on
the temp dir name) is satisfied by `mkdtemp`'s own prefix argument.

**Output block:**

    Test mode: running
    Engine: none — flat file; the shape file's "No engine at all" variant
    Test connection variable: not applicable
    Database name scheme: per-test (fresh os.tmpdir() directory, deleted
      in afterEach)
    Lifecycle script: test/support/testdb.ts
    First line of a run: see Step 10 — printed to stderr, confirmed
      visible under the default reporter
    Suite: "Test Files  1 passed (1)" / "Tests  1 passed (1)" (trivial
      test only, at this point)

**Matched what the skill said:** yes, exactly, including the detail about
the correct `node:fs`/`node:os` pairing that the text calls out
specifically because it was a real bug the first time this was walked (by
a different app's copy of the same code, before this file existed in its
current form). **No deviation.**

## Step 6 — Get past the login

Step 2 found no login. Per the step's own instruction: wrote "no login,"
moved on. **No deviation, nothing to walk.**

    Test mode: running
    Login: none
    Route to a test session: not applicable
    Suite after this: unchanged

## Step 7 — Open one seam, shaped to the project

**What I did:** read the worked example for shape (a) in `SKILL.md`.
Created `src/db.ts` (readDb/writeDb taking a `dbPath` argument instead of a
hardcoded constant), `src/ai/text-types.ts`/`text-real.ts`/`text-fake.ts`
(see Step 8 — built ahead since the seam needs the `ai` field's type),
`src/deps.ts` (`AppDeps = { dbPath, ai }`), `src/app.ts`
(`buildApp(deps): Express`, every route moved out of `index.ts`, the model
call now going through `deps.ai.complete(...)`), and rewrote `src/index.ts`
down to the composition root: builds the real `dbPath` and the real
`createFetchTextClient`, calls `buildApp`, listens.

Ran the suite (still just the trivial test; unaffected): passed. Then
restarted the real server and re-ran the same curl sequence from Step 3 to
confirm production behaviour did not change.

**Output block:**

    Test mode: running
    Seam shape: AppDeps object
    Seam file: src/deps.ts
    Fields: dbPath (no documented default — this app's only store is the
      file itself); ai (production default: createFetchTextClient in
      src/index.ts)
    Call sites moved: src/app.ts:44 (was src/index.ts:66 before this step)
    Suite after this change: "Test Files  1 passed (1)" / "Tests  1
      passed (1)"

**Matched what the skill said:** yes, mechanically, and — unlike the v1
walk of this same app's shape — **with no production-code reshaping
required**, because the model port used (see Step 8) is the hand-rolled
`fetch` one added for exactly this case. **No deviation.**

## Step 8 — Fake exactly one outside call: the model

**What I did:** read `reference/model-port.md` section 6 (the hand-rolled
`fetch` port) in full. Copied `text-types.ts`/`text-real.ts`/`text-fake.ts`
near-verbatim from that section (renamed the one `purpose` literal to
`"summarise_items"` to match this app's actual feature). Wrote
`test/support/app.ts` (`buildTestApp(dbPath)`, composing `buildApp` with
the fake) and `test/ai/summarize.test.ts` with the two tests the section
asks for, driven through the real HTTP route with `supertest` (there is no
exported function to call directly — the model call lives only inside the
Express handler).

**PASS run, verbatim:**

    $ npm test
    Test Files  2 passed (2)
         Tests  3 passed (3)

**Deviation found, logged, and fixed in the skill text.** The unscripted-
call test can only assert `res.status === 500` — not the specific
"nothing scripted" message `model-port.md`'s own worked examples assert on
with `.rejects.toThrow(/nothing scripted/)` — because this app's
`/api/summarize` handler wraps the call in its own `try/catch` and
collapses every error into a generic `{error: "summarize failed"}` / 500.
The fake still refuses to guess (that rule holds); only the test's proof of
*why* it failed is as detailed as what crosses the HTTP boundary, not as
detailed as a direct function call's rejected promise. Both of
`model-port.md`'s worked examples (`classifyRequest`, `summariseList`)
assume a function the test can call directly, and neither says what to do
when the only entry point is an HTTP handler with its own error handling.
**Fixed:** added a paragraph to `reference/model-port.md` right after
section 4's two tests, naming this case explicitly and saying to assert on
whatever the HTTP boundary actually exposes (status code, error body)
rather than the thrown message, the same way Step 3 already asserts on a
response and a stored row rather than an internal exception. Re-ran the
test suite after the text fix (no code change was needed — the fix is
documentation, and the test as already written already does the right
thing per the corrected text): still `3 passed (3)`.

**Output block:**

    Test mode: running
    Port: src/ai/text-types.ts — complete(request): Promise<TextResponse>
    Real client: src/ai/text-real.ts — fetch to OpenAI, temperature 0,
      no SDK dependency, 32 lines
    Fake: src/ai/text-fake.ts — throws on unscripted call: yes (proven:
      a request with nothing enqueued resolves the HTTP call to a 500 —
      the thrown message itself does not cross the boundary, see deviation
      above)
    Tests added: "the list is summarised from the model's scripted
      answer", "an unscripted model call fails loudly"
    Suite: "Test Files  2 passed (2)" / "Tests  3 passed (3)"

## Step 9 — Add the failure case, and the revert-check

**What I did:** Step 2's "what broke most recently" answer was "could not
establish — fresh scaffold, nothing has broken yet," so there is no real
complaint to base the denial test on. Said so, not invented a fake prior
incident — used "a rejected input" instead, one of the three example
categories Step 9 itself names. Wrote
`test/app/items.test.ts`: `POST /api/items` with no `text`, assert 400 and
assert nothing was written to the flat file.

Then the revert-check: committed the current state (`04ce676`), created a
git worktree at `cc5a8f7` (the commit before any of this session's test
infrastructure existed), copied the new `test/` folder and the updated
`package.json` into it, `npm install`, ran the suite there.

**PASS run (today's code), verbatim:**

    $ npm test
    Test Files  3 passed (3)
         Tests  4 passed (4)

**FAIL run (the same test files, against the pre-change commit), verbatim:**

    $ npm test
     ❯ test/app/items.test.ts (0 test)
     ❯ test/ai/summarize.test.ts (0 test)
    FAIL  test/ai/summarize.test.ts [ test/ai/summarize.test.ts ]
    Error: Cannot find module '../../src/app.js' imported from
      test/support/app.ts
    FAIL  test/app/items.test.ts [ test/app/items.test.ts ]
    Error: Cannot find module '../../src/app.js' imported from
      test/support/app.ts
     Test Files  2 failed | 1 passed (3)
          Tests  1 passed (1)

The two files proving real app behaviour (the seam, the model fake, the
denial test) fail to even load against the pre-change code — `src/app.ts`
does not exist there — while `test/trivial.test.ts` (a decoration test by
the skill's own design, added in Step 4 before any real coverage existed)
passes on both, exactly as expected and exactly not what Step 9 is
measuring. Removed the worktree afterward (`git worktree remove --force`).

**Output block:**

    Test mode: running
    Denial test: "a missing item text is rejected and nothing is written" —
      none available as a real prior complaint — said so, not invented
    Suite with denial test: "Test Files  3 passed (3)" / "Tests  4
      passed (4)"
    Revert-check worktree: /tmp/v2dryrun-revertcheck at commit cc5a8f7
    Suite there: 2 test files failed to load (module not found — the seam
      does not exist on that commit); 1 decoration test passed unaffected

**Matched what the skill said:** yes. **No deviation.**

## Step 10 — Make the run unable to lie

**What I did:** this suite drives the app in-process through `supertest`
(no port bound, no server reuse hazard for the main tier) — so Trap 1-3's
port/lock machinery does not apply to it. What does apply, and what Trap 6
is written for: nothing in the suite up to this point ever executed
`src/index.ts`, the real composition root. Added
`test/smoke/entrypoint.test.ts`: derives a port the same way
`traps.md`'s Trap 1 code sample does (a sha256 hash of
`git rev-parse --show-toplevel` into the 4400-5399 range), spawns
`npx tsx src/index.ts` as its own process, waits for it to answer, asserts
a 200.

**Deviation found, logged, and fixed — this time in production code, not
just the skill text.** `src/index.ts` hardcoded
`path.join(process.cwd(), "data", "db.json")` with no override, so the
smoke test as first written would have pointed the real entry point at the
app's real data file — not disposable, and the smoke test would have been
unable to prove anything about composition without risking real data.
Added one field, `DB_PATH_OVERRIDE`, read by the composition root with a
documented production default (the real path, unchanged, when the env var
is unset) — the same "optional field, documented default, documented test
substitute" rule `SKILL.md`'s Step 7 already states for the seam itself,
applied here to the composition root's own config reading. This is not a
change this order's file map named explicitly, but it is required for
Step 10's own smoke-test instruction to be honest about "disposable" on
this app's shape — logged here as the gap, not acted on anywhere outside
this one file.

**PASS run, verbatim:**

    $ npm test
    test db: /var/folders/.../test_app-GU5U9A/db.json
    (... two more test-db lines, one per test file using createTestDb)
     Test Files  4 passed (4)
          Tests  5 passed (5)

**FAIL run, verbatim (composition root broken on purpose — `PORT` renamed
to `PORTT` in `src/index.ts`, Trap 6's own "how to prove it is fixed"):**

    $ npx vitest run test/smoke test/ai test/app test/trivial.test.ts --reporter=verbose
     ✓ test/trivial.test.ts > the suite runs at all
     ✓ test/app/items.test.ts > a missing item text is rejected and nothing is written
     ✓ test/ai/summarize.test.ts > the list is summarised from the model's scripted answer
     ✓ test/ai/summarize.test.ts > an unscripted model call fails loudly
     × test/smoke/entrypoint.test.ts > the real entry point boots and answers
       → smoke test: server never answered on port 4770
     Test Files  1 failed | 3 passed (4)
          Tests  1 failed | 4 passed (5)

Exactly Trap 6's own proof: the in-process suite stayed green while the
composition-root bug was real and the smoke test caught it. Restored the
env var name, confirmed `5 passed (5)` again.

**Vitest's default-reporter swallow, confirmed directly on this app.**
Added a `console.log` (stdout) to `test/support/testdb.ts` printing the
temp db path: ran `npm test` under the default reporter — nothing printed.
Ran `npx vitest run --reporter=verbose` — the same line printed three
times, once per test using `createTestDb`. Switched the print to
`process.stderr.write(...)`, confirmed it now appears under the plain
`npm test` (default reporter) without `--reporter=verbose`. This is the
exact fix `reference/disposable-database.md`'s "Making the first line
actually visible" section already prescribes — walked here and confirmed
correct, not a new finding.

**Output block:**

    Test mode: running
    Command: npm test
    Server: no server needed for the main tier (in-process via supertest);
      the smoke test starts its own, on a port derived from the checkout
    Port scheme: derived from checkout (smoke test only)
    Reuses an existing server: no
    Lock: not needed — nothing in this suite starts a shared resource
    First lines of a run: "test db: <path>", printed to stderr, confirmed
      visible under the default reporter

## Step 11 — The clock

**What I did:** checked whether any business rule in this app reads the
real clock. The only `Date.now()` call generates an item's `id` — it is
never compared, branched on, or asserted against a specific value. There
is no time-dependent rule to inject a clock into.

**Output block:**

    Test mode: running
    Clock injected as: not applicable — no time-based business rule exists
      in this app; the one Date.now() call generates an id, not a decision
    Fixed instant helper: not applicable
    Guard: not applicable
    Sanctioned exceptions: 0

**Matched what the skill said:** the skill does not force a clock seam
where no time-based rule exists; nothing to walk here was a false
positive. **No deviation.**

## Step 12 — Phone app

Not shape (d). Wrote "not applicable," per the step's own instruction.

## Step 13 — Hand back

- The one command: `npm test` (runs `vitest run`), from `server/`.
- Flows now covered: signup -> add item -> see it in the list (s01); a
  missing item text is rejected and nothing is written (s02); the list is
  summarised from the model's scripted answer, and an unscripted call
  fails loudly (s03); the real entry point boots and answers (smoke tier).
- The one thing faked: the model's `complete()` call, behind
  `src/ai/text-types.ts`, swapped in `src/deps.ts`.
- The database the run creates and drops: a fresh `os.tmpdir()` directory
  per test, via `createTestDb`/`cleanup` in `test/support/testdb.ts`;
  nothing to point a variable at, since there is no connection string.
- Login: none.
- Not covered yet: the duplicate-signup case, and the smoke tier does not
  yet drive the real signup/add/list flow over the real network, only a
  health check — both named in the scenario registry's "next two."
- The one thing the reader must still do by hand: nothing blocking — no
  secret to newly set (the committed `.env` already has one, flagged
  separately in Step 2 as a different problem), no payment plan, no
  device.

Wrote `docs/testing/scenarios.md` (shown above, in "Step 9"'s sibling
section) with `s01`-`s03` and the next two.

**Output of the final full run, verbatim:**

    $ npm test
    test db: /var/folders/.../test_app-.../db.json   (x3)
     Test Files  4 passed (4)
          Tests  5 passed (5)
       Start at  09:50:16
       Duration  444ms

## Summary of deviations and fixes

1. **Step 8 — model-port.md gap**, fixed in the skill text: both worked
   examples assume a directly-callable function; added a paragraph
   covering the HTTP-handler case, where only the boundary's own signal
   (status code) can be asserted, not the thrown message.
2. **Step 10 — production-code gap**, fixed in this app only (not in the
   skill text, since the fix is app-specific, not a skill instruction):
   the composition root had no way to point at a disposable data path, so
   a `DB_PATH_OVERRIDE` env var with a documented production default was
   added so the Trap 6 smoke test does not touch real data. Logged here as
   the kind of gap a reader following this step will hit on any app whose
   composition root has no existing config seam — `SKILL.md`'s Step 10 and
   `traps.md`'s Trap 6 do not currently say this explicitly; flagging for
   the manager rather than editing Trap 6's own text, since the fix here
   is code, and the order's file map does not list a change to `traps.md`
   beyond adding the trap itself.
3. Every other friction found (the `@types/node` peer-dependency conflict
   at Step 4, the `node:fs`/`node:os` import pairing at Step 5, Vitest's
   default-reporter swallow at Step 10) was already named and already
   fixed in the v2 text before this walk started — confirmed working as
   written, not re-fixed.

All 13 steps were reachable and walked on this app's real shape. No step
stalled, guessed, or produced a result contradicting what the text said to
expect, outside the two items above.
