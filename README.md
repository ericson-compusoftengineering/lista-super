# Lista Super

A minimalist shopping-list app for Android and iPhone: paste a plain-text list, tick items
into the trolley, and keep a history of past trips. It is a Progressive Web App
(PWA): plain HTML, CSS and JavaScript, published with GitHub Pages and installed
on the phone through Chrome or Safari. Lists are stored only on the phone.

**App version:** 1.3.0

## Use it

1. On the phone, open `https://<username>.github.io/lista-super/` in Chrome.
2. Tap ⋮ → **Install app**.

On iPhone: open the same address in Safari → Share → **Add to Home Screen**.

## Test on the PC

```text
uv run --python 3.12 python -m http.server 8000 --directory docs
```

Open http://localhost:8000 in Chrome. Press F12, then the phone icon
(Toggle device toolbar), to see it at phone size. Stop the server with Ctrl+C.

## Publish an update

1. Change the files in `docs/`.
2. Raise `APP_VERSION` in `docs/app.js` and the version above. If files are
   added or removed, update the list and the `CACHE` name in `docs/sw.js`.
3. Commit and push. GitHub Pages updates in about a minute; the phone shows the
   new version the second time the app is opened with internet.

## Files

| File | Purpose |
|---|---|
| `docs/index.html` | All screens (Home, List, Load list, Named lists, Supermarket aisles) |
| `docs/style.css` | Look; light and dark follow the phone |
| `docs/app.js` | Logic and saving (`localStorage`) |
| `docs/manifest.webmanifest` | App name, icon, full screen |
| `docs/sw.js` | Offline support |
| `docs/icons/` | Icons, made by `tools/make_icons.py` |
| `tools/make_icons.py` | `uv run tools/make_icons.py` (needs internet the first time, to fetch Pillow) |
| `tools/make_icons.py.lock` | Exact package versions for the icon script |
| `PLAN.md`, `CLAUDE.md` | Design decisions and working notes |

## Record

- Template: none. Library sections: none (not an engineering calculation).
- Tools used for version 1.0.0: Python 3.12.9 with Pillow 13.0.0 (via uv 0.13.7)
  for the icons; Git 2.56.0.
- Version 1.1.0 (2026-12-11): named lists (Load list, Add/Delete Named List).
  No new tools; plain HTML, CSS and JavaScript edited in VS Code.
- Version 1.2.0 (2026-12-11): press and hold a list on Home to select several
  and delete them. No new tools.
- 2026-12-11, housekeeping (app unchanged, still 1.2.0): removed the unused uv
  project (`main.py`, `pyproject.toml`, `uv.lock`, `.python-version`). The icon
  script now lists Pillow in its own header, locked at Pillow 13.0.0 in
  `tools/make_icons.py.lock`; checked that it makes identical icons.
- Version 1.3.0 (2026-12-14): sort To Buy (As entered, A–Z, by supermarket
  aisle from `aisles_*.txt` files), Supermarket aisles screen, Edit as text.
  No new tools.
