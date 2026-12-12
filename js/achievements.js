// Erfolge (Abzeichen) und tägliche Ziele.
// Alles wird nur lokal im Profil gespeichert. Belohnungen sind feste Edelstein-Beträge –
// kein Zufall, keine Lootboxen.
import { SKINS, WORLDS, CUSTOM, levelFor } from './config.js';

export const LEVEL_GEMS = 10; // Edelsteine pro Level-Aufstieg

export const ACHIEVEMENTS = [
  { id: 'round1',   icon: '🐣', name: 'Erste Runde',        text: 'Spiele deine erste Runde',          goal: 1,    gems: 5,  val: (v) => v.gamesPlayed },
  { id: 'rounds10', icon: '🔁', name: 'Dranbleiber',        text: 'Spiele 10 Runden',                  goal: 10,   gems: 15, val: (v) => v.gamesPlayed },
  { id: 'rounds50', icon: '🎖️', name: 'Schlangen-Profi',    text: 'Spiele 50 Runden',                  goal: 50,   gems: 40, val: (v) => v.gamesPlayed },
  { id: 'len50',    icon: '📏', name: 'Wachsen!',           text: 'Werde 50 lang',                     goal: 50,   gems: 10, val: (v) => v.bestLength },
  { id: 'len150',   icon: '🦒', name: 'Riesenschlange',     text: 'Werde 150 lang',                    goal: 150,  gems: 25, val: (v) => v.bestLength },
  { id: 'len300',   icon: '🐉', name: 'Mega-Schlange',      text: 'Werde 300 lang',                    goal: 300,  gems: 50, val: (v) => v.bestLength },
  { id: 'score500', icon: '⭐', name: 'Punktejäger',         text: 'Schaffe 500 Punkte in einer Runde', goal: 500,  gems: 20, val: (v) => v.highscore },
  { id: 'score2000',icon: '🌟', name: 'Superstar',          text: 'Schaffe 2000 Punkte in einer Runde',goal: 2000, gems: 50, val: (v) => v.highscore },
  { id: 'kill1',    icon: '😋', name: 'Mampf!',             text: 'Besiege deine erste Schlange',      goal: 1,    gems: 5,  val: (v) => v.totalKills },
  { id: 'kills25',  icon: '🐲', name: 'Drachenzähmer',      text: 'Besiege 25 Schlangen',              goal: 25,   gems: 30, val: (v) => v.totalKills },
  { id: 'kills100', icon: '👑', name: 'König der Wiese',    text: 'Besiege 100 Schlangen',             goal: 100,  gems: 60, val: (v) => v.totalKills },
  { id: 'food1000', icon: '🍏', name: 'Vielfraß',           text: 'Friss 1000 Kugeln',                 goal: 1000, gems: 20, val: (v) => v.totalFood },
  { id: 'gems100',  icon: '💎', name: 'Edelstein-Sammler',  text: 'Sammle 100 Edelsteine im Spielfeld', goal: 100, gems: 20, val: (v) => v.totalGems },
  { id: 'power10',  icon: '⚡', name: 'Power-Schlange',     text: 'Sammle 10 Power-ups',               goal: 10,   gems: 15, val: (v) => v.powerups },
  { id: 'worlds4',  icon: '🌍', name: 'Weltreisender',      text: 'Spiele in 3 verschiedenen Welten',  goal: 3,    gems: 25, val: (v) => v.worldsPlayed.length },
  { id: 'coop1',    icon: '🤝', name: 'Teamwork',           text: 'Spiele eine Runde zu zweit',        goal: 1,    gems: 10, val: (v) => v.coopRounds },
  { id: 'shop1',    icon: '🛒', name: 'Neuer Look',         text: 'Schalte eine neue Schlange frei',   goal: 2,    gems: 10, val: (v) => v.unlockedSkins.length },
  { id: 'daily5',   icon: '🦄', name: 'Fleißig jeden Tag',  text: 'Schaffe an 5 Tagen alle Tagesziele', goal: 5,  gems: 30, val: (v) => v.dailyDays },
  { id: 'finish1',  icon: '🏆', name: 'Riesen-Sieg',        text: 'Erreiche die volle Länge und schaffe eine Runde', goal: 1, gems: 40, val: (v) => v.roundsCompleted },
  { id: 'finish10', icon: '🥇', name: 'Riesen-Meister',     text: 'Schaffe 10 Runden mit voller Länge', goal: 10, gems: 80, val: (v) => v.roundsCompleted },
  { id: 'travel10', icon: '✈️', name: 'Weltenbummler',      text: 'Spiele in 10 verschiedenen Welten', goal: 10,  gems: 60, val: (v) => v.worldsPlayed.length },
];
// Erfolge, die zusätzlich eine besondere Schlange freischalten
for (const s of SKINS) if (s.reward) { const a = ACHIEVEMENTS.find((x) => x.id === s.reward); if (a) a.skin = s.id; }
export const achById = (id) => ACHIEVEMENTS.find((a) => a.id === id);

// ---------- Tägliche Ziele ----------
export const DAILY_TYPES = {
  gems:     { icon: '💎', text: (n) => `Sammle ${n} Edelsteine`,              goals: [8, 12, 18],    key: 'gems' },
  food:     { icon: '🍏', text: (n) => `Friss ${n} Kugeln`,                   goals: [150, 250, 400], key: 'food' },
  kills:    { icon: '😋', text: (n) => `Besiege ${n} Schlangen`,              goals: [2, 4, 7],       key: 'kills' },
  powerups: { icon: '⚡', text: (n) => `Sammle ${n} Power-ups`,               goals: [2, 4, 6],       key: 'powerups' },
  rounds:   { icon: '🔁', text: (n) => `Spiele ${n} Runden`,                  goals: [2, 3, 4],       key: 'rounds' },
  length:   { icon: '📏', text: (n) => `Werde in einer Runde ${n} lang`,      goals: [60, 100, 150],  key: 'maxLength', max: true },
  score:    { icon: '⭐', text: (n) => `Schaffe ${n} Punkte in einer Runde`,  goals: [200, 400, 700], key: 'score', max: true },
};
export const DAILY_REWARDS = [10, 15, 20];
export const DAILY_BONUS = 25;

export function today(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function seeded(str) {
  let h = 1779033703;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// Drei Ziele pro Tag: leicht, mittel, schwer. Gleiches Datum + Profil = gleiche Ziele.
export function makeDaily(profileId, date = today()) {
  const rnd = seeded(date + '|' + profileId);
  const types = Object.keys(DAILY_TYPES);
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  return { date, bonus: false, goals: types.slice(0, 3).map((type, i) => ({ type, goal: DAILY_TYPES[type].goals[i], have: 0, done: false })) };
}

export function ensureDaily(p) {
  const d = today();
  if (!p.progress.daily || p.progress.daily.date !== d) p.progress.daily = makeDaily(p.id, d);
  return p.progress.daily;
}

// aktueller Stand eines Tagesziels (inklusive der laufenden Runde st)
export function goalValue(g, st) {
  const t = DAILY_TYPES[g.type];
  if (!st) return g.have;
  const live = t.key === 'rounds' ? 0 : Math.floor(+st[t.key] || 0);
  return t.max ? Math.max(g.have, live) : g.have + live;
}

// Am Rundenende: Fortschritt der Runde fest eintragen
export function commitDaily(p, st) {
  const d = ensureDaily(p);
  for (const g of d.goals) {
    const t = DAILY_TYPES[g.type];
    const v = t.key === 'rounds' ? g.have + 1 : goalValue(g, st);
    g.have = Math.min(g.goal, v);
  }
}

// Gesamtwerte inklusive der laufenden Runde – so kann ein Erfolg schon mitten im Spiel aufploppen
function virtual(pr, st) {
  if (!st) return pr;
  return {
    ...pr,
    highscore: Math.max(pr.highscore, st.score || 0),
    bestLength: Math.max(pr.bestLength, st.maxLength || 0),
    totalKills: pr.totalKills + (st.kills || 0),
    totalFood: pr.totalFood + Math.floor(st.food || 0),
    totalGems: pr.totalGems + (st.gems || 0),
    xp: pr.xp + (st.score || 0),
    powerups: pr.powerups + (st.powerups || 0),
    roundsCompleted: pr.roundsCompleted + (st.finished ? 1 : 0),
  };
}

export function achProgress(p, a) {
  return Math.min(a.goal, a.val(p.progress));
}

// Prüft alles und vergibt neue Belohnungen. Gibt eine Liste der neu geschafften Dinge zurück.
export function check(p, st = null) {
  const pr = p.progress, out = [];
  const d = ensureDaily(p);
  for (const g of d.goals) {
    if (g.done || goalValue(g, st) < g.goal) continue;
    g.done = true;
    const gems = DAILY_REWARDS[d.goals.indexOf(g)];
    pr.gems += gems;
    out.push({ kind: 'daily', icon: DAILY_TYPES[g.type].icon, name: 'Tagesziel geschafft!', text: DAILY_TYPES[g.type].text(g.goal), gems });
  }
  if (!d.bonus && d.goals.every((g) => g.done)) {
    d.bonus = true;
    pr.gems += DAILY_BONUS;
    pr.dailyDays++;
    out.push({ kind: 'bonus', icon: '🎁', name: 'Alle Tagesziele!', text: 'Extra-Belohnung für heute', gems: DAILY_BONUS });
  }
  const v = virtual(pr, st);
  // Level-Aufstieg: neue Welten und die LKW-Schlange
  // (ältere Spielstände: schon erreichte Level-Schlangen nachträglich freischalten)
  for (const sk of SKINS) if (sk.level && sk.level <= pr.level && !pr.unlockedSkins.includes(sk.id)) pr.unlockedSkins.push(sk.id);
  const lvl = levelFor(v.xp);
  while (pr.level < lvl) {
    pr.level++;
    pr.gems += LEVEL_GEMS;
    const worlds = WORLDS.filter((w) => !w.when && w.level === pr.level);
    const news = worlds.map((w) => `Neue Welt: ${w.name}`);
    const workshop = pr.level === CUSTOM.level;
    if (workshop) news.push('Schlangen-Werkstatt: Baue deine eigene Schlange!');
    let skin = null;
    for (const sk of SKINS) if (sk.level === pr.level && !pr.unlockedSkins.includes(sk.id)) { pr.unlockedSkins.push(sk.id); skin = sk; }
    out.push({ kind: 'level', icon: '⬆️', name: `Level ${pr.level}!`, text: news.join(' · ') || 'Weiter so!', gems: LEVEL_GEMS, skin,
      level: pr.level, worlds: worlds.map((w) => w.id), workshop });
  }
  for (const a of ACHIEVEMENTS) {
    if (pr.achievements[a.id] || a.val(v) < a.goal) continue;
    pr.achievements[a.id] = Date.now();
    pr.gems += a.gems;
    let skin = null;
    if (a.skin && !pr.unlockedSkins.includes(a.skin)) { pr.unlockedSkins.push(a.skin); skin = SKINS.find((s) => s.id === a.skin); }
    out.push({ kind: 'ach', icon: a.icon, name: a.name, text: a.text, gems: a.gems, skin });
  }
  return out;
}
