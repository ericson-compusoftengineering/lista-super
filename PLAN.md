# Lista Super: plan

The agreed design and decisions. Status: planning, no code yet.
Last updated 2026-12-08.

## 1. Goal

A minimalist Android shopping-list app that turns plain text into an interactive
checklist and keeps a history of past trips. Personal use only: no Play Store, no
accounts, no cloud sync, no special permissions. Data stays on the phone.

## 2. Approach: Progressive Web App (PWA)

- **Code:** HTML, CSS and JavaScript. No frameworks, no build step.
- **Hosting:** GitHub Pages (free), publishing the `docs\` folder of the public
  repository `lista-super`.
- **Install:** open the address in Chrome on Android, then ⋮ → Install app.
  Chrome builds a real app on the phone (a "WebAPK"): icon in the app drawer,
  full screen, works offline.
- **Why not a hand-built APK:** Android Studio (about 10 GB, Kotlin, Gradle) or
  Node.js with Capacitor or Expo means a lot of new tooling for a small app.
  If an `.apk` file is ever wanted, the same code can be packaged with
  PWABuilder.com (in the browser) or Capacitor, without rewriting.

## 3. Screens

### Home / History

- **"+ New list"** button.
- **Previous lists**, newest first. Each row shows the name and a summary,
  e.g. "14 items · 3 to buy".
- **Export backup** and **Import backup** links at the bottom, and the app
  version.

### List

- Back arrow to Home; the list name (tap to rename).
- **"+ Add items"** opens a text box. Type or paste one item per line, then
  **Add**: each line becomes an item in To Buy, and the box closes and clears.
  Blank lines are skipped; leading bullets and numbering ("- ", "• ", "* ",
  "1.", "1)") are removed.
- **To Buy:** checkbox on the left moves the item to In the Trolley; ✕ on the
  far right moves it to Deleted.
- **In the Trolley:** unticking moves the item back to To Buy. No ✕ here
  (untick first, then delete).
- **Deleted:** collapsed by default, showing only the count. Items are grey and
  crossed out; ↺ restores an item to To Buy. Deleted items are never erased on
  their own: they are a record of what was not found or not wanted.
- **"Create a new list based on this":** copies all items, including those in
  the Trolley and Deleted, into a new list, all reset to To Buy.
- **"Delete this list":** small, at the bottom, asks to confirm.
- All lists stay editable. Items keep the order they were entered in every
  section. No undo bar: the Deleted section does that job.
- Labels in English.

## 4. List names

- A new list is always named with the date and time it is created:
  `yyyy.mm.dd HH:MM` (24-hour), e.g. `2026.12.08 14:20`. (Changed 2026-12-10;
  before, the time was added only when the date was already taken.)
- The same rule applies to lists made with "Create a new list based on this".
- The name can be edited at any time.
- History is sorted by creation time, newest first, so a renamed list keeps its
  place.

## 5. Data

- Saved in the phone's browser storage (`localStorage`), automatically on every
  change. No Save button.
- The app asks Chrome for persistent storage (`navigator.storage.persist()`), so
  it is not cleared when the phone runs low on space.
- Shape of the saved data:

  ```text
  lists: [ { id, name, created, items: [ { id, text, state } ] } ]
  state: "toBuy" | "trolley" | "deleted"
  ```

- The lists are lost if the app is uninstalled or Chrome's data for the site is
  cleared. Protection: **Export backup** creates
  `lista-super-backup-yyyy.mm.dd.json` and opens the Android share menu
  (e.g. save to Google Drive). **Import backup** restores it, e.g. on a new
  phone. Backup files are personal data and are never committed to Git.
- Online sync (Firebase or Supabase) was considered and postponed: it needs an
  account and sign-in. It can be added later without a rewrite.

## 6. Files

| File | Purpose |
|---|---|
| `docs/index.html` | Both screens in one page |
| `docs/style.css` | Clean look, large tap targets |
| `docs/app.js` | All logic and saving |
| `docs/manifest.webmanifest` | App name "Lista Super", icon, full screen; makes Chrome offer "Install app" |
| `docs/sw.js` | Service worker: works offline, picks up updates |
| `docs/icons/` | 192 px and 512 px PNG icons, generated with Python (`uv run`) |
| `README.md` | What it is, how to test, publish and update; app version |
| `.gitignore` | What Git must never store (below) |

Planned `.gitignore`:

```gitignore
# Python environment and caches
.venv/
__pycache__/
*.pyc
.ipynb_checkpoints/

# Backups exported from the phone (personal shopping data)
lista-super-backup-*.json

# Keys and secrets (never commit)
*.keystore
*.jks
.env
```

## 7. Git and GitHub sequence

On the PC only (nothing goes online), at the start of coding:

| # | Step | Command | Who |
|---|---|---|---|
| 1 | Create `.gitignore` | (file above) | Claude |
| 2 | Make the folder a repository | `git init -b main` | Claude |
| 3 | Stage, then check `.venv` is not included | `git add .` → `git status` | Claude, shows the list |
| 4 | First commit | `git commit -m "..."` | Claude, when the owner says so |

Online (public), after the app has been tested on the PC:

| # | Step | Command | Who |
|---|---|---|---|
| 5 | Create an empty repository `lista-super`: Owner = personal username (not the organisation), Public, no README, no `.gitignore`, no license | github.com → **+** → New repository | Owner |
| 6 | Link the folder to it | `git remote add origin https://github.com/<username>/lista-super.git` | Claude |
| 7 | Upload | `git push -u origin main` | Claude |
| 8 | Switch on Pages | Settings → Pages → Deploy from a branch → `main` / `/docs` | Owner |
| 9 | Check it is live (about 1 minute) | open `https://<username>.github.io/lista-super/` | Claude |

Then on the phone: open the address in Chrome → ⋮ → **Install app**.

Updates later: edit → commit → push. The phone picks up the new version the next
time the app is opened with internet.

## 8. Open items

- [x] Commit email decided (2026-12-10): the owner's normal Git email is used
      and may be public. GitHub's push block for private emails is off.
- [x] Owner said "go" (2026-12-10). Version 1.0.0 written; Git steps 1–3 done.
- [x] Owner tested on the PC (2026-12-10): works.
- [x] First commit and publish with VS Code Source Control ("Publish Branch"
      → public, name `lista-super`), and Pages switched on (2026-12-10).
      Site checked: all files served.
- [x] Installed and working on Android (Chrome) and iPhone (Safari → Add to
      Home Screen), 2026-12-10.
- [ ] Optional v1.0.1: add a 180 px `apple-touch-icon` for a proper iPhone
      Home Screen icon, if the current one looks wrong.
- [ ] Check on the phone whether Export opens the Share menu or saves to
      Downloads (Chrome may not share `.json` files).
