# Klaar documents

Start here. This folder is the written side of the project: what is true now, what was decided, and what is left.

| Read this | For |
|---|---|
| [STATUS.md](STATUS.md) | Where the project stands today |
| [DECISIONS.md](DECISIONS.md) | What was decided, and the long-term ambition |
| [LAUNCH.md](LAUNCH.md) | The checklist before strangers use Klaar |
| [SECURITY.md](SECURITY.md) | How data is protected, and the dashboard steps still to do |
| [INCIDENT.md](INCIDENT.md) | What to do when something breaks or leaks, rollback and backups |
| [BACKEND.md](BACKEND.md) | Accounts: how Supabase is set up, password reset |
| [DOMAIN.md](DOMAIN.md) | Moving to useklaar.nl: DNS, mail, order of steps, rollback |
| [../marketing/README.md](../marketing/README.md) | Messaging, posts and pictures |

This repo is public. No personal details and no secrets in any of these files.

## Map of the project

| Path | What it is | Change with care because |
|---|---|---|
| `index.html`, `sw.js`, `manifest.webmanifest` | The app's front door | Installed apps depend on these paths |
| `js/`, `css/`, `fonts/`, `icons/` | The app (file by file in [../README.md](../README.md)) | No build step: file names are loaded directly |
| `welcome/`, `privacy/`, `terms/` | Public pages | Claims must match the app |
| `news.json` | In-app news | Goes live on push |
| `CNAME` | The web address GitHub Pages serves | Adding or removing it moves the live site |
| `release.py` | Stamps a new version | Without it installed apps never update |
| `tests/` | Smoke test and link checker | |
| `marketing/` | Copy and pictures | |
| `docs/` | These documents | |
| `archive/inburgering/` | The integration exam, kept for later | Do not delete |
| `_headers` | Security headers for Cloudflare Pages. GitHub Pages ignores it | |

## For an AI assistant

Read [../CLAUDE.md](../CLAUDE.md) first (rules for changes), then STATUS.md. Keep STATUS.md and DECISIONS.md current in the same commit as the change. Never turn an ambition in DECISIONS.md into a public promise.
