# Setup runbook

What to set up, in order, and where the steps are. Nothing here is done unless it says so.

| # | Setup | State on 24 December 2026 | Steps |
|---|---|---|---|
| 1 | Move notice for current users | Ready on `domain/move-notice` | [DOMAIN.md](DOMAIN.md), step 1 |
| 2 | Cloudflare | Zones, records and benklaar redirect reported set up | [DOMAIN.md](DOMAIN.md), steps 2 and 3 |
| 3 | Porkbun nameservers and GitHub domain verification | Done on 24 December: switched, and both domains verified (reported by the founder) | [DOMAIN.md](DOMAIN.md), step 2 |
| 4 | Google Workspace, hello@useklaar.nl, mail records | Not set up | [DOMAIN.md](DOMAIN.md), step 4 |
| 5 | Supabase email sending and allowed addresses | Not set up | [DOMAIN.md](DOMAIN.md), step 5 |
| 6 | Supabase settings: minimum password length 8, confirm email, secure password change | Not set up | [SECURITY.md](SECURITY.md) |
| 7 | Supabase data processing agreement | Not signed | [BACKEND.md](BACKEND.md), step 5 |
| 8 | GitHub: protect `main` | Not set up. Secret scanning and push protection are on (checked 24 December) | [SECURITY.md](SECURITY.md) |
| 9 | KVK registration | Not done | Outside this repo |
| 10 | bunq business account | Not done | See below |
| 11 | Payment provider and payment code | None exists | See below |

## bunq and payments

Not researched or built. Before doing either:

1. Finish KVK, then check on bunq's own site what a business account needs for your company form.
2. Choose a payment provider and check its fees, its terms and what it needs from you on its own site.
3. Before any code: price, refund and withdrawal text in the terms, and the provider on the privacy page ([LAUNCH.md](LAUNCH.md), "Before charging").

Do not promise payment terms or a guarantee anywhere before this is written and checked.

## If something breaks

[INCIDENT.md](INCIDENT.md).
