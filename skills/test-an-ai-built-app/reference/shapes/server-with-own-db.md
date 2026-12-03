# Shape (a) — a server with its own database

Last reviewed: 2026-12-03

## Detection

A backend framework in the project's own manifest — Express, Fastify, a
plain Node `http` server, Django, Rails, a minimal framework the model
wrote by hand — with a `src/index.ts` (or equivalent) that starts a process
and listens for requests. Alongside it, one of two things:

- **A real database engine**, named by a dependency: `pg`/`postgres`,
  `mysql2`, `better-sqlite3`, `prisma`, `drizzle-orm`, `knex`, `mongoose`, or
  the language-specific equivalent.
- **No database engine at all** — see "No engine at all," below. This is
  the single most common zero-to-one AI scaffold, and it does not carry any
  of the nouns the rest of this file assumes until that section.

If instead there is no server process of your own — a Vite SPA calling a
hosted platform straight from the browser — this is shape (b), not (a); read
`browser-on-hosted-backend.md`. If a framework like Next.js composes the
routes for you rather than your own `buildApp`, this is shape (c); read
`fullstack-framework.md`.

## Composition root

Whatever file calls `app.listen(...)` (or its equivalent) is the
composition root, and it is almost always the one place a real model
client, a real database connection and real configuration are built. Step 7
of `SKILL.md` moves every one of those behind a single `AppDeps` object
passed into one `buildApp(deps)` function; the composition root keeps
exactly one job after that: build the real things, call `buildApp`, listen.

## Database engine

Whatever Step 2's state report found: Postgres, MySQL, SQLite, or none. The
full lifecycle — refuse without an explicit test connection string, drop,
create, migrate, run, drop again, with the three destructive-call guards —
lives in `../disposable-database.md`; this file does not repeat it. Point
Step 5 there.

## Login mechanism

If there is one, it is almost always issued by this same server's own
login route — a session cookie it sets itself, or a JWT it mints and
verifies with its own secret. A seeded test user plus a real call to that
same login route is the default route in `SKILL.md`'s Step 6, and it is
proven on `plumberg` and `chillist-be`: both seed a user through the real
signup path and obtain a real session before the flow test runs, behind an
explicit test-only flag read in one place. There is ordinarily no reason to
reach for the escape hatch on this shape — that hatch exists for shape (b),
where the session comes from a platform this project does not run.

## Where the model call lives

Normally inline inside a request handler, created at the point it is
called — the exact hazard Step 2 names and Step 7 fixes. Move it behind the
`ai` field on `AppDeps`; `../model-port.md` carries both ports.

## No engine at all — a flat file, no connection string, no migrations

Mirrors `disposable-database.md`'s existing "single-file database (SQLite
and friends)" escape, one step further: SQLite is still a real engine with
a real file format and real migrations applied to it. A flat file — one
`db.json`, read and written with `fs.readFileSync`/`writeFileSync`, no
engine, no connection string, no migration command, no schema beyond what
the app's own read/write code expects — has none of that, and
`disposable-database.md`'s lifecycle has nothing to attach to: there is no
`TEST_DATABASE_URL` to refuse the absence of, no `CREATE DATABASE` to run,
no migration file to apply.

Walked once, on a Vite + Express + flat-JSON-file scaffold built to look
like a typical Lovable/Bolt export (2026-12-03; the formal record is
expected under `../../docs/dry-runs/` once a later pass of this skill's own
release process files it — treat the claims below as walked, not yet
filed). What actually worked:

1. **Treat the file the same way `disposable-database.md` treats a
   single-file database, with "apply the real migrations" read as vacuously
   satisfied** — there are none to apply; the file's shape is whatever the
   app's own read/write code expects, and that code is itself real and
   unfaked.
2. **Create the file in a fresh OS temp directory, per test or per run**,
   with a name carrying this suite's prefix (the same `TEST_DB_PREFIX`
   convention `disposable-database.md`'s guard 3 checks, so the one guard
   that does apply — the name check — has something to check). Point the
   app at it through whatever field Step 2 found the app reading its data
   path from (an env var, a config field, an argument).
3. **Delete the directory afterwards**, in the test harness's own teardown,
   not in the test that used it — the same "cleanup belongs to the harness,
   not the last test" rule as every other shape.
4. **Guards 1 and 2 from `disposable-database.md` do not apply here, and
   that is fine, not a gap**: guard 1 has no host to check, because there is
   no network connection, only a path; guard 2 is satisfied by construction,
   because a fresh per-run temporary path can never equal wherever the
   app's own data file lives in production.

```ts
// test/support/testdb.ts — the whole shape for a flat-file "database"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function createTestDb(seed: unknown = { users: [], items: [] }) {
  const dir = mkdtempSync(join(tmpdir(), "test_app-"));
  const dbPath = join(dir, "db.json");
  writeFileSync(dbPath, JSON.stringify(seed));
  return {
    dbPath,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
```

One real friction worth naming so it does not read as a missing step when
it happens: `node:os`'s `tmpdir()` plus `node:fs`'s `mkdtempSync` is the
correct pairing — `mkdtempSync` itself lives on `node:fs`, not `node:os`,
and reaching for the wrong module produces an import error that looks
nothing like a database problem.

**Proven on:** this dry run only, for a Node/TypeScript Express app with a
JSON file. Unproven for any other language's equivalent (a Python script
writing its own flat file, say) — the shape (one file, no server
connection, no admin step) should carry over directly, but has not been
walked there.
