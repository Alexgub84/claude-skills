# Shape (e) — a platform-hosted app with no local runtime

Last reviewed: 2026-12-03

## Detection

The app does not run as a process anyone controls. There is no manifest to
install dependencies from, no server to start, no local copy of the code to
point a test runner at — the platform itself (Base44 and similar
all-in-one builders) owns the entities, the schema, the runtime, and the
only copy of the app that exists. What a person has is a browser tab open
to the platform's own editor or preview, not a checkout.

## The refusal

Say the shape out loud — "this is shape (e), a platform-hosted app with no
local runtime" — and stop there. Do not improvise a plan, and do not fall
back to a narrower claim like "I can at least check the one flow by hand in
the browser": every step after Step 1 in `SKILL.md` assumes a test runner
can execute code against the project, and nothing about this shape provides
that. Clicking through the platform's preview to understand what the app
does is fine as ordinary product review; it is not this procedure, and
calling it that would overstate what was actually checked.

If the platform ever adds an export to a real, runnable codebase (several
of these platforms are adding this), re-run Step 1 against the exported
code — it will land in one of shapes (a) through (d), not here.

## Why this is not a narrower refusal

A reader on this shape is exactly the audience this skill is written for —
the non-developer who built something with AI and now wants to know it
still works — and that is precisely why the refusal has to be plain rather
than softened into a partial procedure. A test suite that only ever
"checks a few things by clicking around" is not what the rest of this
skill means by a test, and presenting a browser click-through as the same
thing would teach the reader a false confidence that is worse than knowing
nothing: a thing this skill's own "shape, before the steps" section in
`SKILL.md` warns against directly.
