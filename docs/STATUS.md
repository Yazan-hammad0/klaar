# Status, 23 December 2026

## What Klaar is now
A home-screen web app for the Dutch CBR car theory exam, in English. Free. Optional account to keep progress. Driving only.

- Live: https://yazan-hammad0.github.io/klaar/ until `domain/useklaar` is merged, then https://useklaar.nl/ (once DNS is set up).
- Domains useklaar.nl and benklaar.nl are bought. Google Workspace, Cloudflare and social handles are not set up. Steps: [DOMAIN.md](DOMAIN.md).
- Users: a few friends, who know it is unfinished.
- Four tabs: Today, Learn, Practice, Exams.
- Mock exam follows the CBR format: 50 questions, 30 minutes, pass with 44.

## Branches
- `main` is what is live.
- `domain/useklaar` moves the site to useklaar.nl. **Not merged.** Merging it moves the live site at once.
- `domain/move-notice` adds the news card that must go out before that. **Not merged.**
- `privacy/google-smtp` names Google as the sender of account emails (Gmail version). **Not merged.** `domain/useklaar` replaces it.

## Works, and tested in headless Chrome at iPhone size
Lessons, practice, mock exams, offline start, light and dark, home-screen layout, backup and restore, account sign-up, sync, sign out, delete account, password reset screens (against the live Supabase project), and that one account cannot read or change another's row.

## Not tested
A real iPhone or Safari, VoiceOver, updating an installed app, delivery of a real email and tapping its link.

## Not built
Payments, sending push notifications, Arabic (written but switched off), inburgering (archived).

## Waiting on a person
See [LAUNCH.md](LAUNCH.md).
