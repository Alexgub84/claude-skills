# Where scenarios come from

Last reviewed: 2026-12-08.

Three steps: find out whether the product records what people do, then
derive from usage if it does and from code if it does not. Every sweep
carries the counting block's discipline from `suite-review.md` §1 —
`grep -E` for any pattern with a bar in it, folder lists as arrays, and a
zero read back before it is written down. (Three of four sweeps written
with an unquoted pattern printed 0 under `zsh` and 180, 35 and 431 under
`bash`.)

## Step 1: find the record of actions, before writing any query

Never assume Postgres, and never assume a record exists at all.

```sh
# A table of this project's own. Search for the ACTOR COLUMN, not the table's
# name: a log is a table with a column saying who, and nobody agrees what to
# call the table.
grep -rlE "actor_?[Uu]ser_?[Ii]d|actorId|requested_?by|created_?by|performed_?by" \
  --include='*.ts' --include='*.sql' . | head -20
# Someone else's system holding the record, then analytics, then the logs.
# Add whatever this project actually uses; these are only common ones.
grep -rniE "spreadsheet|sheets|notion|crm|\bbase\b" --include='*.ts' . | head -10
grep -rniE "analytics|telemetry|logger\.|log\.info|structlog" --include='*.ts*' . | head -10
```

Report one of exactly three answers, and the middle one is the answer that
gets skipped:

- **Queryable from here.** Go to step 2.
- **Exists but not queryable from here**: no connection string in the
  checkout, a production door that needs opening, a third-party store whose
  token nobody holds. Say which, say what would make it reachable, use step
  3 meanwhile, and never write this up as "nothing recorded".

  **Opening that door, when the product owner wants it opened.** There are
  two honest routes and no third. Either the owner hands over a
  **read-only** connection string, or they link the session to the hosting
  platform's own command line, which prints the address from the
  environment it already holds — `railway link` then `railway variables`,
  `fly ssh console`, `render psql`, and the equivalent on whatever platform
  this is. Once it is open the session runs only step 2's named counting
  queries, writes nothing, and records the date beside every count.

  **Nothing is taken from a command line that happens to be signed in.** A
  production credential entering a session is the owner's decision, not a
  convenience the session helps itself to because the tool was already
  logged in. With no credential handed over, the answer is exactly
  "exists, not reachable, owner asked on `<YYYY-MM-DD>`", and the scenario
  set is marked derived from code. (Why: on one review the platform's
  command line was signed in and a single command would have printed the
  production address. The session left it shut, said so in the report, and
  ranked from code instead — which cost one ranking pass and kept the
  decision where it belonged.)
- **Nothing recorded.** No row says which person did what and when: give
  the count that proves it, and use step 3.

(Why: a name-based sweep on one project returned twenty comment lines and
no schema, while a table nobody had thought to look at did carry an actor
column — as did a sixth of the schema's table declarations; separately, no
database address existed in the checkout at all. Two findings, and the
first report named neither.)

## Step 2: from usage, when it is queryable

**Read-only. `SELECT` only.** Carry the real column names from the
project's own schema file, and run every query once, read it and judge it
before it earns a place in a report.

Three questions:

1. **What people actually do.** Per action over 30 days: raw count,
   distinct people, distinct active days.
2. **Where they visibly struggle.** One person, one action, one entity,
   more than three times inside fifteen minutes.
3. **Which actions have zero rows**, diffed against the vocabulary the
   schema allows.

**The bulk fan-out trap.** One administrative action writes hundreds of
rows and reads as heavy daily use. Rank on distinct people and distinct
active days, drop any burst faster than a person can click, and separate
human from administrative traffic before ranking anything. (On one project
the two heaviest-looking actions in a month came from two administrators
and from four.)

A count with no person attached is not a finding: carry the person's
intent in plain words, how many people it hit, and a confidence. A
deliberate zero is recorded as expected, so it is never re-found as a gap
later.

## Step 3: from code, when usage is missing or unreachable

**Mark the whole set "derived from code, not from usage"** in the scenario
book and on the owner's page: it is a guess, and the next usage review
reorders it.

Three counts, adapted to whatever the project is built on — the patterns
below cover the common web and app frameworks; add your own rather than
reporting a zero the patterns caused. A product with no screens at all
reports zero screens correctly and must still report its entry points, or
the sweep describes a product with no behaviour.

```sh
FOLDERS=()
for d in app lib components src apps packages server/src pages routes; do
  [ -d "$d" ] && FOLDERS+=("$d") || echo "MISSING FOLDER: $d"
done
# Screens, however this framework names its page or screen files — fill the
# pattern in from the project itself rather than running the line as written.
SCREEN_PAT=( -name 'page.*' )          # <- edit: this project's screen files
find "${FOLDERS[@]}" -type f \( "${SCREEN_PAT[@]}" \) | sort | wc -l
# Writes a person can trigger: a handler, an action, a controller method —
# again, this framework's own spelling. On a product with NO screens the
# line above counts nothing, and this one is the whole inventory: inbound
# handlers, message handlers and scheduled jobs are its entry points.
WRITE_PAT='export (async function|const) (POST|PUT|PATCH|DELETE)|handleWebhook|onMessage|cron'   # <- edit
grep -rlE "$WRITE_PAT" "${FOLDERS[@]}" | wc -l
# Writes to the store, whatever the client is called.
grep -rlE 'insert\(|update\(|delete\(|\.create\(|\.upsert\(|INSERT INTO|UPDATE ' "${FOLDERS[@]}" | wc -l
```

Then **rank by what no undo recovers**, the ladder in `SKILL.md` §5:
whatever leaves the product first, then a delete or a merge, then an
ordinary edit, then a read-only screen last. (On one project with 179
screens and no usage record at all, the top five under that ranking were
all things that leave the product — and the existing end-to-end lane
covered none of them.)

## The scenario row format

All six fields, or the candidate is **unverifiable** rather than written:

| Field | What goes in it |
| --- | --- |
| Who | the role of the person doing it |
| Where | the screen or entry point |
| Gestures | numbered, in a person's words, not function names |
| Expect in UI | what the screen must show afterwards |
| Expect in DB | the exact query and the expected values |
| Fails if | the condition under which this scenario is a failure |

The fixture behind the row carries every shape production holds
(`SKILL.md` §4), not the one shape the author happened to think of.

And name the scenario after the scenario, not the function. "The thing a
person just submitted is saved, and they are told so" survives a refactor;
"the handler returns 201" dies at the first rename, and then nobody knows
what it was ever proving.
