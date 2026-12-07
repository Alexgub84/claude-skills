# The per-service findings, and the questions that come with them

Last reviewed: 2026-12-07.

`SKILL.md` §1.3 holds the five-step procedure and §6 the policy. There is
no default list of services and no default answer: the list comes from the
host sweep in `suite-review.md` §2, and every row is decided on its own
merits.

A service here means one outgoing dependency the product talks to that
somebody else runs — a payment processor, a messaging provider, a
calendar, a mail sender, a model provider, another company's database.
Not the product's own database, which is never faked at all.

## The findings table, one row per service

Filled in **before a single question is asked**. The product owner reads
the table with the questions underneath it, so every question arrives with
its evidence already attached.

| Column | What goes in it |
| --- | --- |
| Service | the provider, the host or hosts it is reached at, and what it does for the product in one clause of the owner's own words |
| Test environment | **yes**, with what the provider calls it and the address of the page that says so, or **no**, with where you looked; plus whether the repository or the owner already holds credentials, and where they are named |
| How real data arrives | the real request and response shape, and where you read it: the client file, a log line, an existing fixture |
| What a fake must reproduce | the fields and failures that decide the product's behaviour, and every shape production holds (`SKILL.md` §4) |
| Proposed way, answer | sandbox or simulate locally; then the owner's word with the date, or "not answered, simulated locally meanwhile, owner told on `<YYYY-MM-DD>`" |

A row whose **Test environment** column says **no** carries, verbatim, the
sentence that will then appear in the report and in every pull-request body
that touches it: *"this service is only simulated locally"*.

## The question shapes

One line per service, in the owner's own vocabulary, each option's
consequence in at most one clause, and the options are the ways step 1
actually found — never a menu invented to look thorough. Where the service
reaches a real person or real money, the question adds a clause: if the
tests drive it, it reaches a test account of the provider's own and nothing
else, because a real customer's details and a live account are never test
targets.

> **`<service>`, where a test environment exists and the credentials are
> already held.** `<Provider>` has a test `<sandbox / API / tenant>` and
> the credentials are already in `<where>`. May the tests use it, so the
> real `<charge / message / write>` path is driven?
> *use it* / *simulate* (we never see their real answer) / *skip*.

> **`<service>`, where one exists and nobody has opened it.** `<Provider>`
> does offer a test `<sandbox / API>` — their page: `<address>` — and we do
> not have one. Opening it is one request to them, and then the tests drive
> the real path. *open it* / *simulate for now* / *skip*. Everything else
> gets prepared meanwhile either way.

> **`<service>`, where none exists.** `<Provider>` has no test environment
> we could find; we looked at `<where>`. The tests can only imitate it from
> the real answers already captured: `<what, and from where>`. That means
> `<what stays unproven>`. *simulate locally* (and the report says so) /
> *one hand-run against the live account before each release that touches
> it* / *skip*.

## After the owner answers

Each answer is recorded once, dated, under one "What the tests touch"
heading, with the finding beside it — and a settled question is never
re-asked. A service the owner said *simulate* to is named, by name, in the
report and in the pull-request body of every change that touches it; an
unanswered one reads "not answered, simulated locally meanwhile, owner told
on `<YYYY-MM-DD>`". Nothing is ever promoted from a fake to a real account
because the fake was awkward to write.

On a repository whose owner is somebody else, the whole table is a proposal
for that owner: no account is opened, no credential is requested from a
third party, and nothing is decided on their behalf.
