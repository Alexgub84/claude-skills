# meta-whatsapp-cloud-api: support escalation templates

Last reviewed: 2026-12-08.

For "When the review stalls" in `SKILL.md`. Exact message wording, the
case-number check, and a worked example of the exchange — read after the
procedure there, not instead of it.

## Opening message (the transfer request)

Keep it to one sentence, in a fresh chat, nothing else attached to it:

```
I want to talk to a support agent about my business verification.
```

A longer version that recites the case history and quotes the
assistant's own past refusals back at it has come back as a flat
guardrail — "I'm not able to help with that. Is there something else I
can help you with?" — where the one-sentence version in the very next
message got a real queue-state answer instead. Don't argue with it and
don't pad the ask.

## Second message (once a handoff is accepted)

Send this only after the assistant has actually confirmed a transfer or
asked for details — not before:

```
Portfolio: <name and ID>
Status: <the account's own words for its current state>
Timeline: submitted <date>, resubmitted <date if any>, <N> business days
elapsed — past the 14-business-day window as of <date>
Cost of the delay: <what it's blocking — a messaging-limit tier, a
product launch, whatever is actually true>
Prior case numbers: <list, or "none">
Ask: connect me with a specialist who can look at this submission.
```

One ask per message holds for every message in the thread, not only the
first — a message carrying three questions has come back with one
capacity paragraph and all three silently ignored, while the same three
questions asked one at a time each got answered.

## Reading the reply

- *Transferred, or a specialist assigned* — record the reference and
  where the reply will arrive, and stop asking.
- *"At full capacity," "try again later"* — the queue is shut, not the
  request refused. Try a different hour, in a new chat.
- *A handover promise with no reference and no date* — that's the case
  form's language leaking in, not an actual transfer. Push once for a
  reference; if none comes, treat it as a refusal.
- *A Help Centre link* — read the page before replying; it has, at least
  once, been the actual answer to the underlying question.

On timing: asked directly, the assistant has named a specific business
timezone for its specialists and a working-hours window inside it. That
answer may differ by account or issue type, so ask it rather than
assuming a fixed window — and treat whatever it says as the sensible
time to try, not a guarantee: repeated attempts spread across more than
one day, inside the stated hours, have all still come back "at
capacity" before one finally went through.

## Checking a case number before you repeat it

The assistant has, more than once, stated a case number as real with no
hedging, and defended it when challenged directly — "it's real," "not an
error," "marked closed, widen your filters" — none of which held up.
Check any case number it gives you before passing it on anywhere:

1. Open the support case form's own search ("search by question title,
   description, or ticket ID") and paste the number in.
2. Widen the status filter to include **Closed** first — it defaults to
   open/in-progress states only, so a genuinely closed case is hidden
   until you do this.
3. Run a case number you already know is real as a control, in the same
   search, before trusting a negative result on the one you're checking.

If the control comes back and the number under test doesn't, the number
was invented. Don't record or repeat an identifier the assistant gave
you without running this check first.
