---
name: test-an-ai-built-app
description: >-
  Put a working test suite on an app built with AI that breaks whenever it
  is touched, starting from zero tests. First names which of five project
  shapes this is — own-database server, browser app on a hosted backend,
  full-stack framework, phone app, or platform-hosted with no local
  runtime, refused outright. Then: state the real condition (login,
  migrations, secrets), one red test on the real flow before any
  refactor, pin a runner, a real disposable database never faked, a real
  seeded login session, one seam, exactly one faked outside call — the
  model, ai-SDK or hand-rolled fetch — a failure case plus a revert check,
  a run that cannot lie, an injected clock, and a hand-back that writes a
  scenario registry. Trigger on "add tests", "it breaks every time I
  change something", "my app has no tests", "mock the database", "test
  the AI part", "flaky test", "passes locally fails in CI", "test my
  React Native or Flutter app", "get past login in a test". Not for load
  or security testing, nor judging a prompt's answers.
metadata:
  version: "2.0.0"
  last-walked: "2026-12-03"
---

# test-an-ai-built-app

Before anything else, every reply that starts a session, and every reply to
a user who jumps straight to a step, begins with one line:

`Test mode: running — I can run commands in this project`
or
`Test mode: narrating — no shell is attached; I will gather what I can by
looking, and say plainly where that stops`

Say it even when the user already said which it is. Every step's output
block below opens with that same line. A step whose output does not open
with it is not done, even if the step's work happened.

**Literally first.** The first characters of the reply are `Test mode:`.
Nothing precedes them — no greeting, no "sure", no sentence reacting to a
tool that was unavailable or denied, no restatement of the question. If the
first thing you have to report is an obstacle (commands need approval one at
a time, there is no shell, a tool is missing), that obstacle *is* the mode:
mode line first, obstacle second. A reply that explains the obstacle and
leaves the person to work out which mode they are in has failed this rule
even if everything after it is correct.

Derived from a private working skill. Last walked through the real
procedure on production codebases on 2026-12-03. Languages, runners and
database tools change; this file does not promise to keep up. If a step no
longer matches what you see, open an issue:
https://github.com/Alexgub84/claude-skills/issues

## What this version knows and does not

It has been run on two small apps built for its own dry runs, and on one
mature Next.js project with a large existing test suite. On that mature
project it found no bug the existing suite missed, and 10 of its 13 steps
needed adapting to fit. Its proven value so far is the sabotage check:
break one line, watch the app still claim success, watch the real row
count catch it anyway. The phone-app and hosted-backend shapes are mostly
unwalked. It gets better after every project it runs on — tell the author
what did not fit.

## Who this is for, and what it costs

An app that works. Nobody wrote a test for it. Every change fixes one thing
and breaks another, and you find out from a person using it.

A test is a small program that runs your app the way a person would and then
asks one question with a yes or no answer: after this, is the record in the
database? does the page show that number? The run tells you which questions
answered no. That is the whole idea. Everything below is about making those
questions honest.

This procedure ends with one command that exercises one real flow of your
app against a real database, past a real login where one exists, with
exactly one thing faked, and fails when the flow breaks. That is a floor,
not a finished suite — but it is the floor every later test stands on, and
the first one is the only one that is hard. If a step is taking much longer
than the one before it, the cause is almost always the project's own shape
(no seam anywhere, a database only reachable in production, no committed
migrations), and the step that names it is Step 2.

## Test mode

Two ways to run this skill, chosen by what is actually attached to the
session — nothing to configure:

- **A shell is attached** and can run commands in this project. Run the
  commands yourself, read their real output, and quote the part that
  matters back to the user. Never report a command's result you did not
  run.
- **No shell is attached** — for example this skill uploaded into a chat
  with nothing else connected, or a session where every command needs
  approval one at a time (that counts as narrating for this line too).
  Clicking through screens, asking the person to open a file, or reading
  back what they paste — all of that is fine in narrating mode, and it is
  enough to finish Step 2's state report. The moment the procedure would
  need a command that changes something — installing a runner, writing a
  file, starting a database, running a migration — narrating mode stops.
  Step 2 ends with the exact wording for that refusal and what to hand back
  instead; do not improvise a softer version of it here.

The first line of the first reply states which mode is active, before
anything else.

### The human does these, and nothing else

Everything in this procedure is work the agent does, with one short list of
exceptions:

- **A secret.** An API key, a database password, a token. The agent never
  invents one, never reads one out, and never writes one into a file that is
  committed.
- **A password prompt.** Installing system software, starting a container
  engine, anything that asks for the machine's own password.
- **Payment.** A paid plan for a model provider or a hosted database.
- **A physical device.** Plugging a phone in, unlocking it, trusting the
  computer (Step 12 only).

Nothing else is human-only. A file the user put somewhere reachable, a
command that needs no password, a config the agent can read, a seeded test
user the agent can create through the app's own signup — the agent does
those itself rather than handing them back.

## The shape, before the steps

Three rules decide everything below. They come from codebases that run this
way in production, not from a preference.

1. **The database is never faked.** Every run uses a real database of the
   same engine production uses, created and dropped by the run itself. A
   fake database agrees with whatever your code does, which is the one thing
   a test must not do.
2. **Exactly one thing is faked: the model call.** One narrow interface, a
   real client on one side, a scripted fake on the other. The fake throws on
   a call nobody scripted instead of guessing an answer.
3. **Everything else is real.** The real router, the real validation, the
   real queries, the real business rules. The clock is injected rather than
   faked (Step 11), because a wall-clock read is the one remaining thing
   that makes a test depend on the machine it runs on.

**A fourth thing almost reaches for a fake, and must not get one: login.**
Getting past a session gate is Step 6, and the default answer is a real
seeded user and a real session — never a mocked auth client. Faking the
auth client spends the one allowed fake on the wrong thing and hides a real
login bug. Rule 2's "exactly one thing is faked" still means exactly one,
and it is still the model.

If you only remember one thing: a test that passes because something was
faked is worse than no test, because it is believed.

## Step 1 — Name the shape, and read its file

Before reading anything about this project's internals, decide which of
five shapes it is, and read the one reference file that matches. This is a
hard gate: do not go on to Step 2 until the shape is named out loud and its
file has actually been read.

1. **(a) A server with its own database.** A backend framework (Express,
   Fastify, a plain HTTP server, Django, Rails, …) with a database client or
   ORM in its manifest — Postgres, MySQL, SQLite, or no database engine at
   all, with data in one flat file. Read
   `reference/shapes/server-with-own-db.md`.
2. **(b) A browser-only app on a hosted backend.** A Vite/CRA/plain SPA with
   no server folder of its own, calling a hosted platform (Supabase,
   Firebase) directly from the browser. Read
   `reference/shapes/browser-on-hosted-backend.md`.
3. **(c) A full-stack framework.** Next.js, Remix, SvelteKit or similar,
   where the framework itself composes routes, handlers or server actions —
   there is no `buildApp(deps)` of your own to find. Read
   `reference/shapes/fullstack-framework.md`.
4. **(d) A phone app.** Flutter, React Native or Expo. Read
   `reference/shapes/phone-app.md` — the shape-detection file for this one;
   the concrete tier-1 commands live in `reference/phone-app.md`, read at
   Step 12.
5. **(e) A platform-hosted app with no local runtime** — Base44 and similar,
   where the platform owns the entities, the schema and the runtime, and the
   app never runs as a process you control. Read
   `reference/shapes/platform-hosted.md`, say the shape out loud, and stop.
   This procedure cannot run here.

A project can look like more than one at a glance — a full-stack framework
calling a hosted backend, say. Pick by where the composition root and the
database connection actually live, not by the framework's name on the box,
and say which file was read and why in one sentence.

**Output block**

    Test mode: <running|narrating>
    Shape: <(a)|(b)|(c)|(d)|(e)>, <the files that prove it>
    Shape file read: <reference/shapes/....md>

Done when: the shape is named, its file is read, and — for shape (e) only —
the reply stops here with that file's refusal, not a plan.

## Step 2 — State report

Change nothing. Read. The answer to every question below is written down
before any file is created, because every later step branches on it.

1. **What runs this app?** The language, the package manager, and the one
   command that starts it today. Read it off the project's own manifest and
   its readme, not from the stack's conventions.
2. **Is there any test runner already?** A test dependency, a config file, a
   `test` script, a folder named for tests, a CI workflow. If a prior run of
   this skill already touched this project — an existing seam, an old
   database script, old model-port files — list it here, named plainly as a
   previous run's work. It is **inventory only**: nothing it already did
   counts as having finished any step below, even when the code still works.
   This procedure always restarts at Step 1 and this state report, no matter
   what ran on the project before.
3. **Where does data live?** Which engine, where the connection string comes
   from, whether migrations exist as committed files, and what command
   applies them. If data lives only in a hosted database with no local
   option, say so now — Step 5 addresses it.
4. **Where is the model called?** Search the whole project for the
   provider's package name and for the call itself. Write down every call
   site. A model call pasted inline in a request handler is the normal
   finding, not a surprise.
5. **What outside services does it touch besides the model?** Email, text
   messages, push notifications, payment, file storage, a calendar. List
   them; Step 7 decides what happens to each.
6. **Is there a login in front of the flow, and what issues the session?** A
   cookie set by the app's own login route, a token from a hosted auth
   provider, or no login at all. Name it; Step 6 gets past it.
7. **Are there committed migration files?** If not, say so now, in these
   words — it changes what Step 5 can do.
8. **Is an API key visible in client-side code, or in a committed `.env`?**
   The same grep that found the model call usually finds this too. If one
   turns up, report it and say plainly that a key readable by anyone who
   loads the page, or committed to the repository's history, is a separate
   problem from testing — point the reader at a guide on checking whether
   their app leaks secrets or other customers' data, and change nothing
   about it from inside this procedure.
9. **What is the one flow this app exists for?** In one sentence, in the
   user's own words, with the person doing it named: "a customer types a
   request and gets a confirmation with a number on it."
10. **What broke most recently?** The actual last complaint. That flow is
    almost always the right second test, in Step 9.

Also read, in this order, and quote what you find rather than paraphrasing
it: the project's own instructions file for an agent if it has one, its
readme, and its CI workflow.

**Name the hazards you just read, now, in one line each** — do not wait
until the step that fixes them. The usual four in an AI-built project, all
of them visible from this reading alone:

- A test connection string that **falls back** to the development one (Step
  5 refuses this).
- A rule computed from a **direct clock read** — anything using the hour,
  the day or "now" to decide an outcome (Step 11).
- A model client **created inside a request handler**, so nothing can get
  between them (Step 7).
- A readme or a CI file that **claims** tests exist when none do. Say the
  document is wrong; never imply the user deleted something.

**Output block**

    Test mode: <running|narrating>
    Stack: <language, package manager, start command>
    Test runner today: <none | name, config file, command | previous run's work, listed as inventory>
    Data: <engine, where the URL comes from, migrations yes/no, apply command>
    Model call sites: <file:line, one per line, or "none">
    Other outside services: <list or "none">
    Login: <none | mechanism, how a test would get a session>
    Migrations: <files present | none, said plainly>
    Secrets visible: <none | what and where, reported without fixing it>
    The one flow: <one sentence>
    Last thing that broke: <one sentence>
    Hazards already visible: <one line each, or "none">
    Biggest obstacle for this project: <one sentence>

Done when: that block is filled in with no blanks and nothing invented. A
question you could not answer is written as "could not establish, because
…", never guessed.

**Narrating mode stops here.** Clicking through screens to answer the
questions above is fine with no shell attached. The moment anything past
this point would need a command that changes something — installing a
runner, writing a file, starting a database, running a migration — say, in
these words: "this cannot be completed without a terminal." Hand back this
filled state-report block as the one artefact the reader has, and name the
cheapest next step: a browser-based IDE that comes with its own terminal
(several exist free), or a person who already has one attached to this
project. Never narrate a mutating command one line at a time for someone to
paste by hand — a database admin connection string or a migration run is not
survivable that way for a non-developer, and pretending otherwise wastes
their time worse than refusing would.

## Step 3 — One red test on the real flow, today, no refactor

Before anything else is installed or restructured. Pick the flow from Step
2's answer 9. Call it at whatever already runs this code today — the
language's own interpreter, `curl` against a running HTTP route, or (only if
Step 2 already found a configured runner) that runner. Do not add or pin a
new dependency yet; that is Step 4.

1. **Call the real entry point** — the route, the exported function, or the
   button a person actually presses — not an internal helper three layers
   in.
2. **Assert, or read by eye, two facts**: the response the caller gets, and
   the row that is now in the database. A response that says "saved" while
   nothing was written is exactly the bug this catches.
3. **Run it. See it pass.**
4. **Break the flow on purpose** — comment out the line that writes the row
   — and do it again. See it fail, and read what the failure actually says.
5. **Put the line back.**

This is the first and only reason to touch production code before this
point: never. Nothing about the app changes in this step — only the fact
that someone has now watched its one real flow succeed and then fail on
purpose.

**Output block**

    Test mode: <running|narrating>
    Flow under test: <one sentence>
    Entry point: <the real route or function>
    Pass: <what was seen — response + stored row>
    Fail: <what was seen after breaking it on purpose, quoted or described>

Done when: the user has watched this project's own real flow succeed once
and fail once, with nothing installed and nothing refactored.

## Step 4 — Name and pin the runner, concretely, per shape

Now make it durable. The step before this proved the flow can go red and
green by hand; this step gives that the same machinery every later test
reuses.

1. **Install the runner named for your shape, not "the community."**

   | Shape | Runner | Proven on |
   |---|---|---|
   | (a) Node/TS server | Vitest, or Node's own built-in `node --test` | Vitest: `gatekeeper`, `chillist-be`. Node test runner: `plumberg`'s server unit tier. |
   | (a) a different language | the language's standard test tool (`pytest`, `go test`, `cargo test`, …) | unproven — walk before claiming |
   | (b) browser on a hosted backend | Vitest for logic, Playwright for anything that must run in a real browser | Playwright: this site, `coyote`. Vitest here: unproven — walk before claiming. |
   | (c) full-stack framework | whatever (a) or (b) above resolves to, per where the call under test actually runs | unproven — walk before claiming |
   | (d) phone app | `flutter test` (Flutter), or whatever `reference/shapes/phone-app.md` names for your toolkit | `flutter test`: `plumberg`. Expo/React Native tier 1: see that file. |

   If none of these match, say so and name the one your stack's own
   documentation recommends — but say it is unverified rather than stating it
   as settled.
2. **Pin the exact version; no range.** A reader on an AI-scaffolded project
   commonly hits an immediate peer-dependency conflict here — a runner's
   newer major version requiring a `@types/node` (or similar peer) range
   older than what the scaffold shipped. Fix it by pinning that peer
   dependency too, to the version that satisfies the runner and matches the
   runtime actually installed, and move on; this is a reason to fix the peer
   range, never a reason to use a version range for the runner itself.
3. **Create the test folder and one file in it with one test that asserts
   something trivially true.** Not the real flow yet — that already ran by
   hand in Step 3.
4. **Add one script to the project's manifest, named `test`, that runs the
   runner.** From here on, `test` is the only command anyone types. Every
   later step changes what that one command does, never what it is called.
5. **Run it. Watch it pass.**
6. **Break it on purpose — change the assertion to something false — and run
   it again.** Watch it fail, and read the failure. A reader who has never
   seen a test fail does not yet know what the output means.
7. **Put it back.**

**Output block**

    Test mode: <running|narrating>
    Runner: <name, exact pinned version>
    Command: <the exact command the user now types>
    Pass output: <the runner's own summary line, quoted>
    Fail output: <the same line when it failed, quoted>

Done when: the user has seen their own project print a passing run and a
failing run through the runner that now owns `test`, and knows which line of
output to look at.

## Step 5 — A real disposable database, with a refusal that actually refuses

Read `reference/disposable-database.md` for the full lifecycle script,
including the guards that run before any truncate, drop or create-database
call — on the connection's host, that it differs from `DATABASE_URL`, and
that the database's own name carries the suite's prefix — so a reader with
one hosted database cannot wipe it by accident. `TEST_DB_ALLOW_REMOTE=1` is
the explicit, named override for a host that genuinely is disposable. Those
guards are already shipped and are not touched by this version; what this
step adds is where to go when Step 2 found something other than a plain
local server database:

- **No database engine at all — a flat file, no connection string, no
  migrations.** This is not the SQLite variant covered in
  `disposable-database.md` (SQLite is still an engine). If Step 1 named
  shape (a) and Step 2 found a flat file instead of any engine, read that
  shape's own "No engine at all" section in
  `reference/shapes/server-with-own-db.md` — the lifecycle below still
  applies in spirit, with every step that mentions an engine read as
  vacuously satisfied.
- **Shape (b), a hosted backend (Supabase/Firebase).** The real route is the
  platform's own local stack, named plainly with the download it implies —
  see `reference/shapes/browser-on-hosted-backend.md` and
  `disposable-database.md`'s Supabase variant. If Docker is not available on
  the reader's machine, that shape file says so and names the install; the
  suite is never pointed at the hosted database as a substitute.
- **No committed migrations at all**, in any shape. The step stops here and
  says the schema must be exported first — `disposable-database.md` names
  the one command per engine that does it. Guessing a schema instead of
  exporting the real one is not an option this skill takes.

Never fake the database. The schema, the constraints, the transactions and
the queries are among the most likely things to be wrong in an AI-built app,
and they are precisely the things a fake database cannot be wrong about.
Replacing it with an in-memory stand-in deletes the test's ability to find
the bug you have.

**Output block**

    Test mode: <running|narrating>
    Engine: <name and version, matching production, or "none — flat file" or "exported from hosted">
    Test connection variable: <name, or "not applicable">
    Database name scheme: <per-checkout | per-run>
    Lifecycle script: <path>
    First line of a run: <the database name line, quoted — see Step 10 for why this needs --reporter=verbose under Vitest's default reporter>
    Suite: <the runner's summary line, quoted>

Done when: a run creates its own database (or its own file, or its own
exported-schema instance), prints its name, passes, and it is gone
afterwards — and a second run started while the first is still going does
not touch the first one's data.

## Step 6 — Get past the login

If Step 2 found no login, write "no login" and move on. Otherwise, decide in
writing how the test obtains a session, and it is this, by default:

**A seeded user, plus a real session, through the app's own login or token
mint.** Create a real test user through whatever path the app itself uses
to create one (its signup route, its admin command, a seed script that calls
the same code production calls), then obtain a real session the way a real
person would — the real login request, or the real token-mint endpoint. The
test then carries that session like any logged-in caller. Nothing about
login is faked; the thing under test is the flow behind the login, and a
real login proves the gate itself still works.

**Faking the auth client itself is forbidden.** It is tempting precisely
because login is the thing most likely to block a test, which is exactly
why it must not be the fake: spending the one allowed fake (rule 2) on
login hides the one bug a non-developer is most likely to actually hit — a
real login failure — behind a suite that reports green.

**The one documented exception.** Minting a real session is not proven to
work on every hosted auth provider. Where Step 1's shape file states the
condition that licenses it — today, only
`reference/shapes/browser-on-hosted-backend.md`, for a provider where a real
session genuinely could not be minted — a signed test cookie behind one
named environment flag is the escape hatch, with the one rule that makes it
safe: that flag is read in exactly one place, and it must never be set
outside the disposable test environment. Read that file before reaching for
it; it is not a general-purpose shortcut for a login that is merely
inconvenient to seed.

**Where neither applies.** If seeding a real user is genuinely impossible
on this platform and the shape file's escape hatch does not cover it either,
say so plainly: this path is unproven — walk it before claiming it works,
and the flow stays untested past the login gate until it is walked.

**Output block**

    Test mode: <running|narrating>
    Login: <none | mechanism>
    Route to a test session: <seeded user + real login/token mint | the named escape hatch, and why it was needed | unproven — not yet walked>
    Suite after this: <the Step 3 flow test, now running as a logged-in caller>

Done when: the Step 3 flow test runs as a real logged-in person and still
goes red when the flow breaks.

## Step 7 — Open one seam, shaped to the project

A test can only replace something the code was built to accept. Today the
model call is probably created where it is used, and nothing can get
between them. That is the gap to close, and the shape to close it with is a
plain object — not a framework, not a container, not a global — **but what
that object is attached to is shape-specific**, and the exact recipe for
your shape lives in the file you read at Step 1:

- **(a) server with its own database** — a single `AppDeps` object, passed
  into one `buildApp(deps)` function that composes the real router. The
  worked example below is this shape.
- **(c) full-stack framework** — a module-scope container built once, or a
  per-request factory, wherever the framework's own entry points
  (`route.ts`, a server action, a loader) can reach it; there is no single
  `buildApp` to find, because the framework owns composition. See
  `reference/shapes/fullstack-framework.md`.
- **(b) browser on a hosted backend** — an injected client module, because
  the "handler" is a component or an Edge Function rather than a server
  route. See `reference/shapes/browser-on-hosted-backend.md`.

**The shape, worked for (a):**

```ts
// src/deps.ts
export type AppDeps = {
  /** The database handle. Always real — see Step 5. */
  db: Database;
  /** The one faked thing — see Step 8. */
  ai: AiClient;
  /** Reads the current time. Tests pass a fixed instant — see Step 11. */
  now?: () => Date;
  /** Sends a message to a person. Tests pass a recorder. */
  notifier?: Notifier;
};

// src/app.ts
export function buildApp(deps: AppDeps) { /* routes, handlers, rules */ }
```

Five rules, and the whole value is in them, for every shape:

1. **Production composes the real ones, once, in the entry file.** The
   factory that builds a real client never has a code path that builds a
   fake. A `provider: "fake"` setting readable in production is how a fake
   reaches a customer; the config schema should refuse that value outright.
2. **The fake is reachable only through this object.** Never a global mock,
   never a replaced module import, never an environment variable the app
   reads for itself. If a test has to reach inside a module to replace
   something, the seam is missing — add the field, do not reach in.
3. **Optional fields get a documented production default and a documented
   test substitute.** The composition function fills what a test left out
   with something safe and silent, so a test that does not care about
   notifications does not have to mention them.
4. **A capability that is absent behaves honestly.** If the model client is
   not provided at all, the route that needs it answers "unavailable" — it
   does not pretend to work. That makes "this route touches no model" a
   thing a test can prove by passing nothing.
5. **The type is the whole framework.** No dependency-injection library.
   The list of fields on that one type is also the list of everything your
   app can be blamed for reaching.

Move the model call out of the handler and behind the `ai` field. Nothing
else changes in this step. Run the suite; it still passes.

**Output block**

    Test mode: <running|narrating>
    Seam shape: <AppDeps object | module-scope container | injected client module>
    Seam file: <path>
    Fields: <one line each, with its production default>
    Call sites moved: <file:line, one per line>
    Suite after this change: <the runner's summary line, quoted>

Done when: the app still runs, the suite still passes, and no handler
creates its own model client.

## Step 8 — Fake exactly one outside call: the model

Read `reference/model-port.md` for the full code of both ports. It ships
two, and the skill picks whichever matches the call the app already
makes — it never tells you to migrate the app from one to the other:

- **The `ai`-package port**, a structured call (`generateObject`-shaped): in
  goes a system prompt, a user prompt and a schema for the answer; out comes
  an object of that shape. Proven on `gatekeeper`.
- **The hand-rolled `fetch` port**, for a call with no natural schema — a
  free-text answer, such as "summarise this list." Proven on `plumberg`'s
  transcriber. The fake's scripted answer is a plain string, pinned ahead of
  time; the test asserts on that exact pinned string, never on a live
  model's actual wording.

Both share the same four rules:

- **One narrow interface, one method.** No open-ended chat method — an
  answer with no declared shape cannot be scripted.
- **The real client sets the boring defaults**: temperature at zero and a
  few retries, both overridable per call.
- **The fake is scripted by the test, in call order**, and records every
  request it was given so the test can assert what was asked.
- **An unscripted call throws.** A fake that returns a plausible default
  when nobody scripted an answer turns a missing script into a passing test
  that proves nothing while looking green forever.

Then write the test that proves the seam: call the flow with one scripted
answer, assert the stored result matches it, and assert the fake was given
the user's real text. Then write a second test with **no** answer scripted
and assert the call throws.

**Output block**

    Test mode: <running|narrating>
    Port: <ai-SDK generateObject | hand-rolled fetch> — <path> — <method signature>
    Real client: <path> — <provider, temperature, retries>
    Fake: <path> — throws on unscripted call: yes
    Tests added: <names>
    Suite: <the runner's summary line, quoted>

Done when: the flow test passes with a scripted answer, and the unscripted
call test proves the fake refuses to guess.

## Step 9 — Add the failure case, and the revert-check

Two things this suite does not have yet, both missing from most AI-built
projects' first tests:

1. **One denial test beside the happy path.** Another person's row, the
   wrong role, a rejected input — using the real text or row from Step 2's
   "what broke most recently" answer where one exists, not invented tidy
   data. Invented data is tidy by construction and tends to pass even when
   the real shape of a real complaint would not.
2. **The revert-check.** Copy the current code into a worktree at the commit
   before this suite's changes started, run the new tests there, and show
   them fail. A new test that passes on both the old code and the new code
   proves nothing about what it claims to protect — it is decoration, not a
   test.

**Output block**

    Test mode: <running|narrating>
    Denial test: <name, and the real complaint it is based on, or "none available — said so, not invented">
    Suite with denial test: <the runner's summary line, quoted>
    Revert-check worktree: <path or branch>
    Suite there: <failure output, quoted — the proof these tests actually catch the regression>

Done when: the denial test passes on today's code and the whole new set
fails, visibly, against the code as it stood before this session started.

## Step 10 — Make the run unable to lie

One command. `test`, from Step 4. What it has to do now:

- **Start its own server, and only talk to that one.** If the suite boots the
  app over HTTP, it must never attach to a server that was already running.
  This is the trap that produces a passing run on code that cannot pass —
  see Trap 1.
- **Fail loudly on a busy port rather than retrying on another.** A silent
  retry is how a run ends up asserting against the wrong copy of the code.
  If the port is taken, the run stops, names the port, and runs zero tests.
- **Derive the port from the checkout, not a constant.** A hash of the
  checkout's own path into a range of several hundred ports gives two copies
  of the project two different servers. A fixed port plus "reuse whatever is
  there" is the exact recipe for Trap 1.
- **Run the built app, not the development server, for the end-to-end
  tier**, if those differ in your stack. The development server forgives
  things production does not.
- **Take a lock when the suite starts a shared resource.** If the suite
  starts containers, two suites at once on one machine starve the container
  engine and produce boot timeouts that look exactly like real failures. One
  lock, in the machine's temp directory, taken on *every* path that can start
  the suite — the hand-typed command as well as any git hook — and a refusal
  message that names the other run. A lock only the hook takes is no lock.
- **Print, as the first lines of the run**, the database it created and the
  port it bound — **and make sure they are actually visible.** Under
  Vitest's default reporter, a passing test's own `console.log` is swallowed
  entirely; it only surfaces on failure or with `--reporter=verbose`. Either
  print those two lines to **stderr** (visible under the default reporter in
  every case), or say plainly in the project's own test instructions that
  `--reporter=verbose` is required and why — a reader who adds the print and
  sees nothing under the default reporter has not failed the instruction;
  the instruction, unqualified, failed them.

Then read `reference/traps.md` with the user, once, properly. It carries six
failure modes with the symptom first:

1. The run attached to a server something else started.
2. Two copies of the project collided on one port or one database.
3. A test that passes alone and fails in a full run.
4. A test that fails at a particular time of day.
5. A native build breaking a run that changed no code.
6. The suite never executes the production entry point.

A reader who hits one of these without recognising it concludes that testing
does not work. That is the whole reason this file ships with that reference.

**Output block**

    Test mode: <running|narrating>
    Command: <the one command>
    Server: <starts its own | no server needed>
    Port scheme: <derived from checkout | not applicable>
    Reuses an existing server: no
    Lock: <path, or "not needed — the suite starts nothing shared">
    First lines of a run: <quoted, and how they are made visible — stderr, or --reporter=verbose stated plainly>

Done when: the command passes from a cold machine, and a second run started
while the first is going either fails immediately with a clear reason or
runs completely independently — never quietly joins it.

## Step 11 — The clock, and a guard for a reader with no ESLint

One rule, and it is the cause of Trap 4:

**Production code takes its clock as an injected dependency. A test passes a
fixed instant. No test reads the real clock.**

`reference/clock-and-time.md` carries the enforcement: the lint rule that
bans a bare current-time read across the whole test tree for a JavaScript
project, a plain `grep`-based CI guard with the same effect for a reader who
has no ESLint at all (or whose language has no ESLint equivalent), the one
sanctioned module where a genuinely uninjectable time read is allowed to
live, and how to migrate a project that already has hundreds of them.

Two things from it that belong here, because they are the ones a reader
gets wrong:

- The guard covers the **whole** test tree, not the folder where the problem
  was found. A helper one folder outside the checked area that reads the
  real clock and is imported in leaks silently.
- The exception is real but narrow: a value **the test cannot inject a clock
  into** — a column the database stamps itself, a comparison the database
  performs against its own clock inside the query, or a value stamped by a
  separately spawned process. No injected clock reaches inside the database
  process, and faking the machine's clock does not reach a container's
  clock either. Every such case goes in one module, as one named function
  whose name says why, so the count of exceptions is one search of one file.

**Output block**

    Test mode: <running|narrating>
    Clock injected as: <field name on the deps type>
    Fixed instant helper: <path>
    Guard: <ESLint rule | grep-based CI guard>, scope: <whole test tree | not yet — say so>
    Sanctioned exceptions: <count, and the file they live in>

Done when: no test reads the current time, and the suite's pass count does
not change when the machine's clock is moved years in either direction.

## Step 12 — Phone app, if there is one

If Step 1 did not name shape (d), write "not applicable" and move on.

Otherwise, read `reference/phone-app.md` now — `reference/shapes/phone-app.md`
from Step 1 only told you which shape this is; this file carries the
concrete tier-1/tier-2/tier-3 commands, per toolkit, including the Maestro
flow syntax and the Expo Go versus standalone-build distinction. The same
two ideas carry over unchanged from every step above: a real local data
layer, and exactly one faked outside call.

**What no automated tier catches, stated plainly to the user** — a camera,
microphone or sensor behaving like the real thing; whether a push
notification actually arrives; a real radio going away; store-review
behaviour; whether a person can find the button. The honest consequence: a
mature suite still keeps one hands-on, written, numbered walk before every
release, on a real device, in every language the app ships.

**Output block**

    Test mode: <running|narrating>
    Toolkit: <name>
    Tier 1 runner: <name, command>
    Tier 2 screenshots: <in place | skipped, and why>
    Tier 3 device tool: <name, command> | <deferred>
    Hands-on pass: <path to the written walk>

Done when: tier 1 runs and passes on the user's machine, and the user can
say in their own words which of the five unprovable things above applies to
their app.

## Step 13 — Hand back

State, in plain words:

- The one command, and what passing looks like.
- The flows now covered, named as sentences.
- The one thing that is faked, and the one place it is swapped.
- The database the run creates and drops, and the variable that points at
  it.
- How the test gets past login, if there is one.
- What is deliberately not covered yet.
- The one thing the reader must still do by hand — a secret to set, a
  payment plan to choose, a device to unlock — named specifically, not as a
  generic "configure your environment."

Then write the scenario registry — the one artefact this whole procedure
produces that outlives the session. One new file, `docs/testing/scenarios.md`
(or wherever this project already keeps test documentation), one line per
flow:

    | id | flow | test file |
    |---|---|---|
    | s01 | a customer signs up and adds an item | test/flow/signup-and-add-item.test.ts |
    | s02 | <the second flow from Step 9> | <its test file> |

The rule that keeps the registry honest, stated once in the file itself: the
test file's own name (or its top-level `describe` block) carries the
matching id, and a test without a registry entry — or an entry without a
test — is drift, fixed in the same change that finds it. Seed the file with
the flows covered today, plus the next two worth a test, named in order with
the reason each one matters.

Then one more sentence, on the suite that is **not** this one: whether the
model's answers are any good is a separate question, with its own tests, its
own config, its own command, run by hand against the real provider with real
credentials, and never part of this suite or of CI. Mixing the two produces
a run that fails because a prompt got worse, which teaches a team to ignore a
red run. Keep them apart from the first day; name the distinction now, build
it later.

## Reference

- `reference/shapes/server-with-own-db.md`,
  `reference/shapes/browser-on-hosted-backend.md`,
  `reference/shapes/fullstack-framework.md`,
  `reference/shapes/phone-app.md`,
  `reference/shapes/platform-hosted.md` — Step 1's five shape files:
  detection, composition root, database engine, login mechanism, and where
  the model call lives, per shape.
- `reference/model-port.md` — both interfaces, both real clients, and both
  scripted fakes, in full, with the tests that keep them honest.
- `reference/disposable-database.md` — the create/migrate/run/drop
  lifecycle, both naming schemes, the single-file-database variant, the
  Supabase local-stack path, the no-committed-migrations refusal, and the
  three guards against a reader's one hosted database.
- `reference/clock-and-time.md` — the clock rule, the ESLint guard, the
  grep-based CI guard for a reader with no ESLint, the one sanctioned
  exception module, and the migration recipe for a project that already has
  hundreds of real-clock reads.
- `reference/traps.md` — six failure modes, symptom first: a reused server,
  a port or database collision between copies of the project, a test that
  passes alone and fails in a full run, a test that fails at a particular
  time of day, a native build breaking a run that changed no code, and a
  suite that never runs the production entry point.
- `reference/phone-app.md` — the three tiers, the two toolkit-specific
  device tools with their concrete commands, and the honest limits.

## Changelog

- 2026-11-26: first public version.
- 2026-12-03: v2. Thirteen steps instead of eleven, reordered so the first
  real red test on the project's own flow comes right after the state
  report, before any runner is installed or any production code is
  refactored. Step 1 now names one of five project shapes and reads a
  dedicated reference file for it before anything else runs, refusing
  outright for a platform-hosted app. A new login step gives one default
  route — a real seeded session, never a faked auth client — with a
  documented, narrowly-scoped escape hatch for a hosted auth provider where
  minting a real session is not proven to work. The model-port reference now
  ships a second, hand-rolled `fetch` port alongside the `ai`-package one,
  for a call with no natural schema. The database reference adds the
  Supabase local-stack path, a refusal for a project with no committed
  migrations, and a fix for Vitest's default reporter swallowing a passing
  run's own printed lines. The traps reference gains a sixth trap: a suite
  that never executes the production entry point. Every stack claim in this
  release is marked either proven, with the project it was proven on named,
  or "unproven — walk before claiming," with no claim left unmarked.
