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
| `main` | What is live, version `1b4180d59b` | Includes the work of both nights (`night/2026-12-23`, `night/2026-12-24`) |
| `fix/screenshots-2026-12-24` | Signs taught before they are asked, Next button, chips, town sign picture, shorter Profile, one question rewritten (see below) | **Not merged.** Ready for your review |
| `night/2026-12-24` | Breakdown and crash lessons, more questions released, pictures fixed | Merged into `main` on 24 December |
| `domain/useklaar` | useklaar.nl addresses, `CNAME`, privacy and terms text. Has `main` merged in (24 December) | **Not merged. On hold: the name may change.** Merging moves the live site at once |
| `domain/move-notice` | One news card warning users before the move | **Not merged** |
| `privacy/google-smtp` | Privacy text for sending with Gmail | **Not merged.** Replaced by the text on `domain/useklaar` if you move to Workspace |

## Added overnight, now live
- 161 lesson steps (was 109), 428 questions (was 406), 14 held back from practice (was 75). See [CONTENT.md](CONTENT.md).
- Mock exam: mark and jump between questions, practise what you missed. Readiness fades with age. See [LEARNING.md](LEARNING.md).
- Licence steps for newcomers, what the readiness number means, 44px tap targets.
- Sign out clears phone copies and other tabs; restore survives the next sync. See [SECURITY.md](SECURITY.md) and [PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md).
- The app starts from its own cache; an update can no longer leave it half old, half new.

## Added on 24 December, now live
- 170 lesson steps (was 161), 435 questions (was 428), 6 held back from practice (was 14). See [CONTENT.md](CONTENT.md).
- Lessons and questions on a breakdown (motorway, tunnel) and after a crash.
- The right answer is the shortest option in 26% of questions (was 36%).
- All 300 pictured questions re-checked; the mismatches fixed.
- A second model reviewed the new content against the source pages; its findings are applied.
- Tests run: security, smoke, learning, pwa, bank, a11y, links. `rls_live` was not run: it creates accounts on the live database, and nothing on this branch touches accounts or access rules.

## On `fix/screenshots-2026-12-24`, not live yet
- Signs is now three lessons: Signs, Ban and order signs, Warning and road signs. Every sign practice asks about is shown in its lesson, and `tests/bank.py` fails if one is not. 180 lesson steps, 435 questions, 6 held back.
- After an answer, Next stays above the tab bar (checked at 390x844 and 375x667).
- The streak and level chips fade only when they overflow. The town sign picture has its signs on the grass.
- Profile went from 2.6 screens to 1.3: share, backup, anonymous stats and start again are in a closed "More". Delete account stays under "Your account".
- No swipe hint on a lesson's last step. The procession lamps question is now a situation and keeps its id, so saved progress stays. Other questions that copy their lesson are listed in [CONTENT.md](CONTENT.md).
- Tests run: security, smoke, learning, pwa, bank, a11y, links and `rls_live` (both throwaway accounts deleted).

## Domain
The nameservers switched to Cloudflare on 24 December. At 01:24 `useklaar.nl` pointed at GitHub ("not found" until the merge), `benklaar.nl` redirected to it, and GitHub's verification `TXT` record was publicly visible. `useklaar.nl` and `benklaar.nl` are both verified in GitHub account settings since 24 December. The domain move is on hold because the name may change. Some resolvers still held the old `benklaar.nl` answer. See [DOMAIN.md](DOMAIN.md).

## Works, and tested in headless Chrome at iPhone size
Lessons, practice, mock exams, offline start, light and dark, home-screen layout, backup and restore, account sign-up, sync, sign out, delete account, password reset screens (against the live Supabase project), and that one account cannot read or change another's row (`tests/rls_live.py`, `tests/security.py`).

## Not tested
A real iPhone or Safari, VoiceOver, updating an installed app, delivery of a real email and tapping its link.

## Not built
Payments, sending push notifications, Arabic (written but switched off), inburgering (archived).

## Waiting on a person
See [LAUNCH.md](LAUNCH.md).
