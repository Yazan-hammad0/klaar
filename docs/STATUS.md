# Status, 25 December 2026

## What Klaar is now
A home-screen web app for the Dutch CBR car theory exam, in English. Free. Optional account to keep progress. Driving only.

**Name, decided 24 December:** the app is **Klaar Drive**; **Klaar** stays the main brand. Driving first. Inburgering comes later under its own name.

- Live: https://yazan-hammad0.github.io/klaar/
- Users: a few friends, who know it is unfinished.
- Four tabs: Today, Learn, Practice, Exams.
- Mock exam follows the CBR format: 50 questions, 30 minutes, pass with 44.

## Branches
| Branch | What it is | State |
|---|---|---|
| `look/app` | The new look in the real app, first stage: Today, Learn, Priority as a guided drive, questions in words, the result. Holds `fix/lost-progress` and `look/a2`. See [LOOK-APP.md](LOOK-APP.md) | **Not merged, not released.** The founder plays it first. 21 of the 40 maps in the Priority questions are set in the street, the other 19 stay flat ([why](LOOK-APP.md#questions-in-the-street)). The Priority lesson is three rides; the new situations in `js/ride.js` with `review: true`, and all its one-line whys, wait for review. Answers of about 90 questions were reworded so that their form gives nothing away; the wrong answers are new wording and should be read by the same person. 18 questions kept their old "Only" answers because their source (ANWB, RDW, CBR, the ADAS list, wetten.overheid.nl) did not open: check those too |
| `fix/lost-progress` | A running mock exam survives closing the app, and eight smaller bugs. Starts from `fix/walkthrough`, so merge that one first | **Not merged** |
| `look/a2` | Look A with a new way of drawing: one scene in a modern Rotterdam street in three moods (`look/a2/`), and a playable test drive of about a minute with three decisions (`look/a2/drive/`). Three more places as small packs, no questions yet (`look/a2/places/`): roundabout, shopping street, 30 zone. Tools in `look/studio/`. See [LOOK-A2.md](LOOK-A2.md) | **Not merged.** The founder drove it on 25 December and chose live 3D. Since then: real speeds with a meter, the light chosen at the start, a new tram and an ordinary neighbourhood, which he found much better and smoother. Then: a clear morning, the misty one as a fourth choice, and more kinds of people. He tries that next |
| `look/a` | Look A, "The road is the app": seven connected screens in `look/`, apart from the app. See [LOOK-A.md](LOOK-A.md) | **Not merged.** A design to choose from, made from `fix/walkthrough` |
| `fix/walkthrough` | The problems from walking through as new people: exchange steps before an exam plan, Priority in four parts, Done only after 8 of 10 | **Not merged** |
| `feature/tester-feedback` | A "Confusing?" button on every screen, for testers without an account | Merged into `main` on 24 December |
| `feature/where-did-you-drive` | The short setup asks where you have driven and whether your licence can usually be exchanged | Merged into `main` on 24 December |
| `feature/check-all` | One command for every test and a picture of every screen: `python3 tests/all.py` | Merged into `main` on 24 December |
| `feature/whats-different` | "What's different here", a short first path for people who drove abroad; five new steps on bikes, plates and bridges; the licence plan page uses the country from setup | Merged into `main` on 24 December |
| `fix/first-testers` | Small fixes from walking through as three new people | Merged into `main` on 24 December |
| `main` | What is live, version `b221c196fe` | Includes both nights, `fix/screenshots-2026-12-24`, `brand/klaar-drive`, `fix/small-2026-12-24`, `feature/where-did-you-drive`, `feature/check-all`, `feature/whats-different`, `feature/tester-feedback` and `fix/first-testers` |
| `fix/small-2026-12-24` | New address for the standard glass source; no language row on the install page while there is one language. alcoholinfo.nl now answers 401 to every script, so `tests/links.py` still reports that link: open it by hand | Merged into `main` on 24 December |
| `brand/klaar-drive` | The name Klaar Drive, the F1 claim cited to RVV 1990, sign codes out of the Signs text | Merged into `main` on 24 December |
| `fix/screenshots-2026-12-24` | Signs taught before they are asked, Next button, chips, town sign picture, shorter Profile | Merged into `main` on 24 December |
| `night/2026-12-24` | Breakdown and crash lessons, more questions released, pictures fixed | Merged into `main` on 24 December |
| `domain/useklaar` | useklaar.nl addresses, `CNAME`, privacy and terms text. Has `main` merged in (24 December) | **Not merged. On hold until you say.** Merging moves the live site at once. It still says Klaar in places, so it needs `main` merged in and checked for the name first |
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

## Where did you drive, live since 24 December
- The short setup first asks "Have you driven before?". For another country it asks which one, from a searchable list, and then only the questions that country needs: 185 days, an earlier Dutch licence, the 30% ruling.
- The answer says "usually", with the steps and the RDW links, or "You need the Dutch exams". Rules, countries, sources and the reading date (24 December) are in `js/exchange.js`. Recheck them before changing anything there.
- The country is kept on the phone only. Old saved answers to "Have you driven before?" still count.
- Family under the 30% ruling: the RDW pages do not mention it. It comes from the Dutch regulation (BWBR0008041, article 2), and the screen says so.
- The licence plan page on Today still asks its own, rougher question on `main`. Fixed since. No rules for other countries.
- `tests/exchange.py` timed out when the whole file ran. Clearing storage also removed the service worker; the next page installed a new one, every open tab reloaded for it, and an older tab saved its empty state over the next person's. The test now closes the earlier tabs first. The app was not at fault.

## Confusing?, live since 24 December
- A button in the header, and at the foot of setup and the install page (they cover the header). One tap on a reason sends the screen name or question number and the reason to GoatCounter, also with counts off, like a question report. Read them at klaar.goatcounter.com: paths start with `confusing/`.
- It never sends the text on the screen, which can hold a name or a country. No free text: that would need a place that is allowed to hold personal data. "Write a note" opens the phone's own share sheet instead.
- Offline it says it was not sent. The "Driving licence" label in the header is hidden on phones to make room.

## The name Klaar Drive, live since 24 December
- "Klaar Drive" in page titles, the manifest, the home screen title, share tags, install steps, share text, the welcome page, and the first mention in terms and privacy. The `klaar` logo and the lines where the app talks as itself keep the brand name.
- Storage keys, the backup format, database fields, the repo and the web addresses are unchanged, so saved progress and old backups keep working.
- The overtaking sign (F1) claim now cites RVV 1990, bijlage 1: "Verbod voor motorvoertuigen om elkaar onderling in te halen". A bicycle is not a motor vehicle in that law, so cyclists may still be passed. The text was read from the government's open data copy (version of 1 July 2026), because wetten.overheid.nl turns automated visitors away.
- A phone that already has the app keeps the old label under its icon.
- Tests run on 24 December: security, smoke, learning, pwa, bank, a11y and `rls_live` pass. `links` finds one link that now answers 401, the standard glass source on alcoholinfo.nl (also on `main`): open it in a browser, and replace it if it asks for a password there too.

## Screenshot fixes, live since 24 December
- Signs is now three lessons: Signs, Ban and order signs, Warning and road signs. Every sign practice asks about is shown in its lesson, and `tests/bank.py` fails if one is not. 180 lesson steps, 435 questions, 6 held back.
- After an answer, Next stays above the tab bar (checked at 390x844 and 375x667).
- The streak and level chips fade only when they overflow. The town sign picture has its signs on the grass.
- Profile went from 2.6 screens to 1.3: share, backup, anonymous stats and start again are in a closed "More". Delete account stays under "Your account".
- No swipe hint on a lesson's last step. The procession lamps question is now a situation and keeps its id, so saved progress stays. Other questions that copy their lesson are listed in [CONTENT.md](CONTENT.md).
- Tests run: security, smoke, learning, pwa, bank, a11y, links and `rls_live` (both throwaway accounts deleted).

## Domain
The nameservers switched to Cloudflare on 24 December. At 01:24 `useklaar.nl` pointed at GitHub ("not found" until the merge), `benklaar.nl` redirected to it, and GitHub's verification `TXT` record was publicly visible. `useklaar.nl` and `benklaar.nl` are both verified in GitHub account settings since 24 December. The domain move was put on hold while the name was open. The name is now decided; the move stays on hold until you say. Some resolvers still held the old `benklaar.nl` answer. See [DOMAIN.md](DOMAIN.md).

## Works, and tested in headless Chrome at iPhone size
Lessons, practice, mock exams, offline start, light and dark, home-screen layout, backup and restore, account sign-up, sync, sign out, delete account, password reset screens (against the live Supabase project), and that one account cannot read or change another's row (`tests/rls_live.py`, `tests/security.py`).

## One command for everything, since 24 December
- `python3 tests/all.py` runs every test that is safe to run and walks through the app as three new people (India, Germany, never drove), light and dark. Pictures land in `screenshots/`, with an `index.html`. CI runs the walk too.
- The walk answers questions without caring if they are right. It fails on a page error, a screen that scrolls sideways or a screen that does not come. It does not judge how a screen looks: that is what the pictures are for.
## What's different here, live since 24 December
- Someone who drove abroad gets one short path first: 12 steps, then 10 questions. Seven steps come from the Priority and Speed limits lessons; five are the new lesson "Bikes, plates and bridges", which everyone gets. After the path that lesson counts as done, Priority and Speed limits do not.
- New: fatbikes and e-bikes, wide cargo bikes, speed pedelecs, plates under signs, opening bridges. 9 questions. In all: 185 steps, 444 questions, 6 held back. Sources in [CONTENT.md](CONTENT.md).
- It states Dutch rules only and says nothing about any other country.
- Left out: how to drive in a bicycle street (fietsstraat). No official page with the rule could be read.
- The licence plan page answers from the country given in setup and no longer asks. An old answer there still counts.
- The path is `LESSON_PATHS` in `js/lessons.js`. `tests/learning.py` walks it; `tests/bank.py` checks its steps and questions exist.
## Small fixes for the first testers, live since 24 December
- After the last question of a topic there is one result card. Before, the "right today" card came first and said nearly the same.
- After a finished topic, Practice opens on its picker. Before, it reopened the last question, already answered.
- `tests/smoke.py` checks both, and fails on the old version.

## Walkthrough problems, on `fix/walkthrough`
- A licence that can usually be exchanged gets no exam date, countdown or plan in setup or on Today. Today shows the exchange steps and one choice, "I want to practise anyway". After that, practice works as for everyone and only an exam date the person types counts down.
- The Priority lesson (18 steps) is now four: Priority (6), roundabouts and lights (4), special manoeuvres (4), crossings and buses (4). Each is followed by its own questions. Question ids did not change. Whoever finished the old lesson has all four marked as read.
- Learn says Done only when at least 8 of the last 10 answers in a lesson are right, else Read, with its questions offered again. It is worked out from saved answers, so older progress can go from Done to Read.
- "Confusing?" sends with anonymous counts off. The sheet and the privacy page now say so.

## Lost progress, on `fix/lost-progress` (25 December)
- A running mock exam is written down after every answer. Opening the app again goes on with it, or shows the result once when its time is over. Time that runs out on another screen shows the result too. A new setup in the middle leads back to the exam.
- A question report made offline says it was not sent. The setup stays behind the sign-in form, also after a reload. The name screen says that an account saves the name too.
- An exam date that is not a date no longer empties Today, and a date that has passed is refused. Today starts a new day when the app stays open. A double tap in the quick check counts once.
- Tests: `tests/exam.py` and `tests/setup.py`. Both fail on `fix/walkthrough`.
- Known and left: a short message (toast) is hidden while the setup is open. Two open tabs still share one saved progress, and the last one to save wins.
- `store/app` has its own version of most of these fixes, as text edits in `store/build.mjs`. When this branch reaches it, take those edits out and let `store/web/native.js` leave the exam to `js/app.js`. The store build stops with an error until then.

## Not tested
A real iPhone or Safari, VoiceOver, updating an installed app, delivery of a real email and tapping its link.

## Not built
Payments, sending push notifications, Arabic (written but switched off), inburgering (archived).

## Waiting on a person
See [LAUNCH.md](LAUNCH.md).
