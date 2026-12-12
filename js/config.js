// Zentrale Spiel-Konfiguration. Neue Schlangen, Welten und Avatare werden hier ergänzt.

export const VERSION = '0.5.0';

export const GAME = {
  arena: 3600,          // Kantenlänge des quadratischen Spielfelds (Weltpixel)
  foodTarget: 420,      // so viele Futterkugeln liegen normalerweise herum
  foodMax: 1000,        // harte Obergrenze (inkl. Futter von besiegten Schlangen)
  gemTarget: 14,        // Edelsteine gleichzeitig im Spielfeld
  enemyCount: 8,
  startMass: 14,
  maxMass: 600,
  baseSpeed: 165,
  boostSpeed: 285,
  turnRate: 4.4,        // rad/s
  playerShield: 3,      // Sekunden Schutz beim Start
  enemyShield: 1.5,
  autosaveEvery: 10,    // Sekunden
};

// Schwierigkeitsgrade wirken auf die KI-Gegner.
// enemies = Anzahl · react = Reaktionszeit (s) · aggression = wie oft sie jagen · huntPlayer = ob sie Spieler jagen
// sizeMin/Max = Größe im Verhältnis zum Spieler · speed = Tempo · shield = Startschutz für Spieler (s)
export const DIFFICULTY = {
  sehrleicht: { name: 'Sehr leicht', icon: '🐣', enemies: 5, react: 0.45, aggression: 0.1, huntPlayer: 0, sizeMin: 0.3, sizeMax: 0.9, speed: 0.8, shield: 5 },
  leicht:     { name: 'Leicht', icon: '🙂', enemies: 6, react: 0.32, aggression: 0.3, huntPlayer: 0.2, sizeMin: 0.4, sizeMax: 1.1, speed: 0.88, shield: 4 },
  normal:     { name: 'Normal', icon: '😎', enemies: 7, react: 0.22, aggression: 0.45, huntPlayer: 0.55, sizeMin: 0.5, sizeMax: 1.4, speed: 0.95, shield: 3 },
  schwer:     { name: 'Schwer', icon: '🔥', enemies: 9, react: 0.13, aggression: 0.8, huntPlayer: 1, sizeMin: 0.6, sizeMax: 1.8, speed: 1.03, shield: 3 },
};
export const diffById = (id) => DIFFICULTY[id] || DIFFICULTY.leicht;

// Power-ups im Spielfeld (nur Spieler können sie einsammeln)
export const POWERUPS = {
  magnet:  { name: 'Magnet', icon: '🧲', color: '#ff5d73', dur: 12, text: 'Zieht Futter von weit her an' },
  turbo:   { name: 'Turbo', icon: '⚡', color: '#ffc21f', dur: 10, text: 'Unendlich sprinten' },
  double:  { name: 'Doppelt', icon: '✨', color: '#9b6bff', dur: 15, text: 'Doppelte Punkte' },
  shield:  { name: 'Schild', icon: '🛡️', color: '#3fa9ff', dur: 8, text: 'Unverwundbar' },
  gemrain: { name: 'Edelstein-Regen', icon: '💎', color: '#20c9a6', dur: 0, text: 'Lässt Edelsteine regnen' },
};

// Zwei-Spieler-Runde: Dauer in Sekunden
export const COOP_TIME = 180;

// stripe = Segmente pro Farbe · fx = Animation · acc = Accessoire auf dem Kopf · trail = Farben der Spur
// fx: shift (Farben wandern), sparkle (Glitzern), stars (Sterne), shine (Glanzstreifen), trail (Partikelspur)
export const SKINS = [
  { id: 'classic',   name: 'Grüni',        colors: ['#62e36e', '#3cbf57'], stripe: 3, price: 0,
    desc: 'Deine treue Start-Schlange.' },
  { id: 'berry',     name: 'Beere',        colors: ['#e0457b', '#ff8fb6'], stripe: 3, price: 100, acc: 'leaf',
    desc: 'Süß wie eine Himbeere – mit Blatt.' },
  { id: 'ocean',     name: 'Ozean',        colors: ['#1fa2ff', '#12d8fa'], stripe: 3, price: 150, fx: ['trail'], trail: ['#bff4ff', '#ffffff'], trailShape: 'bubble',
    desc: 'Hinterlässt eine Spur aus Luftblasen.' },
  { id: 'fire',      name: 'Feuer',        colors: ['#ff6a2b', '#ffb02e', '#ff3d2e'], stripe: 2, price: 250, acc: 'flame', fx: ['trail'], trail: ['#ffcf3f', '#ff6a2b', '#ff3d2e'],
    desc: 'Heiß! Mit flackernder Flamme und Funkenspur.' },
  { id: 'ice',       name: 'Eis',          colors: ['#9fe8ff', '#e9fcff', '#6fc8f0'], stripe: 2, price: 250, acc: 'crystal', fx: ['sparkle'],
    desc: 'Eiskalt und glitzernd.' },
  { id: 'halloween', name: 'Kürbis',       colors: ['#ff8a1f', '#45305c'], stripe: 3, price: 300, acc: 'witch', fx: ['trail'], trail: ['#b98cff', '#ff8a1f'],
    desc: 'Mit Hexenhut und Zauberfunken.' },
  { id: 'xmas',      name: 'Zuckerstange', colors: ['#e8343b', '#ffffff', '#2fae4a'], stripe: 2, price: 300, acc: 'santa', fx: ['trail'], trail: ['#ffffff'], trailShape: 'snow',
    desc: 'Ho ho ho! Lässt es schneien.' },
  { id: 'easter',    name: 'Osterei',      colors: ['#ffb3d9', '#b3e6ff', '#fff3a3', '#c8f7c5'], stripe: 2, price: 300, acc: 'bunny', fx: ['sparkle'],
    desc: 'Pastellbunt mit Hasenohren.' },
  { id: 'space',     name: 'Weltraum',     colors: ['#4b36a0', '#7b5ee6', '#2d2266'], stripe: 2, price: 350, acc: 'antenna', fx: ['stars'],
    desc: 'Funkelnde Sterne und Antennen.' },
  { id: 'rainbow',   name: 'Regenbogen',   colors: ['#ff5e5e', '#ffa83e', '#ffe14d', '#5ee06a', '#4db8ff', '#a974ff'], stripe: 2, price: 450, fx: ['shift', 'sparkle'],
    desc: 'Die Farben wandern über den ganzen Körper.' },
  { id: 'gold',      name: 'Gold',         colors: ['#ffd84a', '#f2b200', '#fff0a0'], stripe: 2, price: 600, acc: 'crown', fx: ['shine', 'sparkle'],
    desc: 'Die königliche Schlange mit Krone.' },
  // Belohnungs-Schlangen: nicht kaufbar, nur über Erfolge (reward = Erfolg-ID)
  { id: 'dragon',    name: 'Drache',       colors: ['#2fae4a', '#1f7a33', '#ffd23f'], stripe: 2, price: 0, reward: 'kills25', acc: 'horns', fx: ['trail'], trail: ['#ff6a2b', '#ffd23f'],
    desc: 'Nur für echte Schlangen-Schrecks: 25 Schlangen gefuttert.' },
  { id: 'unicorn',   name: 'Einhorn',      colors: ['#ffffff', '#ffd1ec', '#d6c4ff', '#c4f1ff'], stripe: 2, price: 0, reward: 'daily5', acc: 'unicorn', fx: ['shift', 'sparkle'],
    desc: 'Belohnung für 5 geschaffte Tages-Herausforderungen.' },
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

// Themenwelten. Neue Welt = neuer Eintrag hier (+ Deko-Grafiken in sprites.js, Musik in music.js).
// tile: Bodenart · decor: Deko-Grafiken · bigFood: Grafik für große Futterstücke · ambient: Wetter/Stimmung
// season: Monate (1–12), in denen die Welt als "passend zur Jahreszeit" markiert wird
export const WORLDS = [
  {
    id: 'meadow', name: 'Blumenwiese', available: true, tile: 'grass', desc: 'Bunte Wiese mit Blumen, Pilzen und Büschen.',
    ground: '#7fd45c', ground2: '#74ca52', tuft: '#5fb540', outside: '#3f8a35', fence: '#2f6e2a', fenceDash: 'rgba(255,255,255,0.35)',
    flowers: ['#ffffff', '#ffe066', '#ff8fb6', '#9fd8ff'],
    food: ['#ff5e7a', '#ffb13b', '#ffe24a', '#4fc3ff', '#b57cff', '#ff7ad9', '#ffffff'],
    decor: ['bush', 'mushroom', 'stone', 'tree'], ambient: 'butterflies', season: [5, 6, 7, 8, 9],
    look: 'linear-gradient(135deg,#8fe06a,#3fae45)',
  },
  {
    id: 'halloween', name: 'Halloween', available: true, tile: 'spooky', desc: 'Kürbisse, freundliche Geister und Glühwürmchen in der Dämmerung.',
    ground: '#3f6150', ground2: '#3a5a4a', tuft: '#2c4a3b', outside: '#1d1830', fence: '#4b3570', fenceDash: 'rgba(255,170,60,0.5)',
    flowers: ['#ff8a1f', '#c0392b', '#f1c40f', '#8e5a2b'],
    food: ['#ff8a1f', '#b57cff', '#9dff5a', '#ffe14d', '#ff5ea8'],
    decor: ['pumpkin', 'ghost', 'grave', 'spookytree'], bigFood: 'candy', ambient: 'fireflies', season: [10, 11],
    vignette: 'rgba(25,10,50,0.55)', bob: ['ghost'],
    look: 'linear-gradient(135deg,#ff8a1f,#45305c)',
  },
  {
    id: 'xmas', name: 'Weihnachten', available: true, tile: 'snow', desc: 'Schnee, Tannenbäume, Schneemänner und Geschenke.',
    ground: '#eef6ff', ground2: '#e4eefa', tuft: '#c9dcf0', outside: '#8fb6dc', fence: '#8b5a2b', fenceDash: 'rgba(255,255,255,0.9)',
    flowers: ['#e8343b', '#2fae4a'],
    food: ['#e8343b', '#ffcf3f', '#2fae4a', '#3a86ff', '#b57cff', '#ff7ad9'],
    decor: ['xtree', 'snowman', 'gift', 'candycane'], bigFood: 'present', ambient: 'snow', season: [12, 1],
    look: 'linear-gradient(135deg,#bfe6ff,#e8343b)',
  },
  {
    id: 'easter', name: 'Ostern', available: true, tile: 'spring', desc: 'Frühlingswiese mit Ostereiern, Tulpen und Hasen.',
    ground: '#9be37a', ground2: '#90d86f', tuft: '#74c257', outside: '#5aa84f', fence: '#f2d7a6', fenceDash: 'rgba(255,255,255,0.9)',
    flowers: ['#ffb3d9', '#b3e6ff', '#fff3a3', '#d9b3ff', '#ffffff'],
    food: ['#ff8fc7', '#7fd1ff', '#ffe066', '#b98cff', '#7dffb0', '#ffb36b'],
    decor: ['bunny', 'bigegg', 'tulips', 'basket'], bigFood: 'egg', ambient: 'petals', season: [3, 4],
    look: 'linear-gradient(135deg,#ffb3d9,#b3e6ff)',
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id && w.available) || WORLDS[0];
export const seasonalWorld = (month = new Date().getMonth() + 1) => WORLDS.find((w) => w.available && w.season?.includes(month));

export const AVATARS = ['🐸', '🦊', '🐼', '🐯', '🦁', '🐵', '🐨', '🐰', '🦄', '🐲', '🐙', '🦖', '🐧', '🐶', '🐱', '🦉'];
export const AVATAR_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#20c997'];

export const ENEMY_NAMES = ['Zischi', 'Schlängel', 'Kringel', 'Nudel', 'Wurmi', 'Sprinti', 'Blitz', 'Klaus Kobra',
  'Pünktchen', 'Zickzack', 'Brezel', 'Spaghetti', 'Socke', 'Flitzi', 'Bommel', 'Kiwi', 'Lakritz', 'Mampfi'];

export const DEFAULT_SETTINGS = {
  sound: true,
  music: true,
  quality: 'auto',      // auto | hoch | sparsam
  control: 'joystick',  // joystick | finger
  boostSide: 'right',   // right | left
  difficulty: 'leicht',
  showNames: true,
};
