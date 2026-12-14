// Zentrale Spiel-Konfiguration. Neue Schlangen, Welten und Avatare werden hier ergänzt.

export const VERSION = '0.9.1';

export const GAME = {
  arena: 3600,          // Kantenlänge des quadratischen Spielfelds (Weltpixel)
  foodTarget: 420,      // so viele Futterkugeln liegen normalerweise herum
  foodMax: 1000,        // harte Obergrenze (inkl. Futter von besiegten Schlangen)
  gemTarget: 14,        // Edelsteine gleichzeitig im Spielfeld
  enemyCount: 8,
  startMass: 14,
  maxMass: 600,
  finaleTime: 60,       // Sekunden, die eine Runde nach Erreichen der Maximallänge noch läuft
  finishBonus: 500,     // Extra-Punkte für das Erreichen der Maximallänge
  finishGems: 25,       // Extra-Edelsteine für eine geschaffte Runde
  giantSize: 590,   // ab hier gelten alle Schlangen als gleich groß ("Riesen") – keiner kann den anderen fressen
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
  // Level-Schlange: wird mit Level 5 freigeschaltet (level = benötigtes Level)
  { id: 'truck',     name: 'Brummi-LKW',   colors: ['#3a86ff', '#ff9f1c', '#2fae4a', '#b57cff'], cab: '#e8343b', stripe: 7, price: 0, level: 5, shape: 'truck', fx: ['trail'], trail: ['#d5dbe0', '#b8c1c9', '#eef1f4'], trailShape: 'smoke',
    desc: 'Tröööt! Ein Laster mit Anhänger. Ab Level 5.' },
  { id: 'zebra',     name: 'Zebra',        colors: ['#ffffff', '#2d2d3a'], stripe: 1, price: 0, level: 9,
    desc: 'Schwarz-weiß gestreift wie in der Savanne. Ab Level 9.' },
  { id: 'tiger',     name: 'Tiger',        colors: ['#ff9f1c', '#ff9f1c', '#2d2d3a'], stripe: 1, price: 0, level: 15, fx: ['shine'],
    desc: 'Der König des Bambuswalds. Ab Level 15.' },
  { id: 'penguin',   name: 'Pinguin',      colors: ['#2d2d3a', '#ffffff', '#2d2d3a', '#ffd23f'], stripe: 2, price: 0, level: 25, acc: 'crystal', fx: ['trail'], trail: ['#ffffff'], trailShape: 'snow',
    desc: 'Bereit für die Antarktis. Ab Level 25.' },
  // Belohnung für die erste Runde mit Maximallänge
  { id: 'champion',  name: 'Champion',     colors: ['#ffd23f', '#ff4d6d', '#b57cff', '#3a86ff'], stripe: 2, price: 0, reward: 'finish1', acc: 'crown', fx: ['shift', 'sparkle'],
    desc: 'Nur für Schlangen, die die volle Länge geschafft haben.' },
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

// ---------- Schlangen-Werkstatt: eigene Schlange bauen (ab Level 10) ----------
export const CUSTOM = {
  level: 10,
  palette: ['#ff4d6d', '#ff8fb6', '#ff9f1c', '#ffd23f', '#fff36b', '#8af06a', '#2fae4a', '#20c9a6',
    '#7fd1ff', '#3a86ff', '#1d4ed8', '#b57cff', '#7b2cbf', '#ffffff', '#9aa5b1', '#2d2d3a', '#8b5a2b', '#ffd1a1'],
  shapes: [['round', 'Rund', '⚪'], ['square', 'Eckig', '🟦'], ['dragon', 'Drache', '🐉'], ['star', 'Stern', '⭐'], ['heart', 'Herz', '💗']],
  eyes: [['normal', 'Normal', '👀'], ['big', 'Groß & süß', '🥺'], ['cool', 'Coole Brille', '😎'], ['happy', 'Fröhlich', '😊'], ['dragon', 'Drachenaugen', '🐲']],
  fx: [['none', 'Keiner', '–'], ['sparkle', 'Glitzer', '✨'], ['stars', 'Sterne', '⭐'], ['shift', 'Farben wandern', '🌈'], ['shine', 'Glanz', '💫']],
  sizes: [['normal', 'Normal', 1], ['thick', 'Dick', 1.18]],
};
export const DEFAULT_CUSTOM = { name: 'Meine Schlange', head: '#ffd23f', colors: ['#3a86ff', '#7fd1ff'], stripe: 2, shape: 'round', eyes: 'normal', acc: '', fx: 'none', size: 'normal' };
// Aus den Werkstatt-Einstellungen eine "Skin" machen, die das Spiel zeichnen kann
export function customSkin(c, ownerId = 'x') {
  c = c || DEFAULT_CUSTOM;
  return {
    id: 'custom-' + ownerId, custom: true, name: c.name || 'Meine Schlange', colors: c.colors.length ? c.colors : ['#3a86ff'],
    head: c.head, stripe: c.stripe, shape: c.shape, eyes: c.eyes, acc: c.acc || undefined,
    fx: c.fx && c.fx !== 'none' ? [c.fx] : undefined, scale: (CUSTOM.sizes.find((s) => s[0] === c.size) || CUSTOM.sizes[0])[2],
  };
}
// Accessoires, die man in der Werkstatt aufsetzen darf: die der eigenen Schlangen
export const ACC_NAMES = { crown: '👑 Krone', santa: '🎅 Mütze', witch: '🧙 Hexenhut', bunny: '🐰 Hasenohren', antenna: '📡 Antennen',
  flame: '🔥 Flamme', crystal: '💎 Kristall', leaf: '🍃 Blatt', horns: '🐲 Hörner', unicorn: '🦄 Einhorn' };

// Themenwelten. Neue Welt = neuer Eintrag hier (+ Deko-Grafiken in sprites.js, Musik in music.js).
// tile: Bodenart · decor: Deko-Grafiken · bigFood: Grafik für große Futterstücke · ambient: Wetter/Stimmung
// season: Monate (1–12), in denen die Welt als "passend zur Jahreszeit" markiert wird
export const WORLDS = [
  {
    id: 'meadow', name: 'Blumenwiese', available: true, level: 1, tile: 'grass', desc: 'Bunte Wiese mit Blumen, Pilzen und Büschen.',
    ground: '#7fd45c', ground2: '#74ca52', tuft: '#5fb540', outside: '#3f8a35', fence: '#2f6e2a', fenceDash: 'rgba(255,255,255,0.35)',
    flowers: ['#ffffff', '#ffe066', '#ff8fb6', '#9fd8ff'],
    food: ['#ff5e7a', '#ffb13b', '#ffe24a', '#4fc3ff', '#b57cff', '#ff7ad9', '#ffffff'],
    decor: ['bush', 'mushroom', 'stone', 'tree'], ambient: 'butterflies', season: [5, 6, 7, 8, 9],
    look: 'linear-gradient(135deg,#8fe06a,#3fae45)',
  },
  {
    id: 'beach', name: 'Sonnenstrand', available: true, level: 3, tile: 'sand', desc: 'Warmer Sand, Palmen, Muscheln und Sandburgen.',
    ground: '#f6dea0', ground2: '#f1d590', tuft: '#e2c27a', outside: '#3cb8e6', fence: '#2a93c9', fenceDash: 'rgba(255,255,255,0.8)',
    flowers: ['#ffffff', '#ffb3c7', '#ffe0a8'],
    food: ['#ff5e7a', '#ffb13b', '#4fc3ff', '#7dffb0', '#ff7ad9', '#ffffff'],
    decor: ['palm', 'sandcastle', 'umbrella', 'shell'], bigFood: 'melon', ambient: null,
    look: 'linear-gradient(135deg,#ffe08a,#3cb8e6)',
  },
  {
    id: 'jungle', name: 'Dschungel', available: true, level: 6, tile: 'jungle', desc: 'Riesige Blätter, Bananen, Papageien und bunte Blüten.',
    ground: '#4e9a3c', ground2: '#489236', tuft: '#3a7d2c', outside: '#245a22', fence: '#6b4a2b', fenceDash: 'rgba(255,220,120,0.6)',
    flowers: ['#ff4d6d', '#ffb13b', '#ff7ad9', '#ffe14d'],
    food: ['#ffe14d', '#ff4d6d', '#ff9f1c', '#b57cff', '#4fc3ff', '#7dffb0'],
    decor: ['fern', 'parrot', 'banana', 'hibiscus'], bigFood: 'banana', ambient: 'butterflies', bob: ['parrot'],
    look: 'linear-gradient(135deg,#7bd35a,#245a22)',
  },
  {
    id: 'halloween', name: 'Halloween', available: true, when: { from: [10, 1], to: [11, 10] }, tile: 'spooky', desc: 'Kürbisse, freundliche Geister und Glühwürmchen in der Dämmerung.',
    ground: '#3f6150', ground2: '#3a5a4a', tuft: '#2c4a3b', outside: '#1d1830', fence: '#4b3570', fenceDash: 'rgba(255,170,60,0.5)',
    flowers: ['#ff8a1f', '#c0392b', '#f1c40f', '#8e5a2b'],
    food: ['#ff8a1f', '#b57cff', '#9dff5a', '#ffe14d', '#ff5ea8'],
    decor: ['pumpkin', 'ghost', 'grave', 'spookytree'], bigFood: 'candy', ambient: 'fireflies', season: [10, 11],
    vignette: 'rgba(25,10,50,0.55)', bob: ['ghost'],
    look: 'linear-gradient(135deg,#ff8a1f,#45305c)',
  },
  {
    id: 'xmas', name: 'Weihnachten', available: true, when: { from: [12, 1], to: [1, 6] }, tile: 'snow', desc: 'Schnee, Tannenbäume, Schneemänner und Geschenke.',
    ground: '#eef6ff', ground2: '#e4eefa', tuft: '#c9dcf0', outside: '#8fb6dc', fence: '#8b5a2b', fenceDash: 'rgba(255,255,255,0.9)',
    flowers: ['#e8343b', '#2fae4a'],
    food: ['#e8343b', '#ffcf3f', '#2fae4a', '#3a86ff', '#b57cff', '#ff7ad9'],
    decor: ['xtree', 'snowman', 'gift', 'candycane'], bigFood: 'present', ambient: 'snow', season: [12, 1], holly: true,
    look: 'linear-gradient(135deg,#bfe6ff,#e8343b)',
  },
  {
    id: 'easter', name: 'Ostern', available: true, when: { easter: [-21, 14] }, tile: 'spring', desc: 'Frühlingswiese mit Ostereiern, Tulpen und Hasen.',
    ground: '#9be37a', ground2: '#90d86f', tuft: '#74c257', outside: '#5aa84f', fence: '#f2d7a6', fenceDash: 'rgba(255,255,255,0.9)',
    flowers: ['#ffb3d9', '#b3e6ff', '#fff3a3', '#d9b3ff', '#ffffff'],
    food: ['#ff8fc7', '#7fd1ff', '#ffe066', '#b98cff', '#7dffb0', '#ffb36b'],
    decor: ['bunny', 'bigegg', 'tulips', 'basket'], bigFood: 'egg', ambient: 'petals', season: [3, 4],
    look: 'linear-gradient(135deg,#ffb3d9,#b3e6ff)', eggs: true,
  },

  // ---------- Weltreise: eine Welt nach der anderen, passend zu den Kontinenten ----------
  {
    id: 'alps', name: 'Alpen', continent: '🇪🇺 Europa', available: true, level: 8, tile: 'grass', desc: 'Almwiesen mit Tannen, Kühen, Edelweiß und Berghütten.',
    ground: '#8ed866', ground2: '#84cf5c', tuft: '#69b848', outside: '#7d93ab', fence: '#7a5230', fenceDash: 'rgba(255,255,255,0.6)',
    flowers: ['#ffffff', '#ffe066', '#c9a2ff', '#ff8fb6'],
    food: ['#ff5e7a', '#ffe24a', '#4fc3ff', '#b57cff', '#ffffff', '#ffb13b'],
    decor: ['fir', 'chalet', 'cow', 'edelweiss'], bigFood: 'cheese', ambient: 'butterflies',
    look: 'linear-gradient(135deg,#9fe07a,#7d93ab)',
  },
  {
    id: 'savanna', name: 'Savanne', continent: '🌍 Afrika', available: true, level: 10, tile: 'grass', desc: 'Weites, goldenes Gras mit Giraffen, Elefanten und Schirmakazien.',
    ground: '#d8c46c', ground2: '#cfba61', tuft: '#ae9643', outside: '#c9862f', fence: '#7a5230', fenceDash: 'rgba(255,230,160,0.7)',
    flowers: ['#ff9f1c', '#ffe066', '#ffffff'],
    food: ['#ff5e7a', '#ff9f1c', '#4fc3ff', '#7dffb0', '#b57cff', '#ffffff'],
    decor: ['acacia', 'giraffe', 'elephant', 'savgrass'], bigFood: 'melon', ambient: null,
    look: 'linear-gradient(135deg,#ffd36b,#c9862f)',
  },
  {
    id: 'sahara', name: 'Wüste Sahara', continent: '🌍 Afrika', available: true, level: 12, tile: 'sand', desc: 'Heiße Dünen, Pyramiden, Kamele und eine grüne Oase.',
    ground: '#f0c87a', ground2: '#e9bf6d', tuft: '#d6a756', outside: '#e0a040', fence: '#a0662f', fenceDash: 'rgba(255,240,200,0.8)',
    flowers: ['#c9a36a', '#b08850', '#e8d2a0'],
    food: ['#ff5e7a', '#4fc3ff', '#7dffb0', '#b57cff', '#ff7ad9', '#ffffff'],
    decor: ['pyramid', 'camel', 'dune', 'oasis'], bigFood: 'dates', ambient: null,
    look: 'linear-gradient(135deg,#ffe0a0,#e0a040)',
  },
  {
    id: 'sakura', name: 'Kirschblüten-Garten', continent: '🌏 Asien', available: true, level: 14, tile: 'spring', desc: 'Rosa Kirschbäume, Pagoden, Tore und leuchtende Laternen.',
    ground: '#a7dd8a', ground2: '#9dd480', tuft: '#80c26a', outside: '#5b8f6a', fence: '#c0392b', fenceDash: 'rgba(255,255,255,0.85)',
    flowers: ['#ffc4dd', '#ffffff', '#ff9cc6'],
    food: ['#ff8fc7', '#ffffff', '#ffe066', '#b98cff', '#7fd1ff', '#ff5e7a'],
    decor: ['sakura', 'pagoda', 'torii', 'lantern'], bigFood: 'mochi', ambient: 'petals',
    look: 'linear-gradient(135deg,#ffc4dd,#c0392b)',
  },
  {
    id: 'bamboo', name: 'Bambuswald', continent: '🌏 Asien', available: true, level: 16, tile: 'grass', desc: 'Hoher Bambus, Pandas, Lotusblüten und ruhige Steine.',
    ground: '#72c25c', ground2: '#69b853', tuft: '#4f9a3e', outside: '#2f6b35', fence: '#9cbf4a', fenceDash: 'rgba(255,255,255,0.5)',
    flowers: ['#ffffff', '#ffb3d9'],
    food: ['#ff5e7a', '#ffe24a', '#ffffff', '#4fc3ff', '#b57cff', '#ff9f1c'],
    decor: ['bamboo', 'panda', 'lotus', 'zenstone'], ambient: 'fireflies',
    look: 'linear-gradient(135deg,#a6e36a,#2f6b35)',
  },
  {
    id: 'canyon', name: 'Grand Canyon', continent: '🌎 Nordamerika', available: true, level: 18, tile: 'sand', desc: 'Rote Felsen, Kakteen, Steinbögen und rollende Steppenläufer.',
    ground: '#e0915a', ground2: '#d8884f', tuft: '#c0703c', outside: '#9c4f2a', fence: '#6b3a1f', fenceDash: 'rgba(255,220,180,0.6)',
    flowers: ['#8b5a2b', '#a8693a', '#f2c94c'],
    food: ['#ffe14d', '#4fc3ff', '#7dffb0', '#ffffff', '#b57cff', '#ff7ad9'],
    decor: ['cactus', 'mesa', 'tumble', 'rockarch'], ambient: null,
    look: 'linear-gradient(135deg,#ffb27a,#9c4f2a)',
  },
  {
    id: 'maple', name: 'Ahornwald', continent: '🌎 Nordamerika', available: true, level: 20, tile: 'spooky', desc: 'Bunter Herbst in Kanada mit Elchen, Bären und Blockhütten.',
    ground: '#86ad5c', ground2: '#7ea454', tuft: '#678c42', outside: '#5a3a22', fence: '#8b5a2b', fenceDash: 'rgba(255,200,120,0.7)',
    flowers: ['#e8343b', '#ff8a1f', '#ffd23f', '#c0392b'],
    food: ['#ffe14d', '#ff8a1f', '#e8343b', '#4fc3ff', '#ffffff', '#b57cff'],
    decor: ['maple', 'moose', 'cabin', 'bear'], ambient: 'leaves',
    look: 'linear-gradient(135deg,#ffb13b,#c0392b)',
  },
  {
    id: 'andes', name: 'Anden', continent: '🌎 Südamerika', available: true, level: 22, tile: 'grass', desc: 'Hohe Berge, Lamas, alte Ruinen und Kondore am Himmel.',
    ground: '#a3c97a', ground2: '#99bf70', tuft: '#7da65c', outside: '#6b7d8f', fence: '#8a6a4a', fenceDash: 'rgba(255,255,255,0.6)',
    flowers: ['#ff4d6d', '#ffd23f', '#b57cff', '#ff9f1c'],
    food: ['#ff4d6d', '#ffd23f', '#4fc3ff', '#7dffb0', '#b57cff', '#ffffff'],
    decor: ['llama', 'ruins', 'peak', 'condor'], ambient: 'butterflies', bob: ['condor'],
    look: 'linear-gradient(135deg,#b8e08a,#6b7d8f)',
  },
  {
    id: 'outback', name: 'Outback', continent: '🌏 Australien', available: true, level: 24, tile: 'sand', desc: 'Rote Erde, Kängurus, Koalas, Eukalyptus und der große Uluru.',
    ground: '#d9773f', ground2: '#d06f38', tuft: '#b85c2c', outside: '#8c3e1c', fence: '#4a2a14', fenceDash: 'rgba(255,210,150,0.6)',
    flowers: ['#f2c94c', '#a0522d', '#ffe9b0'],
    food: ['#ffe14d', '#4fc3ff', '#7dffb0', '#ffffff', '#b57cff', '#ff7ad9'],
    decor: ['kangaroo', 'uluru', 'eucalyptus', 'koala'], ambient: null,
    look: 'linear-gradient(135deg,#ffa36b,#8c3e1c)',
  },
  {
    id: 'antarctica', name: 'Antarktis', continent: '🧊 Antarktis', available: true, level: 26, tile: 'snow', desc: 'Eis und Schnee am Südpol – mit Pinguinen, Robben und Iglus.',
    ground: '#f2f8ff', ground2: '#e8f2fc', tuft: '#cfe2f5', outside: '#2f6fb0', fence: '#5a8fc0', fenceDash: 'rgba(255,255,255,0.9)',
    flowers: [],
    food: ['#3a86ff', '#ff5e7a', '#ffcf3f', '#20c9a6', '#b57cff', '#ff9f1c'],
    decor: ['penguin', 'iceberg', 'seal', 'igloo'], bigFood: 'fish', ambient: 'snow',
    look: 'linear-gradient(135deg,#ffffff,#2f6fb0)',
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id && w.available) || WORLDS[0];

// ---------- Jahreszeiten: Themenwelten gibt es nur zur passenden Zeit ----------
// Ostersonntag (Gaußsche Osterformel, gregorianisch)
export function easterDate(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const DAY = 86400000;
const atDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
// Zeitraum [Start, Ende] der Saison, die das Datum enthält – oder die nächste kommende
export function seasonRange(w, now = new Date()) {
  if (!w.when) return null;
  const today = atDay(now);
  for (const y of [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]) {
    let a, b;
    if (w.when.easter) {
      const e = easterDate(y);
      a = new Date(e.getTime() + w.when.easter[0] * DAY); b = new Date(e.getTime() + w.when.easter[1] * DAY);
    } else {
      const [fm, fd] = w.when.from, [tm, td] = w.when.to;
      a = new Date(y, fm - 1, fd); b = new Date(tm < fm ? y + 1 : y, tm - 1, td);
    }
    if (today <= b) return [atDay(a), atDay(b)];
  }
  return null;
}
export const inSeason = (w, now = new Date()) => { const r = seasonRange(w, now); return !!r && atDay(now) >= r[0]; };
export const seasonalWorld = (now = new Date()) => WORLDS.find((w) => w.when && inSeason(w, now));

// ---------- Level ----------
// Erfahrung (XP) = alle Punkte aus allen Runden. Level 2 ab 100 XP, Level 3 ab 300, Level 4 ab 600, …
export const xpForLevel = (l) => 50 * (l - 1) * l;
export function levelFor(xp) { let l = 1; while (xpForLevel(l + 1) <= xp && l < 99) l++; return l; }

// Ist eine Welt für dieses Profil spielbar? Normale Welten nach Level, Themenwelten nach Jahreszeit.
export const worldOpen = (w, level, now = new Date()) => (w.when ? inSeason(w, now) : level >= (w.level || 1));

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
