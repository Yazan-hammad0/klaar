# Launch checklist

"Launch" means strangers can find and use Klaar. Tick in order.

## Now, for the friends already using it
- [x] Merge `decisions/2026-12-23` (23 December 2026).
- [x] Merge `factcheck/2026-12-23` and remove the unsourced question (23 December 2026).
- [x] Release and merge `night/2026-12-23` (24 December 2026).
- [ ] Domain: follow [RUNBOOK.md](RUNBOOK.md), steps 1 to 5.
- [ ] Privacy text for the mail sender: `domain/useklaar` (Workspace) or `privacy/google-smtp` (Gmail), not both.
- [ ] Set up email sending, then turn on "Confirm email" ([SECURITY.md](SECURITY.md), steps 1 to 3).
- [ ] Protect `main` and switch on secret scanning on GitHub ([SECURITY.md](SECURITY.md), step 6).
- [ ] iPhone test: install, update, offline, VoiceOver, password reset email from start to finish.

## Before strangers
- [ ] KVK registration.
- [ ] Fill every placeholder in `privacy/` and `terms/`, including how long data is kept. Have the terms checked.
- [ ] Sign the Supabase data processing agreement ([BACKEND.md](BACKEND.md), step 5).
- [ ] Move to useklaar.nl (the checklist below).
- [ ] Decide backups: paid Supabase plan, or a monthly export ([INCIDENT.md](INCIDENT.md)).
- [ ] A contact address that someone reads.

## Domain move
Details and exact clicks: [DOMAIN.md](DOMAIN.md). **Merging `domain/useklaar` moves the live site at once**, so tick everything above "Merge" first.

- [ ] Merge `domain/move-notice` and give people time to make an account or save a backup.
- [ ] Both domains on Cloudflare; parking records deleted.
- [ ] Both domains verified in the GitHub account settings.
- [ ] GitHub Pages DNS records for useklaar.nl (DNS only).
- [ ] Google Workspace: `hello@useklaar.nl` receives and sends; MX, SPF, DKIM, DMARC pass.
- [ ] Google data processing addendum accepted.
- [ ] Supabase: custom SMTP tested; `https://useklaar.nl/` added to Redirect URLs.
- [ ] Highlighted texts in `privacy/` and `terms/` handled; `release.py` run on the branch.
- [ ] **Merge** `domain/useklaar`.
- [ ] Custom domain shows in Pages settings; Enforce HTTPS ticked.
- [ ] Supabase Site URL changed to `https://useklaar.nl/`.
- [ ] benklaar.nl redirect rule.
- [ ] The checks in [DOMAIN.md](DOMAIN.md) pass, then an iPhone test on the new address.
- [ ] Social handles (none reserved yet), then post the new link.

## Before charging
- [ ] Payment account and payment code (none exists).
- [ ] Price, refunds and withdrawal text in the terms; privacy page covers the payment provider.
- [ ] A native or expert review of the questions.

## Not now
Pass-or-money-back (see [DECISIONS.md](DECISIONS.md)), inburgering bundle, Arabic, push notifications.
