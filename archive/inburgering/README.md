# Inburgering (archived 23 December 2026)

Klaar's second goal: the Dutch integration exam (KNM and A2 Dutch). It was taken out of the app so that driving theory is the one product. Nothing was deleted. It can come back later, for example as a paid bundle next to driving.

Learners lose nothing: inburgering answers already saved on a phone or in an account are kept and ignored while the goal is off.

## What is here

| File | What it holds |
|---|---|
| `js/civic-content.js` | 224 questions (KNM, reading, listening, writing), their sections and the inburgering word list |
| `js/civic-lessons.js` | 13 lessons with 68 steps, their drawings and their sources |
| `js/civic-glossary.js` | "Words to know" for inburgering |
| `js/audio.js` + `audio/` | Recorded Dutch clips and the script that makes them |
| `landing/` | The landing page as it was with inburgering on it, and its screenshots |
| `inburgering-audit.md` | What was good and what was missing (17 November 2026) |

The code that shows inburgering (exam modes, the plan screen, the mode switch, setup steps, styles) is still in `js/app.js`, `js/setup.js` and `css/app.css`. It stays switched off while the files above are not loaded.

## How complete it is

Good enough to practise with, **not** good enough to charge for yet:

- Most explanations have no official source link.
- Many questions are held back from practice because no lesson teaches the fact yet (see the `c…`, `s-…` and `x-c-…` lines in `js/untaught.js`).
- No speaking practice, and no pictures on situation questions.
- Facts that change yearly (health own risk, amounts, rules) were last checked in November 2026 and need checking again.

## Bring it back

1. In `index.html` add, in this order:
   - after `js/content.js`: `archive/inburgering/js/civic-content.js`, then `archive/inburgering/js/audio.js`
   - after `js/lessons.js`: `archive/inburgering/js/civic-lessons.js`
   - after `js/glossary.js`: `archive/inburgering/js/civic-glossary.js`
2. Move the clips back where the app looks for them: `git mv archive/inburgering/audio audio`
3. Add the script files to `SHELL` in `sw.js` and to the file list in `release.py`.
4. Recheck every dated fact and source, then `python3 tests/smoke.py` and `python3 tests/links.py`.
5. Put it back on the landing page and in the terms (see `landing/`), with new screenshots.

(Or move the three `js` files into `js/` and use those paths. `audio/make_audio.py` reads `js/content.js`: point it at `civic-content.js` before recording anything new.)

Checked on the day of archiving: with the script tags from step 1 added, inburgering comes back with all its lessons and no page errors. Audio playback was not part of that check.

The whole app as it was just before archiving is git commit `404fa0c`.
