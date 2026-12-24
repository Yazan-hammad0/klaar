# Moving Klaar to useklaar.nl

Primary address: `useklaar.nl`. `benklaar.nl` sends people to it. Contact address: `hello@useklaar.nl`.

## Where things stand (24 December 2026)

| Item | State |
|---|---|
| Cloudflare zones for both domains | Reported set up by the owner |
| DNS records for `useklaar.nl` | Reported set up. Cloudflare's nameservers answer with the four GitHub `A` addresses and the `www` CNAME. No `AAAA` records seen |
| `benklaar.nl` redirect | Reported set up. The rule cannot be tested until the nameservers switch. No record seen for `www.benklaar.nl` |
| Nameservers at Porkbun | Switched on 24 December, as the owner reports. **Not visible yet:** at 01:17 that day the `.nl` registry and public DNS still listed Porkbun. Check at Porkbun that `kim.ns.cloudflare.com` and `norman.ns.cloudflare.com` saved |
| GitHub domain verification | **Pending, urgent.** Once the switch takes effect the name leads to GitHub. Do steps 1 and 2 below now, and click Verify as soon as the switch shows |
| Google Workspace, mail records, social handles | Not set up |

This copy of the guide is the current one. The `CNAME` file and the new privacy and terms text are still only on the branch `domain/useklaar`. If Git reports a conflict on this file when that branch is merged, keep this version.

> **WARNING: merging the branch `domain/useklaar` moves the live site at once.** It adds the file `CNAME`. From that moment GitHub Pages serves Klaar on `useklaar.nl` and redirects the old address there. Do not merge until every step under "Before the merge" is done.

## What the move breaks for learners

A new domain is a new "origin" to the browser. Nothing stored for `yazan-hammad0.github.io` is visible on `useklaar.nl`:

| Stored on the old address | On the new address | How to bring it over |
|---|---|---|
| Progress, name, exam date, settings (`klaarStateV1` in localStorage) | Gone | Sign in to an account, or load a backup file |
| Sign-in (`klaarAuthV1`) | Signed out | Sign in again |
| Home-screen app | Still points at the old address | Delete it, open `useklaar.nl`, add it again |
| Offline cache | Not shared | Downloaded again on first visit |
| Language, anonymous stats choice, install hints, closed news | Reset | Choose again |
| Progress set aside for a second account on a shared phone (`klaarStashV1`) | Gone, and not in any backup | Sign in as that person on the old address first |

What I tested in headless Chrome with two local addresses: after the old address starts redirecting, an app that was opened there before **keeps running its saved copy, with its progress**. So learners can still make an account or save a backup afterwards. But that old copy can no longer get updates or news, because the redirect blocks both. So the notice must reach phones **before** the merge. **Not tested on an iPhone or in Safari**, and phones can clear saved site data on their own, so do not rely on the old copy staying.

## Before the merge

Do these in order.

### 1. Ship the notice on the old address

Branch `domain/move-notice` adds one item to `news.json`. It needs no `release.py` run.

1. Open a pull request from `domain/move-notice` into `main` and merge it.
2. Open the old address on a phone and check the News card on Today.
3. Tell the friends who use Klaar directly too: the card can be closed, and only people who open the app online will see it.
4. Wait long enough for them to act (suggested: two weeks).

Each of them should end with "Last saved" in their profile, or a backup file.

### 2. Switch the nameservers and verify with GitHub, in one sitting

Cloudflare already points `useklaar.nl` at GitHub Pages. From the moment the switch takes effect, the name leads to GitHub, and until you have verified it, someone else could claim it for their own GitHub Pages site. So do not start this unless you can finish it. Keep Porkbun, Cloudflare and GitHub open.

1. GitHub, your profile picture, **Settings** (your account, not the repository), **Pages**, **Add a domain**: `useklaar.nl`. Copy the `TXT` record GitHub shows. Its name starts with `_github-pages-challenge-` ([GitHub help](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)).
2. In Cloudflare, `useklaar.nl`, **DNS**, add that `TXT` record **before** touching Porkbun.
3. Check the other records (table below).
4. At Porkbun, check that DNSSEC is off for both domains. Replace the nameservers of **both** domains with `kim.ns.cloudflare.com` and `norman.ns.cloudflare.com`, and no others.
5. Wait until `dig +short useklaar.nl NS` shows the two Cloudflare names, then click **Verify** on GitHub straight away. Keep the TXT record for good. If it does not verify yet, try again every few minutes and do not leave it for another day.
6. Wait until Cloudflare marks both domains active.

Do **not** type the domain in the repository's Pages settings yet: saving there commits `CNAME` to `main` and moves the site immediately. Until the merge, `useklaar.nl` shows a GitHub "not found" page. That is expected.

`benklaar.nl` only redirects and never points at GitHub, so it needs no GitHub verification.

### 3. Records to have in Cloudflare

`useklaar.nl`, **DNS**, **Records**, every one **DNS only** (grey cloud), so GitHub can issue the certificate. Values from [GitHub's help page](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), checked 23 December 2026:

| Type | Name | Content |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `yazan-hammad0.github.io` |

The `AAAA` lines were not seen on 24 December. They add IPv6 and are worth adding; the site works without them. No wildcard (`*`) record. No repository name in the CNAME.

### 4. Google Workspace: hello@useklaar.nl

The privacy page on this branch names `hello@useklaar.nl`, so it must receive mail before the merge.

1. Sign up for Google Workspace with `useklaar.nl`. Its setup asks you to prove you own the domain: add the record it shows in Cloudflare. Make `hello@useklaar.nl` a user (or an alias of a user).
2. Turn on 2-Step Verification for that account.
3. **MX** ([help](https://support.google.com/a/answer/16004259)): in Cloudflare, type `MX`, name `@`, mail server `smtp.google.com`, priority `1`. Remove any other MX record and keep Cloudflare Email Routing off. Then in the Google Admin console: **Account**, **Domains**, **Manage domains**, **Activate Gmail**.
4. **SPF** ([help](https://support.google.com/a/answer/33786)): type `TXT`, name `@`, content `v=spf1 include:_spf.google.com ~all`. Only one SPF record per domain.
5. **DKIM** ([help](https://support.google.com/a/answer/174124)): Google says to wait 24 to 72 hours after Gmail is on. Admin console, **Apps**, **Google Workspace**, **Gmail**, **Authenticate email**, pick `useklaar.nl`, **Generate new record** (2048 bit, prefix `google`). Add the `TXT` record it shows (name `google._domainkey`) in Cloudflare, then click **Start authentication**.
6. **DMARC** ([help](https://support.google.com/a/answer/2466580)): at least 48 hours after SPF and DKIM. First make a group or alias `dmarc@useklaar.nl` for the reports. Then type `TXT`, name `_dmarc`, content `v=DMARC1; p=none; rua=mailto:dmarc@useklaar.nl`. `p=none` only watches. Tighten it later, following Google's rollout advice.
7. **Data agreement** ([help](https://support.google.com/a/answer/2888485)): Admin console, **Account**, **Account settings**, **Legal and compliance**, **Cloud Data Processing Addendum**, **Review and Accept**.
8. Test: send a mail to `hello@useklaar.nl` from another address, reply to it, and check the reply shows SPF and DKIM passed.

### 5. Supabase: account emails and allowed addresses

1. In the Google account that will send, make an **app password** ([help](https://support.google.com/accounts/answer/185833)). Google does not always offer this for work accounts. If it is missing, check 2-Step Verification is allowed and on; if it is still missing, stop and choose another sender.
2. Supabase, **Authentication**, **Emails**, **SMTP Settings**, turn on custom SMTP:
   - Host `smtp.gmail.com`, port `465` ([Google's values](https://support.google.com/a/answer/176600))
   - Username: the full Workspace address of that account. Password: the app password
   - Sender email `hello@useklaar.nl`, sender name `Klaar`
3. **Authentication**, **URL Configuration**, **Redirect URLs**: add `https://useklaar.nl/` and keep `https://yazan-hammad0.github.io/klaar/`. No `*`.
4. Leave the **Site URL** as it is until the merge.
5. Test on the old address: **Forgot your password?** with an address outside your Supabase team.

Changing the Google password removes app passwords. Make a new one and paste it into Supabase if you do. Never put it in this repo or a chat.

### 6. Finish the branch

1. In `privacy/index.html` and `terms/index.html`, fill or remove the highlighted `[...]` texts. The Google processor sentence may stay only if step 4.7 is done.
2. Bring the branch up to date with `main`, run `python3 release.py "Klaar has a new address: useklaar.nl"` and `python3 tests/smoke.py`, commit and push.
3. GitHub, repository **Settings**, **Pages**: check the source is **Deploy from a branch**, `main`, `/ (root)`. With a GitHub Actions source the `CNAME` file is ignored.

## The merge

1. Open a pull request from `domain/useklaar` into `main` and merge it. **The site moves now.**
2. Repository **Settings**, **Pages**: **Custom domain** should show `useklaar.nl`. If it is empty, type it and **Save**. Wait for the DNS check to pass.
3. When **Enforce HTTPS** can be ticked, tick it. GitHub says this can take up to 24 hours. If the certificate is stuck, remove the custom domain, type it again and save ([help](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)).
4. Supabase, **URL Configuration**: **Site URL** `https://useklaar.nl/`. Keep both redirect URLs for a few months, then remove the old one.
5. Run the checks below. Then on an iPhone: open `useklaar.nl`, add to home screen, sign in, load a backup, try offline, reset a password from start to finish.
6. Check GoatCounter still receives counts (`js/stats.js` now only counts on `useklaar.nl`).

## benklaar.nl redirect

Reported set up. Check it matches, and add the `www` record if it is missing. It only works once the nameservers have switched ([Cloudflare help](https://developers.cloudflare.com/fundamentals/manage-domains/redirect-domain/)).

1. Cloudflare, `benklaar.nl`, **DNS**: add two records, both **Proxied** (orange cloud): `A` `@` `192.0.2.1` and `A` `www` `192.0.2.1`. That address is a placeholder; Cloudflare answers itself.
2. **Rules**, **Create rule**, **Redirect Rule**, name `benklaar to useklaar`.
3. Custom filter expression: `(http.host eq "benklaar.nl") or (http.host eq "www.benklaar.nl")`
4. Type **Dynamic**, expression `concat("https://useklaar.nl", http.request.uri.path)`, status `301`, **Preserve query string** on. **Deploy**.

## Check it

```bash
dig +short useklaar.nl NS          # kim and norman.ns.cloudflare.com
dig +short benklaar.nl NS          # the same two
dig +short useklaar.nl A           # the four 185.199.x.153 addresses
dig +short useklaar.nl AAAA        # the four 2606:50c0 addresses
dig +short www.useklaar.nl CNAME   # yazan-hammad0.github.io.
dig +short useklaar.nl MX          # 1 smtp.google.com.
dig +short useklaar.nl TXT         # the v=spf1 line
dig +short google._domainkey.useklaar.nl TXT
dig +short _dmarc.useklaar.nl TXT

curl -sI https://useklaar.nl/                              # 200
curl -sI https://useklaar.nl/sw.js                         # 200
curl -sI https://useklaar.nl/privacy/                      # 200
curl -sI http://useklaar.nl/                               # redirect to https
curl -sI https://www.useklaar.nl/                          # redirect to useklaar.nl
curl -sI https://yazan-hammad0.github.io/klaar/welcome/    # redirect to useklaar.nl/welcome/
curl -sI "https://benklaar.nl/welcome/?a=1"                # 301 to https://useklaar.nl/welcome/?a=1
```

Also paste the site into https://securityheaders.com if you like, but note that GitHub Pages ignores `_headers`.

DNS changes can take up to 24 hours, mail records up to 72.

## If it goes wrong

To go back to the old address:

1. Repository **Settings**, **Pages**, **Custom domain**, **Remove**.
2. Make sure `CNAME` is gone from `main` (revert the merge through a pull request if not; see [INCIDENT.md](INCIDENT.md)). Run `release.py`.
3. Supabase **Site URL** back to `https://yazan-hammad0.github.io/klaar/`.
4. Leave the DNS records and the GitHub domain verification in place, or remove the A, AAAA and www records if you give up on the domain.

Limits of going back: browsers may remember the redirect for a while (test in a private window), and progress made on `useklaar.nl` stays there unless the learner had an account or saves a backup.

Mail is separate from the site: the MX records and Workspace keep working through a rollback. To undo only the sender, turn off custom SMTP in Supabase (then account emails reach your own team only).

## Not decided or not verified

- How long to leave the notice up before merging.
- Whether `hello@` is its own Workspace user or an alias.
- How long emails and unused accounts are kept.
- GitHub's exact redirect from the old project address, including the `/klaar/` part, could not be tested before the move.
- How an installed iPhone app behaves after the move.
- Social handles: none reserved.
