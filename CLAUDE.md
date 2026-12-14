# Lista Super: notes for Claude (and for the owner)

Claude Code reads this file automatically at the start of every session in this
folder. It holds what Claude needs every time: what the project is, how we work,
the rules and the commands. The detailed design is in [PLAN.md](PLAN.md).

## What this is

A personal shopping-list app for Android and iPhone, built as a Progressive Web App (PWA):
plain HTML, CSS and JavaScript, hosted free on GitHub Pages and installed on the
phone through Chrome ("Install app") or Safari ("Add to Home Screen"). Personal use only: no app store, no
accounts, no cloud, no special permissions. Lists are saved on the phone.

## Status (2026-12-14): start here

**Version 1.2.0 is live** on GitHub Pages (public repository `lista-super`,
published from `main` / `/docs`). Installed on the owner's Android phone
(Chrome) and an iPhone (Safari → Add to Home Screen).

**Version 1.3.0 is written, not committed** (2026-12-14): sort To Buy (As
entered / A–Z / Aisle), Supermarket aisles screen (`aisles_*.txt` files), Edit
as text (PLAN.md 3b). Automated check passed (47 checks); the owner tested
it on the PC and agreed. Next: commit and publish when asked.

| Version | Date | What it added | Design |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | Lists from pasted text; To Buy / In the Trolley / Deleted; history; rename; copy list; export/import backup | PLAN.md 3, 4, 5 |
| 1.1.0 | 2026-12-11 | Named lists: **Load list** screen (pick items from ready-made lists), **Add/Delete Named List** screen (`.txt` files) | PLAN.md 3a |
| 1.2.0 | 2026-12-11 | Press and hold a list on Home to select several and **Delete selected** | PLAN.md 3 (Home) |
| (housekeeping) | 2026-12-11 | Unused uv project removed; icon script self-contained | below |
| 1.3.0 | 2026-12-14 (not published) | Sort To Buy and Trolley (As entered, A–Z, by supermarket aisle); **Supermarket aisles** screen; **Edit as text** | PLAN.md 3b |

Still open (PLAN.md section 8): only publishing v1.3.0. Earlier versions were
checked on both phones (2026-12-14). Next: the owner will bring new feature
ideas.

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

## How a new feature is done (worked well for 1.1.0 and 1.2.0)

1. The owner describes the idea. Claude reads the code, proposes how it would
   work (screens, buttons, what happens), and asks a few numbered questions,
   each with a suggested answer.
2. The owner answers and says "go". Unclear answers get one short follow-up
   question first.
3. Claude writes the design into PLAN.md first, then the code.
4. Bump `APP_VERSION` in `docs/app.js`, the version in README.md, and `CACHE`
   in `docs/sw.js` (`lista-super-v4` now: next is v5). Add a line to the
   README "Record".
5. Automated check (see "Testing" below), plus a screenshot at phone size in
   light and dark mode.
6. Start the test server in the background for the owner, who tries it at
   http://localhost:8000 (Ctrl+Shift+R if the old version shows). Stop the
   server when the owner says so.
7. Only when the owner asks: commit, push, wait for the Pages build, check the
   live `app.js` shows the new version, and mark the notes "published".
   Version numbers: new feature = 1.x.0; small fix = 1.x.y.

## App design conventions

- No sounds or vibration, ever (owner's choice).
- Labels in English. Big tap targets; light and dark follow the phone.
- One page, several screens (`<main class="view">`), shown with `showView()`.
  Each screen has its own address so the phone's Back button works:
  `#/` Home, `#/select` Home in selection mode, `#/list/<id>` a list,
  `#/list/<id>/load` Load list, `#/named` Add/Delete Named List, `#/aisles`
  Supermarket aisles. `route()` in
  `app.js` decides what to show.
- Data in `localStorage` key `listaSuper.v1` (shape in PLAN.md section 5).
  New fields must be optional: `loadData()` fills them in for data saved by
  older versions, and backups from older versions must still import. Every
  kind of data goes into Export/Import backup.
- Ask before deleting anything (`confirm`), say what happened only when it is
  not obvious (`alert`).

## Testing (no Node.js; Chrome is installed)

Claude's automated check, all in the scratchpad folder, never in `docs/`:
copy `docs/` there, add a `test.html` that loads `index.html` in an
`<iframe>`, drives it (clicks, `PointerEvent`s for press-and-hold, calling
functions through `contentWindow`), and writes PASS/FAIL lines. Serve that
copy with `uv run --python 3.12 python -m http.server 8765 --directory <copy>`
and run Chrome headless with its own profile (`--user-data-dir=<scratchpad>`),
`--virtual-time-budget=20000`, `--enable-logging=stderr --v=0`, printing each
result with `console.log` so progress is visible. Wrap the run in
`timeout 60`. Gotcha: never call `history.back()` past the iframe's first
page, or Chrome leaves the test page and hangs. More gotchas (2026-12-14):
reading real `File` objects can stall under virtual time, so pass stand-ins
`{ name, text: async () => '...' }` to the import functions; the service
worker caches every page, so a changed test page needs a fresh
`--user-data-dir`; headless Chrome's window is at least 500 px wide, so take
phone screenshots of a page holding the app in a 412 px `<iframe>`
(`--blink-settings=preferredColorScheme=0` for dark). Afterwards stop the test
server and any Chrome started with the scratchpad profile (by process id).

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

## Background the owner already has (explained 2026-12-11)

How a PWA works (no compiling; Chrome's WebAPK or Safari's Home Screen shell;
the service worker updates the app on refresh); clearing Chrome's "Cookies and
site data" deletes the lists, "Cached images and files" does not; a real app
would mean PWABuilder (Android) or Capacitor, and Apple needs a Mac plus a paid
developer account, so the PWA stays.

## Tools on this PC (checked 2026-12-08, gh added 2026-12-11)

| Tool | Version | Note |
|---|---|---|
| Git for Windows | 2.56.0 | Git Bash, Git GUI and Git CMD come with it |
| Git Credential Manager | (with Git) | GitHub login already saved: the owner's personal account |
| uv | 0.13.7 | Runs the test web server and `tools/make_icons.py`. A Miniconda environment may be active in the terminal (`VIRTUAL_ENV`): plain `uv run python` would use it, so always add `--python 3.12` (uv's own Python 3.12.9). For the script, uv warns and ignores it, which is fine |
| Google Chrome | | Also used headless for Claude's automated checks |
| VS Code | | Editor; Claude Code runs inside it |
| GitHub CLI (`gh`) | 2.106.1 | Installed 2026-12-11 from the winget source; logged in to the owner's personal account. Claude can commit, push and check Pages with it (after asking) |
| Node.js | not installed | Not needed |
