# Shape (c) — a full-stack framework

Last reviewed: 2026-12-03

**Unproven — walk before claiming.** Nothing in the map this skill is built
from has walked Next.js, Remix, SvelteKit or a similar framework end to
end. Everything below is a reasoned extension of shapes (a) and (b), not a
proven procedure. Say that to the reader before running any of it, and
report back anything that does not hold.

## Detection

A framework that owns routing and composes handlers for you: Next.js's App
Router (route handlers under `app/`, server actions marked
`"use server"`), Remix's loaders and actions, SvelteKit's `+server.ts`
files. The tell that separates this from shape (a): there is no
`buildApp(deps)` of your own anywhere, because the framework itself is what
turns a file into a request handler. Looking for one and not finding it is
not a sign the project is unusual — it is the sign this is shape (c).

## Composition root

There is no single file that calls `listen()`. The nearest equivalent is
wherever the framework lets code run once, outside a request — a
module-scope singleton built the first time it is imported, or (for a
framework whose dev/build model re-evaluates modules per request in some
runtimes) a factory function called at the top of every route handler and
server action that needs it. Either way, the same `AppDeps`-shaped object
from Step 7 of `SKILL.md` still exists; it is built in a shared module
(`src/server/deps.ts`, say) and imported into every route handler and
server action rather than being passed down from one `buildApp` call.

```ts
// src/server/deps.ts — built once, imported everywhere a route needs it
import { createRealAiClient } from "./ai/real.ts";
import { openDatabase } from "./db.ts";
import { config } from "./config.ts";

export const deps = {
  db: openDatabase(config.databaseUrl),
  ai: createRealAiClient({ model: config.aiModel, modelId: config.aiModel }),
};
```

A test then needs to replace that module's export rather than pass an
argument — usually through the test runner's own module-alias or
mock-resolution feature, pointed at a test-only version of this file that
builds the fake instead. This is a real difference from shape (a)'s plain
constructor argument, and it is the part of this shape most likely to need
correction once someone actually walks it: a module substitution is closer
to the "global mock" rule 2 forbids elsewhere in this skill than the clean
object-passing seam is, and the honest position is that this tension is not
yet resolved here.

## Database engine

Whatever `../disposable-database.md` already covers — Postgres, MySQL,
SQLite, or a hosted platform reached the way `browser-on-hosted-backend.md`
describes, if the framework's backend is itself Supabase or Firebase.
Nothing about the database lifecycle changes because the framework composes
routes instead of a plain server; the lifecycle script still runs as the
project's own `test` command, independent of how the framework wires its
routes.

## Login mechanism

If the framework ships its own auth (NextAuth, Clerk, Auth.js, or a
hand-rolled session), the default route from `SKILL.md` Step 6 still
applies: a seeded user and a real session through the real login path.
Whether a real session can be minted non-interactively for test purposes
is, for most of these providers, in the same unproven state as Supabase
Auth in `browser-on-hosted-backend.md` — read that file's escape hatch
before assuming the same hatch applies here; it has not been walked for
this shape and the condition that licenses it (minting genuinely cannot be
made to work) must be confirmed fresh, not inherited from shape (b).

## Where the model call lives

Usually inside a route handler or server action, built inline the same way
it is in shape (a) — move it behind the shared `deps` object above and
apply `../model-port.md`'s shape unchanged. Where the call happens inside a
component that only ever renders in the browser, treat it like shape (b)'s
injected client module instead.
