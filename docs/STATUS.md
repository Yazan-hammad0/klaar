# Status, 24 December 2026

## What Klaar is now
A home-screen web app for the Dutch CBR car theory exam, in English. Free. Optional account to keep progress. Driving only.

- Live: https://yazan-hammad0.github.io/klaar/
- Users: a few friends, who know it is unfinished.
- Four tabs: Today, Learn, Practice, Exams.
- Mock exam follows the CBR format: 50 questions, 30 minutes, pass with 44.

## Branches
| Branch | What it is | State |
|---|---|---|
| `main` | What is live, version `dbefd512dc` | Includes the fact check; d43 removed |
| `night/2026-12-23` | Content, learning, UX, security, offline, tests, marketing drafts, docs | **Not merged, not released** |
| `domain/useklaar` | useklaar.nl addresses, `CNAME`, privacy and terms text | **Not merged.** Merging moves the live site at once |
| `domain/move-notice` | One news card warning users before the move | **Not merged** |
| `privacy/google-smtp` | Privacy text for sending with Gmail | **Not merged.** Replaced by the text on `domain/useklaar` if you move to Workspace |

## On the night branch
- 161 lesson steps (was 109), 428 questions (was 406), 14 held back from practice (was 75). See [CONTENT.md](CONTENT.md).
- Mock exam: mark and jump between questions, practise what you missed. Readiness fades with age. See [LEARNING.md](LEARNING.md).
- Licence steps for newcomers, what the readiness number means, 44px tap targets.
- Sign out clears phone copies and other tabs; restore survives the next sync. See [SECURITY.md](SECURITY.md) and [PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md).
- The app starts from its own cache; an update can no longer leave it half old, half new.

## Domain
Cloudflare zones, records and the benklaar redirect are reported set up. The nameserver switch at Porkbun is pending. See [DOMAIN.md](DOMAIN.md).

## Works, and tested in headless Chrome at iPhone size
Lessons, practice, mock exams, offline start, light and dark, home-screen layout, backup and restore, account sign-up, sync, sign out, delete account, password reset screens (against the live Supabase project), and that one account cannot read or change another's row (`tests/rls_live.py`, `tests/security.py`).

## Not tested
A real iPhone or Safari, VoiceOver, updating an installed app, delivery of a real email and tapping its link.

## Not built
Payments, sending push notifications, Arabic (written but switched off), inburgering (archived).

## Waiting on a person
See [LAUNCH.md](LAUNCH.md).
