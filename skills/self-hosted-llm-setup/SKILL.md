---
name: self-hosted-llm-setup
description: >-
  Run an open-source language model on a GPU you rent by the hour, instead
  of buying hardware or calling a hosted API. Detects whether a machine
  already exists before doing anything; sizes the model file against a
  card's memory before renting; creates the machine behind a private
  network with no public model port; starts the serving layer behind an
  API key; runs the smoke test, a fixed quality test and a load test; then
  hibernates the machine between sessions so the GPU stops being billed.
  Trigger on "run an open model on a rented GPU", "self-hosted LLM", "deploy
  vLLM", "rent a GPU for an LLM", "serve an open-source model", "vLLM vs
  Ollama", or any first deployment of an open-source language model outside
  a hosted API. Do NOT use for calling a hosted API model (OpenAI,
  Anthropic, Gemini) — that is ordinary provider integration, not a
  self-hosted deployment.
metadata:
  version: "1.1.0"
  last-walked: "2026-12-18"
---

# self-hosted-llm-setup

Derived from a private working skill. Last walked through the real setup on
a rented GPU machine on 2026-12-18. Systems change; this file does not
promise to keep up. If a step no longer matches what you see, open an
issue: https://github.com/Alexgub84/claude-skills/issues

Providers, cards and serving-layer flags change especially often; read the
provider's own current console and the installed image's own `--help`
rather than trusting a detail below blind.

Before anything else, every reply that starts a session, and every reply to
a user who jumps straight to a step, begins with one line:

`Setup mode: running — I can run commands against the rented machine`
or
`Setup mode: narrating — no shell is attached; I will tell you exactly what
to run and what to check, and say plainly where that stops`

Say it even when the user already said which it is. Every step's output
block below opens with that same line. A step whose output does not open
with it is not done, even if the step's work happened.

**Literally first.** The first characters of the reply are `Setup mode:`.
Nothing precedes them — no greeting, no "sure", no sentence reacting to a
tool that was unavailable or denied, no restatement of the question. If the
first thing you have to report is an obstacle (no shell is attached, a tool
is missing, a command needs approval), that obstacle *is* the mode: mode
line first, obstacle second.

## The human does these, and nothing else

- **An account, a card on file, a balance.** The agent never signs up for a
  rental service or enters payment details.
- **Any secret's real value.** An API key, a read token, the model server's
  own key. The agent reads a secret's *name* out of your credential store
  and uses it; it never invents one, never prints one, and never writes one
  into a file that gets committed.
- **An agreement or consent click**, where a provider's console requires
  one before an account or a machine can be created.

Everything else in this procedure — creating the machine, joining the
private network, starting the serving layer, running the checks, hibernating
— is work a session can do once the account and its secrets exist.

## Detect state first

Before running any step, work out where you actually are. One tree covers
both the first machine and every one after it:

- **No machine exists yet.** Start at Step 1.
- **A machine exists and is hibernated (or stopped).** Resume it, run the
  smoke test (Step 8), then go straight to whatever check or exercise you
  actually came to run.
- **A machine exists and is already answering requests.** Skip straight to
  the check you came for, and hibernate afterward (Step 11) regardless of
  where you started.

Never assume a fresh start, and never re-run account or machine creation
against a machine that already exists.

## Decisions already settled, and why

- **Rent before buying.** A rented machine bills only while it runs, so you
  can test an open model's answers before spending anything on hardware.
  The hourly rate is billed by the hour and varies by provider and card —
  confirm the provider's own current page rather than trusting a figure
  written down here; it will drift.
- **A production-shaped serving layer, not a single-conversation client.**
  Some serving tools advertise a long context window but lose most of it in
  practice once more than one request is in flight at a time; a layer built
  to serve many requests at once does not have that same ceiling. Check
  what context length your chosen serving layer actually sustains under
  load, not only what it advertises.
- **No public model port.** The model's address never appears on the
  machine's public interface at all; it is reached only over a private
  network connection, and every real call still carries a key. A call with
  no key, or the wrong one, is refused outright.
- **Hibernate, never a plain "stop."** On more than one provider, a plain
  "stop" keeps billing the reserved GPU at the full rate, because the GPU
  stays allocated to that machine either way; only an explicit
  hibernate/suspend state (the exact name varies by provider) actually
  releases the GPU and drops to a small, disk-only rate. Read your own
  provider's billing-states page before trusting any verb named "stop,"
  "pause," or "suspend."

## The steps, in order

### Step 1 — Accounts and keys

Open an account with a GPU rental service and load a balance (human-only,
above). Create an SSH key pair in that service's console *before* any
machine exists — a machine is created with a named key already on file,
never given one afterward. Generate one API key for the rental service and,
if the model file is gated, one read token for wherever it is hosted. Store
every secret in your own machine's own credential store, never in a
plain-text file, and never type one anywhere a terminal log could capture
it. Done when: the rental service's own console lists the named SSH key and
shows a loaded balance, and the model host's console shows the read token as
active.

### Step 2 — Size the model against the card

Compute the model file's actual size — parameters × bytes per parameter —
then add room for the serving layer's own working memory on top of the raw
file size; a card's advertised memory is not automatically enough once that
overhead is counted. A model's name alone says nothing about whether it
fits a given card. Check the provider's current stock before ordering: a
card shown as available can still be refused at creation time. If the
full-precision file doesn't fit, look for a lower-precision build of the
same model (for example FP8) — usually about half the size, same model —
and confirm your chosen card's architecture actually runs that precision
natively rather than through a slow fallback path.

### Step 3 — Create the machine

Create the machine with a first-boot script that installs a container
runtime, the GPU's own container toolkit, and a private-network client.
Send that script as plain text: some providers pass it through exactly as
given rather than decoding it, so a script sent as encoded text can
silently never run. The first time you use a new provider, confirm from the
machine's own boot log that the script actually ran.

### Step 4 — Join the private network

Install a mesh VPN client on the machine at first boot, using a
single-use join key generated for that one machine and revoked immediately
once the machine appears in the network's own console. This is what lets
you reach the model without its port ever facing the public internet.

### Step 5 — Start the model server

Run the serving layer's official container image against the exact model
file, with the context length set for what your card's memory actually
supports, and the server's own API key passed as a startup flag. If the
model is a reasoning ("thinking") model, set the matching reasoning-parser
and tool-call-parser flags at startup — a model like this answers plainly
fine without them, then fails every structured-output and tool-calling test
silently, on its own reasoning text, once they are missing. Flag names and
their exact spelling are version-dependent; check the installed image's own
`--help` rather than trusting a spelling from memory.

### Step 6 — Put a key in front of every call

Either the model server's own key check, or a dedicated proxy in front of
it, so a request with no key or the wrong key is refused outright, every
time.

### Step 7 — First request

One call, with the key, over the private network address, asking a plain
question in the model's main language. A real answer back confirms the
whole chain — network join, key, model — in a single step.

### Step 8 — The smoke test

Script these four checks and run them every time the machine starts:

1. The health endpoint answers.
2. One real completion succeeds with the key.
3. The same call with no key is refused (HTTP 401).
4. A port scan of the machine's own public address, run from outside the
   private network, finds nothing open but the one port used to manage the
   machine.

### Step 9 — The quality test

Write a fixed set of real test cases in the model's target language (and in
English, for comparison) — at minimum a translation case, a summarization
case, a tool-calling case, and at least one prompt-injection attempt — and
run them at temperature 0 against a separate, pinned judge model. Keep the
judge and its prompt fixed between runs, or the pass rate stops meaning
anything. The pass rate becomes the number the next model is measured
against.

### Step 10 — The load test

Send the same fixed prompts at increasing numbers of simultaneous requests
and record tokens per second and response time at each level. This is where
a hidden context ceiling, or a reasoning model that never stops generating,
actually shows up — not at one request at a time.

### Step 11 — Hibernate, and prove it

End every session by hibernating the machine through the provider's own API
or console, never a plain "stop" (see "Decisions already settled," above).
At least once, deliberately resume a hibernated machine and confirm the
model answers with no re-download, so the cheap state is proven, not
assumed.

## What goes wrong

- **A secret in clear, outside your own logs.** A key or token can appear
  in clear inside a command's own error output during setup, not only in a
  log you write yourself. Pipe any command that might carry a secret
  through a filter that strips it before it reaches a terminal log or a
  file.
- **A reasoning model that never stops.** A thinking model can keep
  generating well past where a program expects it to stop, with no stop
  signal of its own. Give every call a timeout that aborts it; without one,
  a single stuck request can run for a long time at a steady token rate and
  produce nothing usable.
- **Two heavy models, one card.** A language model and an image model can
  each report as "fits" individually and still fail together once both are
  actually resident at once: one real case needed 46.98 GB against 47.3 GB
  usable, with the image model alone already holding 27.5 GB. On a card
  near its limit, run one model at a time rather than assuming headroom
  that isn't there.
- **The wrong supporting model for the language.** When the model's target
  language isn't English, check whether a version of any supporting model
  (a speech-to-text model, for instance) tuned for that language exists
  before defaulting to the general-purpose one — a tuned version can both
  read the language more accurately and run faster on the same hardware.
- **A precision format that isn't native on the card.** A lower-precision
  build (FP8, for instance) can fail outright, or run through a slow
  fallback path, on a card whose architecture doesn't support that format
  natively — check the card's architecture against the model's precision
  needs before picking one, not only its memory size.
- **A context ceiling set at server start is a hard wall, not a soft one.**
  A document whose token count exceeds the serving layer's configured
  maximum is refused outright (HTTP 400) at every concurrency level, not
  summarized or truncated. Test against your longest real document before
  calling the setup proven, not only against short prompts — a suite that
  only ever sent short text can look fully green while the one long
  document anyone will actually paste in fails every time.
- **Hibernation can drop more than the model weights.** On at least one
  provider, a hibernate/restore cycle does not persist everything on the
  machine's own disk — only what the provider specifically keeps. A second,
  heavier workload installed outside that persisted area (an image-
  generation pipeline, its Python virtual environment, and its checkpoint
  files, in one case) had to be reinstalled and re-downloaded from scratch
  after every single wake, adding several minutes to each session before
  any real work could start. Confirm exactly what your provider's
  hibernate state keeps before relying on anything surviving it, and script
  the reinstall so it is one command, not manual labour, every time.
- **A dependency install can silently un-pin a package you just pinned.**
  Installing the rest of a requirements file after pinning one package (a
  deep-learning runtime, in one case) can upgrade that package again as a
  side effect of resolving some other dependency's own requirement —
  breaking an import that worked a minute earlier, with no error at
  install time. Reinstall the pinned package (and anything built directly
  against its exact version) last, as its own explicit step, after the
  bulk install finishes.
- **A mesh VPN node can stay offline past a reasonable wait.** If the
  machine does not appear on the private network within a few minutes of
  boot, don't wait indefinitely — fall back to the provider's own address
  (scoped to your current IP, the same rule Step 4's SSH access already
  follows) to reach the machine directly and diagnose or restart the VPN
  client, rather than treating a slow-to-join node as a dead one.
- **A tool-call parser can swallow a plain-text answer.** Starting the
  server with a tool-call parser enabled (so the model can call tools)
  does not only affect calls that actually use tools: some ordinary,
  no-tool questions came back with `message.content` set to `null`
  instead of the plain-text answer, on the same server, in the same run,
  while the rest of the answers worked normally — one real run saw this on
  4 of 15 otherwise-ordinary questions. A client that reads the content
  field without a null check silently loses the answer and can mistake it
  for an empty response rather than a failed call. Run without the
  tool-call parser unless the product actually calls tools; when it does,
  treat a null `content` as a failed call to retry, never as a genuine
  empty answer.
