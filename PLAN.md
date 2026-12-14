# Lista Super: plan

The agreed design and decisions. Status: v1.3.0 live, nothing in progress.
v1.3.0 (sort To Buy, supermarket aisles, Edit as text: section 3b) published
2026-12-14. v1.1.0 (named lists, section 3a) and v1.2.0 (delete several lists,
section 3 Home) tested on the PC and published 2026-12-11. Ideas discussed but
not planned: section 9.
Last updated 2026-12-14.

## 1. Goal

A minimalist shopping-list app for Android and iPhone that turns plain text into an interactive
checklist and keeps a history of past trips. Personal use only: no Play Store, no
accounts, no cloud sync, no special permissions. Data stays on the phone.

## 2. Approach: Progressive Web App (PWA)

- **Code:** HTML, CSS and JavaScript. No frameworks, no build step.
- **Hosting:** GitHub Pages (free), publishing the `docs\` folder of the public
  repository `lista-super`.
- **Install:** open the address in Chrome on Android, then ⋮ → Install app.
  Chrome builds a real app on the phone (a "WebAPK"): icon in the app drawer,
  full screen, works offline. On iPhone: Safari → Share → **Add to Home
  Screen** (working since 2026-12-10).
- **Why not a hand-built APK:** Android Studio (about 10 GB, Kotlin, Gradle) or
  Node.js with Capacitor or Expo means a lot of new tooling for a small app.
  If an `.apk` file is ever wanted, the same code can be packaged with
  PWABuilder.com (in the browser) or Capacitor, without rewriting.

## 3. Screens

### Home / History

- **"+ New list"** button.
- **Previous lists**, newest first. Each row shows the name and a summary,
  e.g. "14 items · 3 to buy".
- **Export backup** and **Import backup** links at the bottom, then
  **Add/Delete Named List** (section 3a), and the app version.
- **Delete several lists** (v1.2.0, agreed 2026-12-11): press and hold a list
  (about half a second) to enter selection mode, with that list selected.
  - A circle shows at the left of every row (● selected, ○ not); a tap now
    selects or unselects instead of opening the list.
  - The top bar shows ✕, "n selected" and a **Delete selected** button.
    "+ New list" and the footer links are hidden meanwhile.
  - **Delete selected** asks "Delete n lists? This cannot be undone." first.
  - ✕ or the phone's Back button leaves selection mode; so does unselecting
    the last list. No "Select all".
  - No vibration (see below).
- **No sounds or vibration** anywhere in the app (owner's choice, 2026-12-11).

### List

- Back arrow to Home; the list name (tap to rename).
- **"+ Add items"** opens a text box. Type or paste one item per line, then
  **Add**: each line becomes an item in To Buy, and the box closes and clears.
  Blank lines are skipped; leading bullets and numbering ("- ", "• ", "* ",
  "1.", "1)") are removed. A **Load list** button at the top right of the
  text box picks items from named lists (section 3a).
- **To Buy:** checkbox on the left moves the item to In the Trolley; ✕ on the
  far right moves it to Deleted.
- **In the Trolley:** unticking moves the item back to To Buy. No ✕ here
  (untick first, then delete).
- **Deleted:** collapsed by default, showing only the count. Items are grey and
  crossed out; ↺ restores an item to To Buy. Deleted items are never erased on
  their own: they are a record of what was not found or not wanted.
- **"Create a new list based on this":** copies all items, including those in
  the Trolley and Deleted, into a new list, all reset to To Buy (and its sort
  and supermarket, v1.3.0).
- **"Delete this list":** small, at the bottom, asks to confirm.
- All lists stay editable. Items are stored in the order they were entered;
  To Buy and In the Trolley can be shown sorted (section 3b). Deleted keeps
  the entered order. No undo bar: the Deleted section does that job.
- Labels in English.

## 3b. Sort, supermarket aisles, Edit as text (v1.3.0, agreed 2026-12-14)

### Sort To Buy

- Under the To Buy heading, a switch: **As entered · A–Z · Aisle**.
- Sorting only changes how items are **shown**; the stored order stays. In the
  Trolley follows the same sort (no aisle headings there, to keep it compact).
  Deleted is not sorted.
- Each list remembers its own choice. A new list starts with the sort and
  supermarket picked last; "Create a new list based on this" copies them.
- **A–Z** ignores capital letters.
- **Aisle:** a drop-down next to the switch picks the supermarket; it can be
  changed at any time on any list and only re-sorts (no items change). To Buy
  then shows small aisle headings in walking order, items A–Z within an aisle,
  and items matching no keyword under **Other** at the end.
- With no aisle files loaded, Aisle shows a hint pointing to the Aisles
  screen and the items as entered.

### Matching an item to an aisle

- A keyword matches when it appears at the **start of a word** in the item,
  ignoring capitals and extra spaces: "milk" matches "Milk 2L" and "Almond
  milk"; "apple" matches "Apples".
- If several keywords match, the **longest** wins ("apple juice" in Drinks
  beats "apple" in Fruit & Veg); equal length: the aisle earlier in the file.
- The app does not guess spellings: an item that matches nothing shows under
  Other, which shows which keywords to add.

### Aisles screen (opened from Home: "Supermarket aisles")

- One `.txt` file per supermarket, loaded with **+ Add from .txt file**
  (several at once). Name from the file name: `aisles_` dropped, `_` → space:
  `aisles_shop_suburb.txt` → "shop suburb". A file with the name of an existing
  supermarket (ignoring capitals) **replaces** it.
- File format (UTF-8), aisles in walking order:

  ```text
  Fruit&Vege:
  	apple
  	banana
  Bakery:
  	bread
  	roll
  ```

  A line ending in `:` is an aisle name; the lines under it are its keywords
  (tab or spaces in front, or none). Blank lines skipped; bullets removed;
  keywords stored in lower case; lines before the first aisle are ignored.
- The screen lists the supermarkets (alphabetical) with "n aisles"; tapping one
  shows its aisles and keywords to check the file; ✕ deletes (asks first).
- Supermarket files stay on the phone and in backups, never in the repository.

### Edit as text

- **Edit as text** by the To Buy heading (hidden when To Buy is empty or the
  text box is already open) opens the "Add items" box filled with the To Buy
  items, one per line, **in the order shown at that moment** (no aisle names).
  **Add** becomes **Save**; Load list is hidden meanwhile.
- **Save:** a line equal to an item (ignoring capitals and extra spaces) keeps
  that item; items whose line was removed move to **Deleted**; new lines
  become new To Buy items. The text's order becomes the To Buy "As entered"
  order. An item deleted with ✕ while the box is open comes back if its line
  is still in the text. **Cancel** changes nothing.
- To copy the list as text (e.g. to a messaging app): Edit as text, select
  all, copy, Cancel.

## 3a. Named lists (v1.1.0, agreed 2026-12-11)

Ready-made lists of things bought often (e.g. Full, Baking, Cleaning, Toilet),
used to fill a shopping list quickly.

### Load list screen (opened from the list screen)

- The **Load list** button sits at the top right of the "Add items" text box,
  so it works for a new list (the box is open) and for an existing one
  (**+ Add items** first).
- It opens a full screen with the named lists as rows, sorted alphabetically.
- Tapping a name opens it in place (the rows below move down) and shows its
  items like To Buy rows, **all ticked**. Untick what is not wanted.
- Opening another named list keeps the first open, with its ticks. Tapping an
  open name again closes it; its ticks are kept and still count. The row shows
  e.g. "5 of 8".
- Items already in To Buy or In the Trolley are marked "on list" and are not
  added again.
- **Add (n)** at the bottom (always visible) adds the ticked items to To Buy
  and returns to the list. n counts only items that will really be added.
  **Cancel**, ← or the phone's Back button returns without adding.
- Duplicates: an item ticked in more than one named list is added once.
  Comparison ignores capital letters and extra spaces. Items only in Deleted
  are added again as new To Buy items (the Deleted record stays).
- Order: named lists in the order they were opened, items in the order of
  their `.txt` file.
- Selections start fresh each time the screen is opened. Text already typed in
  the "Add items" box is kept.

### Add/Delete Named List screen (opened from Home)

- Lists the named lists (alphabetical) with their item count and a ✕ to delete
  (asks to confirm).
- **+ Add from .txt file** opens the phone's file picker (Files, Google Drive,
  iCloud); several files can be picked at once.
- A `.txt` file has one item per line (UTF-8, Notepad's default). The **file
  name is the list name**: `Baking.txt` → "Baking". Same cleaning as the text
  box (blank lines, bullets, numbering). Items are stored and shown **in lower
  case**; duplicates within a file are dropped.
- A file whose name matches an existing named list (ignoring capitals)
  **replaces** it, so a list is updated by editing its `.txt` and loading it
  again.
- Each phone keeps its own named lists (no sync, nothing built into the app).
  They are included in Export/Import backup.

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
  lists: [ { id, name, created, items: [ { id, text, state } ], sort?, store? } ]
  state: "toBuy" | "trolley" | "deleted"
  sort:  "entered" | "az" | "aisle"    (v1.3.0; missing = "entered")
  store: id of a supermarket in stores  (v1.3.0; optional)
  named: [ { id, name, items: [ "text", ... ] } ]     (v1.1.0; items in lower case)
  stores: [ { id, name, aisles: [ { name, keywords: [ "text", ... ] } ] } ]   (v1.3.0)
  lastSort, lastStore: the sort and supermarket picked last (v1.3.0; optional)
  ```

- Backups (v1.3.0) also carry `stores`; import adds supermarkets not on the
  phone yet (same name: the phone's copy is kept), like named lists.

- Backups (v1.1.0) also carry `named`. Importing adds lists and named lists
  that are not on the phone yet; a named list with the same name as one on
  the phone is skipped (the phone's copy is kept). Older backups without
  `named` still import.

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
| `docs/index.html` | All screens in one page (Home, List, Load list, Named lists, Aisles) |
| `docs/style.css` | Clean look, large tap targets |
| `docs/app.js` | All logic and saving |
| `docs/manifest.webmanifest` | App name "Lista Super", icon, full screen; makes Chrome offer "Install app" |
| `docs/sw.js` | Service worker: works offline, picks up updates |
| `docs/icons/` | 192 px and 512 px PNG icons, made by `tools/make_icons.py` |
| `tools/make_icons.py`, `.lock` | Icon script: `uv run tools/make_icons.py`; Pillow listed in its header, exact versions in the lock file |
| `README.md` | What it is, how to test, publish and update; app version |
| `CLAUDE.md` | Working notes for Claude: status, how a feature is done, conventions, testing |
| `.gitignore` | What Git must never store: Python caches, exported backups `lista-super-backup-*.json`, keys and secrets |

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
- [x] Named lists (section 3a) agreed with the owner, 2026-12-11; v1.1.0
      written.
- [x] Owner tested v1.1.0 on the PC (2026-12-11): works. Published.
- [x] Delete several lists (press and hold) agreed 2026-12-11; v1.2.0 written.
- [x] Owner tested v1.2.0 on the PC (2026-12-11): works. Published.
- [x] Checked on both phones (2026-12-14): `.txt` file picker, press and
      hold, Export backup all work; the iPhone Home Screen icon looks fine, so
      no separate iPhone icon is needed.
- [x] Sort To Buy, supermarket aisles, Edit as text (section 3b) agreed
      2026-12-14; v1.3.0 written.
- [x] Owner tested v1.3.0 on the PC (2026-12-14): works. Also agreed: items
      A–Z within an aisle; a new list starts with the sort and supermarket
      used last; a line kept in Edit as text brings back its item.
- [x] v1.3.0 published (2026-12-14); live site checked.
- [x] Housekeeping (2026-12-11): unused uv project removed; the icon script
      carries its own package list and lock file (`uv run tools/make_icons.py`).

## 9. Ideas discussed, not planned

- **A "real" app** (2026-12-11): possible without rewriting, with
  PWABuilder.com (Android package that still opens the site) or Capacitor
  (needs Node.js and Android Studio; iPhone needs a Mac and a paid Apple
  developer account). Decision: stay a PWA; reconsider only for features a
  browser cannot do (widgets, reminders).
- **Online sync** between phones (Firebase or Supabase): postponed, needs an
  account and sign-in (section 5). Named lists are loaded on each phone from
  `.txt` files instead.
- **Vibration on press-and-hold:** rejected, no sounds or vibration.
- **Select all** in selection mode: rejected, keeps the top bar simple.
