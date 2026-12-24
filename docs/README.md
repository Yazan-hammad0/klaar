# Klaar documents

Start here. This folder is the written side of the project: what is true now, what was decided, and what is left.

| Read this | For |
|---|---|
| [STATUS.md](STATUS.md) | Where the project stands today |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app is put together, and the rules that protect saved progress |
| [RUNBOOK.md](RUNBOOK.md) | Domain, mail, database, company and payment setup, in order |
| [DECISIONS.md](DECISIONS.md) | What was decided, and the long-term ambition |
| [CONTENT.md](CONTENT.md) | Coverage per topic, what is still held back, and which answers are judgement |
| [LAUNCH.md](LAUNCH.md) | R1 to R7: what is done, what is left and who does it. Every session updates it |
| [LAUNCH-QUESTIONS.md](LAUNCH-QUESTIONS.md) | What the founder must answer: every placeholder in the privacy page and the terms, and where they disagree with the app |
| [IPHONE-TEST.md](IPHONE-TEST.md) | A 15-minute test on a real iPhone, tap by tap |
| [SECURITY.md](SECURITY.md) | How data is protected, and the dashboard steps still to do |
| [PRIVACY-DATA-MAP.md](PRIVACY-DATA-MAP.md) | What personal data there is, why, how long, how to delete or export it |
| [INCIDENT.md](INCIDENT.md) | What to do when something breaks or leaks, rollback and backups |
| [LEARNING.md](LEARNING.md) | Readiness, repeats, the mock exam against the CBR, known limits |
| [DOMAIN.md](DOMAIN.md) | Moving to useklaar.nl: state today, steps, checks, rollback |
| [BACKEND.md](BACKEND.md) | Accounts: how Supabase is set up, password reset |
| [../marketing/README.md](../marketing/README.md) | Messaging, posts and pictures |

This repo is public. No personal details and no secrets in any of these files.

## Map of the project

| Path | What it is | Change with care because |
|---|---|---|
| `index.html`, `sw.js`, `manifest.webmanifest` | The app's front door | Installed apps depend on these paths |
| `js/`, `css/`, `fonts/`, `icons/` | The app (file by file in [../README.md](../README.md)) | No build step: file names are loaded directly |
| `welcome/`, `privacy/`, `terms/` | Public pages | Claims must match the app |
| `news.json` | In-app news | Goes live on push |
| `release.py` | Stamps a new version | Without it installed apps never update |
| `tests/` | Smoke, learning, security, offline, question bank and accessibility tests and a walk through the app with pictures (CI), all in one go with `all.py`, live access-rule test, link checker | |
| `marketing/` | Copy and pictures | |
| `docs/` | These documents | |
| `archive/inburgering/` | The integration exam, kept for later | Do not delete |
| `_headers` | Security headers for Cloudflare Pages. GitHub Pages ignores it | |

## For an AI assistant

Read [../CLAUDE.md](../CLAUDE.md) first (rules for changes), then STATUS.md. Keep STATUS.md and DECISIONS.md current in the same commit as the change. Never turn an ambition in DECISIONS.md into a public promise.
