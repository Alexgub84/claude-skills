# Dry run: `test-an-ai-built-app` v2, Vite + React + TypeScript + supabase-js

Date: 2026-12-03
App: `/private/tmp/.../scratchpad/v2-dryrun/supabase-app`, a fresh scratch
Vite + React + TypeScript app (`npm create vite@latest . -- --template
react-ts`) calling `@supabase/supabase-js` directly from the browser —
sign up a user with Supabase Auth, insert one row into a table protected
by an owner-only RLS policy, render the list back.
Stack: local Supabase via `npx supabase@3.5.0`, Docker Desktop 29.9.3
(confirmed present and running before starting, per the work order).
Skill walked: the same worktree and commit as dry run 1, plus the text
fixes dry run 1 already made and committed.

**Docker was present, so this was attempted for real, not skipped to
"unproven."** It did not stay unproven — the real login route, the real
database-shape mismatch, and the real `db pull` default-target behaviour
were all walked and confirmed, two of them contradicting what the text
said before this walk.

## Setup

- `npm install`, then `npm install @supabase/supabase-js`.
- `npx supabase@3.5.0 init`, then `npx supabase@3.5.0 start`.
- **Deviation, logged, not a skill-text issue:** the first `supabase
  start` attempt was wrapped in `timeout 300` (a caution against an
  unbounded first run pulling several platform images). That timeout fired
  mid-boot — after the image pulls finished but before the database
  finished initialising — and `supabase start`'s own signal handling then
  stopped the containers it had just started, exiting 0 as if nothing had
  happened. `supabase status` afterward reported no container at all. Fix:
  re-ran `supabase start` in the background with no artificial timeout;
  with images already cached, it finished in under two minutes and
  `supabase status` returned real URLs and keys. Lesson for anyone walking
  this again: let `supabase start` run to completion on the first try; a
  wrapper timeout can kill it after the slow part (image pulls) and before
  the fast part (schema init) finishes, producing a false "it's done"
  signal.
- One migration committed before the first `start`:
  `supabase/migrations/20261203000000_notes.sql` — a `notes` table, owner
  column defaulting to `auth.uid()`, RLS enabled, one `select` policy and
  one `insert` policy, both `auth.uid() = user_id`.
- `supabase status` confirmed the stack live: `API_URL
  http://127.0.0.1:54321`, `DB_URL postgresql://postgres:postgres@127.0.0.1:54322/postgres`,
  `STUDIO_URL http://127.0.0.1:54323`, plus `ANON_KEY` and
  `SERVICE_ROLE_KEY`.

## Step 1 — Name the shape, and read its file

**What I did:** checked the manifest (Vite + React, `@supabase/supabase-js`,
no server dependency, no `src/index.ts` listening on a port).

**Output block:**

    Test mode: running
    Shape: (b), browser-only app on a hosted backend — Vite/React, no
      server folder, @supabase/supabase-js called directly from
      src/supabaseClient.ts and src/notes.ts.
    Shape file read: reference/shapes/browser-on-hosted-backend.md

**Matched what the skill said:** yes, immediately, no ambiguity with any
other shape. **No deviation.**

## Step 2 — State report

    Test mode: running
    Stack: TypeScript, npm, Vite dev server (npm run dev)
    Test runner today: none, before this walk
    Data: Postgres, via the local Supabase stack. Connection details come
      from `supabase status`, not a committed .env (the scratch app's own
      .env, written for this walk, is not committed). Migrations: yes, one
      committed file (20261203000000_notes.sql), applied by `supabase
      start`/`supabase db reset`.
    Model call sites: none — this scratch app has no model call (noted,
      per the work order's own "optional for this dry run" allowance).
    Other outside services: none besides Supabase itself (Auth + Postgres).
    Login: Supabase Auth, email+password, via supabase-js's own
      auth.signUp/auth.signInWithPassword.
    Migrations: one file present, said plainly.
    Secrets visible: the anon key is meant to be public (it is designed to
      ship in browser code); the service_role key is not — kept only in
      the test harness's own environment, never in the app's .env or any
      file this walk committed.
    The one flow: a signed-up person adds a note and sees it in their own
      list.
    Last thing that broke: not applicable — fresh scratch app, built for
      this walk.

**Matched what the skill said:** yes, including the committed-migrations
question — this app has one from the start, so the "no committed
migrations" branch was not exercised here (dry run 1 exercises the
equivalent "no engine/no migrations" case for shape (a); nothing in this
order required also faking a no-migrations Supabase project). **No
deviation.**

## Step 5 — Database lifecycle (walked first, since Step 6's login and
Step 5's lifecycle are entangled for this shape)

**What I did:** read `reference/disposable-database.md`'s Supabase variant
(as it read before this walk) and `reference/shapes/browser-on-hosted-backend.md`'s
"Database engine" section. Both described `supabase db pull` as pulling
from "the hosted project" by default, and described the generic
create/drop-named-database lifecycle as applying to the local stack "with
the same three guards."

**Deviation 1, found and fixed: `supabase db pull`'s default target.**
Ran `npx supabase@3.5.0 db pull` with no flag, on this already-in-sync
local stack:

    $ npx supabase@3.5.0 db pull
    Warning: --local isn't needed (local is the default) and will be removed in v4
    Target: local stack (127.0.0.1:54322)
    ...
    {"_tag":"Error","error":{"code":"DbPullInSyncError","message":"No schema changes found", ...}}

`supabase db pull --help` confirms it in the tool's own words: "TARGET —
Local by default. Pass --remote for the linked project." The text's claim
that a bare `db pull` reaches the hosted project is wrong for this pinned
CLI version. **Fixed** in both `disposable-database.md` and
`browser-on-hosted-backend.md`: every `db pull` instruction now carries
`--remote` explicitly, with a note on what the bare command does instead
(diffs the local stack against the committed migrations — a real,
different, useful check, just not the schema-export one Step 5 needs).

**Deviation 2, found and fixed: the generic lifecycle script does not
survive contact with the platform's own schema.** Tried the thing the text
claimed would work — a plain create/drop of a named database inside the
local stack's own Postgres container, using the maintenance connection
`disposable-database.md`'s script already builds:

    $ docker exec supabase_db_supabase-app psql -U postgres -c "create database test_check_db;"
    CREATE DATABASE
    $ docker exec supabase_db_supabase-app psql -U postgres -d test_check_db -c "select auth.uid();"
    ERROR:  schema "auth" does not exist
    LINE 1: select auth.uid();
                   ^

A fresh database inside the same Postgres container the local stack
manages has none of the platform's own schemas — only the one database
Supabase itself bootstrapped does. Any RLS policy or any call to
`auth.uid()` fails outright against a database created this way. This is
not a narrow edge case; it is the normal shape of this platform, and the
text's claim ("the same script above applies... with the same three
guards") does not hold for it at all.

**Fixed:** rewrote `disposable-database.md`'s Supabase bullet (and the
matching section in `browser-on-hosted-backend.md`) to state plainly that
the create/drop-database lifecycle does not carry over, and to document
the alternative that was then built and proven working (below): one shared
local database, a fresh real user per test, cleaned up through the admin
API, never a fresh database per test.

## Step 6 — Get past the login (walked together with Step 5's rebuilt
lifecycle, since this shape's isolation unit turned out to be the user,
not the database)

**What I did:** read `browser-on-hosted-backend.md`'s login section
exactly as it read before this walk — it offered the real route as
default and named the signed-cookie hatch as the one documented exception,
licensed only if the real route "genuinely cannot be made to work." Tried
the real route first, as instructed, before reaching for the hatch.

**Real route, tried directly against the local stack's Auth API:**

    $ curl -s -X POST http://127.0.0.1:54321/auth/v1/signup \
        -H "apikey: $ANON" -H "Content-Type: application/json" \
        -d '{"email":"a@example.com","password":"password123"}'
    {"access_token":"eyJ...", "token_type":"bearer", "expires_in":3600,
     "user": {"id":"5255b66b-...","email":"a@example.com", ...}}

A real, usable `access_token` came back immediately — local Supabase
auto-confirms the email, so there is no interactive step, no email link,
nothing to click. The hatch was never needed. **This is a deviation from
what the text implied (that minting a real session was the one route
"not proven anywhere in the map" and might need the hatch), in the
direction of the text being more pessimistic than reality on this
platform.** Fixed: the login section now states plainly that the real
route is proven on Supabase Auth, with the hatch narrowed to "kept for a
provider where it is confirmed not to work," and Firebase named explicitly
as still unproven either way.

Built `createTestUser()` (`test/support/testClient.ts`): signs up a real
user with a prefixed, random email (`test_<timestamp>_<random>@example.com`),
returns a `supabase-js` client already carrying that user's real session
(the client returned by `createClient` after `auth.signUp` holds the
session itself — no separate "attach the token" step was needed), and a
`cleanup()` that deletes the user through `service_role`.

**Output block:**

    Test mode: running
    Login: Supabase Auth (email+password)
    Route to a test session: seeded user + real sign-up against the local
      stack — the real route, proven; the hatch was tried-for but not
      needed, and the text's framing of this as unproven was itself the
      thing this walk corrected.
    Suite after this: the two notes tests, below, run as real logged-in
      users

## Step 7 — Open one seam

**What I did:** `src/supabaseClient.ts` is the one file that calls
`createClient(url, anonKey)`, built from `import.meta.env` — the injected
client module `browser-on-hosted-backend.md`'s "Composition root" section
describes. `src/notes.ts`'s two functions (`addNote`, `listNotes`) take a
`SupabaseClient` as an argument rather than importing `supabase` directly,
so a test can hand them a client carrying a different (test) user's
session without touching any module-level state.

**Matched what the skill said:** yes — "an injected client module...
rather than through a constructor argument" is exactly what
`supabaseClient.ts` is; `notes.ts` additionally takes the client as a
plain argument (closer to shape (a)'s constructor-injection habit), which
the shape file does not forbid and which made the test code simpler here.
**No deviation**, noting the small latitude taken.

## Step 8 — Fake exactly one outside call: the model

**Not applicable — noted, not skipped silently.** This scratch app has no
model call; the work order's own instructions call this optional for dry
run 2. `reference/model-port.md`'s shape was not exercised against
`browser-on-hosted-backend.md`'s Edge Function note in this walk.

## Step 9 — Add the failure case

**What I did:** two tests. The first ("a signed-up user adds a note and
reads it back") is the Step 3-equivalent flow proof for this shape. The
second ("a second user cannot see the first user's note") is the denial
test this step asks for — a real security property (RLS owner-only
isolation), not an invented tidy case.

**PASS run, verbatim:**

    $ npx vitest run --reporter=verbose
     ✓ test/notes/notes.test.ts > a signed-up user adds a note and reads it back 437ms
     ✓ test/notes/notes.test.ts > a second user cannot see the first user's note (RLS, owner-only) 487ms
     Test Files  1 passed (1)
          Tests  2 passed (2)

**Broke the flow on purpose — dropped the real RLS select policy and
replaced it with a permissive one, the realistic version of this bug (a
policy with `using (true)` by accident):**

    $ docker exec supabase_db_supabase-app psql -U postgres -c \
        'drop policy "owner can select own notes" on public.notes;'
    $ docker exec supabase_db_supabase-app psql -U postgres -c \
        'create policy "broken select policy" on public.notes for select using (true);'

**FAIL run, verbatim:**

    $ npx vitest run --reporter=verbose
     × test/notes/notes.test.ts > a signed-up user adds a note and reads it back 255ms
       → expected [ {…}, {…}, {…}, …(1) ] to have a length of 1 but got 4
     × test/notes/notes.test.ts > a second user cannot see the first user's note (RLS, owner-only) 283ms
       → expected [ {…}, {…}, {…}, …(2) ] to have a length of +0 but got 5
     Test Files  1 failed (1)
          Tests  2 failed (2)

Both tests failed exactly the way a real cross-tenant data leak would —
the denial test is catching a real, exploitable security bug, not a
synthetic one; the rows that leaked are other test runs' real rows, not a
fake count. Restored the real policy and confirmed `2 passed (2)` again.

**No separate git-worktree revert-check was run for this dry run** — this
app was built from nothing in this same session, so there is no
pre-change commit to revert to the way dry run 1 had one; the
break-the-real-policy-and-restore sequence above is this shape's own
version of the same proof (the test genuinely fails against genuinely
broken production configuration, not just against an invented one).
Logged as a deliberate scope choice, not a gap.

## Deviation 3, found and fixed: cleanup silently failed, and a schema fix
was needed to make it succeed

**What happened:** after several test runs, counted rows directly rather
than trusting the suite's own green result:

    $ docker exec supabase_db_supabase-app psql -U postgres -c \
        "select count(*) from auth.users where email like 'test_%';"
     6
    $ docker exec supabase_db_supabase-app psql -U postgres -c \
        "select count(*) from public.notes;"
     7

Six orphaned test users and seven leftover rows, after a short run of four
test executions whose `afterEach` calls `cleanup()` every time and whose
suite reported green throughout. **The cause:** `notes.user_id references
auth.users(id)` had no `on delete cascade`, so `auth.admin.deleteUser`
either failed outright on the foreign key or (since the test harness's
first version never checked the call's own returned `error`) failed
silently, leaving the user behind. This is exactly the class of bug
`SKILL.md`'s own "make the run unable to lie" step exists to catch, just
showing up in a place this shape's own lifecycle section did not yet name.

**Fixed, in two places:**

1. The migration: added `on delete cascade` to the foreign key.
2. The test harness: `cleanup()` now checks the `error` field `deleteUser`
   returns and throws if it is set, instead of swallowing it.

Re-ran `supabase db reset` (itself a literal proof of the migration
lifecycle: "Resetting local database... Recreating database... Applying
migration 20261203000000_notes.sql... Finished supabase db reset"),
confirmed `0`/`0` before the suite, ran it, confirmed `0`/`0` again
afterward:

    $ npx vitest run --reporter=verbose
     ✓ a signed-up user adds a note and reads it back 568ms
     ✓ a second user cannot see the first user's note (RLS, owner-only) 409ms
    $ docker exec supabase_db_supabase-app psql -U postgres -c "select count(*) from auth.users;"
     0
    $ docker exec supabase_db_supabase-app psql -U postgres -c "select count(*) from public.notes;"
     0

This fix (the cascade + the checked error) is now part of
`disposable-database.md`'s rewritten Supabase variant, stated as a
requirement rather than left implicit.

## Guard proven: refusal with no connection string

    $ env -u TEST_SUPABASE_URL -u TEST_SUPABASE_ANON_KEY -u TEST_SUPABASE_SERVICE_ROLE_KEY npx vitest run --reporter=verbose
     FAIL test/notes/notes.test.ts > a signed-up user adds a note and reads it back
     Error: TEST_SUPABASE_URL is not set. These tests sign up real users and
       delete them again, so they refuse to run against anything that is
       not a local stack. Run `supabase start` and set it to
       http://127.0.0.1:54321 ..., and run again.

Matches the shape of `disposable-database.md`'s own refusal exactly,
reshaped for "a user" instead of "a database."

## Step 10 — Make the run unable to lie

**Not applicable in the same way as shape (a).** There is no server
process of this app's own to boot, reuse, or derive a port for — the
suite talks to the real local Supabase stack directly over its own fixed
local ports (`supabase start`'s own derivation, not this suite's). The one
lifecycle fact worth printing as the first line is which stack the run
used — not relevant here since only one local stack exists per machine by
default; noted as a gap this shape's own file does not currently name
(whether two checkouts both running `supabase start` collide the way two
servers would in shape (a) was not tested in this walk — flagged below as
out of this walk's reach, not fixed).

## Step 11 — The clock

Not applicable — no time-based rule in this scratch app.

## Step 12 — Phone app

Not applicable — shape (b), not (d).

## Step 13 — Hand back

- The one command: `npm test` (`vitest run`), with `TEST_SUPABASE_URL`,
  `TEST_SUPABASE_ANON_KEY`, `TEST_SUPABASE_SERVICE_ROLE_KEY` set to the
  local stack's own values (`supabase status` prints them).
- Flows covered: a signed-up user adds a note and reads it back (s01); a
  second user cannot see the first user's note (s02).
- Nothing faked: this app has no model call; the database, the auth
  provider and the RLS policy are all real, exactly as rule 1 requires.
- The database/user the run creates and drops: a fresh real user per
  test, deleted (cascading to their rows) in `afterEach`; nothing to
  point a connection-string variable at beyond `TEST_SUPABASE_URL` itself.
- Login: Supabase Auth, the real route, proven.
- Not covered yet: the insert policy's own refusal of a forged `user_id`;
  any model call (none exists here); whether two checkouts' local stacks
  can collide (not tested).
- The one thing the reader must still do by hand: nothing blocking —
  `supabase start` needs Docker, already named as the one install.

Wrote `docs/testing/scenarios.md` in the scratch app (s01-s02, next two).

## Summary of deviations and fixes

1. **`supabase db pull`'s default target** (disposable-database.md,
   browser-on-hosted-backend.md) — fixed: `--remote` is now explicit
   everywhere, with the bare-command behaviour named.
2. **The generic create/drop-database lifecycle does not work on
   Supabase** (disposable-database.md's Supabase variant,
   browser-on-hosted-backend.md's Database engine section) — fixed:
   rewritten to document the proven alternative (fresh user per test,
   never a fresh database), including the `on delete cascade` requirement
   and the reshaped three guards.
3. **The login hatch was not needed; the text's own framing was more
   pessimistic than this platform turned out to be** —
   (browser-on-hosted-backend.md's login section) — fixed: states the real
   route as proven on Supabase Auth, narrows the hatch to a provider where
   it is confirmed not to work, and names Firebase as still unproven on
   both routes.
4. **A test harness bug** (not a skill-text claim): `cleanup()` silently
   failed to delete test users until the foreign key gained `on delete
   cascade` and the admin call's own error was checked. Folded into the
   fixed disposable-database.md text as a stated requirement, since a
   future reader building this same shape would hit the identical bug
   otherwise.

Docker-backed local Supabase was attempted for real per the order's
instruction, and did not stay unproven: every claim this dry run could
test either held as written or was corrected above. Firebase remains
entirely unproven — nothing in this walk touched it.
