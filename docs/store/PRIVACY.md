# Privacy answers for both stores

Worked out from what the store build sends, not from what we plan. `tests/store.py` opens the built app and fails if it contacts anything at the start. If the code starts sending something new, change this file, `store/ios/App/App/PrivacyInfo.xcprivacy`, `privacy/index.html` and the forms.

## What leaves the phone

| When | What | To | Tied to a person? |
|---|---|---|---|
| Normal use, no account | Nothing | | |
| Someone makes an account | Email, password (stored as a hash), account id, progress: answers, scores, goal, exam date, and the first name if they typed one | Supabase, Ireland | Yes |
| Someone taps a reason under "Report a problem with this question" or "Confusing?" | Question number and first words, or the screen name; the reason; screen size | GoatCounter | No |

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
| Processed ephemerally | No |

## Not true yet

- `privacy/index.html` has blanks and does not mention the store apps on the website. The card for that exists (`store/web/privacy-app.html`) and is shown inside the app. The public page needs the same card before you submit, because the store links to the public page.
- The Supabase agreement is not signed (docs/BACKEND.md, step 5).
