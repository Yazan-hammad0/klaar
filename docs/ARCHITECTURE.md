# Architecture

A static web app with no framework and no build step. GitHub Pages serves the repo folder from `main`.

## The parts

| Part | Where it runs | What it does |
|---|---|---|
| The app (`index.html`, `js/`, `css/`) | The learner's browser | Lessons, practice, mock exams, readiness |
| Offline cache (`sw.js`) | The learner's browser | Serves the page and its files from one version's cache |
| Progress (`klaarStateV1` in localStorage) | The learner's device | The main copy of progress |
| Accounts (`js/backend.js`, `js/sync.js`) | Supabase, EU (Ireland) | Optional sign-in and one saved copy of progress per account |
| Usage counts (`js/stats.js`) | GoatCounter | Off until the learner switches it on; live address only |

Nothing else receives data from the app. The Content Security Policy in each page allows only these addresses.

## How the pieces load

`index.html` loads the scripts in `js/` in order; the list is in [../README.md](../README.md). Content is data in three files: `content.js` (questions), `lessons.js` (lesson steps) and `untaught.js` (questions practice holds back). Pictures are drawn from specs by `map.js` (from above) and `view.js` (driver's eye).

## Rules that protect saved progress

- Built-in questions have ids by position (`d0`, `d1`, ...). Never insert, delete or reorder them. A removed question stays as `null`. `tests/bank.py` checks this.
- Sourced questions have ids made from their text. Changing the text makes a new question.
- Old saved state must keep loading. `tests/learning.py` and `tests/smoke.py` check this.

## Releases

`python3 release.py "<line>"` stamps a new version into `js/shell.js` and `sw.js`, and installed apps then update. The stamp is made from the page, the styles and the scripts. A change to only `sw.js`, `icons/` or `fonts/` with the same release line gets the same stamp, so give it a new line.

## Checks

On every push: `security`, `smoke`, `learning`, `exchange`, `pwa`, `bank`, `a11y` and `walk` in `tests/`, plus a scan for secret keys. By hand: `links.py` (source links) and `rls_live.py` (access rules on the live database, with throwaway accounts). On your own machine: `python3 tests/all.py` runs the first group in about two minutes and leaves pictures of every screen in `screenshots/`.

## Limits

- Everything in the repo is public, including all questions. A paywall in the app alone could be got around.
- GitHub Pages ignores `_headers`, so the site cannot block framing until it is behind a host that sends headers.
- The free Supabase plan has no backups.
