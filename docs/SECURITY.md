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
- **Authentication**, **Sign In / Providers**, **Email**: minimum password length `8`. Do not force special characters. **Still to do:** on 23 December 2026 the server accepted a 7 character password.
- Same place, **Secure password change**: turn **on**. A stolen session older than a day can then not set a new password. Reset links keep working, because they start a new session. There is no change-password screen in the app, so nothing else changes.
- Same place, **Prevent use of leaked passwords**: needs the Pro plan. The app blocks only the most obvious weak passwords, and the server accepts them if someone bypasses the app.
- **Authentication**, **Rate Limits**: keep the defaults.
- **CAPTCHA** (Bot and Abuse Protection): leave **off**. Turning it on now breaks sign-up, because the app sends no CAPTCHA token. It would also load a third party's script. Add it only if you see abuse.

### 5. Checks in Supabase
- **Advisors**, **Security Advisor**: run it and fix any errors.
- **Project Settings**, **General**: the region is in the EU.
- Sign the DPA ([BACKEND.md](BACKEND.md), step 5).
- **SQL Editor**, run this once. Visitors who are not signed in have no use for the table; row level security already stops them, and this is a second lock:

```sql
revoke all on public.progress from anon;
```

- **Authentication**, **Audit Logs**: turn off writing the logs to the database, or clear old lines now and then, because **Delete account** does not remove them:

```sql
delete from auth.audit_log_entries where created_at < now() - interval '30 days';
```

- Once a retention period is confirmed ([PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md)), remove unused accounts a few times a year. Read the count first; deleting cannot be undone:

```sql
select count(*) from auth.users u   -- then replace "select count(*)" with "delete"
where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '2 years'
  and not exists (select 1 from public.progress p where p.user_id = u.id and p.updated_at > now() - interval '2 years');
```
- Turn on two-factor sign-in for your Supabase account and your GitHub account.

### 6. GitHub
- **Settings**, **Rules**, **Rulesets**, **New branch ruleset**, target `main`: tick **Block force pushes**, **Restrict deletions** and **Require status checks to pass**, and add the check `smoke`. With this on, changes reach `main` through a pull request.
- **Settings**, **Advanced Security**: turn on **Secret scanning** and **Push protection** (free for public repos).

## Checking it
- `python3 tests/security.py` (runs in CI): a policy on every page, sign out leaves no hidden copies, a second tab follows a sign-out, a restore is not undone by sync.
- `python3 tests/rls_live.py` (by hand, needs the network): against the live project with two throwaway accounts that it deletes. Run it after any change to a table, rule or sign-in setting. Last full pass: 23 December 2026.

## Dependencies
The app has none. CI uses `actions/checkout`. `marketing/make_assets.js` can use `playwright-core`, installed by hand and never shipped.

## Domain and headers
The move to `useklaar.nl` ([DOMAIN.md](DOMAIN.md)) keeps GitHub Pages; Cloudflare only runs the DNS. So `_headers` is still ignored. If the site later moves to Cloudflare Pages, `_headers` adds what a page tag cannot: no framing by other sites, HTTPS only, no content sniffing, no camera, microphone or location. Check with https://securityheaders.com then.

## Known limits
- Until the domain move, the site on `github.io` shares its web address origin with any other page of the same GitHub account. Put nothing else there that you do not trust. `useklaar.nl` removes this.
- Signed-in sessions are kept in the phone's browser storage.
- How long account data is kept is not yet decided ([PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md)).
- While **Confirm email** is off, someone can make an account with another person's address, and sign-up reveals that an address is taken. Step 3 fixes both.
- **Delete account** asks for two taps, not the password. Someone holding your unlocked phone could use it. Recommendation: leave it, the progress stays on the phone.
- On `github.io` another site can show Klaar in a frame. Browsers give a framed site separate storage, so it should not see your sign-in. `_headers` blocks framing after the move.
