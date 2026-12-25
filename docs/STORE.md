# The store apps

What was built, what the stores ask, and what a strict reviewer would say. How to build: [../store/README.md](../store/README.md). Texts, forms and choices: [store/TEXTS.md](store/TEXTS.md), [store/PRIVACY.md](store/PRIVACY.md), [store/SUBMISSION.md](store/SUBMISSION.md).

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

**Left out of the apps:** the home-screen banner, the install guide, the service worker, the update card, remote news, usage counts, the switched-off inburgering and AI code, the welcome page.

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
| 5.1.1(i) | A link to the privacy policy in the store and in the app | In the profile. **The policy still has blanks** |
| 5.1.1(ii) | Consent for usage data, "even if such data is considered to be anonymous" | No usage counts in the apps |
| 5.1.1(v) | "If your app supports account creation, you must also offer account deletion within the app." | Profile, Delete account |
| 4.8 | Exempt if "Your app exclusively uses your company's own account setup and sign-in systems." | Own email and password only |
| 2.1(a) | "placeholder text, empty websites, and other temporary content should be scrubbed before submission" | `build.mjs --release` refuses while there are blanks |
| 2.3.7 | "App names must be limited to 30 characters." | 29. A test counts all texts |
| 2.5.16 | "Widgets, extensions, and notifications should be related to the content and functionality of your app." | Exam date, goal, exam timer |
| 2.5.19 | "Don't include any hidden, dormant, or undocumented features in your app" | Switched-off code is cut from the build |

From [Apple's upcoming requirements](https://developer.apple.com/support/upcoming-requirements/): "Apps uploaded to App Store Connect must be built with Xcode 26 or later using an SDK for iOS 26", and "Apps without trader status will be removed from the App Store in the European Union (EU)".

### Google Play

| Rule | Text | Klaar |
|---|---|---|
| [Testing](https://support.google.com/googleplay/android-developer/answer/14151465) | "Developers with personal accounts created after November 13, 2023, must run a closed test for their app with a minimum of 12 testers who have been opted in continuously for at least 14 days." | Founder: find 12 people with an Android phone |
| [Target level](https://support.google.com/googleplay/android-developer/answer/11926878) | "Starting August 31 2026: New apps and app updates must target Android 16 (API level 36) or higher" | Targets 37 |
| [Account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) | "provide a web link resource where users can request app account deletion" | The privacy page explains it. Needs the contact address |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | Form and privacy policy required | Answers in store/PRIVACY.md |
| [Misleading claims](https://support.google.com/googleplay/android-developer/answer/17006354) | No false claim of affiliation with a government | The description says Klaar is independent and links the official sources |

### GitHub
"Use of the standard GitHub-hosted runners is free and unlimited on public repositories." ([github/docs](https://github.com/github/docs/blob/main/content/actions/reference/runners/github-hosted-runners.md)). `store.yml` uses only `ubuntu-24.04` and `macos-26-intel`, both on that list. If the repo becomes private, macOS minutes cost money.
