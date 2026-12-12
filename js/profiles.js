// Spielerprofile: Anlegen, Laden, Speichern. Fortschritt, Einstellungen und Runde sind getrennt.
import * as store from './storage.js';
import { DEFAULT_SETTINGS } from './config.js';

const SCHEMA = 1;

export function newProfile(name, avatar, color) {
  const now = Date.now();
  return normalize({
    id: 'p' + now.toString(36) + Math.random().toString(36).slice(2, 7),
    name, avatar, color, createdAt: now,
  });
}

// Ergänzt fehlende Felder – so laden auch Profile älterer Versionen problemlos.
export function normalize(p) {
  return {
    schema: SCHEMA,
    id: p.id, name: p.name || 'Spieler', avatar: p.avatar || '🐸', color: p.color || '#69db7c',
    createdAt: p.createdAt || Date.now(), updatedAt: p.updatedAt || Date.now(),
    // 1. dauerhafter Fortschritt
    progress: {
      gems: 0, highscore: 0, bestLength: 0, gamesPlayed: 0, totalFood: 0, totalKills: 0, playSeconds: 0,
      selectedSkin: 'classic', unlockedSkins: ['classic'], selectedWorld: 'meadow', unlockedWorlds: ['meadow'],
      achievements: {},
      ...(p.progress || {}),
    },
    // 2. persönliche Einstellungen
    settings: { ...DEFAULT_SETTINGS, ...(p.settings || {}) },
    // 3. aktuelle Runde (Phase 2: Fortsetzen)
    round: p.round || null,
  };
}

export async function loadAll() {
  const list = (await store.getProfiles()).map(normalize);
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

// Speichern ist "serialisiert": Es läuft immer nur ein Schreibvorgang pro Profil.
const queues = new Map();
export function save(p) {
  const prev = queues.get(p.id) || Promise.resolve();
  const next = prev.catch(() => {}).then(() => store.putProfile(p));
  queues.set(p.id, next);
  return next;
}

export const remove = (id) => store.deleteProfile(id);
export const getLastId = () => store.getMeta('lastProfile');
export const setLastId = (id) => store.setMeta('lastProfile', id);
