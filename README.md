# claude-skills

Five Claude Code skills, published by [Hand in Hand AI](https://handinhandai.com):

- **store-publishing** — getting an app into Google Play and the Apple App
  Store, first submission and every repeat release after that.
- **meta-whatsapp-cloud-api** — getting a business verified with Meta and
  connected to the official WhatsApp Cloud API.
- **test-an-ai-built-app** — putting a working test suite on an app that was
  built with AI and now breaks whenever it is touched.
- **test-strategy** — deciding which tests a change needs and at which layer
  before any of them is written, and reviewing a suite that already has far
  too many.
- **self-hosted-llm-setup** — running an open-source language model on a
  GPU rented by the hour, from sizing the model file against a card through
  the smoke test, the quality test, the load test, and hibernating the
  machine between sessions.

All five are rewrites of real, working procedures, generalized so they
carry no client name, account, product, or machine-specific path. Each
`SKILL.md` opens with the date it was last walked against the real
console (or codebase) and a note that consoles and codebases change — if a
step doesn't match what you see,
[open an issue](https://github.com/Alexgub84/claude-skills/issues) in this
repo.

## Download

No GitHub account, terminal or Claude Code needed. Each skill is also a
downloadable ZIP, built by this repo's own release workflow from the
`skills/<name>/` folder at every tagged release — nobody edits these by hand:

- [store-publishing.zip](https://github.com/Alexgub84/claude-skills/releases/latest/download/store-publishing.zip)
- [meta-whatsapp-cloud-api.zip](https://github.com/Alexgub84/claude-skills/releases/latest/download/meta-whatsapp-cloud-api.zip)
- [test-an-ai-built-app.zip](https://github.com/Alexgub84/claude-skills/releases/latest/download/test-an-ai-built-app.zip)
- [test-strategy.zip](https://github.com/Alexgub84/claude-skills/releases/latest/download/test-strategy.zip)
- [self-hosted-llm-setup.zip](https://github.com/Alexgub84/claude-skills/releases/download/v2.5.0/self-hosted-llm-setup.zip)

The downloaded file uploads as is in Claude's **Customize → Skills → Upload a
skill**. An installed copy does not update itself — it stays exactly as it
was the day you uploaded it, so come back to this link for a newer version
rather than assuming it is current.

## Install

In Claude Code:

```
/plugin marketplace add Alexgub84/claude-skills
```

Then install either or both skills from the marketplace it adds.

## What's in each skill

- `skills/store-publishing/SKILL.md` — first checks which of eight states
  the developer account and the app are actually in on each store (no
  account yet / account pending / account ready, no app / listing
  incomplete / build uploaded, forms incomplete / in review / rejected /
  live), including creating and verifying the developer account itself
  (D-U-N-S, Apple's Individual vs Organization choice, Apple's DSA
  trader-contact verification, Google's personal-account tester gate),
  then runs the matching branch through to a live release and every
  repeat version after that. With a browser-automation tool connected it
  drives the console screens directly; the build and its upload always
  run from a terminal or an official store API, never a browser tool;
  otherwise it narrates each screen for a human to click. Its
  `reference/` folder carries the per-store state-detection table
  (`states-and-detection.md`), dated screen maps for Play Console and
  App Store Connect (`screens-play-console.md`,
  `screens-app-store-connect.md`), the account-creation procedure
  (`developer-account-setup.md`), toolchain-agnostic build/upload
  guidance (`build-and-upload-desktop.md`), the rejection-reason table
  (`rejection-reasons.md`), and the Data Safety / App Privacy forms
  guidance (`forms-data-safety-and-privacy.md`).
- `skills/meta-whatsapp-cloud-api/SKILL.md` — first checks which of four
  states an account's verification is actually in (never started /
  submitted and waiting / rejected with a reason / verified) from the
  Graph API field plus the console, then runs `scripts/preflight.mjs`
  against the business website itself — not a checklist handed back to
  the person — to catch the most common website problems before the
  wizard opens, then the matching document requirements, confirmation
  channel and resubmission process, then bringing up the Cloud API
  itself in order: app, WABA, test number, system-user token, real phone
  number, webhook, smoke test, templates. With a browser-automation tool
  connected it drives the console screens directly; otherwise it
  narrates each screen for a human to click. Its `reference/` folder
  carries the rejection-reason table and a worked document example
  (`rejection-reasons.md`), the business-verification wizard walked
  screen by screen (`screens-business-verification.md`), the developer-
  console mechanics for the app/WABA/token/webhook/template steps
  (`screens-developer-console.md`), and the underlying Graph API calls
  with example `curl` commands (`api-checks.md`); its `scripts/` folder
  carries the preflight checker and its own test suite.

- `skills/test-an-ai-built-app/SKILL.md` — for a project with no tests at
  all. It first names which of five project shapes the app is — a server
  with its own database, a browser app on a hosted backend, a full-stack
  framework, a phone app, or a platform-hosted app with no local runtime,
  which it refuses outright — then runs a fixed, thirteen-step order: state
  the project's real condition, write one red test on the real flow before
  any refactor, pin a runner, stand up a real disposable database that is
  never faked, get past login with a real seeded session, open one seam,
  fake exactly one outside call — the model, via either an ai-SDK port or a
  hand-rolled fetch port — add the failure case and a revert check, make
  the run unable to lie, inject the clock, cover a phone app if there is
  one, and hand back with a written scenario registry. It needs no browser;
  with a shell attached it runs the commands, otherwise it gathers what it
  can by looking and says plainly where that stops. Its `reference/` folder
  carries the five shape files under `shapes/` (detection, composition
  root, database engine, login mechanism and model-call location, per
  shape), both model ports in full (`model-port.md`), the database
  create/migrate/run/drop lifecycle with both naming schemes and the
  Supabase local-stack path (`disposable-database.md`), the clock rule with
  its lint guard and grep-based CI guard (`clock-and-time.md`), six failure
  modes that make a run look green while proving nothing (`traps.md`), and
  the three phone-app tiers with the concrete per-toolkit commands and an
  honest account of what no automated tier catches (`phone-app.md`).
- `skills/test-strategy/SKILL.md` — the other half of the same problem: not
  how to write a test but which tests are worth writing, and whether the
  ones already there prove anything. It carries four rules that each caught
  a bug which reached real users while the whole suite was green (an
  end-to-end test must read back the row its own gesture changed; an empty
  outcome must write a row saying it was empty; a test is never a witness
  for the other side of the wire, so a fake answers from a payload captured
  from the real provider; one test builds the database from its definition
  files and boot refuses to start when the schema is behind the code), the
  rules that stop a suite bloating (where a new case goes, one shared fake
  per outgoing service, a scanner is a lint rule rather than a test, a spec
  that nothing triggers is not coverage), an overlap check run before a case
  is added at all, and the fixture-shape rule that turned out to be the
  largest class of bug the other rules miss. Read-only: it changes nothing
  and commits nothing. Its `reference/` folder carries the shell block that
  counts a suite without lying about it and the five ways such a count goes
  wrong (`suite-review.md`), how to find out whether the product records
  what people actually do and how to rank scenarios when it does not
  (`scenario-sources.md`), and the per-service findings table with the three
  question shapes the product owner answers before any test touches
  something of theirs (`owner-questions.md`). Its own honest record is in
  the skill: on a project built by professional developers it changed
  nothing that a paired blind test could measure, and on a project built by
  someone who is not a developer it named, in three of five paired jobs, a
  hole the other session never mentioned.
- `skills/self-hosted-llm-setup/SKILL.md` — detects whether a rented
  machine already exists before doing anything, then: size the model file
  against a card's memory before renting, create the machine behind a
  private network with no public model port, start the serving layer
  behind an API key, run the four-check smoke test, a fixed quality test
  against a pinned judge model, and a load test at increasing concurrency,
  then hibernate the machine between sessions so the GPU stops being
  billed instead of staying reserved under a plain "stop." Needs no
  browser or Claude Code specifically — a shell that can reach the rented
  machine is enough; without one it narrates each step for a human to run.
  Last walked 2026-12-17; if a step no longer matches what you see,
  [open an issue](https://github.com/Alexgub84/claude-skills/issues).

All five skills are valid against the open [Agent Skills
specification](https://agentskills.io/specification) (read live on
2026-11-10). The version and the date each skill was last walked against
the real console live in that spec's optional `metadata` field — a map of
extra key/value data the spec reserves for exactly this, rather than a
frontmatter key the spec doesn't define.

## License

MIT — see `LICENSE`.
