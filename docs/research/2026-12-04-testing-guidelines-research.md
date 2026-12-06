# Testing guidelines research — for `test-an-ai-built-app`

Date: 2026-12-04. Read-only research task (Alex, 2026-12-04): go beyond what
the skill's own database already encodes and find what credible outside
sources — practitioners, primary texts, conference talks — say about writing
scenarios, test levels, AI-built-app failure modes, and mobile testing, in
language that holds regardless of runner or framework. Context read first:
v2 of `test-an-ai-built-app` (`git show
origin/feat/test-an-ai-built-app-v2:skills/test-an-ai-built-app/SKILL.md` in
`~/Projects/claude-skills`, 13 steps, last-walked 2026-12-03).

LinkedIn and Facebook were tried directly (WebFetch on a LinkedIn search URL
and a public Facebook group page) and both are unreachable without signing
in — LinkedIn serves its login wall to any unauthenticated fetch, and the
Facebook group page renders only its header (name, member count, tab list)
with no post content outside a session. No sign-in was attempted, per
instruction. Everything below comes from the open web: company engineering
blogs, personal sites, framework docs, and one arXiv paper.

---

## 1. Writing a test scenario: positive/negative/boundary, naming, GWT and its critics

- **Martin Fowler, "GivenWhenThen"**, martinfowler.com/bliki/GivenWhenThen.html,
  published 2013-08-21 (bliki entry, undated authorship beyond Fowler's own
  site). Claim we take: Given/When/Then is "a style of representing tests...
  specifying a system's behavior using SpecificationByExample," invented by
  Daniel Terhorst-North and Chris Matts for BDD; Given = state before, When =
  the behavior under test, Then = the expected change. Fowler explicitly
  equates it to older, framework-neutral structures — Meszaros's
  Setup/Exercise/Verify/Teardown and Bill Wake's Arrange/Act/Assert — so GWT
  is a vocabulary choice, not a different mechanism. We take from this: GWT
  is safe to recommend as *one* acceptable phrasing of the same three-part
  shape every test already has, not as a mandatory format.
- **Khorikov, "Unit test naming policies: which one is better?"**,
  khorikov.org/posts/2021-02-25-test-naming-conventions, 2021-02-25. Claim: a
  rigid Given/When/Then or MethodName_Scenario_Expected naming policy is
  worth abandoning the moment it produces a less-readable name; naming exists
  to serve a reader, not the convention.
- **Hynek Schlawack's broader testing writing** and multiple current
  practitioner guides (Yuri Kan's course notes, yrkan.com; Katalon,
  katalon.com/resources-center/blog/test-scenario, both undated 2026 pages)
  converge on the same three-way split: positive cases (valid input, expected
  path), negative cases (invalid input, expected rejection), and boundary
  cases (the value just below, on, and just above a limit — the classic
  boundary-value-analysis technique traced to Glenford Myers's *The Art of
  Software Testing*, the original source for "defects cluster at the edges of
  partitions"). Claim we take: equivalence partitioning plus one boundary
  value per partition edge covers what a hundred random inputs would, and a
  negative case is not optional decoration — it is what proves the system
  rejects what it should.
- **Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code*** (Addison
  Wesley, 2007) — the standing primary reference, cited by nearly every
  secondary source above, for naming a test after the scenario it proves
  (test case = one scenario; test case class/module groups scenarios on one
  fixture) so a reader who has never seen the code can tell what's being
  proved from the name alone. This is the lineage `test-an-ai-built-app`'s
  own Step 13 scenario registry (`docs/testing/scenarios.md`, id + flow +
  test file) already draws on, even without citing it.

**What we'd add to the skill:** nothing structural — the skill's "one denial
test beside the happy path" (Step 9) already names the negative case, and the
scenario registry already gives a stranger a readable index. What's missing
is the *boundary* case as a named third thing (today the skill only asks for
happy path + one denial, with no explicit boundary-value instruction) and an
explicit one-line permission to drop Given/When/Then phrasing whenever a
plainer sentence reads better — which matches how the skill already writes
its own flow sentences ("a customer types a request and gets a confirmation
with a number on it").

## 2. What to test at which level: pyramid, trophy, Google's sizes, what NOT to test

- **Mike Cohn** (originator, *Succeeding with Agile*, 2009) via **Ham Vocke,
  "The Practical Test Pyramid"**, martinfowler.com/articles/practical-test-pyramid.html,
  2018-02-26 (hosted on Fowler's site, author Ham Vocke of Thoughtworks).
  Claims: "write lots of small and fast unit tests," fewer integration tests
  that each check one real integration point (a database, a filesystem, a
  queue — anywhere data crosses a serialization boundary), and "very few"
  end-to-end tests limited to the critical user journeys that would be
  pointless to re-prove lower down. What NOT to test: don't re-test at the
  top what a lower layer already proves; skip trivial getters/setters at the
  unit layer.
- **Martin Fowler** (same article's framing, widely attributed to Fowler
  directly in secondary sources): an end-to-end test failure is "a second
  line of defense" — if it's the *only* thing that caught a bug, that is
  itself a signal that a unit or integration test is missing, not a success
  story for the e2e suite alone.
- **Google Testing Blog, "Test Sizes"**, testing.googleblog.com/2010/12/test-sizes.html,
  2010-12-13, author Simon Stewart. Claim: classify tests by *size* (small,
  medium, large), a property enforceable by the test infrastructure itself —
  small = single process, no network, no filesystem, no sleeping, roughly a
  60-second cap; medium = one machine, localhost network and filesystem
  allowed; large = anything, including other machines and real external
  systems, with correspondingly longer time budgets. This is explicitly
  "scope over form" — orthogonal to the unit/integration/e2e vocabulary, and
  the framing *Software Engineering at Google* later formalizes with a
  recommended rough 70/20/10 split by size. Claim we take: a test's size
  should be a structural fact the suite can enforce (what it's allowed to
  touch), not just a label a developer picks.
- **Kent C. Dodds, "Write tests. Not too many. Mostly integration."**,
  kentcdodds.com/blog/write-tests, 2019-07-13. The line it's built on is
  Guillermo Rauch's: "write tests, not too many, mostly integration." Dodds's
  "Testing Trophy" reshapes the pyramid into: static analysis (types,
  linting) as the base, a modest unit layer, a large integration layer as the
  widest part, and a small e2e cap. Direct quote: "When you mock something
  you're removing all confidence in the integration between what you're
  testing and what's being mocked." Claim we take: confidence-per-test rises
  as you move up the trophy even as each test gets slower — so mock less, not
  more, once you're above the unit layer.
- **Kent Beck, "Desirable Unit Tests" (Test Desiderata)**,
  newsletter.kentbeck.com/p/desirable-unit-tests, 2022-01-20 (the original
  conference talk is 2019; this newsletter post restates it). Twelve
  properties framed as sliders, not a checklist: Isolated, Composable,
  Deterministic, Specific, Behavioral, Structure-insensitive, Fast, Writable,
  Readable, Automated, Predictive, Inspiring. Claim we take: "Predictive" —
  a passing test should mean the code actually works in production — is the
  property an AI-built app's first test suite is most likely to be missing,
  because a suite built to hit a coverage number optimizes for Automated and
  Fast while ignoring Predictive entirely.
- **What NOT to test**, converging across Fowler/Vocke, Dodds, and Google: a
  third-party library's own correctness (you don't own its bugs — see §1's
  "don't mock what you don't own," which is really "don't own what you
  don't control"); implementation details that would force a test to change
  on every refactor even when behavior didn't change; and the same user
  journey at every layer — each layer should prove something the layer below
  it structurally cannot.

**What we'd add:** the v2 skill already enforces "one thing faked" and "real
database always," which is stronger than most pyramids ask for at the
integration layer — but it never states the Google-style *size* framing
(what a test is and isn't allowed to touch) as an explicit, checkable
property, and it doesn't yet say in so many words that re-testing the same
behavior at two levels is waste, not safety.

## 3. Testing AI-built apps, 2025–2026 practitioner experience

- **Andre Hora, João Eduardo Montandon, Fabio Petrillo, "Do Vibe-Coded
  Projects Contain Tests? An Empirical Study"**, arxiv.org/abs/2611.38347
  (arXiv, late 2026). Methodology: analysis of GitHub repositories
  self-declared as "vibe-coded." Claim we take: test adoption in such
  projects is rising fast but from a low base (reported elsewhere, sourced
  from the same wave of coverage, as roughly 43% of projects having any
  tests in 2025 rising past 70% by late 2026) — rising adoption of *having*
  tests says nothing about whether those tests are predictive; the paper's
  own framing names "tests that pass without meaningfully validating code
  behavior" as the open risk even as raw test presence improves.
- **Luc Mahoux (COO/co-founder, Minitap), "Vibe Coding Bad? Testing Gap"**,
  minitap.ai/magazine/vibe-coding-testing-gap-ai-generated-code, 2026-09-08.
  Direct claim, close to verbatim: "an agent ships a change in minutes,
  nobody writes a regression test, nobody documents what correct behavior
  looked like before, and the same bug gets reintroduced because there is no
  record to check against." Names a measured gap: AI-assisted developers
  commit 3–4x faster while introducing security findings at roughly 10x the
  rate of unassisted peers — a velocity/verification mismatch, not a
  correctness improvement.
- **VibeDoctor, "Zero Test Coverage: Why AI-Generated Apps Ship Without
  Tests"**, vibedoctor.io/blog/tst-low-test-coverage-vibe-coded-apps (2026,
  undated post). Claim we take, echoed across this whole genre of post: if
  you can change the actual validation logic under test and every test still
  passes, the tests are "testing nothing" regardless of their coverage
  number — coverage percentage and predictiveness are different axes, and an
  AI-written suite tends to optimize the one it can see (coverage) rather
  than the one that matters (would this test have caught the bug).
- Pattern across all three: the AI did not fail to write code, and did not
  even always fail to write tests — it failed to write tests *shaped to
  catch a regression in behavior it misunderstood*, because the same
  misunderstanding that produced the wrong code also produced a test that
  agrees with the wrong code. This is the exact failure mode the skill's own
  Step 9 revert-check (run the new tests against the pre-session commit and
  require them to fail there) is built to catch — it is the one countermeasure
  in all of this research that actually falsifies a test's claim to be
  predictive, rather than just asking for more tests.

**What we'd add:** the skill already has the strongest single defense found
in this whole research pass (the revert-check), but it doesn't yet name the
failure mode in the terms practitioners are using in 2025–2026 — "the AI's
test agrees with the AI's misunderstanding" — which would help a reader
recognize *why* the revert-check step exists rather than treating it as one
more procedural hoop.

## 4. Mobile apps (iOS/Android/Flutter/React Native): tool-agnostic principles

- **Maestro docs**, docs.maestro.dev / maestro.mobile.dev (mobile.dev,
  ongoing, no single dated philosophy page found, but the GitHub README and
  docs converge on this framing as of 2026). Claim: the two problems that
  have plagued mobile automation for a decade are setup complexity and
  flakiness; Maestro's answer is to build retrying-wait into every single
  command against the live view hierarchy rather than hand-written sleeps,
  and to keep each "Flow" (a user journey — login, checkout, add-to-cart) to
  roughly a dozen-to-twenty steps, splitting anything longer into subflows.
  Tool-agnostic takeaway: a scenario should be a named journey, short enough
  to read in one sitting, not a monolithic script.
- **Detox docs** (Wix), wix.github.io/Detox — "gray box" philosophy: the
  test runner is compiled into the app itself and has privileged knowledge of
  the native event loop and outstanding async work, which is *how* it
  eliminates the sleep()-driven flakiness that is otherwise endemic to
  black-box mobile e2e. Tool-agnostic takeaway, independent of Detox
  specifically: mobile flakiness is structurally different from web flakiness
  because the test has no reliable signal for "the app is idle" unless
  something — the tool or the app itself — tells it so.
- **Patrol docs** (LeanCode), mintlify.wiki/leancodepl/patrol — positions
  itself as closing the gap between "Flutter testing" (business logic,
  widget tree) and "mobile app testing" (permission dialogs, notifications,
  backgrounding, WebView-hosted auth) by adding native OS automation
  alongside the framework's own test APIs. Tool-agnostic takeaway: a mobile
  scenario that never leaves the app's own widget/view tree cannot prove
  anything about the moments that actually break production — a permission
  prompt, an incoming call, backgrounding and returning.
- **Minitap, "Mobile App Tests Miss 80% of Bugs"** and sibling posts,
  minitap.ai/magazine (2026, vendor blog — read for the enumerated failure
  surface, not the product pitch). Claim we take: native apps touch hardware
  and OS services — camera, biometrics, GPS, push notifications, permission
  dialogs, background execution — that a web test never has to model at all;
  mobile e2e flakiness has three distinct sources (selector drift, UI/network
  timing gaps, device/OS environment mismatch) layered on top of whatever a
  web suite already has to handle; and device fragmentation multiplies the
  test matrix from "3–4 browsers" to "hundreds of device/OS/screen
  combinations," which is a reason to keep the automated tier narrow and
  pair it with a deliberate hands-on pass, not a reason to skip automation.

**What we'd add:** the skill's own `reference/phone-app.md` (not re-read in
this pass, named by the v2 SKILL.md at Step 12) already states "what no
automated tier catches" — camera/sensor realism, whether a push notification
actually arrives, a real radio going away, store-review behavior, findability
— which matches this research closely. What the research adds that the v2
summary doesn't explicitly name is the *reason* mobile flakiness differs from
web flakiness (no reliable "app is idle" signal without gray-box help), which
is useful framing for why Step 12 treats a hands-on walk as mandatory rather
than optional.

## 5. Tool-agnostic phrasing patterns actually in use

Across every source above, the same four framework-neutral verbs recur
regardless of runner: **classify by scope** (small/medium/large, or
unit/integration/e2e — pick one vocabulary, but commit to *some* explicit
scope label per test); **name by scenario, not by function under test**
(a reader should find the business sentence in the test's name before
reading its body); **fake only what you don't own, and own a thin wrapper
around everything you fake** (don't-mock-what-you-don't-own, Hynek
Schlawack, hynek.me/articles/what-to-mock-in-5-mins, 2022-06-21); and
**prove a test can fail before trusting that it can pass** (Beck's
"Predictive," the vibe-coding research's regression gap, and the skill's own
revert-check all converge on this one check).

---

## Principles we can state tool-free

1. A test proves a scenario can both succeed and fail; a test nobody has
   watched go red has not yet proven anything. — both — **partly**: Steps 3
   and 4 force red-then-green by hand, but only for the first flow and the
   runner smoke test, not as a standing rule for every later test.
   (Fowler/Vocke pyramid implies this; Beck's "Predictive"; the
   vibe-coding studies.)
2. Classify every test by what it's allowed to touch (network, filesystem,
   other machines), not only by a vague unit/integration/e2e label. — both —
   **lacks**: the v2 skill names tiers by shape and runner but never asks a
   test to declare its own scope. (Google Testing Blog, "Test Sizes.")
3. Write positive, negative, and boundary cases for every input that has an
   edge — boundaries are where off-by-one bugs cluster. — both — **partly**:
   Step 9 mandates a denial (negative) test; no step names a boundary case
   explicitly. (Myers; Katalon/Yuri Kan summaries of boundary-value
   analysis.)
4. Name a test after the scenario it proves, not after the function it
   calls, so a stranger can read the name and know what's being proved. —
   both — **carries**: the Step 13 scenario registry (id, flow, test file)
   does exactly this. (Meszaros, xUnit Test Patterns.)
5. Given/When/Then is one acceptable phrasing of Setup/Exercise/Verify —
   drop it the moment a plainer sentence reads better; it is not a mandatory
   format. — both — **carries**: the skill already writes flows as plain
   sentences, never GWT blocks. (Fowler, "GivenWhenThen"; Khorikov.)
6. Mock only what you own; wrap anything you don't own in your own adapter
   and mock that instead, so a library's breaking change can't hide behind a
   green suite. — both — **carries**: Step 7's seam + Step 8's single model
   port is exactly this pattern, applied to the one call the skill allows to
   be faked. (Schlawack, "Don't Mock What You Don't Own"; Freeman & Pryce via
   that lineage.)
7. Confidence per test rises as you move from unit to integration to
   end-to-end, even as each test gets slower — so when in doubt, write the
   integration test, not another unit test with a mock in it. — both —
   **carries**: Rule 1 of the skill ("the database is never faked") pushes
   every test toward the integration end of this spectrum by default. (Dodds,
   "Write tests. Not too many. Mostly integration.")
8. Don't re-prove at a higher level what a lower level already proves, and
   don't test a third party's own correctness — test only the boundary where
   your code meets it. — both — **partly**: the skill is strict about not
   testing the model's answer quality (Step 13's closing note), but says
   nothing about layer duplication generally. (Vocke/Fowler pyramid article.)
9. An end-to-end test that is the *only* thing catching a bug is a sign a
   lower-level test is missing, not a success story for the e2e suite alone.
   — both — **lacks**: not stated anywhere in v2.
10. The failure mode specific to AI-written code is that the same
    misunderstanding that produced the wrong behavior also produces a test
    that agrees with it — so a new test must be proven to fail against the
    pre-change code, not just proven to pass against the new code. — both —
    **carries**: Step 9's revert-check is precisely this, though the skill
    never names the underlying failure mode in these words. (Minitap,
    VibeDoctor, Hora/Montandon/Petrillo arXiv study.)
11. A phone app's test must leave the app's own widget tree at least once —
    a permission dialog, backgrounding, a push notification — or it has
    proven nothing about the moments that actually break in production. —
    mobile — **partly**: `reference/shapes/phone-app.md`/`reference/phone-app.md`
    (named, not re-read this pass) likely covers tiering; the top-level v2
    SKILL.md names "what no automated tier catches" but doesn't frame it as
    "must leave the widget tree." (Patrol docs; Maestro docs.)
12. Mobile flakiness has a structurally different cause from web flakiness —
    no reliable signal that the app is idle — so a mobile suite needs either
    a gray-box tool that knows the app's internals or built-in retry-until-
    settled waiting, never hand-written sleeps. — mobile — **lacks**: v2
    doesn't state why mobile flakiness differs from web flakiness, only that
    a hands-on pass is still required. (Detox docs; Maestro docs.)
13. Twelve properties make a test worth keeping — isolated, composable,
    deterministic, specific, behavioral, structure-insensitive, fast,
    writable, readable, automated, predictive, inspiring — treated as sliders
    to balance, not a checklist to max out simultaneously. — both —
    **partly**: the skill enforces Deterministic (Step 11's clock rule),
    Isolated/Composable (Step 10's per-checkout port+database), and
    Predictive (the revert-check) explicitly; it never cites the other eight
    as a named frame. (Beck, Test Desiderata.)
14. A fake must refuse an unscripted call rather than return a plausible
    default — a fake that guesses turns a missing test case into a pass that
    proves nothing. — both — **carries**: Step 8's model-port rule
    ("an unscripted call throws") states this exactly. (Converges with
    Beck's Predictive and the don't-mock-what-you-don't-own lineage, though
    no single source states it this plainly — it is the skill's own
    strongest idea, matched in spirit but not in exact wording by the
    research above.)
15. Equivalence partitioning — grouping inputs the system should treat alike,
    then testing one value per group plus its boundary — covers what a
    hundred random inputs would, with negative cases falling out of every
    partition outside the valid range. — both — **lacks**: v2 has no
    partitioning guidance; its only input-shape instruction is "use the real
    text or row from what broke most recently" (Step 9), which is good
    practice but not a method for finding cases nobody has complained about
    yet. (Myers; Yuri Kan's boundary/partition course notes.)

---

Not committed — untracked research file, per instruction.
