# Lista Super: notes for Claude (and for the owner)

Claude Code reads this file automatically at the start of every session in this
folder. It holds what Claude needs every time: what the project is, how we work,
the rules and the commands. The detailed design is in [PLAN.md](PLAN.md).

## What this is

A personal shopping-list app for Android, built as a Progressive Web App (PWA):
plain HTML, CSS and JavaScript, hosted free on GitHub Pages and installed on the
phone through Chrome ("Install app"). Personal use only: no app store, no
accounts, no cloud, no special permissions. Lists are saved on the phone.

## Status (2026-12-10)

Version 1.0.0 written in `docs\`; local Git repository created, nothing
committed yet. Next: owner tests on the PC, first commit, then GitHub
(see [PLAN.md](PLAN.md#7-git-and-github-sequence)).

## How we work

- Plan first. Don't create app files or run commands that change things until
  the owner clearly says "go". Read-only checks are fine when asked.
- The owner is new to app development and Git (background: structural
  engineering, scientific Python, VBA, OpenSees). Explain IT terms plainly,
  recommend the standard way, give step-by-step instructions.
- Ask before anything that goes online (creating the GitHub repository, pushing).
  Commit or push only when the owner asks.
- If information is missing, stop and ask. If a command fails twice, stop and
  report.
- Keep [PLAN.md](PLAN.md) and this file up to date when decisions change.
  Both are committed with the code, so they are backed up and versioned. The
  repository is public: never write personal details in them (email, work
  account, company name); use placeholders like `<username>`.

## Rules for this project

- The Git repository and the Python environment stay in this local folder, never
  in OneDrive or SharePoint.
- Python: run with `uv run`; add packages only with `uv add`, after asking.
  No pip, no other environments.
- The repository is public. Never commit personal data (for example exported
  backups `lista-super-backup-*.json`), passwords or keys.
- Commits use the owner's normal Git name and email (the global Git settings).
  The owner decided on 2026-12-10 that the email may be public; no
  repository-only email is set.
- Record versions: app version in README.md and in the app's footer; tools used
  are listed below.

## Folder layout (planned)

```text
listsuper\                  the Git repository (named lista-super on GitHub)
├─ CLAUDE.md                this file
├─ PLAN.md                  design and decisions
├─ README.md                what the project is, how to test and publish
├─ .gitignore               what Git must never store
├─ pyproject.toml, uv.lock, .python-version   Python setup (uv), for the icons
├─ main.py                  starter file from uv
├─ tools\make_icons.py      makes docs\icons (uv run python tools/make_icons.py)
└─ docs\                    the app; GitHub Pages publishes this folder
   ├─ index.html, style.css, app.js
   ├─ manifest.webmanifest, sw.js
   └─ icons\
```

## Commands (planned)

| Task | Command |
|---|---|
| Test on the PC | `uv run python -m http.server 8000 --directory docs`, then open http://localhost:8000 |
| Commit | `git add .` → `git status` (check the list) → `git commit -m "..."` |
| Publish | `git push`; GitHub Pages updates in about 1 minute at `https://<username>.github.io/lista-super/` |

## Tools on this PC (checked 2026-12-08)

| Tool | Version | Note |
|---|---|---|
| Git for Windows | 2.56.0 | Git Bash, Git GUI and Git CMD come with it |
| Git Credential Manager | (with Git) | GitHub login already saved: the owner's personal account |
| uv | 0.13.7 | Python project, Python 3.12 or newer |
| VS Code | | Editor; Claude Code runs inside it |
| GitHub CLI (`gh`) | not installed | Not needed: repository and Pages are set up in the browser |
| Node.js | not installed | Not needed |
