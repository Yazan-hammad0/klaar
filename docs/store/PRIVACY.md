# Privacy answers for both stores

Worked out from what the store build sends, not from what we plan. `tests/store.py` opens the built app and fails if it contacts anything at the start. If the code starts sending something new, change this file, `store/ios/App/App/PrivacyInfo.xcprivacy`, `store/web/privacy.html` (the policy inside the apps) and the forms.

## What leaves the phone

| When | What | To | Tied to a person? |
|---|---|---|---|
| Normal use, no account | Nothing | | |
| Someone makes an account | Email, password (stored as a hash), account id, progress: answers, scores, goal, exam date, and the first name if they typed one | Supabase, Ireland | Yes |
| Someone taps a reason under "Report a problem with this question" or "Confusing?" | Question number, topic and first 80 characters of the question, or the screen name; the reason; screen size; a random number. The phone also sends its IP address and browser type, as with every request | GoatCounter | No name, email or account id. GoatCounter can work out the country and the type of phone |

Usage counts, which the website offers as a choice, are switched off in the store apps and cannot be switched on. Reminders, widgets and the exam timer are made on the phone. No advertising id, no tracking, no other SDK that sends anything.

## Apple: app privacy

"Do you or your third-party partners collect data from this app?" **Yes** (the optional account counts).

| Data type | Linked to the user | Tracking | Purpose |
|---|---|---|---|
| Contact Info, Name | Yes | No | App Functionality |
| Contact Info, Email Address | Yes | No | App Functionality |
| Identifiers, User ID | Yes | No | App Functionality |
| User Content, Other User Content (progress, exam date) | Yes | No | App Functionality |
| Usage Data, Product Interaction (answers and scores in the account copy) | Yes | No | App Functionality |
| User Content, Customer Support (the two reports) | No | No | App Functionality |
| Location, Coarse Location (the country, from the IP address of a report) | No | No | App Functionality. **Unverified:** declare unless GoatCounter's settings show it is off |

Apple lets you leave out optional feedback only if the person's name is shown in the form. Ours is anonymous, so it does not meet that test and is declared.

## Google: data safety

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | Yes, collect. Not share: Supabase and GoatCounter work for us as service providers. **Needs the processing agreements to be true** |
| Is all of the user data encrypted in transit? | Yes, https only |
| Do you provide a way to request that data is deleted? | Yes, in the app: Profile, Delete account. And a web link |
| Name | Collected, optional, app functionality, account management |
| Email address | Collected, optional, account management |
| User IDs | Collected, optional, account management |
| App activity, App interactions (progress and scores) | Collected, optional, app functionality |
| App activity, Other actions (the two reports) | Collected, optional, app functionality |
| Location, Approximate location (the country, from the IP address of a report) | Collected, optional, app functionality. **Unverified:** declare unless GoatCounter's settings show it is off |
| Processed ephemerally | No |

## Why location is in both forms

A report is one request to GoatCounter (`js/stats.js`). The app puts no location in it, but every request shows an IP address and a browser type, and our own website policy says GoatCounter counts include the country and the browser type. We have not looked at GoatCounter's settings, so this is **not verified**.

**Question for the founder:** in GoatCounter, under Settings, does it keep the country (location) and the browser type (User-Agent)? If the country is off, take the location row out of both forms and out of `PrivacyInfo.xcprivacy`. Fill in the blank in `store/web/privacy.html` either way.

## Not true yet

- The policy inside the apps (`store/web/privacy.html`) has blanks: company details, contact address, how long unused accounts are kept, and three facts nobody has confirmed: the Supabase agreement, Supabase backups, and GoatCounter's settings. `build.mjs --release` stops on them.
- The stores link to a public page. The website's `privacy/` describes the website (counts you can switch on, GitHub Pages), so the apps' text needs its own public address, for example `privacy/app/`. That page does not exist yet.
- The Supabase agreement is not signed (docs/BACKEND.md, step 5). The website's policy already says there is one: that sentence is only true after signing.
