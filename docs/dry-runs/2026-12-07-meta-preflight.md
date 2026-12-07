# Dry run: `meta-whatsapp-cloud-api` v2.1.0 preflight script

Date: 2026-12-07
Script walked: `skills/meta-whatsapp-cloud-api/scripts/preflight.mjs`, read
live out of this worktree (`feat/meta-whatsapp-cloud-api-2.1.0`).

Scope: this is the narrow dry run the work order calls for — proving the
preflight script itself catches a missing legal name on a real site and
passes once the site is fixed, run against a throwaway one-page static
fixture, not the full publish-skill Gate 4 ("stranger Claude session, fake
documents") walk. That broader dry run is still owed before this release if
Gate 4 is run in full; this record only covers the preflight script.

## Fixture

A one-page static site, served locally with Python's `http.server` on
`127.0.0.1:8921`, no framework, no build step:

```html
<!doctype html>
<html>
<head>
<title>Fixture Trading Co.</title>
<meta name="description" content="A one-page static fixture site for the meta-whatsapp-cloud-api preflight dry run.">
</head>
<body>
<header>Welcome</header>
<footer>Business phone: 555-010-7788 &middot; contact@fixtureco.test</footer>
</body>
</html>
```

Facts used for every run: `--name "Fixture Trading Co Ltd" --phone
"555-010-7788" --email-domain fixtureco.test`. The legal name deliberately
does not appear anywhere on this first version of the page (the `<title>`
reads "Fixture Trading Co." — no "Ltd", a different literal string).

## Run 1: name missing — must FAIL

```
$ node skills/meta-whatsapp-cloud-api/scripts/preflight.mjs \
    --url http://127.0.0.1:8921 \
    --name "Fixture Trading Co Ltd" \
    --phone "555-010-7788" \
    --email-domain fixtureco.test

meta-whatsapp-cloud-api preflight — checking http://127.0.0.1:8921
Legal name: "Fixture Trading Co Ltd"  Phone: "555-010-7788"  Email domain: "fixtureco.test"

PASS  robots.txt: none found (404) — nothing to block facebookexternalhit
PASS  homepage (Facebook crawler UA): HTTP 200, no bot-challenge markers found
FAIL  homepage (Facebook crawler UA): legal name NOT found as a literal string: "Fixture Trading Co Ltd"
PASS  homepage (Facebook crawler UA): phone number found as plain text: "555-010-7788"
PASS  homepage (Facebook crawler UA): business email domain found on the page: "fixtureco.test"
PASS  homepage (Facebook crawler UA): <title> present: "Fixture Trading Co."
PASS  homepage (Facebook crawler UA): meta description present: "A one-page static fixture site for the meta-whatsapp-cloud-api preflight dry run."
PASS  homepage (plain UA): HTTP 200, no bot-challenge markers found
FAIL  homepage (plain UA): legal name NOT found as a literal string: "Fixture Trading Co Ltd"
PASS  homepage (plain UA): phone number found as plain text: "555-010-7788"
PASS  homepage (plain UA): business email domain found on the page: "fixtureco.test"
PASS  homepage (plain UA): <title> present: "Fixture Trading Co."
PASS  homepage (plain UA): meta description present: "A one-page static fixture site for the meta-whatsapp-cloud-api preflight dry run."

RESULT: FAIL — fix the lines above and rerun before opening Meta's business-verification wizard.
```

Caught correctly, on both the crawler UA and the plain UA. Every other
check (phone as plain text, email domain, robots.txt, title/description)
passed, confirming the name check is the only thing failing — not a
false positive elsewhere.

## Fix (the simplest one the skill recommends: a footer line)

```html
<footer>Fixture Trading Co Ltd &middot; 555-010-7788 &middot; contact@fixtureco.test</footer>
```

## Run 2: name added — must PASS

```
$ node skills/meta-whatsapp-cloud-api/scripts/preflight.mjs \
    --url http://127.0.0.1:8921 \
    --name "Fixture Trading Co Ltd" \
    --phone "555-010-7788" \
    --email-domain fixtureco.test
$ echo "EXIT=$?"
EXIT=0

meta-whatsapp-cloud-api preflight — checking http://127.0.0.1:8921
Legal name: "Fixture Trading Co Ltd"  Phone: "555-010-7788"  Email domain: "fixtureco.test"

PASS  robots.txt: none found (404) — nothing to block facebookexternalhit
PASS  homepage (Facebook crawler UA): HTTP 200, no bot-challenge markers found
PASS  homepage (Facebook crawler UA): legal name found as a literal string: "Fixture Trading Co Ltd"
PASS  homepage (Facebook crawler UA): phone number found as plain text: "555-010-7788"
PASS  homepage (Facebook crawler UA): business email domain found on the page: "fixtureco.test"
PASS  homepage (Facebook crawler UA): <title> present: "Fixture Trading Co."
PASS  homepage (Facebook crawler UA): meta description present: "A one-page static fixture site for the meta-whatsapp-cloud-api preflight dry run."
PASS  homepage (plain UA): HTTP 200, no bot-challenge markers found
PASS  homepage (plain UA): legal name found as a literal string: "Fixture Trading Co Ltd"
PASS  homepage (plain UA): phone number found as plain text: "555-010-7788"
PASS  homepage (plain UA): business email domain found on the page: "fixtureco.test"
PASS  homepage (plain UA): <title> present: "Fixture Trading Co."
PASS  homepage (plain UA): meta description present: "A one-page static fixture site for the meta-whatsapp-cloud-api preflight dry run."

RESULT: PASS — safe to proceed to Meta's business-verification wizard.
```

## Verdict

The preflight catches a missing legal name on a real site (two UAs, same
result), reports every other fact independently and correctly alongside
it, and clears to a clean exit once the simplest fix (a footer line) is
applied — the exact loop Step 2 of `SKILL.md` describes. No code change
followed this run; it confirms the script already does what the work
order asked for.
