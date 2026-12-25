# The store apps

What was built, what the stores ask, and what a strict reviewer would say. How to build: [../store/README.md](../store/README.md). Texts, forms and choices: [store/TEXTS.md](store/TEXTS.md), [store/PRIVACY.md](store/PRIVACY.md), [store/SUBMISSION.md](store/SUBMISSION.md), [store/AGE.md](store/AGE.md).

Nothing is registered, submitted or signed.

## What is in the app that is not on the website

| | iPhone and iPad | Android |
|---|---|---|
| Navigation | The system's own tab bar, swipe from the edge to go back | The system's back button: closes the sheet, then the sub-screen, then goes to Today, then leaves |
| On the phone | Widgets: small, medium, three for the lock screen. Live Activity for the mock exam | Shortcuts on the app icon |
| Start by voice or search | App Shortcuts: "Start 10 questions", "Start a mock exam" | |
| Reminders | Made on the phone. Asked after the first finished topic, explained first. Time and off switch in the profile | The same |
| Feel | Haptics, share sheet, launch picture that turns into the opening | The same |
| Reading | Follows Dynamic Type, dark mode, VoiceOver labels | Follows font size and dark mode |

**Left out of the apps:** the home-screen banner, the install guide, the service worker, the update card, remote news, usage counts, the switched-off Arabic, the switched-off inburgering screens and exams, the switched-off question writing by an AI, the welcome page.

**What stays of inburgering:** the storage key `civic` in saved progress, so a backup or account from the website keeps its data, and unused style rules with that name in `css/app.css`. Nobody can see or open either. `store/driving.mjs` does the cutting. The build stops if text about inburgering, integration exams or AI question writing is still in a script or page.

## Choices and why

- **One web view that moves between four native tabs.** Four web views would each need their own copy of the progress and could overwrite each other. The tab bar is real: iPad puts it at the top, VoiceOver reads it as tabs, and it takes on the look of the iOS version.
- **No native push between screens.** The next screen does not exist until the page draws it, so a native push would slide in an empty view. Going back uses a picture of the old screen that slides away over the real one below, which looks and feels like the system's. The slide runs once you lift your finger. It does not follow the finger.
- **News does not come from the internet in the apps.** News is data, not code, so 2.5.2 would allow it. But text that can change after review is a risk without much gain, and it means the app contacts nobody at start.
- **Xcode project from text** (XcodeGen), see store/README.md.
- **No Android widget.** The task asked for iPhone widgets only.

## What the stores ask

Read on 24 December 2026. Quotes are exact.

### Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ("Last Updated: October 16, 2026")

| Rule | Text | Klaar |
|---|---|---|
| 4.2 | "Your app should include features, content, and UI that elevate it beyond a repackaged website." | The table above. Still the biggest risk |
| 2.5.2 | "Apps should be self-contained in their bundles, and may not read or write data outside the designated container area, nor may they download, install, or execute code which introduces or changes features or functionality of the app, including other apps." | No server address, no remote code. Tested on the built files |
| 3.1.1 | "If you want to unlock features or functionality within your app [...] you must use in-app purchase." | Nothing is sold |
| 5.1.1(i) | A link to the privacy policy in the store and in the app | In the profile, with the apps' own text (`store/web/privacy.html`). **It still has blanks**, and there is no public page with this text yet |
| 5.1.1(ii) | Consent for usage data, "even if such data is considered to be anonymous" | No usage counts in the apps |
| 5.1.1(v) | "If your app supports account creation, you must also offer account deletion within the app." | Profile, Delete account |
| 4.8 | Exempt if "Your app exclusively uses your company's own account setup and sign-in systems." | Own email and password only |
| 2.1(a) | "placeholder text, empty websites, and other temporary content should be scrubbed before submission" | `build.mjs --release` refuses while there are blanks |
| 2.3.7 | "App names must be limited to 30 characters." | 29. A test counts all texts |
| 2.5.16 | "Widgets, extensions, and notifications should be related to the content and functionality of your app." | Exam date, goal, exam timer |
| 2.5.19 | "Don't include any hidden, dormant, or undocumented features in your app" | Switched-off code is cut from the build, and the build stops if its text is still there. The key `civic` stays for saved progress |

From [Apple's upcoming requirements](https://developer.apple.com/support/upcoming-requirements/): "Apps uploaded to App Store Connect must be built with Xcode 26 or later using an SDK for iOS 26", and "Apps without trader status will be removed from the App Store in the European Union (EU)".

### Google Play

| Rule | Text | Klaar |
|---|---|---|
| [Testing](https://support.google.com/googleplay/android-developer/answer/14151465) | "Developers with personal accounts created after November 13, 2023, must run a closed test for their app with a minimum of 12 testers who have been opted in continuously for at least 14 days." | Founder: find 12 people with an Android phone |
| [Target level](https://support.google.com/googleplay/android-developer/answer/11926878) | "Starting August 31 2026: New apps and app updates must target Android 16 (API level 36) or higher" | Targets 37 |
| [Account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) | "provide a web link resource where users can request app account deletion" | Own heading with the anchor `#delete-account` in the apps' policy text. Needs a public page and the contact address |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | Form and privacy policy required | Answers in store/PRIVACY.md |
| [Misleading claims](https://support.google.com/googleplay/android-developer/answer/17006354) | No false claim of affiliation with a government | The description says Klaar is independent and links the official sources |

### GitHub
"Use of the standard GitHub-hosted runners is free and unlimited on public repositories." ([github/docs](https://github.com/github/docs/blob/main/content/actions/reference/runners/github-hosted-runners.md)). `store.yml` uses only `ubuntu-24.04` and `macos-26-intel`, both on that list. If the repo becomes private, macOS minutes cost money.

## Strict review, round 1 (fresh reviewer)

25 December 2026. A new reviewer read Apple's and Google's pages that day and tried to reject the build. This is the first strict round that is written down. The fixes were checked on the built files and in headless Chrome, not on a phone.

| Finding | What changed | What is left, and who |
|---|---|---|
| Apple 2.1(a), would reject: "Paid plan: Coming soon" in the terms | Cut from the terms in the apps | Fill in the blanks: founder. `--release` stops on them |
| Apple 2.5.19: inburgering, integration exams and AI question writing still in the code | Cut (`store/driving.mjs`), and the build stops if the text comes back | Nothing. The key `civic` stays for saved progress |
| Apple 5.1.1(i): the policy in the app contradicted itself | The apps have their own policy text, true for this build | Blanks, the Supabase agreement and backups: founder. A public page with this text: Claude, after your go-ahead |
| Apple 5.2.1: "CBR mock exams" | "Mock exams", and "Driving theory" without the CBR. The CBR is still named where it is a fact: the pass mark, how to book, sources | Nothing |
| Apple 2.2: "the person who told you about Klaar" reads like a test build | "Write a note and ask a friend or your driving instructor" | Nothing |
| Data forms: reports may show the country | Approximate location declared in both forms and in `PrivacyInfo.xcprivacy` | Not verified. Look in GoatCounter's settings: founder |
| Google: account deletion address | Own heading and anchor in the policy text, address explained in SUBMISSION.md | The public page: Claude, after your go-ahead |
| "Your progress stays on your device" was not the whole truth | The policy and the App Store text now name the person's own iCloud backup. On Android backup is switched off | Nothing |
| Review notes said too much (internet, websites, "skip it", the timer) | Now say what the code does | Test account, if accounts stay: founder |
| Accounts: reset mail and the pausing database | Advice: leave accounts out of version 1, with what that takes | Decide: founder |
| 4.2: no native title bar on each screen | Left on purpose: the titles are part of the pages, and a second bar above them would repeat them and take room from the question | Ask Apple in the appointment (question 1) |

## Strict review, round 2 (fresh reviewer)

25 December 2026. A second new reviewer walked through the built app and confirmed the fixes of round 1. The fixes below were checked on the built files and in headless Chrome with a pretend phone, not on a phone.

| Finding | What changed | What is left, and who |
|---|---|---|
| Upload would be refused: `PrivacyInfo.xcprivacy` did not declare file dates, which `@capacitor/filesystem` reads | Added with reason C617.1, as its README asks. [Apple's list](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/nsprivacyaccessedapitypereasons) gives 1C8F.1 for settings shared in an App Group, which we had. The widgets now have their own file with it. The other plugins' READMEs ask for nothing | Only an upload proves it: founder |
| Apple 2.3.10: the privacy page named both stores | "The Klaar Drive app". No text in the iPhone app or the App Store texts names the other platform | Nothing |
| Apple 2.1(a): a running mock exam was lost when the phone closed the app | Kept on the phone after every answer (`store/web/native.js`). Opening the app goes on with it, or marks it once when time is up. Later answers do not count | Try it on a real phone: founder |
| Apple 2.1(a): a question report said "Thank you" while offline | Says it was not sent, like "Confusing?" | Nothing |
| Google's age groups and Apple's age rating | Drafts in [store/AGE.md](store/AGE.md) | Decide: founder |
| Apple 2.5.19: debug text and a code as version, unused counts, languages and speech | Shows the version from `store/app.json`. Cut: the debug text, usage counts, the Arabic language switch and Dutch speech | Style rules for right-to-left text stay in `css/app.css`. Nothing uses them |
| The name "stays on your phone", also with an account | Now says it is saved in the account too | Nothing |
| "Delete everything" left a shared backup file | Shared files are removed then and at every start. Reminders already shown on the phone are removed too, and the widgets are emptied | Nothing |
| Terms: GitHub, and a notice in the app that we cannot give | Both reworded | Have the terms read before launch: founder |
| The shortcut "Start a mock exam" only opened Today for someone who can exchange a licence | Starts the exam | Nothing |

The lost exam, the report while offline and the sentence about the name also exist on the website. They wait for the founder's yes. From round 4, tried on the website in Chrome, these exist there too:
- A new setup during a mock exam opens Today while the exam runs on. The tab bar stays, so the Exams tab leads back to it. If the time runs out on another screen, the result is saved but never shown.
- "I already have an account": closing the form brings the setup back, but reloading the page while the form is open does not.
- Today keeps yesterday's days when the page stays open overnight, unless there is new news.
- A number as exam date in a backup leaves Today empty.
- The setup accepts an exam date that has passed.

## Strict review, round 3 (fresh reviewer)

25 December 2026. A third new reviewer reopened saved exams in many ways, with damaged copies too, and found nothing wrong with them. New:

| Finding | What changed | What is left, and who |
|---|---|---|
| Apple 2.1(a), would reject: start a mock exam, answer nothing, tap the Today widget, and the app opened without a tab bar | Leaving an exam without an answer ends it. Test added | Nothing |
| Google: with text at 200% on a narrow Android phone the profile button was off the screen, and with it privacy and Delete account | The top line wraps. Checked at 360 pixels in Chrome, not on a phone | Look at it on a real Android phone: founder |
| Google: every app must file the financial and health forms | Drafts in [store/AGE.md](store/AGE.md) | File them: founder |
| "10 questions" marked its first question "Mistakes" | It is a mix from the first question on | Nothing |

## Strict review, round 4 (fresh reviewer)

25 December 2026. Tests for these are in `tests/store.py` (`exam_ways_out`, `fourth_screens`, `second_screens`).

| Finding | What changed | What is left, and who |
|---|---|---|
| Would reject: a new setup during a mock exam opened Today with the exam still running, no tab bar and no way back | The iPhone tab bar is hidden only while the exam itself is on the screen, so Exams always leads back to it. A new setup returns to the exam. If the time runs out elsewhere, the result is shown | Nothing |
| "I already have an account" and then back: no setup until a restart | The setup stays open behind the sign-in form | Nothing |
| Today was out of date after midnight | It is drawn again on return and when the date changes, but not during a question, an exam, an open sheet or a date being filled in | Nothing |
| "Start 10 questions" opened Today for someone who can exchange a licence | It starts questions | Nothing |
| Android could start a new exam from an old shortcut when reopened from recent apps | The address is forgotten after use. New phone test `g_shortcutCountsOnce`. It covers the app being made again, not the list of recent apps | Run that test in GitHub Actions after the push. Try recent apps on a real Android phone: founder |
| Review note 4 named the wrong place for the exam date | It says Today, "Add exam date" | Nothing |
| After signing in during setup the widget stayed empty | It is updated at once | See it on a real phone: founder |
| A backup with a number as exam date left Today empty for good | Only a real date is kept, in backups and in saved progress | Nothing |
| The setup accepted an exam date that has passed | "That date has passed. Pick today or a later date." Also on Today | Nothing |

## Strict review, round 5 (fresh reviewer), the last one

25 December 2026. Nothing new above polish. This reviewer would approve the app once the founder's points are done; guideline 4.2 stays a judgement call, and it still needs real phones. Google's pages were not opened this round. Not fixed, on purpose, so the list ends here:

| Polish, for later | Where |
|---|---|
| "Start 10 questions" opens a lesson on a random topic for a new person with a licence that can be exchanged and no lesson done. Round 4 fixed it only for someone who has done lessons | `store/build.mjs`, "ten questions" |
| Coming back to the app draws Your plan again: opened steps close and the page jumps. Caused by the fix for midnight | `store/web/native.js`, `newDay` |
| Swiping back with "Confusing?" open on the privacy page closes the page, not the sheet on top | `store/web/native.js` |
| A double tap on "I don't know" in the quick check counts twice | `js/setup.js`, website too |
| A slow double tap in the setup also answers the next question. Back repairs it | `js/setup.js`, website too |
| Going back within a second of an answer opens the quick check again | `js/setup.js`, website too |

## Found by the test machines after round 5
- **Android, a mistake in the round 4 fix:** hiding an old shortcut's address changed the app's start for good, and Android then lost track of the app: all six tests failed. The address is now hidden only while Capacitor starts, and put back after it (`MainActivity.java`). `tests/store.py` checks the order and the putting back.
- **The exam timer in the Dynamic Island is not proven by a test.** One run shows it there ("29:51"), and nearly every run shows it on the lock screen, but the slow simulator often takes its picture before the island opens. Look at it on a real iPhone before the store text promises it.
- **iPad, dark:** one picture shows Practice chosen while the page still showed Learn, 1.2 seconds after the tap. The next picture is right, so it looks like the slow machine. Try it on a real iPad.
