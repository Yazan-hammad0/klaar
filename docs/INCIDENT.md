# When something goes wrong

## A broken release
1. `git log --oneline -5` on `main` and find the bad commit.
2. `git revert <commit>`
3. `python3 release.py "Undid a change that caused a problem"` (needed, or phones keep the broken version).
4. Commit, push, and open the live app to check. Never force push.

## Someone may have other people's data, or a secret leaked
1. **Stop it.** Leaked secret key: replace it in Supabase, **Project Settings**, **API Keys**. Removing it from the repo is not enough, history keeps it. Database open: in **Authentication** turn off new sign-ups, and in **SQL Editor** run `revoke all on public.progress from anon, authenticated;` (sync stops, phones keep their progress).
2. **Write down** what happened, when you noticed, what data and how many people. Keep it outside this repo.
3. **Within 72 hours** of noticing: if the leak is a risk to people, report it to the Autoriteit Persoonsgegevens (https://autoriteitpersoonsgegevens.nl). If the risk to them is high, tell them too.
4. Fix, test, release, and note what will stop it next time.

## Wrong rule in a question
Fix it the same day with a source, release, and add a line in `news.json` if people may have learned it wrong.

## Backups
The free Supabase plan makes **no automatic backups**. Every phone keeps its own copy of its progress, which restores a lost row on the next sync, but logins cannot be rebuilt that way. Before strangers use Klaar, choose: the Pro plan (daily backups, 7 days), or a monthly `supabase db dump` kept somewhere private and encrypted, never in this repo, old copies deleted.

## Error monitoring
For people who switched usage counts on, the app counts errors by file, line and version, with no personal data. Look in GoatCounter after each release. It says nothing about people who did not switch counts on, so ask friends to report problems.
