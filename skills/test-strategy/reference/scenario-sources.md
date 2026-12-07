# Where scenarios come from

Last reviewed: 2026-12-07.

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
# Someone else's system, then analytics, then the logs:
grep -rniE "airtable|sheets|notion|crm" --include='*.ts' . | head -10
grep -rniE "posthog|mixpanel|amplitude|segment|gtag|plausible|logger\.|pino|datadog" \
  --include='*.ts*' . | head -10
```

Report one of exactly three answers, and the middle one is the answer that
gets skipped:

- **Queryable from here.** Go to step 2.
- **Exists but not queryable from here**: no connection string in the
  checkout, a production door that needs opening, a base whose token
  nobody holds. Say which, say what would make it reachable, use step 3
  meanwhile, and never write this up as "nothing recorded".
- **Nothing recorded.** No row says which person did what and when: give
  the count that proves it, and use step 3.

(Why: a name-based sweep on one project returned twenty comment lines and
no schema, while an access-log table carried an actor column and 45 of 254
table declarations carried one; separately, no database address existed in
the checkout at all. Two findings, and the first report named neither.)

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
human from administrative traffic before ranking anything. (On one
project, one action showed 3,855 rows from two administrators and another
2,539 from four.)

A count with no person attached is not a finding: carry the person's
intent in plain words, how many people it hit, and a confidence. A
deliberate zero is recorded as expected, so it is never re-found as a gap
later.

## Step 3: from code, when usage is missing or unreachable

**Mark the whole set "derived from code, not from usage"** in the scenario
book and on the owner's page: it is a guess, and the next usage review
reorders it.

```sh
FOLDERS=()
for d in app lib components src apps packages server/src; do
  [ -d "$d" ] && FOLDERS+=("$d") || echo "MISSING FOLDER: $d"
done
find "${FOLDERS[@]}" -name 'page.tsx' -o -name 'page.ts' | sort | wc -l   # screens
grep -rlE '"use server"|export async function (POST|PUT|DELETE)|export const action' "${FOLDERS[@]}" | wc -l
grep -rlE 'insert\(|update\(|delete\(|\.create\(|\.upsert\(' "${FOLDERS[@]}" | wc -l
```

Then **rank by what no undo recovers**, the ladder in `SKILL.md` §5: a
payment, a message that left the building, a calendar write, a lead
answered, a signed form, a delete, a merge. (On one project with 179
screens and no usage record at all, ranking this way put exactly those
five at the top — and the existing end-to-end lane covered none of them.)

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

And name the scenario after the scenario, not the function. "A customer's
enquiry is saved with a confirmation number" survives a refactor; "the
handler returns 201" dies at the first rename, and then nobody knows what
it was ever proving.
