// Lista Super: all app logic.
// Data is kept in the phone's browser storage (localStorage) and saved on every change.
'use strict';

const APP_VERSION = '1.0.0';
const STORAGE_KEY = 'listaSuper.v1';
const STATES = ['toBuy', 'trolley', 'deleted'];

// ---------- Data ----------

let data = loadData();
let current = null;          // the list shown on screen 2
let cameFromHome = false;    // true when screen 2 was opened from screen 1 (so Back can go back)

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.lists)) return saved;
    }
  } catch (err) {
    console.error('Could not read saved lists', err);
  }
  return { version: 1, lists: [] };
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

// ---------- Small DOM helpers ----------

const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Navigation ----------
// The address ends in "#/list/<id>" while a list is open, so the phone's Back button works.

function route() {
  const match = location.hash.match(/^#\/list\/(.+)$/);
  const list = match && findList(decodeURIComponent(match[1]));
  if (list) {
    showList(list);
  } else {
    cameFromHome = false;
    showHome();
  }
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

function showHome() {
  current = null;
  $('home').hidden = false;
  $('list').hidden = true;
  document.title = 'Lista Super';

  const lists = [...data.lists].sort((a, b) => b.created.localeCompare(a.created)); // newest first
  $('history').replaceChildren(...lists.map(historyRow));
  $('history-empty').hidden = lists.length > 0;
  window.scrollTo(0, 0);
}

function historyRow(list) {
  const active = list.items.filter((i) => i.state !== 'deleted').length;
  const toBuy = list.items.filter((i) => i.state === 'toBuy').length;
  let summary = 'Empty';
  if (active > 0) {
    summary = `${active} item${active === 1 ? '' : 's'} · ` +
      (toBuy > 0 ? `${toBuy} to buy` : 'all in the trolley');
  }

  const button = el('button', 'history-item');
  button.append(el('span', 'history-name', list.name || '(no name)'),
                el('span', 'history-summary', summary));
  button.addEventListener('click', () => openList(list.id));

  const li = el('li');
  li.append(button);
  return li;
}

// ---------- Screen 2: Active list ----------

function showList(list) {
  current = list;
  $('home').hidden = true;
  $('list').hidden = false;
  $('list-name').value = list.name;
  document.title = list.name + ' · Lista Super';
  $('deleted-box').open = false;
  renderItems();
  if (list.items.length === 0) openAddPanel();
  else closeAddPanel();
  window.scrollTo(0, 0);
}

function renderItems() {
  const groups = { toBuy: [], trolley: [], deleted: [] };
  for (const item of current.items) (groups[item.state] || groups.toBuy).push(item);

  $('tobuy').replaceChildren(...groups.toBuy.map(itemRow));
  $('trolley').replaceChildren(...groups.trolley.map(itemRow));
  $('deleted').replaceChildren(...groups.deleted.map(itemRow));

  $('count-tobuy').textContent = `(${groups.toBuy.length})`;
  $('count-trolley').textContent = `(${groups.trolley.length})`;
  $('count-deleted').textContent = `(${groups.deleted.length})`;
  $('tobuy-empty').hidden = groups.toBuy.length > 0;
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

// Add items panel
function openAddPanel() {
  $('add-panel').hidden = false;
  $('add-toggle').hidden = true;
  $('add-text').focus();
}

function closeAddPanel() {
  $('add-text').value = '';
  $('add-panel').hidden = true;
  $('add-toggle').hidden = false;
}

function addItems() {
  const texts = parseLines($('add-text').value);
  for (const text of texts) current.items.push({ id: newId(), text, state: 'toBuy' });
  if (texts.length) save();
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
  location.replace('#/list/' + encodeURIComponent(copy.id));
}

function deleteList() {
  if (!confirm(`Delete the list “${current.name}”?\nThis cannot be undone.`)) return;
  data.lists = data.lists.filter((l) => l.id !== current.id);
  save();
  goHome();
}

// ---------- Backup ----------

async function exportBackup() {
  const backup = {
    app: 'Lista Super',
    version: APP_VERSION,
    exported: new Date().toISOString(),
    lists: data.lists,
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
  return {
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
}

// Import adds the lists from a backup file. Lists already on the phone are kept.
async function importBackup(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const lists = Array.isArray(parsed) ? parsed : parsed && parsed.lists;
    if (!Array.isArray(lists)) throw new Error('No lists found in this file.');

    const existing = new Set(data.lists.map((l) => l.id));
    const fresh = lists.filter((l) => l && typeof l === 'object').map(cleanList)
      .filter((l) => !existing.has(l.id));

    if (fresh.length === 0) {
      alert('Nothing new to import: every list in this backup is already here.');
      return;
    }
    const n = fresh.length;
    if (!confirm(`Import ${n} list${n === 1 ? '' : 's'}?\nLists already on this phone are kept.`)) return;
    data.lists.push(...fresh);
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

  $('back').addEventListener('click', () => { finishRename(); goHome(); });
  $('list-name').addEventListener('input', saveName);
  $('list-name').addEventListener('blur', finishRename);
  $('list-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  $('add-toggle').addEventListener('click', openAddPanel);
  $('add-cancel').addEventListener('click', closeAddPanel);
  $('add-submit').addEventListener('click', addItems);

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
