---
name: test-strategy
description: >-
  Decide what to test and at which layer before a test is written, and
  review a suite that already exists. Derives the scenarios a product
  needs from what people actually do with it, says which are end to end,
  decides per outgoing service whether a test may touch the real thing,
  and refuses a case that duplicates one already there. Carries four rules
  that each caught a bug which reached real users while the suite was
  green, the rules that stop a suite bloating into thousands of
  overlapping files, the fixture-shape rule that is the largest class of
  miss, and the questions the product owner answers before tests touch
  anything of theirs. Trigger on "which tests do we need", "test
  strategy", "where does this test go", "do we need a real database",
  "should we hit the real API in tests", "is this already tested", "review
  my tests", "my AI wrote hundreds of tests", "are these tests real". Not
  for a project's first test from nothing, not for load or security
  testing, not for judging a model's answers.
metadata:
  version: "1.1.0"
  last-walked: "2026-12-08"
---

# test-strategy

Before anything else, every reply that starts a session, and every reply to
a user who jumps straight to a section, begins with one line:

`Strategy mode: running — I can run commands in this project`
or
`Strategy mode: narrating — no shell is attached; I will gather what I can
by looking, and say plainly where that stops`

Say it even when the user already said which it is. Every output block
below opens with that same line. A section whose output does not open with
it is not done, even if the work happened.

**Literally first.** The first characters of the reply are `Strategy mode:`.
Nothing precedes them — no greeting, no "sure", no restatement of the
question, no sentence reacting to a tool that was unavailable or denied,
**and no sentence summarising or reacting to what you have just read**: not
"this confirms it", not "here is what is going on", not a verdict, not a
heading. If the first thing you have to report is an obstacle (commands
need approval one at a time, there is no shell, a folder is missing), that
obstacle *is* the mode: mode line first, obstacle second.

This holds for the first reply after this file is loaded even when the
file was loaded part-way through a conversation, and even when the reading
and counting happened before it was loaded: the mode line opens the reply
that reports any of it. A reply that opens with its finding and puts the
mode line under a paragraph or a heading has failed this rule, however
right the finding is. Checked before sending: if the first line is not the
mode line, do not patch it in further down — move it to the top.

Derived from a private working skill. Last walked through the real
procedure on production codebases on 2026-12-08. Languages, runners and
database tools change; this file does not promise to keep up. If a step no
longer matches what you see, open an issue:
https://github.com/Alexgub84/claude-skills/issues

## What this version knows and does not

Measured, not claimed:

- Thirty bugs that reached real users across several production projects
  were checked one by one against the rules below. A suite built by these
  rules would have caught **16 of the 30**; with the five bugs the rules
  were written from removed, **11 of 25**. Every one of the thirty shipped
  while the test suite was green, and nine of them had an existing test
  covering that very area which passed anyway.
- All sixteen catches come from the four rules in §1. Everything else in
  the file caught nothing, because it does not produce a test — it counts,
  names, places and files. That is why §2 to §7 are about cost and
  duplication, and §1 is about bugs.
- The largest class of miss, four of the fourteen, is one fixture shape
  where production holds several. That is now §4, and it is a rule this
  file did not have when the thirty were counted.
- On a project built and maintained by professional developers, this file
  changed nothing: in five blind paired jobs, a session holding it and a
  session without it both wrote a failing-then-passing test, both used a
  real database, both read back the row their own action changed. That
  project already enforced the same rules in its own repository, which is
  the honest reason.
- On a project built by someone who is not a developer, in **three of five
  blind paired jobs the session holding this file named a hole in how an
  area is tested that the session without it never mentioned** — a faked
  provider reply typed out of a web search instead of captured, a job that
  could still die with nothing written down anywhere, and a proof script
  wired to no automatic run at all. It did not win the merge call. It
  changed what a session noticed, not what it handed over.

- Since 1.0.0 it has been run over a third codebase, a message-driven
  product with no screen at all, and most of what 1.1.0 changes comes from
  that run: the screen-shaped patterns it carried returned confident zeros
  there rather than errors, which is the worst way for a review tool to be
  wrong.

So: use it to decide and to review. Do not expect it to make the tests
themselves better on a codebase that already has these habits written
down. And read every zero it produces twice — the commands in
`reference/suite-review.md` now read each count back against a control
line precisely because a zero is the failure mode that looks like a
finding.

## Who this is for

Two different people, and the file branches for them at the top:

- **Before the tests exist.** Something is about to be built or fixed and
  the question is which tests it needs and at which layer. Start at §5
  (deriving the scenarios), then §1 for the shape of each one, then §3
  before you add a single case.
- **After too many tests exist.** An agent, or a year of hurry, produced
  hundreds or thousands of test files, the run takes a long time, and
  nobody can say what is actually covered. Start at §7 (reviewing a
  suite), which sends you to §1 for what to look for and §2 and §3 for
  what to cut.

Not for writing a project's very first test from nothing — that is a
different job, and this file assumes a runner already exists. Not for load
testing, security testing, or judging whether a model's answers are good.

**Layers, as used below.** **Unit** touches nothing outside its own
process. **Integration** touches the real database and the project's own
server, in process. **End to end** touches the built product, a real
browser or device, the real database, and outgoing services according to
§1.3.

## 1. The four rules that caught bugs

Each of these four is traced to at least one bug that reached a real user
while every test was green. They are the only rules in this file with that
record.

### 1.1 A browser test is a loop, and it reads the row it created

Three legs, all three required: the **gesture** a person makes, the
**proof row** in the database showing the data actually changed, and the
**second read** of the screen showing the change came back.

A spec counts as a loop only when, after the gesture, it reads a row keyed
by a value the test itself created, and then asserts on the screen. Pass
needs both halves. A step whose proof row cannot be queried is
*unverifiable*, not passed. And a count of loops read off file positions —
a gesture on line 20, a query on line 90 — is an upper bound, never the
figure: a read in a setup block is planting, not proof.

**A product with no screen has the same loop, spelled differently.** Decide
which shape this product is before looking for a single gesture, because
the wrong shape returns a confident zero. On a screen product the gesture
is a click, a fill or a key press, and the second read is the screen. On a
**message-driven** product — a chat bot, a webhook consumer, a queue worker
— the gesture is an inbound message or webhook arriving, and the second
read is the outbound message it sent or the next state it stored. The three
legs do not change; only the names do. (Why: a reviewer ran the
screen-shaped pattern over a messaging bot with no screen anywhere in it,
got zero, and nearly reported the suite as having no end-to-end coverage at
all when it had plenty.)

Why this one: a list on screen went on showing stale data for minutes at a
time in production, while its test asserted that a counter had incremented
and never that the list showed data which had changed. In one review, eight end-to-end
specs read no database row at all, and the check ring had been red for six
runs. Six honest attempts to measure "does the spec read its own row" over
one 143-spec suite gave 4, 3, 27, 30, 36 and 73 — the spread is the
property being unmeasured, not merely unmet.

### 1.2 An empty outcome writes a row saying it was empty

Or the failure is invisible to every test and every log at once.

Why this one: three code paths each loaded an empty list where there
should have been one, did nothing with it, and returned success. The work
went undone for days, and the empty list wrote no log row at all, which is
why nobody noticed; a complaint from a user found it in the end. The same
shape appears three more times in the thirty — a request that answered 204
and left no row, so "it happened" and "it was accepted and dropped" looked
identical; a step that failed in five seconds and threw the reason away;
and a job that failed three times, of which the sweep recorded one and
logged neither of the other two. In none of the four did a single test or
log line change when the thing stopped working.

### 1.3 A test is not a witness for the other side of the wire

A test asserting what a server accepts or refuses either replays a vector
that server's own tests replay, or runs against something that enforces
that server's validation. Never against a reply the test's author composed
by hand. A fake answers from payloads **captured once from the real
provider** and trimmed — and a capture is identified by its contents, not
its folder: a header naming a capture date and an account of the project's
own. A file whose own header says it is the sample the provider publishes
in its documentation is not a capture.

Why this one: a test written in the same commit as the bug asserted the
broken payload shape and passed every day for 36 days, against a
hand-written fake that enforced none of the real server's rules.
Elsewhere, 1,378 automatic checks passed on every push while every real
request to a provider was refused for days, because the fake agreed with
the exact belief that was wrong.

**Every outgoing service is a port**: a real implementation, a recording
fake of the same signature, one environment variable choosing between
them, read in one place. **Which it is, real or fake, is decided per
service, never by a default.** Five steps, for every service the host
sweep in `reference/suite-review.md` §2 finds:

1. **Look for a test environment, and do the looking yourself**: a
   sandbox, a test API, a test tenant, a test account. Record the
   finding with its source — the provider's own page, or the repository's
   configuration — and record a negative as a negative, with where you
   looked.
2. **Where none exists, record how real data arrives**: the real request
   and response shape, from the code, the logs or an existing fixture, and
   what a local fake must reproduce.
3. **Show the product owner the findings before deciding**, as the page in
   §6.
4. **A service that is only simulated locally is named as such**, by
   service, in the report and in the pull-request body — never as a
   general sentence about faking in the abstract.
5. **No silent default**: a missing answer is recorded, by service, as
   "not answered, simulated locally meanwhile, owner told on
   `<YYYY-MM-DD>`".

**The database is not one of these services.** It is never faked: a fake
database agrees with whatever the code does, which is the one thing a test
must not do. §1.4 is the rule that earned its place.

### 1.4 One test builds the database from scratch and compares it to the code

One test applies every migration or definition file to an empty database
and compares the result with the schema the code expects — plus a boot
that refuses to start when the schema is behind the code.

Why this one: a release met a database without its migrations. Boot never
read the new columns, so the service started, the health endpoint answered
200, the platform reported success, and the first real request answered
500 for 28 minutes while a person lost their work. A migration runner can
also print success having applied nothing, or skip an entry forever after
a renumbering gave a file an older timestamp than the one before it. Note
which half catches which: applying to an empty database would have passed
the renumbering case, because against an empty database that file does
run. The boot refusal is what catches it.

A project that has **refused this in writing, with a reason** — "a banner
instead, deliberately: refusing to boot would turn a missed migration into
an outage" — is *contested*, not broken. See §7.

## 2. The rules that stop a suite bloating

Measured on one repository with thirteen instruction files about tests and
no rule about where a test goes, which produced 962 test files in a single
month, each with its own fakes. Its full run took 17 minutes 12 seconds,
of which 5,763 seconds were spent importing against 2,391 actually
running.

- **A new case goes in the existing test file beside the product file it
  exercises.** A new test file only when the same change creates the
  product file it is named after, taking that module's name. No ticket
  number in a file name: it goes in the group title.
- **A fake used by two test files lives in the shared kit**, one per
  outgoing service. The same repository held 393 hand copies of the
  database fake, 308 of navigation and 267 of session, against 11 shared
  helpers that faked none of them.
- **A text scan over product files is a lint rule, not a test**, with its
  exceptions in one allowlist. Three scanner files there contributed about
  9,600 of 50,104 cases: they inflate a count, cost milliseconds, and risk
  nothing.
- **Measure loading against running before cutting anything.** A suite
  whose cost is loading is cut by merging files, not by deleting cases.
- **A merge or retirement of test files carries the case count per folder,
  before and after, in its pull-request body** — never lowering it without
  naming the cases dropped.
- **Every spec runs on a trigger**, read off the workflow files and not
  off the runner's own configuration. A spec nothing runs is not coverage:
  it goes in a named lane or is deleted with its reason. In that same
  suite, 123 of 143 browser specs sat on no trigger at all.
- **A failure counts only when it repeats on a second run of the identical
  commit**, and a check that stopped because the branch was already red is
  not a failure. Both of those produce the same red, and treating them the
  same teaches people to ignore red.

**What not to score.** Test files per product module is not a coverage
measure and not evidence of excess; record it, never score it. A test file
with no product file of the same name, a file that replaces a module by
its path, a file pinning an exact sentence of user-facing text: each needs
more data before it is a finding. Three independent outside models, shown
these numbers with no hint of what anyone thought of them, called every
one of them neutral or unjudgeable.

## 3. The overlap check

**Before adding a case, search the suite for an existing case asserting
the same behaviour**: the same product module, and either the same
expectation text or the same called function. Cite what was found, or add
the case to it. A case that duplicates an existing one is reported as a
duplicate, not as coverage.

```sh
MOD=lib/platform/foo     # the product module the new case exercises
grep -rln "from '.*$(basename "$MOD")'" --include='*.test.*' --include='*.spec.*' .
grep -rn "<the expectation, in its own words>" --include='*.test.*' . | head
```

As a measure over a whole suite, the commands are in
`reference/suite-review.md` §3, with their samples: on two real
repositories they gave 737 modules carrying 2 to 10 test files with 3,802
pairs on one module and 457 assertions repeated across files, against 68,
409 and 89 on the other. Read three samples before writing either number
down — a module every test imports is a helper, and a short assertion
repeated everywhere is a convention.

## 4. Fixture shapes

**A fixture that holds one shape of a thing where production holds several
carries every observed shape**, taken from real rows or captured payloads,
with the query or the capture named beside it.

This is the largest class of bug in the thirty, and the one the other
rules do not reach. A browser test proved a screen consistent with itself
while thousands of stored records in production carried a second shape that
nothing anywhere asserted. Twenty-one tests across every layer the project
had all passed over a confusion between two records of the same kind,
because every fixture everywhere held exactly one of them. Twenty-five
tests passed the whole time over a code path no fixture ever built. And red
tests ran
green on fresh fixtures in which every record already had its related row,
while every real record predated that row.

"Use a real database engine" does not cover this. The engine being real
says nothing about which shapes the rows in it hold.

## 5. Deriving the scenarios

**Find where the product records what people do before writing any
query**: a table of the project's own, a base in someone else's system,
analytics, or log files. Report one of exactly three answers, and the
middle one is the one that gets skipped and must not be:

- **Queryable from here.**
- **Exists but not queryable from here** — say what would make it
  reachable, and never write this up as "nothing recorded".
- **Nothing recorded**, with the count that proves it.

(Why: on one project, "nothing recorded" nearly swallowed two separate
findings — a table nobody had thought to look at that did record who did
what, and separately no database address in the checkout at all.)

Then rank:

- **From usage, where it is queryable**: busiest first, reading distinct
  people and distinct active days beside every raw count. One
  administrative action writes thousands of rows from a couple of
  administrators and then reads as heavy daily use, so rank on distinct
  people and drop any burst faster than a person can click.
- **From code, where it is not**: marked "derived from code, not from
  usage", and ranked by what no undo recovers — anything that leaves the
  product (a charge, an outbound message, a write into somebody else's
  system) first, then a delete or a merge, then an ordinary edit, then a
  read-only screen last. On a product with no screens, count its inbound
  entry points instead — webhook handlers, message handlers, scheduled
  jobs — or the sweep finds nothing and reports a product with no
  behaviour.

(Why: on one project the single busiest action in the whole product had no
scenario at all, while 3 of 12 end-to-end slots sat on flows almost nobody
uses.)

The queries and sweeps are in `reference/scenario-sources.md`, along with
the six fields a scenario row needs before it is writable at all.

## 6. The owner questions, and the page that carries them

One question per outgoing service, each arriving with the finding behind
it, never bare. The findings table and the question shapes are in
`reference/owner-questions.md`.

**You do the searching; the product owner decides.** Read the provider's
documentation and the repository's configuration yourself; the owner
chooses between the ways you found and hands over credentials they already
hold. Never click a sign-in, never open an account, never move a service
from a fake to a real account because the fake was awkward. Where a
service reaches a real person or real money, the question says so: if the
tests drive it, it reaches a test account of the provider's own and
nothing else, because a real person's details and a live account are
never test targets.

Answers are recorded once, dated, under one "What the tests touch"
heading, and a settled question is never re-asked. On a repository whose
owner is someone else, the whole table is a proposal for that owner and
nothing is decided for them.

## 7. Reviewing an existing suite

Counts first, then findings: **a finding with no count is an opinion**.
And **every count is read back both ways** — a zero against a control line
the pattern must hit, a non-zero against three real hits that you read.
The counting block, the overlap measure, the service sweeps and the
questions are in `reference/suite-review.md`.

Five traps that have each produced a wrong number:

- A pager inside the pipeline that produces a count: `head` closes the
  pipe, the shell kills the loop, and the count becomes the pager's limit
  wearing the loop's name. One run printed 42 orphan files against a real
  1,426 this way.
- An unquoted pattern with a bar in it: three of four sweeps written that
  way printed 0 under one shell and 180, 35 and 431 under another. Use
  `grep -E` and arrays, and verify under both shells.
- A folder missing from the list, skipped in silence — especially the
  end-to-end root.
- A count whose label is wrong: "captured payloads: 205" where every one
  of the 205 was the word "recorded" appearing in a test's title.
- A pattern that fits one project's spelling and no other. A matcher for
  imports written only for single quotes returns 0 on a project that
  double-quotes every import, and 0 reads as "no overlap" rather than as
  "the matcher is broken". Every pattern in `reference/suite-review.md`
  that could do this now accepts both quote styles, and every count is read
  back against a control line that must match.

**A rule this repository has already refused, in writing, with a reason,
is contested and not broken.** Record it, quote the reason with its date
and file, name the incident your own rule rests on, count it compliant by
decision, and list contested rules apart from the findings. Calling a
written decision an oversight misreads the repository and loses the
argument you actually wanted to have.

**And say what the review cannot reach.** Two of the five risks three
outside models ranked highest, shown only the numbers from one real
suite, are not testing at all: checks that produce no answer because
every pull request's run stopped at a step refusing to run while the main
branch was red, and failures that do not come back on a rerun. That class
is a multiplier on everything else — it raises the chance every other
defect ships unnoticed — and this file can be followed in full and leave
it exactly where it is. Name it in the report as not yours to fix rather
than silently scoring around it.

## Reference

- `reference/scenario-sources.md` — finding the record of what people do,
  the usage queries, the code sweep when there is no usage, and the
  six-field scenario row.
- `reference/suite-review.md` — the counting block that does not lie, the
  service sweeps, the overlap measure, and the review's own questions.
- `reference/owner-questions.md` — the per-service findings table and the
  three question shapes, with what happens after they are answered.

## Changelog

- 1.1.0 (2026-12-08) — correctness fixes from a third codebase, a
  message-driven product with no screen. §1.1 now says how the loop is
  spelled on a product with no screen, because the screen-shaped pattern
  returned a confident zero there. The import matcher in
  `reference/suite-review.md` accepts both quote styles and `require()`,
  and drops test helpers before counting a module as shared, after a
  single-quote-only matcher reported no overlap at all on a project that
  double-quotes every import. The orphan check now reads a repository's own
  folder-named test convention instead of calling every such file a stray.
  The end-to-end loop proxy carries a second gesture pattern for
  message-driven products. `reference/scenario-sources.md` gains the
  procedure for opening a read-only production door, and the code sweep
  counts inbound handlers as well as screens. Every reason line in the file
  is now a story a reader can follow without access to anything private.
- 1.0.0 (2026-12-07) — first public release. Four rules with a bug behind
  each, the bloat rules, the overlap check, the fixture-shape rule, the
  scenario derivation, the per-service owner questions, and the suite
  review.
