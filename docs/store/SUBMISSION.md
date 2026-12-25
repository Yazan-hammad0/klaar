# Submission pack

Nothing here has been registered, uploaded or sent. Texts for the store pages are in [TEXTS.md](TEXTS.md), the privacy forms in [PRIVACY.md](PRIVACY.md).

## Notes for App Review (paste into App Store Connect)

```
Klaar Drive teaches the Dutch traffic rules in English and lets people practise for the Dutch car theory exam.

No sign-in is needed. Every feature works without an account and without internet. All lessons, questions and pictures are inside the app. The app loads no website and downloads no code.

How to see the main parts in three minutes:
1. Open the app. Tap through the short setup, or skip it.
2. Learn, Priority: go through the lesson and answer its questions. After the first finished topic the app explains reminders and asks if you want them. Only then does iOS ask for permission.
3. Exams: start a full mock exam and go to the home screen. The timer shows in the Dynamic Island and on the lock screen (Live Activity). It ends when the exam ends or you leave the exam.
4. Add the Today widget (small, medium, or on the lock screen). It shows the days to the exam, if you typed a date under Profile, and today's goal.
5. Spotlight or Shortcuts: "Start 10 questions" and "Start a mock exam". They are also there when you hold the app icon.

Parts written for iPhone and iPad: native tab bar, edge swipe to go back, haptics, widgets, Live Activity, App Shortcuts, home screen quick actions, local notifications, Dynamic Type.

Accounts are optional and only copy progress to another device. Profile, "Save your progress" creates one. Profile, "Delete account" deletes it in the app. Test account: [email and password, made by the founder just before submitting]

Klaar is independent. It is not connected to the CBR (the Dutch exam body), the RDW or the government. The app and the store page say so. Questions are our own, and each names its source.
```

## Demo video, 60 seconds

Recorded on a real iPhone, no voice needed, short captions in the app's font. No other brand in view.

| Seconds | On screen | Caption |
|---|---|---|
| 0 to 5 | Lock screen with the widget "12 days to your exam". Tap it, the app opens | 12 days to go |
| 5 to 17 | Learn, Priority: a scene plays, the car from the right goes first | One rule at a time |
| 17 to 28 | Aeroplane mode on. A question with a picture from above. Wrong answer, then the reason | You see why. No internet needed |
| 28 to 36 | Say "Start a mock exam in Klaar Drive". The exam opens | Start with your voice |
| 36 to 47 | Two answers, then to the home screen: the timer runs in the Dynamic Island, then on the lock screen | The clock stays with you |
| 47 to 54 | The result, "Practise what you missed" | Then fix what went wrong |
| 54 to 60 | The widget fills to the goal, then the logo's light turns green | klaar |

## Screenshot plan

The pictures from CI show what each screen looks like. Final ones come from the look you choose, at the sizes Apple asks for: one iPhone size with Dynamic Island and the 13-inch iPad are required ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications), read 24 December 2026). The same page says: "Starting in April 2027, screenshots will be required for any app using the iOS 27.1 SDK or later" for iPhone Duo.

| # | Screen | Line above it |
|---|---|---|
| 1 | A lesson scene in the middle of its movement | Dutch traffic rules, in English |
| 2 | A question from above with the reason | See why, every time |
| 3 | Mock exam with the timer in the Dynamic Island | 50 questions, 30 minutes |
| 4 | Home screen with the widget | Know how many days you have |
| 5 | What is different here, for someone who drove abroad | Drove in another country? |
| 6 | Today, in dark | One thing to do next |

Google Play: the same screens from an Android phone without widgets and Dynamic Island, plus the 1024 by 500 picture. Do not show a phone of the other make.

## Five questions for a one-on-one App Review appointment

1. Our lessons and questions are drawn in a web view from files inside the app, with a native tab bar, widgets, a Live Activity and App Shortcuts around it. Is there any part of this build that still reads to you as a repackaged website under 4.2?
2. Our description says Klaar is independent of the Dutch exam body and names it once for that. Is that wording enough under 2.3.7 and 5.2.1, or would you want its name left out?
3. The name is "Klaar Drive: Dutch car theory". Do you see a problem with describing words in the name?
4. The mock exam timer is a Live Activity of 30 minutes that ends with the exam. Is that use fine under 4.5 and the Live Activity guidance?
5. Later we may charge for the app's full content while people can also use the website. What must be in place for people who paid on the website to use it in the app (3.1.1 and 3.1.3(b))?

## Choices only you can make

| Choice | Options | Suggestion |
|---|---|---|
| **App ID.** Can never change after the first upload | `nl.useklaar.drive`, `nl.useklaar.klaardrive`, `nl.useklaar.app` | `nl.useklaar.drive`: leaves room for a second app. You own the domain. Change `appId` in `store/app.json`, nothing else |
| Apple account: yourself or a company | A personal account shows your own name in the store. A company account needs a D-U-N-S number | Company, if it exists before you submit |
| Google account: personal or organisation | A new personal account must first test with 12 people for 14 days | Decide before you register. Start collecting 12 testers either way |
| Trader status (EU law) | Apple shows a trader's address, phone and email in the store. "Apps without trader status will be removed from the App Store in the European Union (EU)" | Needed. Use business details, not your home address |
| Accounts in version 1 | Keep, or leave out | Keep only if password reset works by then. Leaving them out makes the privacy forms almost empty |
| Countries | Netherlands only, or the EU, or all | All: people prepare before they move. The app stays about the Netherlands |
| iPad | Keep, or iPhone only | Keep. It needs a real look on an iPad first |
| Support address | hello@useklaar.nl once it works | |
