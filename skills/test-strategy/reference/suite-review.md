# Reviewing an existing suite

Last reviewed: 2026-12-08.

Read-only: nothing edited, nothing committed. Every command below was
verified under both `zsh -c` and `bash -c` on a BSD userland (macOS `sed`
and `grep`) against two real repositories. On a GNU userland they also
run; the `sed -E` and per-label `-e` forms below are the ones that work on
both, so do not "simplify" them back.

## 1. Counting, without lying

Six ways a count goes wrong, each fixed below: a missing folder skipped in
silence, an error swallowed by `2>/dev/null`, a zero written when the
pattern was wrong, a non-zero when it matched something else, a repeat
inside one file counted as two places, and a pattern that fits one
project's spelling and no other. The last is the dangerous one, because it
reports a clean zero rather than an error.

```sh
# The folder list comes off the runner's configuration, never off this line,
# and never omits the end-to-end root. An ARRAY: a string is one argument in zsh.
# Read this list off the runner's own configuration for THIS project. The
# names below are only a starting set; a folder this project uses and this
# line does not is the first way every count below goes wrong.
SRC=(app lib components src server/src apps packages scripts e2e test tests)
PRESENT=()
for d in "${SRC[@]}"; do
  if [ -d "$d" ]; then PRESENT+=("$d")
  else echo "MISSING FOLDER: $d  (fix the list before trusting anything below)"; fi
done
[ ${#PRESENT[@]} -gt 0 ] || { echo "no source folder found; stop"; exit 1; }

# TEST_PAT and SRC_EXT come from THIS project, not from this file: the runner's
# configuration says how its test files are named, and the manifest says which
# languages it holds. Fill both in before running anything. A pattern that fits
# a different project's spelling is the third way a count goes wrong, and it
# reports a confident zero rather than an error.
TEST_PAT=( -name '*.test.*' -o -name '*.spec.*' -o -name '*_test.*' )  # <- edit
SRC_EXT=( -name '*.ts' -o -name '*.tsx' )                              # <- edit
find "${PRESENT[@]}" -type f \( "${TEST_PAT[@]}" \) > /tmp/suite-tests.txt
find "${PRESENT[@]}" -type f \( "${SRC_EXT[@]}" \) \
  ! -name '*.test.*' ! -name '*.spec.*' ! -name '*_test.*' > /tmp/suite-product.txt
echo "test files: $(wc -l < /tmp/suite-tests.txt)  product modules: $(wc -l < /tmp/suite-product.txt)"

# Both read back: a zero against a control line the pattern MUST hit, a non-zero
# against three printed hits the reviewer READS.
count_or_prove() {   # label, pattern, control line
  hits=$(grep -lE "$2" $(cat /tmp/suite-tests.txt) 2>&1)
  n=$(printf '%s\n' "$hits" | grep -c .)
  if [ "$n" -eq 0 ]; then
    if printf '%s\n' "$3" | grep -qE "$2"; then echo "$1: 0  (true zero: control matched)"
    else echo "$1: 0  BROKEN PATTERN: the control line did not match. Fix it."; fi
    return
  fi
  echo "$1: $n  -- read these three before writing the number down:"
  grep -nhE "$2" $(printf '%s\n' "$hits" | head -3) 2>&1 | head -3 | cut -c1-100; }
count_or_prove "module mocks" 'vi\.mock|jest\.mock' "vi.mock('./x')"
count_or_prove "network stubs" "stubGlobal\(['\"]fetch|nock\(" "stubGlobal('fetch', f)"
count_or_prove "reads product source" 'readFileSync|readdirSync' "readFileSync(p)"

# A captured payload is identified by its CONTENTS, never its folder: the header
# must name a capture DATE and an account or tenant belonging to this project,
# and must not deny being one. A WHOLE-FILE denial rejects it; a
# part marked synthetic does not, since a header honest about which rows are
# invented is the shape we want.
: > /tmp/svc-captured.txt
for f in $(find "${PRESENT[@]}" -type f \( -name '*.fixture.*' -o -path '*__fixtures__*' \
    -o -path '*fixtures/*' -o -path '*cassettes/*' -o -path '*recordings/*' \)); do
  head -25 "$f" > /tmp/hdr.txt
  grep -qiE "(is|are) (a |the )?(sample|example)|invented data|best reconstruction|not a real (export|response|delivery)|no real (delivery|response|export) (has|was)|publish(es|ed) in (its|their) own|own (webhook )?documentation" /tmp/hdr.txt && continue
  grep -qiE "[0-9]{2}/[0-9]{2}/[0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2}" /tmp/hdr.txt || continue
  grep -qiE "(our|TEST|test) (account|base|tenant|environment|sandbox|project)" /tmp/hdr.txt || continue
  grep -qiE "real|recorded|captured|observed|measured" /tmp/hdr.txt || continue
  echo "$f" >> /tmp/svc-captured.txt
done
echo "captured from an account of this project: $(wc -l < /tmp/svc-captured.txt|tr -d ' ')"
cat /tmp/svc-captured.txt

# The orphan check reads the REPOSITORY'S OWN naming convention first, then
# falls back to same-stem. Use find, never a bare glob: zsh aborts the whole
# script on a glob that matches nothing, which looks like the script crashing
# rather than like a convention being absent.
# Many projects generate a module's test from a template; if this one does, the
# template names the file, and that name is the convention to honour.
SCAFFOLD=$(find . -path ./node_modules -prune -o -name 'scaffold*' -print 2>&1 \
  | xargs grep -lE 'moduleId \+ "\.test\.|\$\{moduleId\}\.test\.|\.test\.[a-z]+"\]' 2>&1 | head -1)
echo "folder-named-test convention: ${SCAFFOLD:-none found, same-stem only}"
# (^|/) anchors the exclusions: a top-level e2e/ has no leading slash, and
# unanchored the exclusion matches nothing at all.
grep -vE '(^|/)(test|tests|__tests__|e2e|integration)/|\.e2e\.' \
  /tmp/suite-tests.txt > /tmp/suite-unit.txt
echo "unit test files: $(wc -l < /tmp/suite-unit.txt|tr -d ' ')"
: > /tmp/suite-orphans.txt
while IFS= read -r f; do
  d=$(dirname "$f"); b=$(basename "$f"); fold=$(basename "$d")
  stem=${b%.*}; stem=${stem%.test}; stem=${stem%.spec}; stem=${stem%_test}
  hit=no
  # Same stem beside it. The strip above already handled a double suffix, so
  # auth.server.test.ts looks for auth.server.ts.
  for ext in ts tsx js jsx mjs cjs; do [ -f "$d/$stem.$ext" ] && hit=yes && break; done  # <- this project's extensions
  # A FOLDER-NAMED test is placed too, not a stray: the folder's own name
  # appears in the test's stem AND the folder holds product files. That covers
  # module/module.test.ts beside module/index.ts, a route folder, an instance
  # folder — none of which is an orphan, however much the same-stem rule alone
  # insists otherwise.
  if [ "$hit" = no ] && [ -n "$fold" ] && case "$stem" in *"$fold"*) true;; *) false;; esac; then
    [ -n "$(find "$d" -maxdepth 1 -type f \( -name '*.ts' -o -name '*.tsx' \) \
        ! -name '*.test.*' ! -name '*.spec.*' -print -quit 2>&1)" ] && hit=yes
  fi
  [ "$hit" = no ] && echo "orphan: $f" >> /tmp/suite-orphans.txt
done < /tmp/suite-unit.txt
echo "orphan test files: $(wc -l < /tmp/suite-orphans.txt|tr -d ' ')"
head -40 /tmp/suite-orphans.txt
echo "ticket in a file name: $(grep -cE '[0-9]{3,}' /tmp/suite-tests.txt)"
```

**Never put a pager inside the pipeline that produces a count.** `head`
closes the pipe, the shell kills the loop, and the count becomes the
pager's limit wearing the loop's name. (A real run printed 42 orphans
against an actual 1,426 that way, and "captured payloads: 205" where every
one of the 205 was the word "recorded" in a test's title. A later run of
the corrected content test still passed one fixture whose own header says
it is the sample the provider publishes in its documentation and that no
real delivery was ever observed: a capture names a date and an account of
this project's own, or it is not a capture. One there, not two.)

## 2. The service table, built from commands

```sh
# (a) Every THIRD-PARTY host reached from product code. sed -E, because BSD sed
#     reads \? as a literal and every anchored exclusion is then dead. The
#     project's own domains come from the package name and homepage; one declared
#     only in an env example is added by hand and the addition reported.
OWN=$(node -e 'const p=require("./package.json");console.log([p.name,p.homepage].join(" "))' 2>&1 \
  | grep -oE "[a-z0-9-]+\.[a-z.]{2,}" | sort -u | paste -sd'|' -)
echo "own domains: ${OWN:-none found; add by hand}"
grep -hoE "https?://[a-z0-9.-]+" $(cat /tmp/suite-product.txt) 2>&1 \
  | sed -E 's|https?://||' | sort -u \
  | grep -viE "localhost|127\.0\.0|0\.0\.0\.0|169\.254|\.test$|\.example$|\.invalid|example\.(com|net)|evil|w3\.org|schema\.org|json-schema|github\.com|npmjs|opensource|mozilla|apple\.com|youtu|^x$|^host$|^endpoint$|^\.+$|^$" \
  | grep -viE "${OWN:-zzzz_no_such_domain}" | tee /tmp/svc-hosts.txt | wc -l
# (b) Every setting naming a host or holding a key: a product building its
#     addresses from settings shows no host in sweep (a).
grep -rhoE "[A-Z][A-Z0-9_]{2,}(_URL|_URI|_HOST|_ENDPOINT|_API_KEY|_KEY|_TOKEN|_SECRET|_ID)" \
  "${PRESENT[@]}" --include='*.ts' --include='*.tsx' 2>&1 | sort -u | wc -l
# (c) Dependencies that talk to a network, then the ports and switches that fill
#     the table's columns. Open each fake: a name is not evidence.
node -e 'const p=require("./package.json");console.log(Object.keys({...p.dependencies,...p.devDependencies}).join("\n"))' \
  | grep -iE "sdk|client|api|mail|sms|push|queue|storage|payments?|axios|http"
grep -rlE "class Fake|createFake|createMock|fakeProvider|Fake[A-Z][A-Za-z]+" \
  "${PRESENT[@]}" --include='*.ts' | grep -vE '\.test\.|\.spec\.'
grep -rhoE "[A-Z][A-Z0-9_]*(FAKE|MOCK|STUB)[A-Z0-9_]*" "${PRESENT[@]}" --include='*.ts' | sort -u
```

The survivors of (a) are **hosts reached**, never "services": a service is
a row somebody filled in after opening the client, and separating an API
endpoint from a link target is a hand pass whose result says which it
counted. (A broken filter once printed 57 hosts including a literal
`https://x`; corrected, the same repository had 37 hosts and 24 endpoints,
against 11 in two earlier runs that nobody had read back.)

## 3. The overlap measure

```sh
# (1) Which product module does each test file exercise? Its relative imports,
#     in BOTH quote styles AND through require(). A single-quote-only matcher
#     returns 0 on a project that double-quotes every import, and says nothing
#     went wrong — which is why this is written the long way.
INFRA_AT=10
while IFS= read -r f; do
  d=$(dirname "$f")
  grep -ohE "from +['\"]\.[^'\"]+['\"]|require\( *['\"]\.[^'\"]+['\"] *\)" "$f" \
    | sed -E "s/.*['\"](\.[^'\"]+)['\"].*/\1/" | while IFS= read -r m; do
      printf '%s\t%s\n' "$d/$m" "$f"
    done
#     BSD sed refuses ":a; s@@; ta" on one line, passing the line through and
#     printing to stderr, so each label gets its own -e.
done < /tmp/suite-tests.txt \
  | sed -E -e 's@/\./@/@g' -e ':a' -e 's@[^/]+/\.\./@@' -e 'ta' \
  | sort -u > /tmp/ov-raw.txt
echo "import edges: $(wc -l < /tmp/ov-raw.txt|tr -d ' ')"
#     A TEST HELPER IS NOT A PRODUCT MODULE. Drop anything under a test root, or
#     named helper, fixture, mock, stub, fake or kit, BEFORE counting how many
#     test files share a module — otherwise one shared helper imported by forty
#     specs reads as forty specs overlapping on one piece of product code.
#     Two counts are printed, not one, so a collapse between them is visible.
grep -vE "(^|/)(test|tests|__tests__|e2e|integration)/|helper|fixture|mock|stub|fake|(^|/)kit/|\.css$|\.json$" \
  /tmp/ov-raw.txt > /tmp/ov-mod-test.txt
echo "edges to product modules: $(wc -l < /tmp/ov-mod-test.txt|tr -d ' ')"
#     A module imported by more than INFRA_AT test files is infrastructure;
#     report the threshold beside the number, never silently.
cut -f1 /tmp/ov-mod-test.txt | sort | uniq -c | awk -v t="$INFRA_AT" '$1>1 && $1<=t' > /tmp/ov-shared.txt
echo "modules with 2 to $INFRA_AT test files: $(wc -l < /tmp/ov-shared.txt|tr -d ' '); pairs on one module: $(awk '{s+=$1*($1-1)/2} END{print s+0}' /tmp/ov-shared.txt); infrastructure excluded: $(cut -f1 /tmp/ov-mod-test.txt|sort|uniq -c|awk -v t="$INFRA_AT" '$1>t'|wc -l|tr -d ' ')"
# (2) A specific assertion in more than one FILE. A scanner's assertion is a lint
#     rule's template, not coverage, so those files go first.
grep -lE 'readFileSync|readdirSync|git ls-files' $(cat /tmp/suite-tests.txt) 2>&1 | sort > /tmp/ov-scan.txt
grep -vxF -f /tmp/ov-scan.txt /tmp/suite-tests.txt > /tmp/ov-files.txt
#     -H names the file; the split is on the FIRST colon so the length test hits
#     the assertion and not the path; the pair is deduped BEFORE counting, so a
#     line repeated inside one file is one place.
grep -HoE "expect\(.{10,}\)\.[a-zA-Z]+\(.*\)" $(cat /tmp/ov-files.txt) 2>&1 \
  | sed -E 's/[[:space:]]+/ /g' \
  | awk '{i=index($0,":"); a=substr($0,i+1); if (length(a)>=45) print substr($0,1,i-1)"\t"a}' \
  | sort -u | cut -f2 | sort | uniq -c | awk '$1>1' | sort -rn > /tmp/ov-dup.txt
echo "scanners excluded: $(wc -l < /tmp/ov-scan.txt|tr -d ' ') of $(wc -l < /tmp/suite-tests.txt|tr -d ' '); assertions repeated across files: $(wc -l < /tmp/ov-dup.txt|tr -d ' ')"
echo "--- 3 samples each, by count, read them ---"; sort -rn /tmp/ov-shared.txt | head -3
head -3 /tmp/ov-dup.txt | cut -c1-100
```

Read the three samples before writing either number down. A module every
test imports is a helper, a short assertion repeated everywhere is a
convention, and **a matcher that fits only one quote style is a silent
zero** — all three are why the length floor, the helper exclusion and the
two-quote pattern are in the command rather than left to judgement.

Three things that actually happened, each of which the command above now
prevents:

- With no scanner exclusion, one repository's repeated-assertion count came
  back 2,871, and its three top samples were all template lines from 212
  text-scanning files. Per distinct file with the scanners excluded it is
  457, and those samples are real duplicated coverage.
- On a project that double-quotes every import, the single-quote matcher
  returned zero import edges. Nothing errored. The review nearly recorded
  "no overlap" for a suite that had plenty.
- On that same project three test helpers were being counted as product
  modules, which inflated every shared-module figure until the helper
  exclusion went in. Its orphan count fell from 46 to 8 once the
  folder-named convention above was honoured — 38 files that were placed
  correctly all along.

Measured under both shells, identically, on three repositories: 1,141
import edges and 390 to product modules, 62 modules with 2 to 10 test
files and 278 pairs, 8 orphans on the first; 1,761 edges, 433, 44 modules,
301 pairs, 36 orphans and 89 repeated assertions on the second; 737
modules, 3,802 pairs and 457 repeated assertions on the third. That third
figure read 710 modules and 3,649 pairs four hours earlier, on 94 fewer
test files — **a count is a measurement with a date on it**, and a number
quoted without one is already wrong.

## 4. The questions, each answered with its number and its count

1. **Does every end-to-end spec read the row it changed?** Judged one spec
   at a time against `SKILL.md` §1.1, naming how many were read and how
   many judged. The proxy below is an upper bound — a read in a
   `beforeAll` is planting, one in a later block needs a hand read —
   scoped to the end-to-end root, and matching a READ only: a connection
   closing or a transaction committing is not a read.

   **Pick the gesture pattern for this product's shape before running
   anything.** On a screen product the gesture is a click or a fill, and
   the second read is the screen. On a message-driven product — a bot, a
   webhook consumer, a queue worker — it is an inbound message or a send
   call, and the second read is the outbound message or the next stored
   state. Run the one that matches, and say in the report which was used.
   (Why: a reviewer ran the screen-shaped pattern over a messaging product
   with no screen anywhere in it and got zero, which reads as "no
   end-to-end coverage" rather than as "wrong pattern".)

   ```sh
   # The end-to-end root, as THIS project names it.
   E2E=(); while IFS= read -r l; do E2E+=("$l"); done < <(grep -E '(^|/)e2e/' /tmp/suite-tests.txt)
   [ ${#E2E[@]} -gt 0 ] || echo "NO END-TO-END ROOT FOUND: fix the folder list"
   # Choose ONE, by the product's shape. Screen product:
   GESTURE='\.(click|fill|press|type|selectOption)\('
   # Message-driven product (uncomment, and use this project's own names):
   # GESTURE='(handleWebhook|onMessage|sendMessage|postMessage|inbound)\('
   : > /tmp/loop-upper.txt
   for f in $(grep -lE "$GESTURE" "${E2E[@]}"); do
     g=$(grep -nE "$GESTURE" "$f" | head -1 | cut -d: -f1)
     q=$(grep -nE 'SELECT |\bfind[A-Za-z]*\(|\bget[A-Za-z]*\(|request\.get\(' "$f" \
       | grep -viE 'DELETE FROM|INSERT INTO|UPDATE |COMMIT|ROLLBACK|BEGIN|\.end\(|\.close\(|^[0-9]+: *//' \
       | grep -E '\$[0-9]|\$\{' | tail -1 | cut -d: -f1)
     [ -n "$g" ] && [ -n "$q" ] && [ "$q" -gt "$g" ] && echo "$f" >> /tmp/loop-upper.txt
   done
   wc -l < /tmp/loop-upper.txt     # the upper bound, then read the specs
   head -3 /tmp/loop-upper.txt | while read -r f; do echo "--- $f"
     grep -nE 'SELECT ' "$f" | grep -E '\$[0-9]|\$\{' | head -1 | cut -c1-110; done
   ```

   The read pattern above assumes raw SQL with bound parameters. On a
   product whose reads go through an ORM or a client library the query
   never looks like that, so **widen the read pattern to this project's own
   query calls before trusting a zero** — the same mistake as the gesture,
   one line further down.

   (Unscoped, this form printed 73 over all test files on one repository,
   and 20 of its 30 end-to-end hits matched only a connection being closed.
   Scoped and cleaned, 32 — of which 20 were confirmed loops by hand.)

2. **One question per rule in `SKILL.md` §1.2 to §1.4 and §2**, each
   answered with its count from §1's block: does an empty outcome write a
   row, are real clients fed captured payloads, does one test build the
   database from its definition files and does boot refuse on drift, is
   there a placement rule and does the suite obey it, does every spec run
   on a trigger, where does the run's time go, which failures repeat.
   **A rule the repository has refused in writing is contested, not
   broken**: record it, quote the reason with its date and file, name the
   incident your own rule rests on, count it compliant by decision, and
   list contested rules apart from the findings.

3. **How much of the suite overlaps?** §3's numbers with their samples.
   And **which instructions actually govern this repository?** Read whose
   commits built the suite: a rule from a document that never ran here
   explains nothing about this suite, so the wording is a proposal for its
   owner rather than a judgement.

## 5. Reporting it

**A count is not a finding until the instruction line that produced it is
quoted.** On one repository, 962 test files added in a single month traced
to three lines in the building agent's own rules — without those three
lines quoted, the number is an accusation with no defendant. And a rule
written from a repository's own numbers, then found to fit that
repository, is the same measurement read twice; say so rather than
counting it as confirmation.

Findings worst first, each naming the rule, the count and the quoted line;
contested rules apart; then the `reference/owner-questions.md` questions
for every service with no recorded answer.
