# Security and privacy

## How it is protected
- **Data:** progress stays on the phone. An account adds one row per person in Supabase (EU, Ireland). Row level security limits each person to their own row.
- **Keys:** only the publishable key is in the app, which is meant to be public. No `service_role` or secret key belongs anywhere in this repo; CI fails if one appears.
- **Accounts:** email and password. Sign out ends that phone's session. "Delete account" removes the login and the row.
- **Web:** a Content Security Policy on every page, no outside scripts or fonts, saved and synced data is cleaned before it is shown.
- **Privacy:** no ads, no trackers, usage counts only after consent, no personal data in error counts.

## Dashboard steps still to do
The live app can handle confirmation and reset links.

### 1. Email sending
Follow "Password reset" in [BACKEND.md](BACKEND.md). No domain needed. Never put the app password in the repo or a chat.

### 2. Addresses the links may open
Supabase, **Authentication**, **URL Configuration**:
- **Site URL:** `https://useklaar.nl/` once the site has moved (until then the old `github.io` address).
- **Redirect URLs:** `https://useklaar.nl/`, plus the old address during the move ([DOMAIN.md](DOMAIN.md)). Nothing with a `*`.

### 3. Confirm email (only after step 1 works)
**Authentication**, **Sign In / Providers**: first make sure the live privacy page names Google as the mail sender (the domain branch does; `privacy/google-smtp` is the Gmail-only version). Check that no line in `privacy/index.html` still says your email is not checked. Then turn **Confirm email** on and save. Then make a test account with an address outside your Supabase team and open the link.

### 4. Passwords and abuse
- **Authentication**, **Sign In / Providers**, **Email**: minimum password length `8`. Do not force special characters.
- Same place, **Prevent use of leaked passwords**: needs the Pro plan. The app blocks only the most obvious weak passwords, and the server accepts them if someone bypasses the app.
- **Authentication**, **Rate Limits**: keep the defaults.
- **CAPTCHA** (Bot and Abuse Protection): leave **off**. Turning it on now breaks sign-up, because the app sends no CAPTCHA token. It would also load a third party's script. Add it only if you see abuse.

### 5. Checks in Supabase
- **Advisors**, **Security Advisor**: run it and fix any errors.
- **Project Settings**, **General**: the region is in the EU.
- Sign the DPA ([BACKEND.md](BACKEND.md), step 5).
- Turn on two-factor sign-in for your Supabase account and your GitHub account.

### 6. GitHub
- **Settings**, **Rules**, **Rulesets**, **New branch ruleset**, target `main`: tick **Block force pushes**, **Restrict deletions** and **Require status checks to pass**, and add the check `smoke`. With this on, changes reach `main` through a pull request.
- **Settings**, **Advanced Security**: turn on **Secret scanning** and **Push protection** (free for public repos).

## Dependencies
The app has none. CI uses `actions/checkout`. `marketing/make_assets.js` can use `playwright-core`, installed by hand and never shipped.

## Domain and headers
The move to `useklaar.nl` ([DOMAIN.md](DOMAIN.md)) keeps GitHub Pages; Cloudflare only runs the DNS. So `_headers` is still ignored. If the site later moves to Cloudflare Pages, `_headers` adds what a page tag cannot: no framing by other sites, HTTPS only, no content sniffing, no camera, microphone or location. Check with https://securityheaders.com then.

## Known limits
- Until the domain move, the site on `github.io` shares its web address origin with any other page of the same GitHub account. Put nothing else there that you do not trust. `useklaar.nl` removes this.
- Signed-in sessions are kept in the phone's browser storage.
- How long account data is kept is not yet decided.
