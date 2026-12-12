// Spielerprofile: Anlegen, Prüfen, Laden, Speichern, Sichern.
// Getrennt gespeichert: 1. dauerhafter Fortschritt (progress), 2. Einstellungen (settings),
// 3. aktuelle Runde (eigener Speicherbereich "rounds", siehe storage.js).
import * as store from './storage.js';
import { DEFAULT_SETTINGS, AVATARS, AVATAR_COLORS, SKINS, WORLDS, VERSION, levelFor, CUSTOM, ACC_NAMES } from './config.js';

const SCHEMA = 2;
export const MAX_PROFILES = 8;

export function newId() {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function newProfile(name, avatar, color) {
  return normalize({ id: newId(), name, avatar, color, createdAt: Date.now() });
}

const num = (v) => (Number.isFinite(+v) && +v >= 0 ? +v : 0);
const str = (v, max) => (typeof v === 'string' ? v : '').trim().slice(0, max);

// Prüft und vervollständigt ein Profil. Wird beim Laden UND beim Import benutzt,
// damit auch alte oder beschädigte Daten das Spiel nie zum Absturz bringen.
export function normalize(p) {
  p = p && typeof p === 'object' ? p : {};
  const pr = p.progress && typeof p.progress === 'object' ? p.progress : {};
  const skinIds = SKINS.map((s) => s.id);
  const worldIds = WORLDS.filter((w) => w.available).map((w) => w.id);
  const unlockedSkins = [...new Set(['classic', ...(Array.isArray(pr.unlockedSkins) ? pr.unlockedSkins : [])])].filter((id) => skinIds.includes(id));
  const unlockedWorlds = [...new Set(['meadow', ...(Array.isArray(pr.unlockedWorlds) ? pr.unlockedWorlds : [])])].filter((id) => worldIds.includes(id));
  const xp = Math.floor(pr.xp === undefined ? num(pr.totalFood) + num(pr.totalKills) * 10 : num(pr.xp));
  const settings = { ...DEFAULT_SETTINGS };
  if (p.settings && typeof p.settings === 'object') {
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      if (typeof p.settings[k] === typeof DEFAULT_SETTINGS[k]) settings[k] = p.settings[k];
    }
  }
  return {
    schema: SCHEMA,
    id: typeof p.id === 'string' && /^[\w-]{1,40}$/.test(p.id) ? p.id : newId(),
    name: str(p.name, 14) || 'Spieler',
    avatar: AVATARS.includes(p.avatar) ? p.avatar : AVATARS[0],
    color: AVATAR_COLORS.includes(p.color) ? p.color : AVATAR_COLORS[3],
    createdAt: num(p.createdAt) || Date.now(),
    updatedAt: num(p.updatedAt) || Date.now(),
    progress: {
      gems: Math.floor(num(pr.gems)),
      highscore: Math.floor(num(pr.highscore)),
      bestLength: Math.floor(num(pr.bestLength)),
      gamesPlayed: Math.floor(num(pr.gamesPlayed)),
      totalFood: Math.floor(num(pr.totalFood)),
      totalKills: Math.floor(num(pr.totalKills)),
      playSeconds: Math.floor(num(pr.playSeconds)),
      unlockedSkins,
      selectedSkin: unlockedSkins.includes(pr.selectedSkin) || (pr.selectedSkin === 'custom' && cleanCustom(pr.custom)) ? pr.selectedSkin : 'classic',
      custom: cleanCustom(pr.custom),
      unlockedWorlds,
      selectedWorld: WORLDS.some((w) => w.id === pr.selectedWorld) ? pr.selectedWorld : 'meadow',
      achievements: cleanAch(pr.achievements),
      totalGems: Math.floor(num(pr.totalGems)),
      // Erfahrung: alte Spielstände (vor Version 0.6) bekommen eine Schätzung aus ihren bisherigen Leistungen
      xp,
      level: Math.max(Math.floor(num(pr.level)) || 1, levelFor(xp)),
      powerups: Math.floor(num(pr.powerups)),
      coopRounds: Math.floor(num(pr.coopRounds)),
      roundsCompleted: Math.floor(num(pr.roundsCompleted)),
      dailyDays: Math.floor(num(pr.dailyDays)),
      worldsPlayed: [...new Set(Array.isArray(pr.worldsPlayed) ? pr.worldsPlayed : [])].filter((id) => worldIds.includes(id)),
      daily: cleanDaily(pr.daily),
    },
    settings,
  };
}

// Eigene Werkstatt-Schlange prüfen – ungültige Werte werden ersetzt, nie ein Absturz
const HEX = /^#[0-9a-f]{6}$/i;
const ids = (list) => list.map((x) => x[0]);
function cleanCustom(c) {
  if (!c || typeof c !== 'object') return null;
  const colors = (Array.isArray(c.colors) ? c.colors : []).filter((x) => HEX.test(x)).slice(0, 3);
  return {
    name: str(c.name, 14) || 'Meine Schlange',
    head: HEX.test(c.head) ? c.head : '#ffd23f',
    colors: colors.length ? colors : ['#3a86ff'],
    stripe: [1, 2, 3, 4].includes(c.stripe) ? c.stripe : 2,
    shape: ids(CUSTOM.shapes).includes(c.shape) ? c.shape : 'round',
    eyes: ids(CUSTOM.eyes).includes(c.eyes) ? c.eyes : 'normal',
    acc: c.acc in ACC_NAMES ? c.acc : '',
    fx: ids(CUSTOM.fx).includes(c.fx) ? c.fx : 'none',
    size: ids(CUSTOM.sizes).includes(c.size) ? c.size : 'normal',
  };
}

function cleanAch(a) {
  const out = {};
  if (a && typeof a === 'object' && !Array.isArray(a)) {
    for (const [k, v] of Object.entries(a)) if (/^\w{1,20}$/.test(k) && num(v)) out[k] = num(v);
  }
  return out;
}

const DAILY_KEYS = ['gems', 'food', 'kills', 'powerups', 'rounds', 'length', 'score'];
function cleanDaily(d) {
  if (!d || typeof d !== 'object' || typeof d.date !== 'string' || !Array.isArray(d.goals) || d.goals.length !== 3) return null;
  const goals = d.goals.map((g) => g && DAILY_KEYS.includes(g.type) && num(g.goal) > 0
    ? { type: g.type, goal: num(g.goal), have: Math.min(num(g.have), num(g.goal)), done: g.done === true } : null);
  if (goals.includes(null)) return null;
  return { date: d.date.slice(0, 10), bonus: d.bonus === true, goals };
}

export async function loadAll() {
  const list = [];
  for (const raw of await store.getProfiles()) {
    try { list.push(normalize(raw)); } catch { /* defekten Datensatz überspringen, nicht abstürzen */ }
  }
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

// Speichern ist "serialisiert": Pro Profil läuft immer nur ein Schreibvorgang,
// und die Reihenfolge bleibt erhalten.
const queues = new Map();
function enqueue(id, fn) {
  const next = (queues.get(id) || Promise.resolve()).catch(() => {}).then(fn);
  queues.set(id, next);
  return next.catch((e) => console.warn('Speichern fehlgeschlagen', e));
}
export const save = (p) => enqueue(p.id, () => store.putProfile(p));
// round = Schnappschuss der laufenden Runde, oder null = Runde ist beendet
export const saveWithRound = (p, round) => enqueue(p.id, () => store.putProfileAndRound(p, round));
export const loadRound = (id) => store.getRound(id).catch(() => null);

export const remove = (id) => enqueue(id, () => store.deleteProfile(id));
export const getLastId = () => store.getMeta('lastProfile');
export const setLastId = (id) => store.setMeta('lastProfile', id);

// ---------- Sicherung / Export / Import ----------
export function makeBackupFile(profiles) {
  return {
    app: 'snake-adventure', kind: 'backup', format: 1, version: VERSION,
    exportedAt: new Date().toISOString(),
    profiles: profiles.map((p) => JSON.parse(JSON.stringify(p))),
  };
}

// Liest eine Sicherungsdatei. Wirft einen verständlichen Fehler, wenn sie nicht passt.
export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Das ist keine gültige Sicherungsdatei.'); }
  if (!data || data.app !== 'snake-adventure' || !Array.isArray(data.profiles)) {
    throw new Error('Diese Datei ist keine Snake-Adventure-Sicherung.');
  }
  const profiles = data.profiles.slice(0, 50).map(normalize);
  if (!profiles.length) throw new Error('In dieser Sicherung sind keine Profile.');
  return { exportedAt: data.exportedAt, profiles };
}

export async function autoBackup(reason, profiles) {
  try { await store.addBackup(reason, profiles); } catch (e) { console.warn('Sicherung fehlgeschlagen', e); }
}
export const listBackups = () => store.listBackups().catch(() => []);

// Tägliche automatische Sicherung beim Start
export async function dailyBackup(profiles) {
  if (!profiles.length) return;
  const last = (await store.getMeta('lastAutoBackup').catch(() => 0)) || 0;
  if (Date.now() - last < 20 * 3600 * 1000) return;
  await autoBackup('Tägliche Sicherung', profiles);
  await store.setMeta('lastAutoBackup', Date.now()).catch(() => {});
}
