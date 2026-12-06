# A real disposable database, created and dropped by the run

Last reviewed: 2026-12-03

The rule: **the database is never faked.** Every run uses a real database of
the same engine production uses, created and dropped by the run itself.

Why, concretely. In an AI-built app the schema, the constraints, the
transactions and the queries are among the likeliest things to be wrong — a
missing unique constraint, a foreign key nobody declared, a query that works
on one row and not on two, a migration that was never applied. A fake
database agrees with whatever your code does, so it cannot be wrong about
any of them, which means your tests cannot find them. Replacing the database
with an in-memory stand-in deletes exactly the bugs you have.

The counter-argument is always speed. A local database on a modern machine
costs tens of milliseconds per test file. That is not the problem worth
optimising on the day you write your first test.

## No committed migrations at all — stop and export the schema first

Before any of the lifecycle below: if the project has no migration files
committed anywhere in the repository — the common case for an AI-builder
export — step 4 of the lifecycle ("apply the committed migrations") has
nothing to apply, and guessing a schema instead of using the real one would
make every later test pass against a database that is not actually the
one production runs on. Stop here and export the real schema first, by the
one command that exists for your engine:

- **Postgres:** `pg_dump --schema-only --no-owner --no-privileges
  "$DATABASE_URL" > schema.sql`, run once by hand against the real
  (production or a trusted staging) database, the file committed to the
  repository from then on as the thing migrations should have been.
- **Supabase:** once a local stack exists (see the Supabase variant below),
  `supabase db pull --remote` pulls the real schema down from the hosted
  project and writes it as a migration file in the project's own
  `supabase/migrations/` folder. **The `--remote` flag is not optional**:
  confirmed directly against CLI `3.5.0` — bare `supabase db pull`, with no
  flag, targets the *local* stack by default and diffs it against the
  committed migrations, which is a different, also useful operation (it is
  what proves the local stack and the migrations agree — see "Making the
  first line actually visible" below for how this was walked) but does
  nothing to answer "there are no migrations" if the local stack itself was
  only ever seeded from those same (absent) migrations. `--remote` is the
  one flag that actually reaches the hosted project.
- **MySQL/MariaDB:** `mysqldump --no-data --routines
  --databases "$DB_NAME" > schema.sql` against the real database.
- **A single-file database (SQLite):** the file itself, sitting next to the
  app, usually already is the schema — copy the real file once as the seed
  rather than trying to export a separate schema statement from it.

Whichever command applies, the exported file becomes the first migration
this project has ever had, committed from here on, and the lifecycle below
then has something real to apply at step 4.

## The lifecycle, in order

Run by the suite itself, every time, pass or fail:

1. **Refuse to start without an explicit test connection string.** No
   falling back to the development one.
2. **Drop a database of this run's own name if one is there** — terminating
   any other session connected to it in the same breath.
3. **Create it.**
4. **Apply the committed migrations** — the real files, the same ones
   production uses (see above if there are none yet).
5. **Run the tests** with the connection string pointing at that database,
   and print its name first — **to a place it will actually be seen.** See
   "Making the first line visible," below the script: Vitest's default
   reporter swallows a passing test's own `console.log` entirely.
6. **Drop it again**, pass or fail.

### 1. The refusal is the most important step

```ts
function baseTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL is not set. These tests empty every table, so they " +
        "refuse to run against the development database. Set it to a local " +
        "test server (see the readme) and run again.",
    );
  }
  return url;
}
```

Never `process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL`. That one
`??` is how a test run wipes a developer's seeded data, or worse. The error
message names the variable and where to set it, so the refusal costs the
reader thirty seconds rather than an hour.

**Presence is not enough on its own.** A reader with one hosted database —
Supabase is the common case — can set `TEST_DATABASE_URL` to that same
database without realising these tests empty every table they find in it.
Three more refusals run right before anything destructive — a truncate, a
drop, or a create-database call, never gated on presence alone: the
connection's host must look disposable, the connection must not be the
same database as `DATABASE_URL`, and the database's own name must carry
the suite's prefix. Each names the value it rejected, so the refusal is
still a thirty-second fix, not a mystery.

```ts
/**
 * Runs before every truncate, drop or create-database call below. Each
 * refusal names the value it rejected: the point is a loud failure against
 * the wrong database, never a quiet one.
 */
function assertSafeToDestroy(databaseName: string): void {
  const raw = process.env.TEST_DATABASE_URL;
  if (!raw) {
    // Already refused by baseTestDatabaseUrl() above; re-checked here so
    // this function is also safe to call on its own from emptyEveryTable.
    throw new Error("TEST_DATABASE_URL is not set.");
  }
  const url = new URL(raw);

  // Guard 1 — the host must look disposable.
  const host = url.hostname;
  const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
  const isDockerServiceName = !isLoopback && host !== "" && !host.includes(".");
  if (!isLoopback && !isDockerServiceName && process.env.TEST_DB_ALLOW_REMOTE !== "1") {
    throw new Error(
      `Refusing to touch a database on host "${host}". TEST_DATABASE_URL ` +
        `must point at localhost, 127.0.0.1, ::1, or an undotted Docker ` +
        `service name. If this host really is a disposable test server, ` +
        `set TEST_DB_ALLOW_REMOTE=1 and run again.`,
    );
  }

  // Guard 2 — must not be the development database.
  const dev = process.env.DATABASE_URL;
  if (dev && normaliseConnectionUrl(raw) === normaliseConnectionUrl(dev)) {
    throw new Error(
      "Refusing to run: TEST_DATABASE_URL and DATABASE_URL are the same " +
        "database. These tests empty every table; pointing them at your " +
        "development database must not be possible by accident.",
    );
  }

  // Guard 3 — the database name must carry the suite's prefix.
  const prefix = process.env.TEST_DB_PREFIX ?? "test_";
  if (!databaseName.startsWith(prefix)) {
    throw new Error(
      `Refusing to touch database "${databaseName}": its name does not ` +
        `start with "${prefix}" (set TEST_DB_PREFIX to use a different ` +
        `one, documented in the readme). This suite only ever creates, ` +
        `drops or empties a database named to match that prefix.`,
    );
  }
}

/** Same host, port, user and path, case-insensitively — not a byte match. */
function normaliseConnectionUrl(raw: string): string {
  const u = new URL(raw);
  return `${u.protocol}//${u.username}@${u.hostname}:${u.port}${u.pathname}`.toLowerCase();
}
```

### 2-6. The script

One file. The suite's `test` script runs this, and this runs the test
runner as a child process with the connection string in its environment.

```ts
// scripts/run-tests.ts
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import postgres from "postgres";

/** Everything below reuses the admin connection's host, port and credentials. */
function withDatabaseName(base: URL, name: string): string {
  const url = new URL(base);
  url.pathname = `/${name}`;
  return url.toString();
}

/** The maintenance connection: the server's own default database. */
function maintenanceUrl(base: URL): string {
  return withDatabaseName(base, "postgres");
}

/**
 * One name per checkout. Two copies of this project on one machine can
 * never compute the same name, and a leftover names the branch that made
 * it. Short enough to stay inside the engine's identifier limit.
 */
function checkoutSlug(): string {
  const git = (args: string[]) =>
    execFileSync("git", args, { encoding: "utf8" }).trim();
  const root = git(["rev-parse", "--show-toplevel"]);
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  // The branch alone is not enough: two checkouts can be on the same
  // branch, or on none. The path hash is what guarantees no collision.
  const hash = createHash("sha1").update(root).digest("hex").slice(0, 8);
  return `${branch || "checkout"}_${hash}`;
}

async function dropDatabase(maintenance: string, name: string) {
  const sql = postgres(maintenance, { max: 1, onnotice: () => {} });
  try {
    // A connection left open by a killed run would block the drop outright.
    await sql`
      select pg_terminate_backend(pid) from pg_stat_activity
      where datname = ${name} and pid <> pg_backend_pid()
    `;
    await sql.unsafe(`drop database if exists "${name}"`);
  } finally {
    await sql.end();
  }
}

async function createDatabase(maintenance: string, name: string) {
  const sql = postgres(maintenance, { max: 1, onnotice: () => {} });
  try {
    await sql.unsafe(`create database "${name}"`);
  } finally {
    await sql.end();
  }
}

async function main() {
  const base = new URL(baseTestDatabaseUrl());
  const name = `${process.env.TEST_DB_PREFIX ?? "test_"}app_${checkoutSlug()}`;
  const maintenance = maintenanceUrl(base);
  const own = withDatabaseName(base, name);

  assertSafeToDestroy(name);

  // The first line of every run. This is how a reader tells a real pass
  // from a run that quietly used someone else's data.
  console.log(`test database: ${name}`);

  await dropDatabase(maintenance, name);
  await createDatabase(maintenance, name);

  // The real migrations, applied by the project's own migrate command.
  execFileSync("npm", ["run", "migrate"], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: own },
  });

  const child = spawn("npx", ["vitest", "run"], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: own, TEST_DATABASE_URL: own },
  });
  const forward = (signal: NodeJS.Signals) => void child.kill(signal);
  process.on("SIGINT", forward);
  process.on("SIGTERM", forward);
  const code = await new Promise<number>((resolve) =>
    child.on("exit", (c) => resolve(c ?? 1)),
  );

  // Pass or fail, the database goes.
  await dropDatabase(maintenance, name);
  process.exit(code);
}

await main();
```

Then one line in the project manifest, and it never changes again:

```json
{ "scripts": { "test": "tsx scripts/run-tests.ts" } }
```

## Making the first line actually visible

The script above prints `test database: ${name}` from the orchestration
script's own process, *before* it spawns the runner as a child with
`stdio: "inherit"`. That line reaches the terminal unconditionally — it is
the parent process's own stdout, never passed through the runner's
reporter at all.

The hazard shows up specifically when there is **no** separate
orchestration process standing outside the runner — the single-file and
flat-file variants below run entirely inside the test process itself, so
whatever prints the database (or file) name is now subject to the runner's
own reporter, not the terminal directly. Confirmed directly against
Vitest: a `console.log` added inside a test-support helper (called from a
test file, not from a separate script) printed nothing under the plain
`npx vitest run` a project's `test` script normally runs — **Vitest's
default reporter swallows a passing test's own `console.log` entirely; it
only surfaces on failure, or under `npx vitest run --reporter=verbose`.**

Two fixes, either is enough, and they are not specific to Vitest — the same
swallowing exists in other runners' default reporters too:

- **Print to stderr instead of stdout** — `process.stderr.write(...)` or
  `console.error(...)`. Visible under every reporter, in every case,
  whether the test passes or fails.
- **If stdout is what the project's test instructions already promise**, say
  so plainly in those instructions: "`--reporter=verbose` is required to
  see this line, because the default reporter hides a passing test's own
  output." A reader who adds the print and sees nothing under the default
  reporter has not failed the instruction — an instruction that promised a
  visible line without that qualifier failed them.

## Naming: two schemes, pick one

**One name per checkout** (the script above). Derived from the checkout's
own path, so two copies of the project on one machine cannot collide. A run
killed before its teardown leaves exactly one database behind, and the next
run of that same checkout drops it before doing anything else — so nothing
accumulates without a sweep. Choose this when a person works from more than
one copy of the repository at a time, or when more than one person shares a
machine.

**A unique name per run.** A timestamp and a few random characters:
`test_app_<seconds>_<hex>`. Dropped by the run's own teardown. Because a
killed run's name can never be recomputed, this scheme needs a sweep at the
start of the next run: list databases matching the prefix, drop any whose
timestamp is more than an hour old. Choose this for a single checkout, or
when runs must be able to overlap on purpose.

Either way, both of these are true:

- The prefix is this suite's own exclusive namespace — `test_` by default,
  the same prefix `assertSafeToDestroy`'s guard 3 checks for (override both
  with `TEST_DB_PREFIX` if `test_` collides with something else on the
  server). Nothing else on the machine may use it, and the sweep must only
  ever match that prefix.
- A drop terminates other sessions first, or does a forced drop if the
  engine supports one (`DROP DATABASE ... WITH (FORCE)` on a recent
  Postgres). A connection from a killed run otherwise blocks the drop
  forever and the next run fails for a reason that looks nothing like its
  cause.

## What to leave for later

**Cloning a prepared template database per test file.** Migrate once into a
template, then let every test file clone it in milliseconds instead of
replaying migrations. It is real, it works, and it is how a large suite
stays fast. It is also a pile of engine-specific machinery — a locked
template, a clone-safe permission, a proven assumption about what is and is
not shared between clones — for a project whose first test was written this
week. Come back to it when you can name the number of seconds your suite
spends on migrations.

**Parallel test files sharing one database.** Do not, while the suite is
small. Run files one at a time (every runner has a flag for it). Parallel
files against one database is the most common cause of "passes alone, fails
in a full run" — Trap 3 in `traps.md`.

## Between tests

Empty every table between test files, in one helper the files share:

```ts
export async function emptyEveryTable(sql: postgres.Sql) {
  // Same guard as the lifecycle script, run again here: this helper is
  // called from every test file, independently of main() above, so it
  // checks the database it is actually connected to rather than trusting
  // that something upstream already checked.
  const [{ current_database: name }] = await sql<{ current_database: string }[]>`
    select current_database() as current_database
  `;
  assertSafeToDestroy(name);

  const rows = await sql<{ table_name: string }[]>`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
  `;
  const names = rows
    .map((r) => r.table_name)
    .filter((n) => !n.startsWith("_"))   // the migration tool's own bookkeeping
    .map((n) => `"${n}"`)
    .join(", ");
  if (names) await sql.unsafe(`truncate table ${names} restart identity cascade`);
}
```

Read the table list from the database rather than keeping a list in code: a
hand-maintained list silently stops covering the table added last week, and
that table's leftover rows are the next mystery failure.

## Variants by engine

- **MySQL / MariaDB:** the same script, including the same three guards —
  `assertSafeToDestroy` only parses a connection string and reads two env
  vars, nothing Postgres-specific, so it carries over unchanged. What
  changes is `drop database if exists`, `create database`, `kill` the
  connection ids from `information_schema.processlist` instead of
  `pg_terminate_backend`, and `select database()` instead of
  `select current_database()` for guard 3 inside `emptyEveryTable`.
- **A single-file database (SQLite and friends):** simpler and just as
  real. Create the file in a temporary directory with a per-run name,
  apply the real migrations to it, point the app at it, delete the
  directory afterwards. An **in-memory** database is acceptable here only
  when production also runs the same engine; using it to stand in for a
  different engine is faking the database by another name. Only guard 3
  applies here, checked against the generated filename before it is
  created or deleted: guard 1 has no host to check — there is no network
  connection, only a path — and guard 2 is satisfied by construction,
  since the per-run temporary path can never equal `DATABASE_URL`'s own
  path. Name the file with the same prefix (`test_` by default) so the one
  guard that does apply has something to check.
- **Supabase.** Walked 2026-12-03 against CLI `3.5.0`; the record is
  `../../docs/dry-runs/2026-12-03-vite-react-supabase.md`. A Supabase
  project's real engine is Postgres *plus* the platform's own
  `auth`/`storage` schemas, row-level-security policies and triggers — a
  bare local Postgres container does not reproduce that. The platform's own
  local stack does, and it needs Docker:

  ```sh
  npx supabase@<pinned version> init    # once, committed to the repo
  npx supabase@<pinned version> start   # needs Docker; first run pulls
                                          # several platform images
  npx supabase@<pinned version> db pull --remote # pulls the real schema
                                          # from the HOSTED project, as a
                                          # migration file — the flag is
                                          # not optional: a bare `db pull`
                                          # with no flag targets the LOCAL
                                          # stack by default and diffs it
                                          # against the committed
                                          # migrations instead, confirmed
                                          # directly against this CLI
                                          # version, and does nothing to
                                          # answer "there are no
                                          # migrations" on its own
  ```

  **The generic create/drop-a-named-database lifecycle above does not
  carry over to Supabase, and this is not a minor variation — walked and
  confirmed broken.** A database created inside the local stack's own
  Postgres container by `create database some_name` has no `auth` schema
  at all (`select auth.uid()` fails with `schema "auth" does not exist`):
  the platform only installs `auth`/`storage`/the rest into the one
  database it bootstrapped. Dropping and recreating a named database the
  way the script above does for a plain Postgres app silently produces a
  database no RLS policy and no `auth.uid()` call can run against.

  **What actually works instead: one shared local database, a fresh real
  user per test, never a fresh database per test.** Sign up a real user
  through the platform's own Auth endpoint (the same route Step 6 uses for
  login), scope every assertion to that user's own rows through RLS, and
  delete the user afterward through the admin API
  (`supabase.auth.admin.deleteUser`, using the `service_role` key — never
  shipped to the browser). Two things this needs that a plain-Postgres
  lifecycle does not:

  - **`on delete cascade`** on every foreign key from an app table back to
    `auth.users`. Without it, deleting the test user at cleanup either
    fails outright on the constraint or (if the call's own error is not
    checked) fails silently and leaves the user behind — confirmed by
    counting rows directly: a `deleteUser` call whose returned `error`
    field is never inspected left 6 orphaned test users and 7 leftover rows
    across a short run of 4 test executions, with every test still
    reporting green.
  - **The three guards, re-shaped**: guard 1 (host must be disposable)
    checks `TEST_SUPABASE_URL`'s host exactly as before; guard 2 (must not
    be production) compares it against the app's own real Supabase URL;
    guard 3 (name carries the suite's prefix) moves from the database's
    name to the **test user's own email**, since there is no longer a
    database name to check — refuse to sign up or delete any address not
    starting with `TEST_USER_PREFIX` (`test_` by default).

  Isolation between tests falls out of this for free, with no explicit
  "empty every table" step needed: two different test users' rows are
  invisible to each other through the exact same RLS policy production
  enforces, so leftover rows from an earlier run (or a run that crashed
  before its own cleanup) never leak into a later test's assertions — they
  belong to a different `user_id`, which RLS already excludes.

  **If Docker is not available on the reader's machine**, say so plainly: a
  local copy of this stack is required, name the install (Docker Desktop),
  and stop there — the suite must never be pointed at the hosted project as
  a substitute, the same rule as the hosted-database case below.
- **A hosted database with no local option.** This is the expensive case
  Step 2's state report asks about, and the one legitimate reason to set
  `TEST_DB_ALLOW_REMOTE=1`: in order of preference, run the same engine
  locally in a container (almost always possible — see the Supabase variant
  above when the engine is Supabase specifically); or create and drop a
  real database per run on the hosted server, on a non-production
  instance, with the refusal in step 1 above pointing at it and nothing
  else, `TEST_DB_ALLOW_REMOTE=1` set deliberately for that one host, and
  guards 2 and 3 left in place and still enforced. What is never
  acceptable: running the suite against the database that holds real data,
  or against the one hosted instance when no local option exists and
  Docker itself is unavailable — in that case Step 5 says plainly that a
  local copy is required and names the install, rather than silently
  falling back to the hosted instance. These tests empty tables.
- **No database engine at all — a flat file, or no engine of any kind.**
  Not a variant of this file: `reference/shapes/server-with-own-db.md`'s
  "No engine at all" section is the landing spot for that case, one step
  further than the single-file-database variant above (SQLite is still a
  real engine; a flat JSON file read with `fs.readFileSync` is not an
  engine at all). Read it there rather than here, so the flat-file
  narrative lives in one place.
- **An ORM or framework with its own test helper** that wraps each test in a
  transaction and rolls it back. Fine, and often faster — with one caveat
  worth knowing: code under test that opens its own connection or its own
  transaction does not see the uncommitted rows, so the helper quietly stops
  working exactly when the flow gets interesting. If a test fails in a way
  that suggests the data is not there, check this first.

## Output to show the user

    test database: test_app_<branch>_<hash>
    migrations: <n> applied
    <the runner's own summary line>

Those three lines are the proof the run used a database it made itself.
