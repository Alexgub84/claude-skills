# Shape (b) — a browser-only app on a hosted backend

Last reviewed: 2026-12-03

**Walked against Supabase, 2026-12-03** — a Vite + React + TypeScript app
calling `@supabase/supabase-js` directly from the browser, against a local
Docker-backed Supabase stack (CLI `3.5.0`). The record, with the two real
deviations it found and fixed, is
`../../docs/dry-runs/2026-12-03-vite-react-supabase.md`. **Still unproven
for Firebase** — nothing below was walked against that platform; read
every Firebase-specific detail as the best current guess until a
Firebase dry run exists.

## Detection

A Vite, Create React App, or similarly plain single-page app, with **no
server folder of its own** — no `src/index.ts` listening on a port, no
`app.listen`. Instead, the manifest carries a client SDK for a hosted
backend (`@supabase/supabase-js`, `firebase`) and the browser code calls it
directly: `createClient(url, anonKey)` sitting in a React component or a
small wrapper module, not behind any server-side composition.

## Composition root

There isn't one, in the server sense — this is the detail that breaks
Step 7 of `SKILL.md` if read literally for this shape. The seam is instead
an **injected client module**: one file that exports the real hosted-backend
client, imported everywhere the app needs it, with a test-time substitute
swapped in at the module boundary (a module alias in the test runner's
config, or a small wrapper the app calls instead of the SDK directly) rather
than through a constructor argument. If the model call for this shape lives
in a Supabase Edge Function (see below), that function has its own,
separate composition root, running on Deno rather than Node — none of this
skill's Node-only worked examples in `../model-port.md` can be imported into
it directly; the same four rules (one interface, a real client, a scripted
fake, an unscripted call that throws) still apply, written fresh for that
runtime.

## Database engine

Postgres — but not plain Postgres. A hosted platform's real engine is
Postgres plus its own `auth`/`storage` schemas, row-level-security policies,
and triggers the platform itself installs. Reproducing that locally means
the platform's own local stack, not a bare `docker run postgres`:

```sh
npx supabase@<pinned version> init
npx supabase@<pinned version> start           # needs Docker; pulls several
                                                # platform-specific images on
                                                # first run
npx supabase@<pinned version> db pull --remote # once the local stack is
                                                # running, pulls the real
                                                # schema down from the
                                                # HOSTED project — the flag
                                                # is not optional; a bare
                                                # `db pull` targets the
                                                # local stack instead,
                                                # confirmed directly
                                                # against CLI 3.5.0
```

If the project has **no committed migration files** — the common case for a
Lovable/Base44/Bolt export — `supabase db pull --remote` against the hosted
project is the schema-export step `SKILL.md` Step 5 asks for; there is no
other way to get the real schema without guessing it.

**The database lifecycle itself does not work the way a plain-Postgres
project's does — see `../disposable-database.md`'s Supabase variant.**
Dropping and recreating a *named database* inside the local stack's own
Postgres container, the way the generic lifecycle script does for shape
(a), produces a database with no `auth` schema at all — confirmed directly,
`select auth.uid()` fails there with "schema auth does not exist." The
proven alternative for this shape is a fresh real user per test (through
the platform's own sign-up endpoint), never a fresh database.

**If Docker is not available on the reader's machine**, say so plainly: a
local copy of this stack is required, name the install (Docker Desktop, or
the platform's own CLI if it ever ships a Docker-free local mode), and stop
there. The suite must never be pointed at the hosted project's database as
a substitute — these tests empty tables, and a reader's one hosted database
usually holds their only real data.

## Login mechanism

The default route from `SKILL.md` Step 6 — a seeded user plus a real
session through the app's own login — means, here, a real call to the
platform's own auth endpoint (Supabase Auth's sign-up/sign-in, Firebase
Auth's equivalent) against the local stack above, not the hosted one.

**Proven on Supabase Auth, 2026-12-03, against the local stack: the real
route works, with nothing extra needed.** `supabase.auth.signUp({ email,
password })` against the local stack returns a real `access_token`
immediately — local Supabase auto-confirms the email, so there is no
interactive step and no email link to click. A second call (sign-up or
sign-in) obtains a session the same way for a second user, and the two
users' rows stay invisible to each other under RLS, confirmed directly
(see `../../docs/dry-runs/2026-12-03-vite-react-supabase.md`). **The hatch
below was not needed here and should not be reached for on Supabase** —
try the real route first, exactly as this shape file already said to.

**This is still the one shape file carrying the documented escape hatch**,
kept for a hosted auth provider where minting a real session genuinely
cannot be made to work (Firebase Auth is unproven either way — nothing
below was walked against it). If that is confirmed — tried and found no
supported way to obtain a session token non-interactively — the hatch is:

**A signed test cookie, behind one named environment flag, read in exactly
one place.** The server (or, here, the Edge Function or middleware that
checks the session) accepts a specially-signed cookie as a stand-in for a
real session, but only when one flag is set:

```ts
// One check, one place. Never duplicated, never read from anywhere else.
if (process.env.TEST_AUTH_BYPASS === "1" && isValidTestSignature(cookie)) {
  return seededTestUser(cookie);
}
```

The rule that makes this safe, stated to the reader in these words:
**`TEST_AUTH_BYPASS` must never be set outside the disposable test
environment.** It is not a shortcut for a login that is merely inconvenient
to seed — it exists only because minting a real session was tried and
failed on this specific platform, and the condition that licenses it is
exactly that failure, named and recorded, not assumed in advance.

**Where neither the real route nor the hatch works:** say so. This path is
`unproven — walk before claiming`, and the flow stays untested past the
login gate until someone actually walks it against this platform.

## Where the model call lives

Usually a Supabase Edge Function (Deno) or a Firebase Cloud Function
(Node, but running in a different composition than this app's own client
code) rather than anywhere in the browser bundle. Treat that function's
entry point as its own small server with its own composition root, and
apply `../model-port.md`'s shape inside it — a real client, a scripted
fake, injected the same way. Testing it directly usually means invoking the
function locally (the platform's own local Edge Function runtime, where one
exists) rather than through the browser.
