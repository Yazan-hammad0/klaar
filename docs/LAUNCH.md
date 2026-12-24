# Launch list

"Launch" means strangers can find and use Klaar Drive. This is the one list of what is done, what is left and who does it. Every session updates it.

Last updated: 24 December 2026.

**Who:** Founder (accounts, money, signatures, a real phone), Claude Code (this repo), Claude in chat (talks you through a form or a dashboard, helps with wording; it cannot change the repo).

| | Goal | Status |
|---|---|---|
| R1 | Finished work merged and live | Four branches live as `b221c196fe`. Walkthrough fixes in progress |
| R2 | App on useklaar.nl | Branch ready to finish, not merged. Domains reported set up |
| R3 | hello@useklaar.nl works | Not set up |
| R4 | Privacy, terms, Supabase agreement | Drafts live with open placeholders. Not signed |
| R5 | Tested on a real iPhone | Not done. The test is written |
| R6 | A look nobody else has | Three looks in progress, none chosen |
| R7 | On Google Play, then the App Store | In progress, nothing submitted |

## The founder's next steps, in order

1. Do the [iPhone test](IPHONE-TEST.md), 15 minutes. Nothing else has to be ready first.
2. Answer the [questions](LAUNCH-QUESTIONS.md). Start with the ones that need no company yet: 4 to 9 and 13.
3. Register with the KVK. The company name, the Supabase agreement and the store accounts may depend on it.
4. Set up the mailbox (R3). It has waiting times of up to 72 hours, so start early.
5. Say when the moving notice may go out (R2).

## R1. Finished work merged and live

Status: `feature/whats-different`, `fix/first-testers`, `feature/check-all` and `feature/tester-feedback` are merged and live since 24 December. The live site serves `b221c196fe` (checked).

| Left | Who |
|---|---|
| Finish `fix/walkthrough`: exchange steps first for people who can swap, Priority in shorter parts, "Done" only after 8 of 10 right, "Confusing?" wording. In progress, not merged | Claude Code |
| Look at the pictures and say yes to the merge | Founder |
| Merge this branch, `launch/prep` (documents only, no release needed) | Founder says yes, Claude Code merges |
| Protect `main` on GitHub ([SECURITY.md](SECURITY.md), step 6). Checked 24 December: not on yet. Secret scanning and push protection are on | Founder |

## R2. App on useklaar.nl

Status: `useklaar.nl` and `benklaar.nl` are at Cloudflare and verified with GitHub (reported by the founder). `domain/useklaar` is **not merged**, and merging it moves the live site at once. Steps, conflicts and checks: [DOMAIN.md](DOMAIN.md).

Progress on a phone does **not** move to the new address by itself. People need an account or a backup file first.

| Left, in order | Who |
|---|---|
| Say the move may start, and how long the notice stays up (suggested: two weeks) | Founder |
| Merge `domain/move-notice`, then check the card on a phone | Claude Code, then founder |
| Tell the friends who use Klaar directly | Founder |
| R3 done, because the new pages name `hello@useklaar.nl` | Founder |
| Supabase: allow `https://useklaar.nl/` as a redirect address, keep the old one | Founder, with Claude in chat |
| Finish the branch ([what it still needs](DOMAIN.md#what-the-branch-still-needs)) and run every test | Claude Code |
| Merge. **The site moves now** | Founder says yes, Claude Code merges |
| Pages settings show the domain, **Enforce HTTPS** on, Supabase Site URL changed | Founder |
| Run the checks in [DOMAIN.md](DOMAIN.md), and see that counts arrive in GoatCounter | Claude Code and founder |
| The iPhone test again, on the new address | Founder |
| Social handles: none reserved. Then post the new link | Founder |

Later, not needed for launch: Cloudflare Pages instead of GitHub Pages. It adds security headers (`_headers` is ready).

## R3. hello@useklaar.nl works

Status: no mailbox, no mail records, no account emails to real users. So a learner who forgets a password cannot get a reset link.

| Left, in order | Who |
|---|---|
| Google Workspace for `useklaar.nl`, two-step sign-in, mail records ([DOMAIN.md](DOMAIN.md), step 4) | Founder, with Claude in chat |
| Accept Google's data processing addendum | Founder |
| Send and answer a test mail. Decide who reads the box and how often | Founder |
| Mail sender in Supabase ([DOMAIN.md](DOMAIN.md), step 5), then test a password reset from start to finish on a phone | Founder |
| Put the mail sender on the privacy page: `domain/useklaar` (Workspace) **or** `privacy/google-smtp` (Gmail), never both | Claude Code |
| Turn on "Confirm email" ([SECURITY.md](SECURITY.md), step 3), only after mail works and in the same step as the privacy text | Founder |

## R4. Privacy, terms, Supabase agreement

Status: both pages are live as drafts, with 11 and 12 open placeholders. The privacy page also says a few things that are not true yet. All of it, with the exact questions: [LAUNCH-QUESTIONS.md](LAUNCH-QUESTIONS.md).

| Left | Who |
|---|---|
| KVK registration | Founder |
| Answer the questions, and confirm the legal bases and how long data is kept ([PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md)) | Founder, with Claude in chat |
| Sign the Supabase data processing agreement ([BACKEND.md](BACKEND.md), step 5) | Founder |
| Decide backups: the paid Supabase plan, or a monthly export ([INCIDENT.md](INCIDENT.md)). An export needs one test restore first | Founder decides, Claude Code helps with the export |
| Supabase settings: password length 8, secure password change, sign-in log off, Security Advisor, two-step sign-in ([SECURITY.md](SECURITY.md), steps 4 and 5) | Founder |
| Fill the placeholders and fix the mismatches between the pages and the app | Claude Code |
| Have the terms and the privacy page checked by someone who knows the law | Founder |

## R5. Tested on a real iPhone

Status: **not done**. Everything so far was tested in Chrome at iPhone size, which is not Safari.

| Left | Who |
|---|---|
| Do the [15-minute test](IPHONE-TEST.md) and pass on the results | Founder |
| Fix what fails, one problem at a time | Claude Code |
| Account and password reset on the phone, after R3 | Founder |
| Test again after the domain move, and after a new look. The guide has to be updated first | Claude Code, then founder |

## R6. A look nobody else has

Status: three looks are being made on `look/a`, `look/b` and `look/c`. None is finished or merged.

| Left | Who |
|---|---|
| Finish the three, with pictures in light and dark | Claude Code |
| Choose one | Founder |
| Bring the chosen look to every screen, test it, update the rules in CLAUDE.md, the store pictures and the iPhone test | Claude Code |

## R7. On Google Play, then the App Store

Status: an app project for both is being made on `store/app`, in its own `store/` folder. Not finished, not merged, nothing submitted. The store rules, texts and choices will be in `docs/STORE.md` on that branch.

| Left | Who |
|---|---|
| Finish the app project and the store texts | Claude Code |
| Choose the app ID and answer the other questions in `docs/STORE.md` | Founder |
| Open the developer accounts at Google and Apple. Both cost money: check the price and what they ask from a company first | Founder, with Claude in chat |
| Find testers, if Google's rules ask for them | Founder |
| Put the chosen look in (R6), then test on real phones | Claude Code, then founder |
| Submit to Google Play first, then the App Store. Needs R4: the stores link to the privacy page | Founder |

## Before strangers

Strangers may come when R1 to R5 are done and the backup choice in R4 is made. R6 and R7 can follow.

## Before charging

Nothing here is started. Do not promise a price, a refund or a guarantee before it is.

| Left | Who |
|---|---|
| Business bank account ([RUNBOOK.md](RUNBOOK.md)) | Founder |
| Choose a payment provider and open the account | Founder |
| Payment code (none exists) | Claude Code |
| Price, refunds and withdrawal text in the terms, checked. The privacy page names the payment provider | Founder decides, Claude Code writes |
| A native or expert review of the questions | Founder finds the person, Claude Code applies it |
| What the stores ask for payments inside an app | Claude Code finds out, founder decides |

## Not now

Pass-or-money-back (see [DECISIONS.md](DECISIONS.md)), inburgering bundle, Arabic, push notifications.
