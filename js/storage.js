// Lokale Speicherung: IndexedDB, mit Rückfall auf localStorage bzw. Arbeitsspeicher,
// falls der Browser IndexedDB verweigert (z. B. in eingebetteten Vorschauen).
//
// Getrennte Bereiche ("Stores"):
//   profiles – dauerhafter Fortschritt + Einstellungen, ein Datensatz pro Kind (Schlüssel = Profil-ID)
//   rounds   – die gerade laufende Runde eines Profils (zum Fortsetzen)
//   backups  – automatische Sicherungskopien aller Profile
//   meta     – Kleinigkeiten wie "zuletzt gespielt von"
// Profile können sich daher nie gegenseitig überschreiben.

const DB_NAME = 'snake-adventure';
const DB_VERSION = 2;
const LS_KEY = 'snake-adventure-v1';
const MAX_BACKUPS = 8;

let db = null;
let mode = 'memory';
let mem = { profiles: {}, meta: {}, rounds: {}, backups: [] };

const clone = (o) => JSON.parse(JSON.stringify(o));

function req(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function done(t) {
  return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
}

function openIDB() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    let r;
    try { r = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return rej(e); }
    r.onupgradeneeded = () => {
      // Upgrades fügen nur hinzu – bestehende Daten bleiben unangetastet.
      const d = r.result;
      if (!d.objectStoreNames.contains('profiles')) d.createObjectStore('profiles', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      if (!d.objectStoreNames.contains('rounds')) d.createObjectStore('rounds');
      if (!d.objectStoreNames.contains('backups')) d.createObjectStore('backups', { keyPath: 'id', autoIncrement: true });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
    setTimeout(() => rej(new Error('timeout')), 3000);
  });
}

function lsLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) mem = { ...mem, ...JSON.parse(raw) };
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
export async function isPersisted() {
  try { return !!(await navigator.storage?.persisted?.()); } catch { return false; }
}

const os = (name, type = 'readonly') => db.transaction(name, type).objectStore(name);

// ---------- Profile ----------
export async function getProfiles() {
  if (mode === 'indexeddb') return (await req(os('profiles').getAll())) || [];
  return Object.values(clone(mem.profiles));
}

export async function putProfile(p) {
  p.updatedAt = Date.now();
  const copy = clone(p);
  if (mode === 'indexeddb') {
    const t = db.transaction('profiles', 'readwrite');
    t.objectStore('profiles').put(copy);
    return done(t);
  }
  mem.profiles[copy.id] = copy;
  lsSave();
}

export async function deleteProfile(id) {
  if (mode === 'indexeddb') {
    const t = db.transaction(['profiles', 'rounds'], 'readwrite');
    t.objectStore('profiles').delete(id);
    t.objectStore('rounds').delete(id);
    return done(t);
  }
  delete mem.profiles[id];
  delete mem.rounds[id];
  lsSave();
}

// ---------- Laufende Runde ----------
// Profil und Runde werden in EINEM Schritt gespeichert. So passen Edelsteine im Profil
// und der Rundenstand immer zusammen – auch wenn die App mittendrin beendet wird.
export async function putProfileAndRound(p, round) {
  p.updatedAt = Date.now();
  const copy = clone(p);
  if (mode === 'indexeddb') {
    const t = db.transaction(['profiles', 'rounds'], 'readwrite');
    t.objectStore('profiles').put(copy);
    if (round) t.objectStore('rounds').put(round, p.id);
    else t.objectStore('rounds').delete(p.id);
    return done(t);
  }
  mem.profiles[copy.id] = copy;
  if (round) mem.rounds[p.id] = round; else delete mem.rounds[p.id];
  lsSave();
}

export async function getRound(id) {
  if (mode === 'indexeddb') return (await req(os('rounds').get(id))) || null;
  return mem.rounds[id] ? clone(mem.rounds[id]) : null;
}

export async function deleteRound(id) {
  if (mode === 'indexeddb') return req(os('rounds', 'readwrite').delete(id));
  delete mem.rounds[id];
  lsSave();
}

// ---------- Automatische Sicherungen ----------
export async function addBackup(reason, profiles) {
  if (!profiles.length) return;
  const entry = { createdAt: Date.now(), reason, profiles: clone(profiles) };
  if (mode === 'indexeddb') {
    const t = db.transaction('backups', 'readwrite');
    const st = t.objectStore('backups');
    st.add(entry);
    // älteste Sicherungen entfernen (im selben Schritt)
    st.getAllKeys().onsuccess = (e) => {
      const keys = e.target.result.sort((a, b) => a - b);
      keys.slice(0, Math.max(0, keys.length - MAX_BACKUPS)).forEach((k) => st.delete(k));
    };
    return done(t);
  }
  entry.id = Date.now();
  mem.backups.push(entry);
  mem.backups = mem.backups.slice(-MAX_BACKUPS);
  lsSave();
}

export async function listBackups() {
  const list = mode === 'indexeddb' ? await req(os('backups').getAll()) : clone(mem.backups);
  return (list || []).sort((a, b) => b.createdAt - a.createdAt);
}

// ---------- Meta ----------
export async function getMeta(key) {
  if (mode === 'indexeddb') return req(os('meta').get(key));
  return mem.meta[key];
}

export async function setMeta(key, value) {
  if (mode === 'indexeddb') return req(os('meta', 'readwrite').put(value, key));
  mem.meta[key] = value;
  lsSave();
}
