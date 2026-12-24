# Questions before launch

What the founder still has to answer so the public pages are true. Checked on 24 December 2026 against version `b221c196fe`. The live privacy and terms pages were the same as `main` that day.

**Do not write answers in this file.** The repo is public. Tell Claude Code the answer, and it goes on the page itself only when it is meant to be public. Never fill in a guess.

## The questions

1. **Company name.** What exact name will the KVK register show, and what is the legal form? If your own name is part of it, are you fine with that on a public page?
2. **KVK number.** What is your 8 digit KVK number, once you have it?
3. **Business address.** Which address may be public? If it is your home, ask the KVK what you must show and what else you can use before you answer.
4. **Contact email.** Does `hello@useklaar.nl` receive mail today, and who reads it, how often?
5. **Backups.** Which do you choose: the paid Supabase plan with daily backups, a monthly export you make yourself, or no backups for now? For an export: after how many days do you delete old files?
6. **Unused accounts.** May Klaar delete an account nobody has used for 2 years? If not, after how long?
7. **Emails.** How long do you keep mail people send you, and copies of account mail?
8. **Google.** Will you use Google Workspace for `hello@useklaar.nl`, and have you accepted its Cloud Data Processing Addendum?
9. **Hosting.** Do you agree that the site stays on GitHub Pages after the move, with Cloudflare for the web address only?
10. **Paid plan text.** Shall we take the whole "Paid plan" part out of the terms until there is something to buy? If it stays: what is the price including VAT, is it one-off or per month, what is included, and do you give refunds outside the 14 days?
11. **Supabase agreement.** Have you signed the data processing agreement ([BACKEND.md](BACKEND.md), step 5)?
12. **Legal reasons and age.** Do you agree with the legal bases in [PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md), and should accounts have a minimum age? The data map notes that 16 is the Dutch age for consent, and you can take the theory exam at 16.
13. **GoatCounter.** In its settings, how long are counts kept, is IP storage off, and does it offer a data agreement you can accept?
14. **Legal check.** Who will read the terms and privacy page before strangers use them?

## Every placeholder

Each one is a highlighted `[...]` on a public page.

"Main" is what is live. "Domain" is the branch `domain/useklaar`. The branch `privacy/google-smtp` has exactly the same placeholders as main.

### privacy/index.html

| Exact text | Where on the page | Main | Domain | Question | Why it matters |
|---|---|---|---|---|---|
| `[Company name]` | Who is responsible | 1 | 1 | 1 | People must know who holds their data |
| `[KVK number]` | Who is responsible | 1 | 1 | 2 | Lets people check the company is real |
| `[business address]` | Who is responsible | 1 | 1 | 3 | Same, and it will be public |
| `[contact email]` | Who is responsible, Deleting your account, Your rights, Contact | 4 | 0, it says `hello@useklaar.nl` | 4 | Without it nobody can use their rights |
| `[backup period, for example 7 days]` | How long we keep it | 1 | 1 | 5 | The sentence promises backups that do not exist on the free plan |
| `[2 years]` | How long we keep it | 1 | 1 | 6 | You must say how long you keep data, and then do it |
| `[Confirm before launch.]` | How long we keep it | 1 | 1 | 6 | A note to ourselves on a public page. It goes when 6 is answered |
| `[After the move: Cloudflare Pages, with a link to Cloudflare's privacy policy.]` | Hosting | 1 | 0, already replaced | 9 | The page must name the real host |
| `[Add only after accepting the Cloud Data Processing Addendum in Google Workspace: Google is our processor for this email and handles it for us under that agreement.]` | Where it is stored | 0 | 1 | 8 | True only after you accept it |
| `[how long]` | How long we keep it, emails | 0 | 1 | 7 | Mail holds personal data too |

That is 11 highlighted texts on main and 8 on the domain branch.

### terms/index.html

| Exact text | Where on the page | Main | Domain | Question | Why it matters |
|---|---|---|---|---|---|
| `[Company name]` | Who we are, Fair use | 2 | 2 | 1 | Says who the agreement is with, and who owns the content |
| `[KVK number]` | Who we are | 1 | 1 | 2 | Lets people check the company is real |
| `[business address]` | Who we are | 1 | 1 | 3 | Same, and it will be public |
| `[contact email]` | Who we are, Mistakes in the content, Your 14-day right to withdraw, Contact | 4 | 0, it says `hello@useklaar.nl` | 4 | People need a way to reach you |
| `[price]` | Paid plan, Price | 1 | 1 | 10 | No price has been decided |
| `[one-off / per month]` | Paid plan, Price | 1 | 1 | 10 | Changes what people agree to |
| `[What the paid plan includes.]` | Paid plan, Price | 1 | 1 | 10 | Changes what people agree to |
| `[Refund policy outside the withdrawal period, if any.]` | Paid plan, Refunds | 1 | 1 | 10 | A promise you would have to keep |

That is 12 highlighted texts on main and 8 on the domain branch.

## Where the privacy page and the app disagree

Compared line by line with `js/stats.js`, `js/sync.js`, `js/backend.js`, `js/config.js`, `js/exchange.js`, `js/setup.js` and the "Confusing?" sheet in `js/app.js`. Nothing here is changed yet: these are app and page changes that need their own branch and release.

### Fix before strangers use Klaar

| # | The page says | What is true | Who fixes it |
|---|---|---|---|
| 1 | Supabase stores data "under a data processing agreement" | It is not signed | Founder signs it |
| 2 | "Supabase's backups are overwritten within [...]" | The free plan makes no backups ([INCIDENT.md](INCIDENT.md)) | Founder answers 5, Claude Code rewrites the line |
| 3 | After deleting an account, everything is removed "straight away" | Supabase's sign-in log can keep the email and IP address, because **Delete account** does not clear it. Its request logs can keep the IP address for a while | Founder turns the log off ([SECURITY.md](SECURITY.md), step 5), Claude Code rewrites the line |
| 4 | An account stores "sign-in times and the technical data needed to keep you signed in" | That includes your IP address and browser type. The page should say so | Claude Code |
| 5 | An account stores your progress, daily goal, exam date and "whether you hold a licence from another country" | It stores whether you have driven before or abroad, not whether you hold a licence. It also stores when you want your licence and how you like to learn. Accounts from older versions can also hold a Dutch level, the date someone moved here, why they came, and an old answer about where their licence is from | Claude Code |
| 6 | The country is "not saved in your account and not in a backup" | True for the country picked now. The older answer in row 5 ("EU" or not) can still be in both | Claude Code |

### Smaller

| # | The page or app says | What is true | Who fixes it |
|---|---|---|---|
| 7 | Reports send "the question number and the reason" | Also the topic and the first 80 characters of our own question text, and the screen size. Browser and country come along, as with every count. "Confusing?" also names the topic on a lesson or question | Claude Code |
| 8 | The phone keeps your answers, progress, exam date and name | With an account it also keeps your email and sign-in keys. After a restore or an account switch it keeps a copy of the earlier progress | Claude Code |
| 9 | Open your profile and tap **Delete everything on this phone**, or **Save backup** | Both are in the profile under **More** | Claude Code |
| 10 | "Your email is not checked" | True only while "Confirm email" is off in Supabase. Change the page in the same step. The domain branch already does | Claude Code |
| 11 | "No selling or sharing of data" | Supabase, GoatCounter and GitHub do handle data for Klaar. Both waiting branches have a better line | Claude Code |
| 12 | In the app, the name question in **Change my level and goals** says "It stays on your phone" | If you are signed in, the name is saved in your account too. The privacy page has this right | Claude Code |

### Checked and correct

- Without an account, progress is not sent anywhere.
- The country picked in setup stays in `klaarLicenceCountry` on the phone. It is not in the synced progress or the backup file.
- Counts are off until someone switches them on. Unticked in setup means off.
- A crash sends the file, line and version, and only with counts on.
- "Confusing?" sends the screen name or question number and the reason, never what was typed or what is on the screen. "Write a note" opens the phone's own share sheet; Klaar receives nothing.
- Accounts go to one Supabase address only, and the page's security policy allows no other place than that, GoatCounter and the site itself.

### Could not be checked

- Anything in the Supabase, GoatCounter or Google dashboards. Statements about them come from our own documents.
- GoatCounter's own claims (no IP address stored, no code that follows you). Its site could not be reached from here.
- Whether the texts are enough under the law. This is not legal advice.
