// Lista Super: all app logic.
// Data is kept in the phone's browser storage (localStorage) and saved on every change.
'use strict';

const APP_VERSION = '1.3.0';
const STORAGE_KEY = 'listaSuper.v1';
const STATES = ['toBuy', 'trolley', 'deleted'];
const SORTS = ['entered', 'az', 'aisle'];

// ---------- Data ----------

let data = loadData();
let current = null;          // the list shown on screen 2
let cameFromHome = false;    // true when screen 2 was opened from screen 1 (so Back can go back)
let lastView = null;         // 'home' | 'list' | 'load' | 'named': the screen shown last
let load = null;             // ticks on the Load list screen (screen 3)
let loadPushed = false;      // true when screen 3 was opened with the button (so Back can go back)
let namedPushed = false;     // the same for screen 4
let aislesPushed = false;    // the same for screen 5
let shownToBuy = [];         // To Buy items in the order shown on screen 2 (for "Edit as text")
let editing = null;          // ids of the To Buy items put in the text box by "Edit as text"

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.lists)) {
        if (!Array.isArray(saved.named)) saved.named = [];   // data saved by v1.0.0
        if (!Array.isArray(saved.stores)) saved.stores = []; // data saved before v1.3.0
        return saved;
      }
    }
  } catch (err) {
    console.error('Could not read saved lists', err);
  }
  return { version: 1, lists: [], named: [], stores: [] };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const pad = (n) => String(n).padStart(2, '0');

function dateText(d) {
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

// New lists are always named "yyyy.mm.dd HH:MM", e.g. "2026.12.08 14:20".
function defaultName(d = new Date()) {
  return `${dateText(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function findList(id) {
  return data.lists.find((l) => l.id === id);
}

function createList(texts = []) {
  const list = {
    id: newId(),
    name: defaultName(),
    created: new Date().toISOString(),
    items: texts.map((text) => ({ id: newId(), text, state: 'toBuy' })),
  };
  // A new list starts with the sort and supermarket picked last.
  if (data.lastSort) list.sort = data.lastSort;
  if (data.lastStore) list.store = data.lastStore;
  data.lists.push(list);
  save();
  return list;
}

// Turn pasted text into item names: one per line, blank lines skipped,
// leading bullets ("- ", "• ", "* ") and numbering ("1. ", "2) ") removed.
function parseLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:[-*•·–]+\s*|\d+[.)]\s+)/, '').trim())
    .filter(Boolean);
}

// Key used to compare items: lower case, single spaces ("Milk " = "milk").
// Named-list items are stored in this form, so they show in lower case.
function itemKey(text) {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Items of a named list: lower case, each only once, in their original order.
function namedItems(texts) {
  return [...new Set(texts.map(itemKey).filter(Boolean))];
}

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
const byText = (a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base' });

function sortedNamed() {
  return [...data.named].sort(byName);
}

// ---------- Supermarket aisles (v1.3.0) ----------

function sortedStores() {
  return [...data.stores].sort(byName);
}

// "aisles_shop_suburb.txt" -> "shop suburb".
function storeName(fileName) {
  const base = fileName.replace(/\.txt$/i, '').trim();
  const name = base.replace(/^aisles(?:[_\s-]+|$)/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  return name || base;
}

// An aisle file: a line ending in ":" starts an aisle; the lines under it are its keywords.
function parseAisles(text) {
  const aisles = [];
  let aisle = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.endsWith(':')) {
      const name = line.slice(0, -1).trim();
      aisle = name ? { name, keywords: [] } : null;
      if (aisle) aisles.push(aisle);
      continue;
    }
    const [keyword] = parseLines(line); // removes bullets and numbering
    if (!aisle || !keyword) continue;   // lines before the first aisle are ignored
    const key = itemKey(keyword);
    if (!aisle.keywords.includes(key)) aisle.keywords.push(key);
  }
  return aisles;
}

// The supermarket used for a list: its own, else the one picked last, else the first by name.
function storeFor(list) {
  return data.stores.find((s) => s.id === list.store) ||
    data.stores.find((s) => s.id === data.lastStore) ||
    sortedStores()[0] || null;
}

// True when keyword appears at the start of a word in text ("milk" in "almond milk 1l").
function startsWord(text, keyword) {
  for (let i = text.indexOf(keyword); i !== -1; i = text.indexOf(keyword, i + 1)) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1])) return true;
  }
  return false;
}

// Index of the aisle an item belongs to, or -1 (Other). The longest matching keyword wins;
// for equal length, the aisle earlier in the file.
function aisleOf(store, text) {
  const key = itemKey(text);
  let best = -1, bestLength = 0;
  store.aisles.forEach((aisle, n) => {
    for (const keyword of aisle.keywords) {
      if (keyword.length > bestLength && startsWord(key, keyword)) {
        best = n;
        bestLength = keyword.length;
      }
    }
  });
  return best;
}

// Items in the order a list shows them, as groups [{ name, items }] (name null: no heading).
// Sorting only changes the display; the stored order stays.
function arrange(items, list) {
  const sort = list.sort || 'entered';
  if (sort === 'az') return [{ name: null, items: [...items].sort(byText) }];
  const store = sort === 'aisle' ? storeFor(list) : null;
  if (!store) return [{ name: null, items }];
  const groups = store.aisles.map((aisle) => ({ name: aisle.name, items: [] }));
  const other = { name: 'Other', items: [] };
  for (const item of items) {
    const n = aisleOf(store, item.text);
    (n < 0 ? other : groups[n]).items.push(item);
  }
  return [...groups, other]
    .filter((g) => g.items.length)
    .map((g) => ({ name: g.name, items: g.items.sort(byText) }));
}

// ---------- Small DOM helpers ----------

const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Navigation ----------
// The address says which screen is shown, so the phone's Back button works:
//   "#/list/<id>"       a list (screen 2)
//   "#/list/<id>/load"  Load list for that list (screen 3)
//   "#/named"           Add/Delete Named List (screen 4)
//   "#/aisles"          Supermarket aisles (screen 5)
//   anything else       Home (screen 1)

function route() {
  if (location.hash === '#/named') return showNamed();
  if (location.hash === '#/aisles') return showAisles();
  if (location.hash === '#/select') {
    if (selected.size) return showHome(true);
    history.replaceState(null, '', '#/'); // e.g. the page was reloaded in selection mode
  }
  const match = location.hash.match(/^#\/list\/([^/]+)(\/load)?$/);
  const list = match && findList(decodeURIComponent(match[1]));
  if (list && match[2]) return showLoad(list);
  if (list) return showList(list);
  cameFromHome = false;
  showHome();
}

function showView(id) {
  for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== id;
}

function openList(id) {
  cameFromHome = true;
  location.hash = '#/list/' + encodeURIComponent(id);
}

function goHome() {
  if (cameFromHome) history.back();
  else location.replace('#/');
}

// ---------- Screen 1: Home / History ----------

// selectMode: true while choosing lists to delete (address "#/select").
function showHome(selectMode = false) {
  const wasHome = lastView === 'home';
  current = null;
  lastView = 'home';
  namedPushed = false;
  aislesPushed = false;
  selecting = selectMode;
  if (!selecting) selected.clear();
  showView('home');
  document.title = 'Lista Super';

  $('home-title').hidden = selecting;
  $('select-bar').hidden = !selecting;
  $('new-list').classList.toggle('invisible', selecting); // keeps its space, so rows don't jump
  $('home-footer').hidden = selecting;
  renderHistory();
  if (!wasHome) window.scrollTo(0, 0);
}

function renderHistory() {
  const lists = [...data.lists].sort((a, b) => b.created.localeCompare(a.created)); // newest first
  $('history').replaceChildren(...lists.map(historyRow));
  $('history-empty').hidden = lists.length > 0;
  $('select-count').textContent = `${selected.size} selected`;
}

function historyRow(list) {
  const active = list.items.filter((i) => i.state !== 'deleted').length;
  const toBuy = list.items.filter((i) => i.state === 'toBuy').length;
  let summary = 'Empty';
  if (active > 0) {
    summary = `${active} item${active === 1 ? '' : 's'} · ` +
      (toBuy > 0 ? `${toBuy} to buy` : 'all in the trolley');
  }

  const isSelected = selecting && selected.has(list.id);
  const button = el('button', 'history-item' + (isSelected ? ' selected' : ''));
  if (selecting) {
    button.setAttribute('aria-pressed', String(isSelected));
    button.append(el('span', 'select-dot', isSelected ? '✓' : ''));
  }
  const text = el('span', 'history-text');
  text.append(el('span', 'history-name', list.name || '(no name)'),
              el('span', 'history-summary', summary));
  button.append(text);

  button.addEventListener('click', () => {
    if (selecting) toggleSelected(list.id);
    else openList(list.id);
  });
  onLongPress(button, () => {
    if (selecting) toggleSelected(list.id);
    else enterSelect(list.id);
  });

  const li = el('li');
  li.append(button);
  return li;
}

// ---------- Selection mode: delete several lists ----------
// Press and hold a list to start. No vibration or sound (owner's choice).

const LONG_PRESS_MS = 500;
let selecting = false;
let selected = new Set();       // ids of the selected lists
let suppressClick = false;      // the click that ends a long press must not also count as a tap

function onLongPress(node, action) {
  let timer = null, startX = 0, startY = 0;
  const cancel = () => { clearTimeout(timer); timer = null; };
  node.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    suppressClick = false;
    startX = e.clientX;
    startY = e.clientY;
    timer = setTimeout(() => { timer = null; suppressClick = true; action(); }, LONG_PRESS_MS);
  });
  node.addEventListener('pointermove', (e) => {
    if (timer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel(); // scrolling
  });
  node.addEventListener('pointerup', cancel);
  node.addEventListener('pointercancel', cancel);
  node.addEventListener('pointerleave', cancel);
  node.addEventListener('contextmenu', (e) => e.preventDefault()); // no phone menu on hold
}

function enterSelect(id) {
  selected = new Set([id]);
  location.hash = '#/select';   // a history entry, so the phone's Back button leaves selection mode
}

function leaveSelect() {
  history.back();
}

function toggleSelected(id) {
  if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  if (selected.size === 0) leaveSelect();
  else renderHistory();
}

function deleteSelected() {
  const n = selected.size;
  if (!n) return;
  if (!confirm(`Delete ${plural(n, 'list')}?\nThis cannot be undone.`)) return;
  data.lists = data.lists.filter((l) => !selected.has(l.id));
  save();
  leaveSelect();
}

// ---------- Screen 2: Active list ----------

function showList(list) {
  // Coming back from Load list: keep the Deleted box and any text typed in the Add box.
  const returning = lastView === 'load' && current === list;
  current = list;
  lastView = 'list';
  load = null;
  loadPushed = false;
  showView('list');
  $('list-name').value = list.name;
  document.title = list.name + ' · Lista Super';
  renderItems();
  if (!returning) {
    $('deleted-box').open = false;
    closeAddPanel();
  }
  if (!$('add-text').value.trim()) {
    if (list.items.length === 0) openAddPanel();
    else closeAddPanel();
  }
  window.scrollTo(0, 0);
}

function renderItems() {
  const groups = { toBuy: [], trolley: [], deleted: [] };
  for (const item of current.items) (groups[item.state] || groups.toBuy).push(item);

  // To Buy: sorted, with aisle headings when sorted by aisle. Trolley: same sort, no headings.
  const toBuy = arrange(groups.toBuy, current);
  shownToBuy = toBuy.flatMap((g) => g.items);
  const rows = [];
  for (const g of toBuy) {
    if (g.name !== null) rows.push(el('li', 'aisle-head', g.name));
    rows.push(...g.items.map(itemRow));
  }
  $('tobuy').replaceChildren(...rows);
  $('trolley').replaceChildren(...arrange(groups.trolley, current).flatMap((g) => g.items).map(itemRow));
  $('deleted').replaceChildren(...groups.deleted.map(itemRow));

  $('count-tobuy').textContent = `(${groups.toBuy.length})`;
  $('count-trolley').textContent = `(${groups.trolley.length})`;
  $('count-deleted').textContent = `(${groups.deleted.length})`;
  $('tobuy-empty').hidden = groups.toBuy.length > 0;
  renderSortBar(groups.toBuy.length + groups.trolley.length > 0);
  updateEditButton();
}

// The sort switch (As entered · A–Z · Aisle) and the supermarket drop-down.
function renderSortBar(hasItems) {
  const sort = current.sort || 'entered';
  const aisle = sort === 'aisle';
  const stores = sortedStores();
  $('sort-row').hidden = !hasItems;
  for (const b of document.querySelectorAll('#sort-row [data-sort]')) {
    b.setAttribute('aria-pressed', String(b.dataset.sort === sort));
  }
  $('store-pick').hidden = !aisle || stores.length === 0;
  $('no-stores').hidden = !hasItems || !aisle || stores.length > 0;
  if (aisle && stores.length) {
    $('store-pick').replaceChildren(...stores.map((s) => {
      const option = el('option', null, s.name);
      option.value = s.id;
      return option;
    }));
    $('store-pick').value = storeFor(current).id;
  }
}

function setSort(sort) {
  current.sort = sort;
  data.lastSort = sort;
  if (sort === 'aisle') {
    const store = storeFor(current);
    if (store) current.store = store.id;
  }
  save();
  renderItems();
}

// Changing the supermarket only re-sorts; no items change.
function pickStore(id) {
  current.store = id;
  data.lastStore = id;
  save();
  renderItems();
}

// "Edit as text": only when To Buy has items and the text box is closed.
function updateEditButton() {
  $('edit-text').hidden = shownToBuy.length === 0 || !$('add-panel').hidden;
}

function itemRow(item) {
  const li = el('li', 'item ' + item.state);

  if (item.state === 'deleted') {
    const restore = el('button', 'icon-btn restore', '↺');
    restore.setAttribute('aria-label', 'Restore ' + item.text);
    restore.addEventListener('click', () => setState(item, 'toBuy'));
    li.append(restore, el('span', 'item-text', item.text));
    return li;
  }

  const label = el('label', 'item-label');
  const checkbox = el('input');
  checkbox.type = 'checkbox';
  checkbox.checked = item.state === 'trolley';
  checkbox.addEventListener('change', () => setState(item, checkbox.checked ? 'trolley' : 'toBuy'));
  label.append(checkbox, el('span', 'item-text', item.text));
  li.append(label);

  if (item.state === 'toBuy') {
    const remove = el('button', 'icon-btn remove', '✕');
    remove.setAttribute('aria-label', 'Delete ' + item.text);
    remove.addEventListener('click', () => setState(item, 'deleted'));
    li.append(remove);
  }
  return li;
}

function setState(item, state) {
  item.state = state;
  save();
  renderItems();
}

// Add items panel. In "Edit as text" mode (editing set) Add becomes Save and Load list hides.
function openAddPanel() {
  $('add-panel').hidden = false;
  $('add-toggle').hidden = true;
  $('add-submit').textContent = editing ? 'Save' : 'Add';
  $('load-open').hidden = !!editing;
  updateEditButton();
  $('add-text').focus();
}

function closeAddPanel() {
  editing = null;
  $('add-text').value = '';
  $('add-panel').hidden = true;
  $('add-toggle').hidden = false;
  updateEditButton();
}

function submitAddPanel() {
  if (editing) saveEditedText();
  else addItems();
}

function addItems() {
  const texts = parseLines($('add-text').value);
  for (const text of texts) current.items.push({ id: newId(), text, state: 'toBuy' });
  if (texts.length) save();
  closeAddPanel();
  renderItems();
}

// "Edit as text": the To Buy items, one per line, in the order shown (no aisle names).
function openEditText() {
  editing = shownToBuy.map((i) => i.id);
  $('add-text').value = shownToBuy.map((i) => i.text).join('\n');
  openAddPanel();
}

// Save: a line equal to an item keeps it; items whose line was removed move to Deleted;
// new lines become new To Buy items. The text's order becomes the stored ("As entered") order.
function saveEditedText() {
  const pool = editing.map((id) => current.items.find((i) => i.id === id)).filter(Boolean);
  const used = new Set();
  const ordered = [];
  for (const text of parseLines($('add-text').value)) {
    const match = pool.find((i) => !used.has(i) && itemKey(i.text) === itemKey(text));
    if (match) {
      used.add(match);
      match.text = text;
      if (match.state === 'deleted') match.state = 'toBuy'; // deleted meanwhile, but the line was kept
      ordered.push(match);
    } else {
      ordered.push({ id: newId(), text, state: 'toBuy' });
    }
  }
  for (const item of pool) if (!used.has(item) && item.state === 'toBuy') item.state = 'deleted';
  const placed = new Set(ordered);
  current.items = [...current.items.filter((i) => !placed.has(i)), ...ordered];
  save();
  closeAddPanel();
  renderItems();
}

// Rename
function saveName() {
  const name = $('list-name').value.trim();
  if (name) {
    current.name = name;
    document.title = name + ' · Lista Super';
    save();
  }
}

function finishRename() {
  if (!current) return;
  if (!$('list-name').value.trim()) $('list-name').value = current.name; // empty name not allowed
  saveName();
}

// "Create a new list based on this": copy every item (also Trolley and Deleted), all back to To Buy.
function copyList() {
  const copy = createList(current.items.map((i) => i.text));
  if (current.sort) copy.sort = current.sort;   // keeps this list's sort and supermarket
  if (current.store) copy.store = current.store;
  save();
  location.replace('#/list/' + encodeURIComponent(copy.id));
}

function deleteList() {
  if (!confirm(`Delete the list “${current.name}”?\nThis cannot be undone.`)) return;
  data.lists = data.lists.filter((l) => l.id !== current.id);
  save();
  goHome();
}

// ---------- Screen 3: Load list ----------
// Named lists open in place; their items start ticked. Ticks are kept when a named list
// is closed again, and "Add" brings every ticked item (each once) into To Buy.

function openLoad() {
  load = null;               // fresh ticks every time
  loadPushed = true;
  location.hash = '#/list/' + encodeURIComponent(current.id) + '/load';
}

function closeLoad() {
  if (loadPushed) history.back();
  else location.replace('#/list/' + encodeURIComponent(current.id));
}

function showLoad(list) {
  current = list;
  lastView = 'load';
  if (!load || load.listId !== list.id) {
    // opened: named lists opened at least once (in opening order); their ticked items count
    // expanded: named lists open on screen now; unticked: named list id -> Set of item keys
    load = { listId: list.id, opened: new Set(), expanded: new Set(), unticked: new Map() };
  }
  showView('load');
  document.title = 'Load list · Lista Super';
  renderLoad();
  window.scrollTo(0, 0);
}

// Keys of items already in To Buy or In the Trolley: these are not added again.
function onListKeys() {
  return new Set(current.items.filter((i) => i.state !== 'deleted').map((i) => itemKey(i.text)));
}

function isTicked(named, key) {
  const off = load.unticked.get(named.id);
  return load.opened.has(named.id) && !(off && off.has(key));
}

// The items "Add" will bring in: ticked, not already on the list, each only once.
function itemsToLoad() {
  const skip = onListKeys();
  const texts = [];
  for (const id of load.opened) {
    const named = data.named.find((n) => n.id === id);
    if (!named) continue;
    for (const key of named.items) {
      if (isTicked(named, key) && !skip.has(key)) {
        skip.add(key);
        texts.push(key);
      }
    }
  }
  return texts;
}

function renderLoad() {
  const named = sortedNamed();
  const onList = onListKeys();
  $('load-lists').replaceChildren(...named.map((n) => namedBlock(n, onList)));
  $('load-empty').hidden = named.length > 0;

  const count = itemsToLoad().length;
  $('load-add').textContent = count ? `Add (${count})` : 'Add';
  $('load-add').disabled = count === 0;
}

function namedBlock(named, onList) {
  const open = load.expanded.has(named.id);
  const total = named.items.length;
  const summary = load.opened.has(named.id)
    ? `${named.items.filter((key) => isTicked(named, key)).length} of ${total}`
    : `${total} item${total === 1 ? '' : 's'}`;

  const head = el('button', 'named-head' + (open ? ' open' : ''));
  head.setAttribute('aria-expanded', String(open));
  head.append(el('span', 'named-name', named.name), el('span', 'count', summary));
  head.addEventListener('click', () => toggleNamed(named));

  const li = el('li', 'named-block');
  li.append(head);
  if (open) {
    const ul = el('ul');
    ul.append(...named.items.map((key) => loadRow(named, key, onList.has(key))));
    li.append(ul);
  }
  return li;
}

function toggleNamed(named) {
  if (load.expanded.has(named.id)) {
    load.expanded.delete(named.id);
  } else {
    load.expanded.add(named.id);
    load.opened.add(named.id);
  }
  renderLoad();
}

function loadRow(named, key, alreadyOnList) {
  const checkbox = el('input');
  checkbox.type = 'checkbox';
  checkbox.checked = isTicked(named, key);
  checkbox.addEventListener('change', () => {
    if (!load.unticked.has(named.id)) load.unticked.set(named.id, new Set());
    const off = load.unticked.get(named.id);
    if (checkbox.checked) off.delete(key);
    else off.add(key);
    renderLoad();
  });

  const label = el('label', 'item-label');
  label.append(checkbox, el('span', 'item-text', key));
  if (alreadyOnList) label.append(el('span', 'tag', 'on list'));
  const li = el('li', 'item');
  li.append(label);
  return li;
}

function addLoaded() {
  const texts = itemsToLoad();
  for (const text of texts) current.items.push({ id: newId(), text, state: 'toBuy' });
  if (texts.length) save();
  closeLoad();
}

// ---------- Screen 4: Add/Delete Named List ----------

function openNamed() {
  namedPushed = true;
  location.hash = '#/named';
}

function closeNamed() {
  if (namedPushed) history.back();
  else location.replace('#/');
}

function showNamed() {
  current = null;
  lastView = 'named';
  showView('named');
  document.title = 'Named lists · Lista Super';
  renderNamed();
  window.scrollTo(0, 0);
}

function renderNamed() {
  const named = sortedNamed();
  $('named-lists').replaceChildren(...named.map(namedRow));
  $('named-empty').hidden = named.length > 0;
}

function namedRow(named) {
  const n = named.items.length;
  const info = el('div', 'named-info');
  info.append(el('span', 'history-name', named.name),
              el('span', 'history-summary', `${n} item${n === 1 ? '' : 's'}`));

  const remove = el('button', 'icon-btn remove', '✕');
  remove.setAttribute('aria-label', 'Delete ' + named.name);
  remove.addEventListener('click', () => {
    if (!confirm(`Delete the named list “${named.name}”?`)) return;
    data.named = data.named.filter((x) => x.id !== named.id);
    save();
    renderNamed();
  });

  const li = el('li', 'item');
  li.append(info, remove);
  return li;
}

// Each .txt file becomes a named list called after the file ("Baking.txt" -> "Baking").
// A file with the name of an existing named list replaces it.
async function importNamedFiles(files) {
  const added = [], replaced = [], skipped = [];
  for (const file of files) {
    const name = file.name.replace(/\.txt$/i, '').trim();
    let items = [];
    try {
      items = namedItems(parseLines(await file.text()));
    } catch (err) {
      console.error('Could not read ' + file.name, err);
    }
    if (!name || items.length === 0) {
      skipped.push(file.name);
      continue;
    }
    const existing = data.named.find((n) => itemKey(n.name) === itemKey(name));
    if (existing) {
      existing.name = name;
      existing.items = items;
      replaced.push(name);
    } else {
      data.named.push({ id: newId(), name, items });
      added.push(name);
    }
  }
  if (added.length || replaced.length) save();
  renderNamed();

  // Say what happened only when it is not the plain "added" case.
  if (replaced.length || skipped.length) {
    const lines = [];
    if (added.length) lines.push('Added: ' + added.join(', '));
    if (replaced.length) lines.push('Replaced: ' + replaced.join(', '));
    if (skipped.length) lines.push('Skipped (empty or unreadable): ' + skipped.join(', '));
    alert(lines.join('\n'));
  }
}

// ---------- Screen 5: Supermarket aisles ----------

let storesOpen = new Set();   // supermarkets shown opened (aisles and keywords visible)

function openAisles() {
  aislesPushed = true;
  location.hash = '#/aisles';
}

function closeAisles() {
  if (aislesPushed) history.back();
  else location.replace('#/');
}

function showAisles() {
  current = null;
  lastView = 'aisles';
  showView('aisles');
  document.title = 'Supermarket aisles · Lista Super';
  renderAisles();
  window.scrollTo(0, 0);
}

function renderAisles() {
  const stores = sortedStores();
  $('store-list').replaceChildren(...stores.map(storeBlock));
  $('stores-empty').hidden = stores.length > 0;
}

function storeBlock(store) {
  const open = storesOpen.has(store.id);
  const head = el('button', 'named-head' + (open ? ' open' : ''));
  head.setAttribute('aria-expanded', String(open));
  head.append(el('span', 'named-name', store.name), el('span', 'count', plural(store.aisles.length, 'aisle')));
  head.addEventListener('click', () => {
    if (open) storesOpen.delete(store.id);
    else storesOpen.add(store.id);
    renderAisles();
  });

  const remove = el('button', 'icon-btn remove', '✕');
  remove.setAttribute('aria-label', 'Delete ' + store.name);
  remove.addEventListener('click', () => {
    if (!confirm(`Delete the supermarket “${store.name}”?`)) return;
    data.stores = data.stores.filter((s) => s.id !== store.id);
    save();
    renderAisles();
  });

  const top = el('div', 'store-top' + (open ? ' open' : ''));
  top.append(head, remove);
  const li = el('li', 'named-block');
  li.append(top);
  if (open) {
    const ul = el('ul');
    ul.append(...store.aisles.map((aisle) => {
      const row = el('li', 'aisle-row');
      row.append(el('span', 'history-name', aisle.name),
                 el('span', 'history-summary', aisle.keywords.join(', ') || '(no keywords)'));
      return row;
    }));
    li.append(ul);
  }
  return li;
}

// Each .txt file becomes a supermarket ("aisles_shop_suburb.txt" -> "shop suburb").
// A file with the name of an existing supermarket replaces it.
async function importAisleFiles(files) {
  const added = [], replaced = [], skipped = [];
  for (const file of files) {
    const name = storeName(file.name);
    let aisles = [];
    try {
      aisles = parseAisles(await file.text());
    } catch (err) {
      console.error('Could not read ' + file.name, err);
    }
    if (!name || aisles.length === 0) {
      skipped.push(file.name);
      continue;
    }
    const existing = data.stores.find((s) => itemKey(s.name) === itemKey(name));
    if (existing) {
      existing.name = name;
      existing.aisles = aisles;
      replaced.push(name);
    } else {
      data.stores.push({ id: newId(), name, aisles });
      added.push(name);
    }
  }
  if (added.length || replaced.length) save();
  renderAisles();

  if (replaced.length || skipped.length) {
    const lines = [];
    if (added.length) lines.push('Added: ' + added.join(', '));
    if (replaced.length) lines.push('Replaced: ' + replaced.join(', '));
    if (skipped.length) lines.push('Skipped (no aisles found, or unreadable): ' + skipped.join(', '));
    alert(lines.join('\n'));
  }
}

// ---------- Backup ----------

async function exportBackup() {
  const backup = {
    app: 'Lista Super',
    version: APP_VERSION,
    exported: new Date().toISOString(),
    lists: data.lists,
    named: data.named,
    stores: data.stores,
  };
  const fileName = `lista-super-backup-${dateText(new Date())}.json`;
  const file = new File([JSON.stringify(backup, null, 2)], fileName, { type: 'application/json' });

  // Try the phone's Share menu first (e.g. to Google Drive) ...
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return; // the user closed the Share menu
    }
  }
  // ... otherwise save it as a download.
  const url = URL.createObjectURL(file);
  const link = el('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function cleanList(raw) {
  const created = new Date(raw.created);
  const list = {
    id: String(raw.id || newId()),
    name: String(raw.name || defaultName()),
    created: isNaN(created) ? new Date().toISOString() : created.toISOString(),
    items: (Array.isArray(raw.items) ? raw.items : [])
      .filter((i) => i && typeof i.text === 'string' && i.text.trim())
      .map((i) => ({
        id: String(i.id || newId()),
        text: i.text.trim(),
        state: STATES.includes(i.state) ? i.state : 'toBuy',
      })),
  };
  if (SORTS.includes(raw.sort)) list.sort = raw.sort;           // v1.3.0, optional
  if (typeof raw.store === 'string' && raw.store) list.store = raw.store;
  return list;
}

function cleanStore(raw) {
  if (!raw || typeof raw.name !== 'string' || !raw.name.trim() || !Array.isArray(raw.aisles)) return null;
  const aisles = raw.aisles
    .filter((a) => a && typeof a.name === 'string' && a.name.trim())
    .map((a) => ({
      name: a.name.trim(),
      keywords: namedItems((Array.isArray(a.keywords) ? a.keywords : []).filter((k) => typeof k === 'string')),
    }));
  if (!aisles.length) return null;
  // Keep the id so imported lists still point to their supermarket, unless it is already taken.
  const id = String(raw.id || '');
  return { id: id && !data.stores.some((s) => s.id === id) ? id : newId(), name: raw.name.trim(), aisles };
}

function cleanNamed(raw) {
  if (!raw || typeof raw.name !== 'string' || !raw.name.trim() || !Array.isArray(raw.items)) return null;
  const items = namedItems(raw.items.filter((t) => typeof t === 'string'));
  return items.length ? { id: newId(), name: raw.name.trim(), items } : null;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Import adds the lists and named lists from a backup file. Those already on the phone are kept
// (a named list counts as already here when one with the same name exists).
async function importBackup(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const lists = Array.isArray(parsed) ? parsed : parsed && parsed.lists;
    if (!Array.isArray(lists)) throw new Error('No lists found in this file.');
    const named = (!Array.isArray(parsed) && Array.isArray(parsed.named)) ? parsed.named : [];

    const existing = new Set(data.lists.map((l) => l.id));
    const fresh = lists.filter((l) => l && typeof l === 'object').map(cleanList)
      .filter((l) => !existing.has(l.id));

    const names = new Set(data.named.map((n) => itemKey(n.name)));
    const freshNamed = [];
    for (const raw of named) {
      const n = cleanNamed(raw);
      if (n && !names.has(itemKey(n.name))) {
        names.add(itemKey(n.name));
        freshNamed.push(n);
      }
    }

    const stores = (!Array.isArray(parsed) && Array.isArray(parsed.stores)) ? parsed.stores : [];
    const storeNames = new Set(data.stores.map((s) => itemKey(s.name)));
    const freshStores = [];
    for (const raw of stores) {
      const s = cleanStore(raw);
      if (s && !storeNames.has(itemKey(s.name))) {
        storeNames.add(itemKey(s.name));
        freshStores.push(s);
      }
    }

    if (fresh.length === 0 && freshNamed.length === 0 && freshStores.length === 0) {
      alert('Nothing new to import: everything in this backup is already here.');
      return;
    }
    const parts = [];
    if (fresh.length) parts.push(plural(fresh.length, 'list'));
    if (freshNamed.length) parts.push(plural(freshNamed.length, 'named list'));
    if (freshStores.length) parts.push(plural(freshStores.length, 'supermarket'));
    const what = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0];
    if (!confirm(`Import ${what}?\nLists already on this phone are kept.`)) return;
    data.lists.push(...fresh);
    data.named.push(...freshNamed);
    data.stores.push(...freshStores);
    save();
    showHome();
  } catch (err) {
    alert('Could not read this backup file.\n' + err.message);
  }
}

// ---------- Start ----------

function start() {
  $('version').textContent = 'v' + APP_VERSION;

  $('new-list').addEventListener('click', () => openList(createList().id));
  $('export').addEventListener('click', exportBackup);
  $('import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) importBackup(file);
  });

  $('select-cancel').addEventListener('click', leaveSelect);
  $('delete-selected').addEventListener('click', deleteSelected);
  // Swallow the click that follows a long press (the row under the finger may be a new one).
  document.addEventListener('click', (e) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  $('named-open').addEventListener('click', openNamed);
  $('named-back').addEventListener('click', closeNamed);
  $('named-add').addEventListener('click', () => $('named-file').click());
  $('named-file').addEventListener('change', (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (files.length) importNamedFiles(files);
  });

  $('load-open').addEventListener('click', openLoad);
  $('load-back').addEventListener('click', closeLoad);
  $('load-cancel').addEventListener('click', closeLoad);
  $('load-add').addEventListener('click', addLoaded);

  $('back').addEventListener('click', () => { finishRename(); goHome(); });
  $('list-name').addEventListener('input', saveName);
  $('list-name').addEventListener('blur', finishRename);
  $('list-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  $('add-toggle').addEventListener('click', openAddPanel);
  $('add-cancel').addEventListener('click', closeAddPanel);
  $('add-submit').addEventListener('click', submitAddPanel);
  $('edit-text').addEventListener('click', openEditText);
  for (const b of document.querySelectorAll('#sort-row [data-sort]')) {
    b.addEventListener('click', () => setSort(b.dataset.sort));
  }
  $('store-pick').addEventListener('change', (e) => pickStore(e.target.value));

  $('aisles-open').addEventListener('click', openAisles);
  $('aisles-back').addEventListener('click', closeAisles);
  $('aisles-add').addEventListener('click', () => $('aisles-file').click());
  $('aisles-file').addEventListener('change', (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (files.length) importAisleFiles(files);
  });

  $('copy-list').addEventListener('click', copyList);
  $('delete-list').addEventListener('click', deleteList);

  window.addEventListener('hashchange', route);
  route();

  // Ask Chrome to keep the lists even when the phone is low on space.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

  // Offline support.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}

start();
