# Lista Super: notes for Claude (and for the owner)

Claude Code reads this file automatically at the start of every session in this
folder. It holds what Claude needs every time: what the project is, how we work,
the rules and the commands. The detailed design is in [PLAN.md](PLAN.md).

## What this is

A personal shopping-list app for Android and iPhone, built as a Progressive Web App (PWA):
plain HTML, CSS and JavaScript, hosted free on GitHub Pages and installed on the
phone through Chrome ("Install app") or Safari ("Add to Home Screen"). Personal use only: no app store, no
accounts, no cloud, no special permissions. Lists are saved on the phone.

## Status (2026-12-11)

Version 1.0.0 is live on GitHub Pages (public repository `lista-super`,
published from `main` / `/docs`). The owner commits and pushes with VS Code
Source Control. Installed and working on the owner's Android phone and on an
iPhone (Safari → Add to Home Screen), tested 2026-12-10.
Version 1.1.0 (named lists, PLAN.md section 3a) tested on the PC by the owner
and published 2026-12-11; to be checked on both phones.
Version 1.2.0 (delete several lists, PLAN.md section 3 Home) tested on the PC
by the owner and published 2026-12-11; to be checked on both phones.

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

- The Git repository stays in this local folder, never in OneDrive or
  SharePoint.
- Python: run with `uv run`; no pip, no other environments. The app itself uses
  no Python. There is no uv project (removed 2026-12-11, owner's decision): the
  only script, `tools/make_icons.py`, lists its packages in its own header
  (`uv add --script`, after asking) with exact versions in
  `tools/make_icons.py.lock` (`uv lock --script`), so anyone can rebuild the
  same environment.
- The repository is public. Never commit personal data (for example exported
  backups `lista-super-backup-*.json`), passwords or keys.
- Commits use the owner's normal Git name and email (the global Git settings).
  The owner decided on 2026-12-10 that the email may be public; no
  repository-only email is set.
- Record versions: app version in README.md and in the app's footer (`APP_VERSION` in `docs/app.js`); when files change, also bump `CACHE` in `docs/sw.js` so installed phones update; tools used
  are listed below.

## Folder layout

```text
listsuper\                  the Git repository (named lista-super on GitHub)
├─ CLAUDE.md                this file
├─ PLAN.md                  design and decisions
├─ README.md                what the project is, how to test and publish
├─ .gitignore               what Git must never store
├─ tools\make_icons.py      makes docs\icons (uv run tools/make_icons.py)
├─ tools\make_icons.py.lock exact package versions for that script (Pillow)
└─ docs\                    the app; GitHub Pages publishes this folder
   ├─ index.html, style.css, app.js
   ├─ manifest.webmanifest, sw.js
   └─ icons\
```

## Commands

| Task | Command |
|---|---|
| Test on the PC | `uv run --python 3.12 python -m http.server 8000 --directory docs`, then open http://localhost:8000 |
| Commit (owner, usual way) | VS Code Source Control: stage with **+**, write a message, **Commit**, then **Sync Changes** |
| Commit (command line) | `git add .` → `git status` (check the list) → `git commit -m "..."` |
| Check Pages build | `gh api repos/<username>/lista-super/pages/builds/latest` |
| Publish | **Sync Changes** in VS Code, or `git push`; GitHub Pages updates in about 1 minute at `https://<username>.github.io/lista-super/` |

## Tools on this PC (checked 2026-12-08, gh added 2026-12-11)

| Tool | Version | Note |
|---|---|---|
| Git for Windows | 2.56.0 | Git Bash, Git GUI and Git CMD come with it |
| Git Credential Manager | (with Git) | GitHub login already saved: the owner's personal account |
| uv | 0.13.7 | Runs the test web server and `tools/make_icons.py` (Python 3.12 or newer). Note: a Miniconda environment may be active in the terminal (`VIRTUAL_ENV`); uv warns and ignores it for the script, which is fine |
| VS Code | | Editor; Claude Code runs inside it |
| GitHub CLI (`gh`) | 2.106.1 | Installed 2026-12-11 from the winget source; logged in to the owner's personal account. Claude can commit, push and check Pages with it (after asking) |
| Node.js | not installed | Not needed |
