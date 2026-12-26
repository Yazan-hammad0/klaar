# Klaar

Practice for the Dutch CBR car theory exam, one question at a time. A home-screen web app: free, no account needed, works offline.

Live: https://yazan-hammad0.github.io/klaar/

Questions are original and written in the style of the real exams. They are not official CBR material.

## How it's built
No framework and no build step. GitHub Pages serves this folder as-is.

## Where things are
| Folder | What is in it |
|---|---|
| (top level) | `index.html`, `manifest.webmanifest` and `sw.js` must stay here: they are the app's front door. `release.py` stamps a new version |
| `js/` | The app's code and all questions and lessons (see the table below) |
| `css/` | The one stylesheet |
| `archive/` | Things taken out of the app but kept. `archive/inburgering/` is the integration exam, with how to bring it back |
| `icons/` | App icons and `og.png`, the picture shown next to the link when someone shares it |
| `fonts/` | Familjen Grotesk (headings) and Atkinson Hyperlegible Next (reading), open licence. Served from here so no outside font service is contacted |
| `welcome/` | The landing page for people who do not know Klaar yet |
| `privacy/` | The privacy page, linked from the landing page and the profile. Update it whenever the app starts sending or storing something new |
| `terms/` | The terms of use, linked from the landing page and the profile |
| `docs/` | Status, decisions, launch, security and accounts. Start with `docs/README.md` |
| `marketing/` | Messaging, ready-to-post copy, app screenshots and social pictures. Start with `marketing/README.md` |

## The app's files

| File | What it holds |
|---|---|
| `index.html` | Page markup: header (current goal, profile button), four tabs (Today, Learn, Practice, Exams) |
| `css/app.css` | Colours, letters, panels, buttons and every screen on plain ink |
| `css/street.css` | The screens that stand in the street: Today, Learn, the guided lesson, a question in words, the result |
| `js/street.js` | Loads the street once, in your mood, and draws it only when something moves. Without WebGL: still pictures |
| `js/road.js` | What each screen shows in the street, and the road with the lessons |
| `js/ride.js` | The three rides of the guided lesson: every situation with its source, and who is where at every moment |
| `js/guide.js` | The guided lesson: its screen, the order of a ride, your place in it and the result |
| `street/stills/` | The still pictures, made by `look/studio/stills.mjs` |
| `js/content.js` | Question banks, road-sign drawings, glossaries. `EXTRA` holds the sourced questions added in Nov 2026, one question per line; the block right under it adds more, each checked on its page of the RVV booklet |
| `tests/` | `all.py` runs everything below that is safe to run, and `walk.py`: a walk through the app as three new people that saves a picture of every screen in `screenshots/`. `smoke.py`, `exam.py` (a running mock exam is never lost), `setup.py` (setup, exam dates, a new day, offline reports), `learning.py`, `security.py`, `pwa.py`, `exchange.py` (licence exchange), `bank.py` (question bank) and `a11y.py` (accessibility) run in headless Chrome on every push; `links.py` checks by hand that source links still open (it skips wetten.overheid.nl) |
| `js/scene.js` | Questions in the street: reads the `map` of a Priority question and sets the same situation in one of the places. One still per question, drawn when it is needed |
| `js/lessons.js` | Topic lessons: short steps with an animated scene, the rule and why. Shown once before a topic's first questions. Driving: Priority, Signs, Bikes, plates and bridges, Road markings, Speed limits, Distances, Lane use, Stopping & parking, Lights & visibility, Railway crossings, Motorway, Seatbelts, Mobile phones, Alcohol limit, Vehicle condition, Safety, Hazard perception. |
| `js/untaught.js` | Questions practice holds back because their lesson does not teach the fact yet, with the missing fact. Mock exams still use them |
| `js/view.js` | Driver's-eye pictures for hazard-perception questions: the road ahead in perspective, with every object placed in metres. Each question has a `view` spec |
| `js/map.js` | Top-down pictures for driving questions: the junction or road from above, your car marked "You", other road users and arrows for where each one goes. Each question has a `map` spec. Order questions (`kind:"order"`, like the CBR drag question) give road users an `id` and `name` and list the right order in `ans` Spot questions (`kind:"spot"`, the CBR single-drag question) add `spots:[[x, y, name]]` to the map: lettered places to tap, with `c` the right one. Multi questions (`kind:"multi"`) have several right answers in `cs`. |
| `js/glossary.js` | Words to know: every term with its meaning and the logic behind it, one page per goal |
| `js/app.js` | The app: the plan (exam date, readiness, pace, what to do next), feed with spaced repetition, topic drills and teach-first lessons, mock exams, home, journey steps |
| `js/i18n.js` | Language switch (English, Arabic). Arabic is switched off for now (`ARABIC = false`). Translates the screen as text appears, sets `dir="rtl"` for Arabic |
| `js/i18n-data.js` | The Arabic strings, one row `[English, Arabic]` per English string |
| `js/shell.js` | Screen-tall layout for the home-screen app, the "new version" card, service worker registration |
| `js/setup.js` | Step-by-step setup: language, name, driven before, licence from another country, exam dates, a short placement check, time per day, then a plan. Existing users see it once |
| `js/exchange.js` | Whether a licence from another country can usually be exchanged: the rules, the country lists, their sources and the date they were read |
| `js/onboard.js` | Install guide per device and browser; hands over to the setup |
| `js/config.js` | Accounts backend address and public key. Empty means no account features at all. Setup steps in `docs/BACKEND.md` |
| `js/backend.js` | Talks to Supabase (accounts, saved progress) with plain fetch |
| `js/sync.js` | Optional accounts: merges a phone's progress with the account copy, the sign-in sheet, sign out, delete account |
| `js/stats.js` | Anonymous usage counts to GoatCounter (no cookies, no personal data). Site code: klaar (https://klaar.goatcounter.com) |
| `sw.js` | Offline cache |
| `release.py` | Stamps a new version so installed apps show the update card |

Progress lives in the browser's localStorage on each phone (`klaarStateV1`). With an optional account (only once `js/config.js` is filled in) a copy is also saved to Supabase in the EU, and phones that sign in merge their progress. Without an account, progress is never sent anywhere. `js/stats.js` sends anonymous counts (screens, right/wrong per question, lessons finished, mock results) to GoatCounter, only on the live site, and only after they switch it on.

## Making a change
1. Edit the files.
2. `python3 release.py "One line on what's new"` (users see this line in the update card).
3. Commit and push. Pages deploys in about a minute.
