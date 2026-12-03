# Shape (d) — a phone app

Last reviewed: 2026-12-03

This file is Step 1's shape-detection stop for a phone app, and it is
deliberately short: everything concrete — the actual tier-1/tier-2/tier-3
commands, the Maestro flow syntax, the Expo Go versus standalone-build
distinction — lives one level up at `../phone-app.md`, which already existed
before this file did. Two files with the same basename in different
directories, on purpose: this one answers "is it this shape, and where do I
go next," that one answers "what do I actually run."

## Detection

A Flutter project (`pubspec.yaml`, `lib/main.dart`) or a React Native /
Expo project (`app.json` or `app.config.ts` with an `expo` key, or a plain
React Native manifest with `react-native` in dependencies). If the project
also has a server component with its own database, that server is tested
as whichever of shapes (a)/(b)/(c) it actually is — this shape file covers
only the phone client.

## Composition root

Not applicable in the server sense. The two ideas from every other shape —
a real local data layer, and exactly one faked outside call — still carry
over, applied to the app's own embedded database and its own API client
respectively; see `../phone-app.md`, Tier 1.

## Database engine

The app's own embedded local database — SQLite under Flutter's
`sqflite`/`drift`, or whatever local storage the Expo/React Native app
ships with. Tested for real, never mocked, the same rule as every other
shape: run the checklist repositories "over real in-memory SQLite," not a
fake, the way `plumberg`'s mobile test suite does.

## Login mechanism

Whatever the app's own login flow is — usually a token obtained from the
same backend the server side already talks to. A seeded test account plus
a real login remains the default from `SKILL.md` Step 6; at the device tier
(Tier 3 in `../phone-app.md`), device flows normally run against a real
staging server with a real test account rather than against a faked API —
a deliberate exception stated there, not a contradiction of the rule.

## Where the model call lives

Usually server-side already, reached by the phone app over the same API a
web client would use — in which case it is tested once, on the server
side, under whichever of shapes (a)/(b)/(c) that server actually is, and
the phone app's own tests fake that API the same way they fake any other
outside call. A model call made directly from the device (on-device
inference, or a direct call to a provider from the app itself) is
`unproven — walk before claiming`: nothing in the map covers it.

Read `../phone-app.md` next for the actual commands.
