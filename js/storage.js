// Lokale Speicherung: IndexedDB, mit Rückfall auf localStorage bzw. Arbeitsspeicher,
// falls der Browser IndexedDB verweigert (z. B. in eingebetteten Vorschauen).
// Jedes Profil ist ein eigener Datensatz (Schlüssel = Profil-ID) – Profile können sich
// also nie gegenseitig überschreiben.

const DB_NAME = 'snake-adventure';
const DB_VERSION = 1;
const LS_KEY = 'snake-adventure-v1';

let db = null;
let mode = 'memory';
let mem = { profiles: {}, meta: {} };

function req(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

function openIDB() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    let r;
    try { r = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return rej(e); }
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('profiles')) d.createObjectStore('profiles', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
    setTimeout(() => rej(new Error('timeout')), 2500);
  });
}

function lsLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) mem = JSON.parse(raw);
    localStorage.setItem(LS_KEY, JSON.stringify(mem));
    return true;
  } catch { return false; }
}
function lsSave() { try { localStorage.setItem(LS_KEY, JSON.stringify(mem)); } catch { /* voll/gesperrt */ } }

export async function init() {
  try {
    db = await openIDB();
    mode = 'indexeddb';
    db.onversionchange = () => db.close();
  } catch {
    mode = lsLoad() ? 'localstorage' : 'memory';
  }
  // Bittet den Browser, die Daten nicht automatisch zu löschen
  try { await navigator.storage?.persist?.(); } catch { /* egal */ }
  return mode;
}

export const storageMode = () => mode;

function tx(store, type = 'readonly') { return db.transaction(store, type).objectStore(store); }

export async function getProfiles() {
  if (mode === 'indexeddb') return (await req(tx('profiles').getAll())) || [];
  return Object.values(mem.profiles);
}

export async function putProfile(p) {
  p.updatedAt = Date.now();
  const copy = JSON.parse(JSON.stringify(p));
  if (mode === 'indexeddb') {
    const t = db.transaction('profiles', 'readwrite');
    t.objectStore('profiles').put(copy);
    return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
  }
  mem.profiles[copy.id] = copy;
  lsSave();
}

export async function deleteProfile(id) {
  if (mode === 'indexeddb') return req(tx('profiles', 'readwrite').delete(id));
  delete mem.profiles[id];
  lsSave();
}

export async function getMeta(key) {
  if (mode === 'indexeddb') return req(tx('meta').get(key));
  return mem.meta[key];
}

export async function setMeta(key, value) {
  if (mode === 'indexeddb') return req(tx('meta', 'readwrite').put(value, key));
  mem.meta[key] = value;
  lsSave();
}
