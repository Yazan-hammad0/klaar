# Status, 23 December 2026

## What Klaar is now
A home-screen web app for the Dutch CBR car theory exam, in English. Free. Optional account to keep progress. Driving only.

- Live: https://yazan-hammad0.github.io/klaar/
- Users: a few friends, who know it is unfinished.
- Four tabs: Today, Learn, Practice, Exams.
- Mock exam follows the CBR format: 50 questions, 30 minutes, pass with 44.

## Branches
- `main` is what is live.
- `factcheck/2026-12-23` holds source and wording corrections from a check of all 407 driving questions. **Not merged.**
- `privacy/google-smtp` names Google as the sender of account emails. **Not merged.** Merge it when email sending is set up.

Content round of 23 December (not released yet: `release.py` has not been run): lesson steps for 61 held-back questions, 22 new questions. 14 questions are still held back. Details in [CONTENT.md](CONTENT.md).

## Works, and tested in headless Chrome at iPhone size
Lessons, practice, mock exams, offline start, light and dark, home-screen layout, backup and restore, account sign-up, sync, sign out, delete account, password reset screens (against the live Supabase project), and that one account cannot read or change another's row (`tests/rls_live.py`, `tests/security.py`).

## Not tested
A real iPhone or Safari, VoiceOver, updating an installed app, delivery of a real email and tapping its link.

## Not built
Payments, sending push notifications, Arabic (written but switched off), inburgering (archived).

## Waiting on a person
See [LAUNCH.md](LAUNCH.md).
