# Launch checklist

"Launch" means strangers can find and use Klaar. Tick in order.

## Now, for the friends already using it
- [x] Merge `decisions/2026-12-23` (23 December 2026).
- [x] Merge `factcheck/2026-12-23` and remove the unsourced question (23 December 2026).
- [ ] Review `night/2026-12-23`, then run `release.py` and merge it.
- [ ] Domain: follow [RUNBOOK.md](RUNBOOK.md), steps 1 to 5.
- [ ] Privacy text for the mail sender: `domain/useklaar` (Workspace) or `privacy/google-smtp` (Gmail), not both.
- [ ] Set up email sending, then turn on "Confirm email" ([SECURITY.md](SECURITY.md), steps 1 to 3).
- [ ] Protect `main` and switch on secret scanning on GitHub ([SECURITY.md](SECURITY.md), step 6).
- [ ] iPhone test: install, update, offline, VoiceOver, password reset email from start to finish.

## Before strangers
- [ ] KVK registration.
- [ ] Fill every placeholder in `privacy/` and `terms/`, including how long data is kept. Have the terms checked.
- [ ] Sign the Supabase data processing agreement ([BACKEND.md](BACKEND.md), step 5).
- [ ] Domain, then Cloudflare Pages (`_headers` is ready), then email from the domain.
- [ ] Decide backups: paid Supabase plan, or a monthly export ([INCIDENT.md](INCIDENT.md)).
- [ ] A contact address that someone reads.

## Before charging
- [ ] Payment account and payment code (none exists).
- [ ] Price, refunds and withdrawal text in the terms; privacy page covers the payment provider.
- [ ] A native or expert review of the questions.

## Not now
Pass-or-money-back (see [DECISIONS.md](DECISIONS.md)), inburgering bundle, Arabic, push notifications.
