# Data map (GDPR)

What Klaar holds about people, as the code and setup stood on 23 December 2026. It is the working record behind `privacy/index.html`, not legal advice. **Every legal basis and retention period below is a suggestion that the owner has to confirm.**

## On the person's own phone or browser

Nothing here reaches Klaar unless the person makes an account. Legal basis suggestion (owner to confirm): storage that is strictly needed for what the person asked for, so no consent needed (Telecommunicatiewet 11.7a). Klaar cannot see, export or delete any of it.

| Item (storage key) | What and why | Kept until | Deleted by | Exported by |
|---|---|---|---|---|
| `klaarStateV1` | Answers per question, mock scores, practice days, daily goal, plan ticks, and if typed or picked: first name, exam date, driving background, Dutch level, date of moving to the Netherlands. The app itself | The person removes it | **Delete everything on this phone**, or browser settings. **Start from scratch** clears answers, mocks and streak only | **Save backup** |
| `klaarLicenceCountry` | The country the person's driving licence is from, or that they have none. To say whether it can usually be exchanged | Answering "Never" or "I've had lessons here" later | Delete everything, sign out and remove, switching account | Never: not synced, not in the backup |
| `klaarLicenceSwap` | Why the licence can usually be exchanged: `eu`, `listed`, `dutch`, `ruling` or `family`. To show the right steps on Today | A new answer to the licence questions, or answering "Never" or "I've had lessons here" later | Delete everything, sign out and remove, switching account | Never: not synced, not in the backup |
| `klaarPractiseAnyway` | `1` after "I want to practise anyway" | The same | The same | Never: not synced, not in the backup |
| `klaarExam`, `klaarExamBad` | The mock exam that is running: questions, answers so far, end time. To go on with it after the app was closed. The second is a copy that could not be read | Handing in or stopping the exam, or the first start after its time is over. An unreadable copy stays until the next one | Delete everything, sign out and remove, switching account | Never: not synced, not in the backup |
| `klaarStateBeforeRestore`, `klaarStateBad` | Copy from before a restore, or a save that could not be read. Safety net, no screen reads them | Next restore | Delete everything, sign out and remove, switching account | No |
| `klaarStashV1` | Another account's progress, put aside when someone else signs in. So nothing is lost | That person signs in again | Delete everything, sign out and remove | No |
| `klaarAuthV1` | Sign-in tokens and email address. To stay signed in | Sign out | Sign out, delete account, delete everything | Never in the backup |
| `klaarOwnerV1`, `klaarSyncV1` | Account id, last save time, settings at the last save (can hold the name). Sync | Sign out | Delete everything (sign out keeps the account id so progress is not mixed up) | No |
| `klaarStats`, `klaarLang`, `klaarNudgeV1`, `klaarInstallHint`, `klaarInstallSeen`, `klaarNews`, `klaarNewsSeen`, `klaarGenV1` | Choices, shown-once flags, cached news and questions. Not about the person | Removed by the person | Delete everything | No |
| Session storage `klaarRecover` | Tokens from a reset or confirm link, for that tab only | Used or closed | Closing the tab | No |
| Offline cache (service worker) | App files only, no personal data | Next version | Browser settings | Not needed |
| Backup file | A copy of `klaarStateV1`, made only when asked. Can hold the name | The person's choice | The person | It is the export |

## Accounts (Supabase, West EU, Ireland). Supabase is processor

| Data | Why | Legal basis suggestion (owner to confirm) | Retention suggestion (owner to confirm) | Deletion and export |
|---|---|---|---|---|
| Email address (`auth.users`, `auth.identities`) | Sign in, password reset | Contract, art. 6(1)(b) | While the account exists; delete after 2 years unused | Delete: in the app. Export: SQL below |
| Password, as a one-way hash | Sign in | Contract | Same | Deleted with the account. Not exported |
| Sign-up and sign-in times | Running the account | Contract | Same | Deleted with the account. Export: SQL below |
| Sessions: refresh tokens, IP address, browser type (`auth.sessions`) | Staying signed in, security | Contract, and legitimate interest 6(1)(f) for security | Until sign out or deletion | Deleted with the account |
| Progress copy (`public.progress`, the same content as `klaarStateV1`) | Use on another phone, recovery | Contract | While the account exists | Delete: in the app (cascades). Export: **Save backup** or SQL below |
| Auth audit log (`auth.audit_log_entries`, if database logging is on): action, time, email, IP | Security | Legitimate interest | 30 days | **Not removed by Delete account.** See [SECURITY.md](SECURITY.md), step 5 |
| Platform request logs: IP, path, time | Operating and protecting the service | Legitimate interest | Set by the Supabase plan (short on free). Check | Expire on their own |
| Database backups | Disaster recovery | Legitimate interest | None on the free plan. If Pro or manual exports: 7 days, or one month | Expire or delete the file |

## Other services

| Service | Data | Why | Legal basis suggestion (owner to confirm) | Retention | Deletion and export |
|---|---|---|---|---|---|
| GoatCounter, only after opt-in | Screen views, question right or wrong, lesson and mock results, crash file and line, screen size, browser, country. No cookie, no account link, IP not stored | Fix the hard parts | Consent, 6(1)(a). Withdraw in the profile | Set a limit in GoatCounter settings (suggest 24 months) | Cannot be traced to a person, so no individual export or deletion |
| GoatCounter, question report | Question number, start of the question, chosen reason. Sent even with counts off | Fix a wrong question | Legitimate interest (the person tapped report) | As above | As above |
| GoatCounter, "Confusing?" | Screen name or question number, chosen reason. Sent even with counts off. Never the text on the screen, which can hold a name or a country | Find what confuses people | Legitimate interest (the person tapped it) | As above | As above |
| GitHub Pages (hosting) | IP address and request logs | Serving the app | Legitimate interest | GitHub's | GitHub's process |
| Mail sender (not set up; Gmail or Google Workspace planned) | Email address and reset or confirm mail | Account access | Contract. Needs a processing agreement and a line in the privacy page | Delete sent mail after 30 days | Delete in the mailbox |
| Contact mailbox (address not set) | What people write | Answering them | Legitimate interest, or legal duty for GDPR requests | 1 year after the last message | By hand |
| GitHub issues | Whatever someone posts, publicly, under their GitHub name | Bug reports | Their own choice to post | Until deleted | By the author or a maintainer |

No special category data (article 9) is asked for. There are no ads, trackers or payments.

## Answering a request (within one month)

1. Check the request comes from the account's own address.
2. **Access or copy:** in Supabase, **SQL Editor**, replace the address and send the result privately:

```sql
select u.email, u.created_at, u.last_sign_in_at, p.updated_at, p.data
from auth.users u left join public.progress p on p.user_id = u.id
where u.email = lower('person@example.com');
```

3. **Deletion:** **Authentication**, **Users**, find the address, **Delete user**. The progress row goes with it. Also delete their audit log lines and mails.
4. **Correction:** they can change name, dates and settings in the app. An email change is by hand in the dashboard.
5. Note the date and what was done, outside this repo.

## Open points for the owner

- Confirm every legal basis and retention period, then fill the placeholders in `privacy/index.html`.
- The privacy page says deletion removes data "straight away" and mentions backups. Check the audit log setting and the plan's backups before keeping that wording.
- Sign the Supabase processing agreement ([BACKEND.md](BACKEND.md), step 5).
- Students can be under 16. Decide whether accounts need an age line in the terms (the Dutch age for consent is 16; anonymous counts rely on consent).
