// Zentrale Spiel-Konfiguration. Neue Schlangen, Welten und Avatare werden hier ergänzt.

export const VERSION = '0.3.0';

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

// Schwierigkeitsgrade wirken nur auf die KI.
export const DIFFICULTY = {
  leicht: { react: 0.28, aggression: 0.25, sizeMin: 0.4, sizeMax: 1.2, speed: 0.9 },
  normal: { react: 0.18, aggression: 0.55, sizeMin: 0.5, sizeMax: 1.6, speed: 1.0 },
  schwer: { react: 0.1,  aggression: 0.85, sizeMin: 0.6, sizeMax: 2.0, speed: 1.05 },
};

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
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

export const WORLDS = [
  {
    id: 'meadow', name: 'Blumenwiese', available: true,
    ground: '#7fd45c', ground2: '#74ca52', tuft: '#5fb540', outside: '#3f8a35', fence: '#2f6e2a',
    flowers: ['#ffffff', '#ffe066', '#ff8fb6', '#9fd8ff'],
    food: ['#ff5e7a', '#ffb13b', '#ffe24a', '#4fc3ff', '#b57cff', '#ff7ad9', '#ffffff'],
    decor: ['bush', 'mushroom', 'stone', 'tree'],
  },
  { id: 'halloween', name: 'Halloween', available: false, phase: 4 },
  { id: 'xmas',      name: 'Weihnachten', available: false, phase: 4 },
  { id: 'easter',    name: 'Ostern', available: false, phase: 4 },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id && w.available) || WORLDS[0];

export const AVATARS = ['🐸', '🦊', '🐼', '🐯', '🦁', '🐵', '🐨', '🐰', '🦄', '🐲', '🐙', '🦖', '🐧', '🐶', '🐱', '🦉'];
export const AVATAR_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#20c997'];

export const ENEMY_NAMES = ['Zischi', 'Schlängel', 'Kringel', 'Nudel', 'Wurmi', 'Sprinti', 'Blitz', 'Klaus Kobra',
  'Pünktchen', 'Zickzack', 'Brezel', 'Spaghetti', 'Socke', 'Flitzi', 'Bommel', 'Kiwi', 'Lakritz', 'Mampfi'];

export const DEFAULT_SETTINGS = {
  sound: true,
  quality: 'auto',      // auto | hoch | sparsam
  control: 'joystick',  // joystick | finger
  boostSide: 'right',   // right | left
  difficulty: 'normal',
  showNames: true,
};
