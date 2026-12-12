// Vorgerenderte Grafiken (Offscreen-Canvas). drawImage ist auf dem iPad viel schneller
// als jedes Mal Verläufe zu berechnen.

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function shade(hex, amt) {
  let n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// Glänzende Kugel – für Schlangensegmente und Futter
export function ball(color, size = 64) {
  const key = 'b' + color + size;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), x = c.getContext('2d'), r = size / 2;
  const g = x.createRadialGradient(r * 0.7, r * 0.6, r * 0.1, r, r, r);
  g.addColorStop(0, shade(color, 0.55));
  g.addColorStop(0.45, color);
  g.addColorStop(0.9, shade(color, -0.25));
  g.addColorStop(1, shade(color, -0.45));
  x.fillStyle = g;
  x.beginPath(); x.arc(r, r, r - 0.5, 0, Math.PI * 2); x.fill();
  cache.set(key, c);
  return c;
}

// Leuchtendes Futter mit weichem Schein
export function orb(color, size = 48) {
  const key = 'o' + color + size;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), x = c.getContext('2d'), r = size / 2;
  const glow = x.createRadialGradient(r, r, r * 0.2, r, r, r);
  glow.addColorStop(0, color);
  glow.addColorStop(0.35, color + 'aa');
  glow.addColorStop(1, color + '00');
  x.fillStyle = glow;
  x.fillRect(0, 0, size, size);
  x.drawImage(ball(color, 32), r * 0.4, r * 0.4, r * 1.2, r * 1.2);
  cache.set(key, c);
  return c;
}

export function gem(size = 64) {
  const key = 'gem' + size;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), x = c.getContext('2d'), s = size;
  const glow = x.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  glow.addColorStop(0, 'rgba(120,230,255,0.9)');
  glow.addColorStop(1, 'rgba(120,230,255,0)');
  x.fillStyle = glow; x.fillRect(0, 0, s, s);
  const t = s * 0.28, m = s * 0.4, b = s * 0.78, l = s * 0.24, rr = s * 0.76;
  const facets = [
    ['#7ff3ff', [[l, m], [s * 0.38, t], [s * 0.5, m]]],
    ['#36c6f4', [[s * 0.38, t], [s * 0.62, t], [s * 0.5, m]]],
    ['#a8f7ff', [[s * 0.5, m], [s * 0.62, t], [rr, m]]],
    ['#1ea7e0', [[l, m], [s * 0.5, m], [s * 0.5, b]]],
    ['#0b7fbf', [[s * 0.5, m], [rr, m], [s * 0.5, b]]],
  ];
  for (const [col, pts] of facets) {
    x.fillStyle = col; x.beginPath();
    pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
    x.closePath(); x.fill();
  }
  x.strokeStyle = '#ffffff'; x.lineWidth = s * 0.03; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(l, m); x.lineTo(s * 0.38, t); x.lineTo(s * 0.62, t); x.lineTo(rr, m); x.lineTo(s * 0.5, b); x.closePath(); x.stroke();
  cache.set(key, c);
  return c;
}

// ---------- Dekorationen aller Welten (128×128, einmal gezeichnet, dann nur kopiert) ----------
export function decor(type, world) {
  const key = 'd' + type;
  if (cache.has(key)) return cache.get(key);
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
  const ell = (cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fill(); };
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const shadow = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, 'rgba(0,0,0,0.14)');
  x.lineCap = 'round'; x.lineJoin = 'round';
  switch (type) {
    // --- Blumenwiese ---
    case 'bush':
      shadow(64, 84, 44, 16);
      [[44, 68, 28], [80, 64, 30], [62, 48, 30]].forEach(([a, b, r]) => blob(a, b, r, '#3e9e3a'));
      [[48, 62, 20], [80, 58, 22], [62, 42, 22]].forEach(([a, b, r]) => blob(a, b, r, '#56bb48'));
      [[54, 36], [86, 52], [40, 58], [70, 66]].forEach(([a, b]) => blob(a, b, 5, '#ff6f91'));
      break;
    case 'mushroom':
      shadow(64, 98, 30, 10);
      x.fillStyle = '#fff4e0'; x.fillRect(54, 60, 20, 36);
      x.fillStyle = '#ff4d5e'; x.beginPath(); x.ellipse(64, 62, 40, 28, 0, Math.PI, 0); x.fill();
      [[48, 50], [70, 42], [84, 56], [60, 58]].forEach(([a, b]) => blob(a, b, 6, '#ffffff'));
      break;
    case 'stone':
      shadow(66, 80, 38, 14);
      ell(64, 66, 38, 28, '#b8c2c8', 0.2); ell(56, 58, 22, 13, '#d7dee2', 0.2);
      break;
    case 'tree':
      shadow(66, 82, 52, 18);
      blob(64, 62, 52, '#2f8f3a'); blob(56, 52, 36, '#45ad47'); blob(48, 42, 16, '#6cc95c');
      [[80, 70], [44, 76], [74, 40]].forEach(([a, b]) => blob(a, b, 6, '#ff5252'));
      break;
    // --- Sonnenstrand ---
    case 'palm':
      shadow(70, 112, 34, 9);
      x.strokeStyle = '#a0662f'; x.lineWidth = 11;
      x.beginPath(); x.moveTo(62, 112); x.quadraticCurveTo(58, 80, 68, 44); x.stroke();
      x.strokeStyle = '#8a5524'; x.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const yy = 104 - i * 11; x.beginPath(); x.moveTo(56 + i * 0.6, yy); x.lineTo(68 + i * 0.6, yy - 3); x.stroke(); }
      [[-2.6, '#2fae4a'], [-1.9, '#3cc45a'], [-1.2, '#2fae4a'], [-0.5, '#3cc45a'], [0.3, '#2fae4a'], [-3.4, '#3cc45a']].forEach(([a, col]) => {
        x.save(); x.translate(68, 44); x.rotate(a);
        x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(22, -14, 46, 4); x.quadraticCurveTo(22, -2, 0, 0); x.fill();
        x.restore();
      });
      blob(62, 50, 6, '#7a4a24'); blob(72, 52, 6, '#6b3f1d'); blob(67, 56, 6, '#7a4a24');
      break;
    case 'sandcastle':
      shadow(64, 106, 44, 9);
      x.fillStyle = '#e8c072'; x.fillRect(26, 62, 76, 42);
      x.fillStyle = '#f2cf86'; x.fillRect(22, 44, 24, 60); x.fillRect(82, 44, 24, 60); x.fillRect(50, 30, 28, 74);
      x.fillStyle = '#e8c072';
      for (const bx of [22, 82]) for (let i = 0; i < 3; i++) x.fillRect(bx + i * 9, 38, 6, 8);
      for (let i = 0; i < 3; i++) x.fillRect(50 + i * 11, 24, 6, 8);
      x.fillStyle = '#b98a45'; x.beginPath(); x.moveTo(56, 104); x.lineTo(56, 84); x.arc(64, 84, 8, Math.PI, 0); x.lineTo(72, 104); x.fill();
      x.strokeStyle = '#7a4a24'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 24); x.lineTo(64, 6); x.stroke();
      poly([[64, 6], [80, 11], [64, 16]], '#ff4d6d');
      break;
    case 'umbrella':
      shadow(70, 108, 40, 10);
      x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 108); x.lineTo(64, 40); x.stroke();
      for (let i = 0; i < 6; i++) {
        x.fillStyle = i % 2 ? '#ffffff' : '#ff4d6d';
        x.beginPath(); x.moveTo(64, 26); x.arc(64, 62, 46, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); x.closePath(); x.fill();
      }
      ell(30, 104, 16, 7, '#3a86ff'); ell(30, 102, 12, 4, '#7fd1ff');
      break;
    case 'shell':
      shadow(64, 92, 34, 9);
      x.fillStyle = '#ffb3c7'; x.beginPath(); x.moveTo(64, 88); x.arc(64, 70, 34, Math.PI * 1.05, Math.PI * 1.95); x.closePath(); x.fill();
      x.strokeStyle = '#e8839e'; x.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(64, 88); x.lineTo(64 + i * 14, 40 + Math.abs(i) * 6); x.stroke(); }
      ell(64, 90, 10, 5, '#e8839e');
      poly([[96, 96], [100, 84], [104, 96], [116, 96], [106, 103], [110, 115], [100, 108], [90, 115], [94, 103], [84, 96]], '#ff9f1c');
      break;
    // --- Dschungel ---
    case 'fern':
      shadow(64, 100, 46, 12);
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI + 0.25 + i * 0.44;
        x.save(); x.translate(64, 92); x.rotate(a);
        x.fillStyle = i % 2 ? '#2f8f3a' : '#3fae45';
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(28, -16, 58, 0); x.quadraticCurveTo(28, 16, 0, 0); x.fill();
        x.strokeStyle = '#1f6b2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(56, 0); x.stroke();
        x.restore();
      }
      break;
    case 'parrot':
      shadow(64, 112, 24, 7);
      x.strokeStyle = '#7a4a24'; x.lineWidth = 6; x.beginPath(); x.moveTo(30, 96); x.lineTo(98, 96); x.stroke();
      ell(64, 70, 18, 26, '#e8343b');
      ell(70, 78, 10, 20, '#3a86ff', 0.3); ell(72, 82, 6, 14, '#ffd23f', 0.3);
      poly([[58, 92], [70, 92], [64, 112]], '#3a86ff');
      blob(62, 44, 15, '#e8343b');
      ell(57, 42, 7, 6, '#ffffff'); blob(56, 42, 3, '#1d1d2b');
      x.fillStyle = '#ffe9b0'; x.beginPath(); x.moveTo(48, 44); x.quadraticCurveTo(38, 50, 46, 60); x.quadraticCurveTo(48, 52, 52, 50); x.fill();
      x.fillStyle = '#f2b200'; [[58, 96], [70, 96]].forEach(([a, b]) => x.fillRect(a - 2, b - 4, 4, 6));
      break;
    case 'banana':
      shadow(64, 112, 30, 8);
      x.strokeStyle = '#7a5a2a'; x.lineWidth = 9; x.beginPath(); x.moveTo(64, 112); x.lineTo(64, 40); x.stroke();
      [[-0.7, 1], [0.7, -1], [-2.4, 1], [2.4, -1]].forEach(([a]) => {
        x.save(); x.translate(64, 40); x.rotate(a - Math.PI / 2);
        x.fillStyle = '#3cb04a'; x.beginPath(); x.ellipse(28, 0, 30, 10, 0, 0, 7); x.fill();
        x.restore();
      });
      for (let i = 0; i < 5; i++) { x.save(); x.translate(64, 60); x.rotate(-0.6 + i * 0.3); x.fillStyle = '#ffe14d';
        x.beginPath(); x.ellipse(0, 14, 5, 14, 0.3, 0, 7); x.fill(); x.strokeStyle = '#c9a400'; x.lineWidth = 1; x.stroke(); x.restore(); }
      break;
    case 'hibiscus': {
      shadow(64, 104, 34, 8);
      ell(40, 90, 18, 8, '#2f8f3a', -0.5); ell(90, 92, 18, 8, '#2f8f3a', 0.5);
      for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57;
        ell(64 + Math.cos(a) * 18, 66 + Math.sin(a) * 18, 17, 13, i % 2 ? '#ff4d6d' : '#ff5e7a', a); }
      blob(64, 66, 9, '#c2185b');
      x.strokeStyle = '#ffe14d'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 66); x.lineTo(78, 46); x.stroke(); blob(78, 46, 4, '#ffe14d');
      break;
    }
    // --- Halloween ---
    case 'pumpkin':
      shadow(64, 100, 44, 12);
      [[38, 74, 26], [90, 74, 26], [64, 74, 30]].forEach(([a, b, r], i) => ell(a, b, r, 28, i === 2 ? '#ff9a2e' : '#f07c12'));
      x.fillStyle = '#3d7a2a'; x.fillRect(59, 36, 10, 14);
      // freundliches Gesicht
      poly([[46, 66], [56, 66], [51, 56]], '#5a2a00'); poly([[72, 66], [82, 66], [77, 56]], '#5a2a00');
      x.fillStyle = '#5a2a00'; x.beginPath(); x.moveTo(44, 80); x.quadraticCurveTo(64, 98, 84, 80); x.quadraticCurveTo(64, 88, 44, 80); x.fill();
      blob(51, 62, 2, '#ffd24a'); blob(77, 62, 2, '#ffd24a');
      break;
    case 'ghost':
      shadow(64, 112, 28, 8);
      x.fillStyle = '#f7f4ff';
      x.beginPath(); x.moveTo(34, 96); x.lineTo(34, 50); x.arc(64, 50, 30, Math.PI, 0); x.lineTo(94, 96);
      for (let i = 0; i < 4; i++) x.quadraticCurveTo(86 - i * 15, 84, 79 - i * 15, 96);
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(80,60,140,0.25)'; x.lineWidth = 3; x.stroke();
      ell(53, 52, 5, 8, '#2d2240'); ell(75, 52, 5, 8, '#2d2240');
      ell(64, 70, 7, 5, '#2d2240');
      blob(46, 63, 5, 'rgba(255,140,180,0.5)'); blob(82, 63, 5, 'rgba(255,140,180,0.5)');
      break;
    case 'grave':
      shadow(64, 104, 36, 10);
      x.fillStyle = '#8d95a8'; x.beginPath(); x.moveTo(40, 100); x.lineTo(40, 52); x.arc(64, 52, 24, Math.PI, 0); x.lineTo(88, 100); x.closePath(); x.fill();
      x.fillStyle = '#a9b1c2'; x.beginPath(); x.moveTo(46, 100); x.lineTo(46, 54); x.arc(64, 54, 18, Math.PI, 0); x.lineTo(82, 100); x.closePath(); x.fill();
      x.fillStyle = '#6b7288'; x.font = '900 20px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('Buh!', 64, 74);
      ell(64, 102, 34, 6, '#3c5e3a');
      break;
    case 'spookytree':
      shadow(64, 112, 30, 8);
      x.strokeStyle = '#3b2a1f'; x.lineWidth = 12;
      x.beginPath(); x.moveTo(64, 112); x.lineTo(62, 60); x.stroke();
      x.lineWidth = 6;
      x.beginPath(); x.moveTo(63, 76); x.quadraticCurveTo(40, 64, 30, 40); x.moveTo(62, 62); x.quadraticCurveTo(86, 50, 96, 26);
      x.moveTo(62, 60); x.lineTo(58, 22); x.moveTo(40, 58); x.lineTo(24, 58); x.moveTo(84, 48); x.lineTo(100, 50); x.stroke();
      blob(96, 26, 6, '#b57cff'); blob(30, 40, 5, '#ff8a1f');
      break;
    // --- Weihnachten ---
    case 'xtree':
      shadow(64, 112, 36, 9);
      x.fillStyle = '#7a4a24'; x.fillRect(57, 96, 14, 16);
      poly([[24, 100], [104, 100], [64, 58]], '#1f8a46');
      poly([[32, 76], [96, 76], [64, 34]], '#27a052');
      poly([[40, 54], [88, 54], [64, 14]], '#30b85e');
      [[48, 90, '#e8343b'], [78, 86, '#3a86ff'], [60, 70, '#ffcf3f'], [80, 64, '#e8343b'], [52, 46, '#3a86ff'], [70, 44, '#ff7ad9']].forEach(([a, b, col]) => blob(a, b, 5, col));
      poly([[64, 4], [68, 14], [78, 14], [70, 20], [73, 30], [64, 24], [55, 30], [58, 20], [50, 14], [60, 14]], '#ffd23f');
      break;
    case 'snowman':
      shadow(64, 114, 34, 8);
      blob(64, 88, 28, '#ffffff'); blob(64, 50, 20, '#ffffff');
      x.strokeStyle = 'rgba(120,150,190,0.5)'; x.lineWidth = 2;
      x.beginPath(); x.arc(64, 88, 28, 0, 7); x.stroke(); x.beginPath(); x.arc(64, 50, 20, 0, 7); x.stroke();
      blob(57, 46, 3, '#1d1d2b'); blob(71, 46, 3, '#1d1d2b');
      poly([[64, 52], [80, 56], [64, 57]], '#ff8a1f');
      x.fillStyle = '#e8343b'; x.fillRect(46, 64, 36, 7);
      x.fillStyle = '#2d2d3a'; x.fillRect(48, 28, 32, 5); x.fillRect(54, 12, 20, 18);
      [80, 94].forEach((b) => blob(64, b, 3, '#2d2d3a'));
      break;
    case 'gift':
      shadow(64, 108, 38, 9);
      x.fillStyle = '#3a86ff'; x.fillRect(30, 56, 68, 50);
      x.fillStyle = '#2f6ed9'; x.fillRect(26, 46, 76, 14);
      x.fillStyle = '#ffd23f'; x.fillRect(58, 46, 12, 60); x.fillRect(26, 50, 76, 6);
      ell(52, 40, 14, 8, '#ffd23f', -0.4); ell(76, 40, 14, 8, '#ffd23f', 0.4); blob(64, 44, 6, '#f2b200');
      break;
    case 'candycane':
      shadow(64, 114, 22, 6);
      x.lineWidth = 14; x.strokeStyle = '#ffffff';
      x.beginPath(); x.moveTo(70, 112); x.lineTo(70, 40); x.arc(54, 40, 16, 0, Math.PI, true); x.stroke();
      x.strokeStyle = '#e8343b'; x.lineWidth = 14; x.setLineDash([9, 9]);
      x.beginPath(); x.moveTo(70, 112); x.lineTo(70, 40); x.arc(54, 40, 16, 0, Math.PI, true); x.stroke();
      x.setLineDash([]);
      break;
    // --- Ostern ---
    case 'bunny':
      shadow(64, 110, 34, 9);
      ell(64, 86, 28, 24, '#ffffff'); blob(64, 56, 20, '#ffffff');
      ell(54, 26, 7, 20, '#ffffff', -0.15); ell(74, 26, 7, 20, '#ffffff', 0.15);
      ell(54, 26, 3.5, 14, '#ffb3d9', -0.15); ell(74, 26, 3.5, 14, '#ffb3d9', 0.15);
      x.strokeStyle = 'rgba(150,150,180,0.45)'; x.lineWidth = 2;
      x.beginPath(); x.arc(64, 56, 20, 0, 7); x.stroke();
      blob(57, 54, 3, '#2d2d3a'); blob(71, 54, 3, '#2d2d3a'); blob(64, 62, 3, '#ff8fb6');
      blob(52, 64, 4, 'rgba(255,140,180,0.5)'); blob(76, 64, 4, 'rgba(255,140,180,0.5)');
      blob(92, 92, 8, '#ffffff');
      break;
    case 'bigegg': {
      shadow(64, 108, 30, 8);
      x.save(); x.beginPath(); x.ellipse(64, 70, 30, 38, 0, 0, 7); x.clip();
      x.fillStyle = '#7fd1ff'; x.fillRect(0, 0, S, S);
      x.fillStyle = '#ffe066'; x.fillRect(0, 54, S, 12);
      x.fillStyle = '#ff8fc7'; x.fillRect(0, 80, S, 10);
      for (let i = 0; i < 5; i++) blob(40 + i * 12, 46, 4, '#ffffff');
      x.strokeStyle = '#b98cff'; x.lineWidth = 4; x.beginPath();
      for (let i = 0; i < 8; i++) x.lineTo(30 + i * 10, i % 2 ? 98 : 104); x.stroke();
      x.restore();
      break;
    }
    case 'tulips':
      shadow(64, 108, 36, 8);
      x.strokeStyle = '#3e9e3a'; x.lineWidth = 5;
      [[40, 60], [64, 46], [88, 62]].forEach(([a, b]) => { x.beginPath(); x.moveTo(64, 106); x.quadraticCurveTo(a, 90, a, b); x.stroke(); });
      ell(46, 94, 8, 18, '#56bb48', -0.6); ell(82, 94, 8, 18, '#56bb48', 0.6);
      [[40, 56, '#ff5e7a'], [64, 42, '#ffd23f'], [88, 58, '#b57cff']].forEach(([a, b, col]) => {
        x.fillStyle = col; x.beginPath(); x.moveTo(a - 12, b - 10); x.lineTo(a - 6, b); x.lineTo(a, b - 12); x.lineTo(a + 6, b); x.lineTo(a + 12, b - 10);
        x.quadraticCurveTo(a + 12, b + 12, a, b + 12); x.quadraticCurveTo(a - 12, b + 12, a - 12, b - 10); x.fill();
      });
      break;
    case 'basket':
      shadow(64, 108, 40, 9);
      x.strokeStyle = '#a0662f'; x.lineWidth = 7; x.beginPath(); x.arc(64, 70, 34, Math.PI, 0); x.stroke();
      [[48, 66, '#ff8fc7'], [64, 62, '#7fd1ff'], [80, 66, '#ffe066']].forEach(([a, b, col]) => ell(a, b, 10, 13, col));
      x.fillStyle = '#c98a4b'; x.beginPath(); x.moveTo(26, 72); x.lineTo(102, 72); x.lineTo(92, 106); x.lineTo(36, 106); x.closePath(); x.fill();
      x.strokeStyle = '#a0662f'; x.lineWidth = 3;
      for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(30 + i * 2, 80 + i * 7); x.lineTo(98 - i * 2, 80 + i * 7); x.stroke(); }
      x.fillStyle = '#8fd96e'; x.fillRect(28, 68, 72, 6);
      break;
  }
  cache.set(key, c);
  return c;
}

// Großes Futter in Themenwelten: Bonbon, Geschenk, Osterei
export function bigFood(type) {
  const key = 'bf' + type;
  if (cache.has(key)) return cache.get(key);
  const S = 64, c = canvas(S, S), x = c.getContext('2d');
  const glow = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,255,200,0.7)'); glow.addColorStop(1, 'rgba(255,255,200,0)');
  x.fillStyle = glow; x.fillRect(0, 0, S, S);
  if (type === 'candy') {
    x.fillStyle = '#ff8a1f';
    x.beginPath(); x.moveTo(10, 20); x.lineTo(22, 32); x.lineTo(10, 44); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(54, 20); x.lineTo(42, 32); x.lineTo(54, 44); x.closePath(); x.fill();
    x.drawImage(ball('#b57cff', 32), 18, 18, 28, 28);
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 8, 0.5, 2.5); x.stroke();
  } else if (type === 'present') {
    x.fillStyle = '#e8343b'; x.fillRect(16, 22, 32, 28);
    x.fillStyle = '#ffd23f'; x.fillRect(29, 22, 6, 28); x.fillRect(16, 32, 32, 6);
    x.beginPath(); x.ellipse(26, 18, 7, 4, -0.4, 0, 7); x.ellipse(38, 18, 7, 4, 0.4, 0, 7); x.fill();
  } else if (type === 'melon') {
    x.fillStyle = '#2fae4a'; x.beginPath(); x.arc(32, 26, 24, 0.15, Math.PI - 0.15); x.closePath(); x.fill();
    x.fillStyle = '#ff4d6d'; x.beginPath(); x.arc(32, 26, 19, 0.15, Math.PI - 0.15); x.closePath(); x.fill();
    x.fillStyle = '#2d2d3a'; [[24, 34], [32, 38], [40, 34], [28, 30], [36, 30]].forEach(([a, b]) => { x.beginPath(); x.ellipse(a, b, 1.6, 2.6, 0, 0, 7); x.fill(); });
  } else if (type === 'banana') {
    x.strokeStyle = '#ffe14d'; x.lineWidth = 11; x.lineCap = 'round';
    x.beginPath(); x.arc(32, 14, 22, 0.55, Math.PI - 0.55); x.stroke();
    x.strokeStyle = '#7a5a2a'; x.lineWidth = 4; x.beginPath(); x.arc(32, 14, 22, 0.5, 0.56); x.stroke();
  } else if (type === 'egg') {
    x.save(); x.beginPath(); x.ellipse(32, 33, 14, 18, 0, 0, 7); x.clip();
    x.fillStyle = '#ff8fc7'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#ffe066'; x.fillRect(0, 26, S, 7);
    x.fillStyle = '#7fd1ff'; x.fillRect(0, 40, S, 5);
    x.restore();
  }
  cache.set(key, c);
  return c;
}

// Dunkler Rand für Halloween – klein vorgerendert, wird nur hochskaliert
export function vignette(color) {
  const key = 'v' + color;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(256, 256), x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 60, 128, 128, 182);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  cache.set(key, c);
  return c;
}

// ---------- Bodenkacheln (werden als Muster wiederholt) ----------
export function groundTile(world, quality) {
  const key = 'g' + world.id + quality;
  if (cache.has(key)) return cache.get(key);
  const S = 512, c = canvas(S, S), x = c.getContext('2d');
  const lite = quality !== 'sparsam';
  x.fillStyle = world.ground; x.fillRect(0, 0, S, S);
  x.fillStyle = world.ground2;
  x.fillRect(0, 0, S / 2, S / 2); x.fillRect(S / 2, S / 2, S / 2, S / 2);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = () => [10 + rnd() * (S - 20), 10 + rnd() * (S - 20)];
  const tufts = (n, col) => {
    x.strokeStyle = col; x.lineWidth = 3; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const [px, py] = P();
      x.beginPath(); x.moveTo(px - 5, py - 6); x.lineTo(px, py + 3); x.lineTo(px + 5, py - 7); x.moveTo(px, py + 3); x.lineTo(px, py - 9); x.stroke();
    }
  };
  const flower = (px, py, col, r = 5) => {
    x.fillStyle = col;
    for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; x.beginPath(); x.arc(px + Math.cos(a) * r, py + Math.sin(a) * r, r * 0.8, 0, 7); x.fill(); }
    x.fillStyle = '#ffcf33'; x.beginPath(); x.arc(px, py, r * 0.64, 0, 7); x.fill();
  };
  if (world.tile === 'grass') {
    tufts(70, world.tuft);
    if (lite) for (let i = 0; i < 26; i++) { const [px, py] = P(); flower(px, py, world.flowers[Math.floor(rnd() * world.flowers.length)]); }
  } else if (world.tile === 'spooky') {
    tufts(60, world.tuft);
    if (lite) for (let i = 0; i < 34; i++) { // Herbstblätter
      const [px, py] = P();
      x.fillStyle = world.flowers[Math.floor(rnd() * world.flowers.length)];
      x.beginPath(); x.ellipse(px, py, 7, 4, rnd() * 3, 0, 7); x.fill();
    }
  } else if (world.tile === 'snow') {
    x.fillStyle = world.tuft;
    for (let i = 0; i < 40; i++) { const [px, py] = P(); x.beginPath(); x.ellipse(px, py, 10 + rnd() * 14, 4 + rnd() * 4, 0, 0, 7); x.fill(); }
    if (lite) {
      for (let i = 0; i < 10; i++) { // Stechpalme mit Beeren
        const [px, py] = P();
        x.fillStyle = '#2fae4a'; x.beginPath(); x.ellipse(px - 5, py, 7, 3.5, 0.5, 0, 7); x.ellipse(px + 5, py, 7, 3.5, -0.5, 0, 7); x.fill();
        x.fillStyle = '#e8343b'; x.beginPath(); x.arc(px, py - 3, 3, 0, 7); x.arc(px + 3, py + 1, 3, 0, 7); x.fill();
      }
      x.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) { const [px, py] = P(); x.fillRect(px, py, 2, 2); }
    }
  } else if (world.tile === 'sand') {
    x.strokeStyle = world.tuft; x.lineWidth = 3; x.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const [px, py] = P(); x.beginPath(); x.arc(px, py, 22, 0.3, 1.2); x.stroke(); } // Wellen im Sand
    if (lite) {
      for (let i = 0; i < 18; i++) { const [px, py] = P(); x.fillStyle = world.flowers[i % world.flowers.length]; x.beginPath(); x.arc(px, py, 4, Math.PI, 0); x.fill(); } // kleine Muscheln
      x.fillStyle = 'rgba(160,120,60,0.35)';
      for (let i = 0; i < 120; i++) { const [px, py] = P(); x.fillRect(px, py, 2, 2); }
    }
  } else if (world.tile === 'jungle') {
    tufts(50, world.tuft);
    for (let i = 0; i < 22; i++) { // große Blätter am Boden
      const [px, py] = P(); x.fillStyle = i % 2 ? '#3f8a31' : '#5aa845';
      x.beginPath(); x.ellipse(px, py, 16, 7, rnd() * 3, 0, 7); x.fill();
    }
    if (lite) for (let i = 0; i < 14; i++) { const [px, py] = P(); flower(px, py, world.flowers[Math.floor(rnd() * world.flowers.length)], 4); }
  } else if (world.tile === 'spring') {
    tufts(60, world.tuft);
    if (lite) {
      for (let i = 0; i < 40; i++) { const [px, py] = P(); flower(px, py, world.flowers[Math.floor(rnd() * world.flowers.length)], 4); }
      for (let i = 0; i < 6; i++) { // kleine versteckte Eier
        const [px, py] = P();
        x.fillStyle = ['#ff8fc7', '#7fd1ff', '#ffe066', '#b98cff'][i % 4];
        x.beginPath(); x.ellipse(px, py, 6, 8, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(px - 6, py - 1, 12, 2.5);
      }
    }
  }
  cache.set(key, c);
  return c;
}

// Power-up-Blase mit Symbol
export function powerBubble(p) {
  const key = 'pw' + p.icon;
  if (cache.has(key)) return cache.get(key);
  const S = 96, c = canvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(40, 36, 6, 48, 48, 46);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.7, p.color + 'cc'); g.addColorStop(1, p.color);
  x.fillStyle = g; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.stroke();
  x.font = '44px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(p.icon, 48, 52);
  x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.ellipse(34, 26, 12, 7, -0.6, 0, 7); x.fill();
  cache.set(key, c);
  return c;
}

// ---------- Werkstatt: Körpersegmente in verschiedenen Formen (zeigen nach +x = Richtung Kopf) ----------
export function shapeSeg(shape, color) {
  const key = 'sh' + shape + color;
  if (cache.has(key)) return cache.get(key);
  const S = 64, c = canvas(S, S), x = c.getContext('2d');
  const grad = () => { const g = x.createLinearGradient(8, 8, 56, 56); g.addColorStop(0, shade(color, 0.5)); g.addColorStop(0.45, color); g.addColorStop(1, shade(color, -0.35)); return g; };
  x.lineJoin = 'round';
  if (shape === 'square') {
    x.beginPath(); x.roundRect ? x.roundRect(5, 5, 54, 54, 13) : x.rect(5, 5, 54, 54);
    x.fillStyle = grad(); x.fill();
    x.strokeStyle = shade(color, -0.45); x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.roundRect ? x.roundRect(12, 11, 22, 10, 5) : x.rect(12, 11, 22, 10); x.fill();
  } else if (shape === 'dragon') {
    // Rückenstacheln zu beiden Seiten, nach hinten geneigt
    x.fillStyle = shade(color, -0.4);
    x.beginPath(); x.moveTo(44, 16); x.lineTo(24, 16); x.lineTo(10, 1); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(44, 48); x.lineTo(24, 48); x.lineTo(10, 63); x.closePath(); x.fill();
    x.drawImage(ball(color, 64), 9, 9, 46, 46);
    // Schuppen
    x.strokeStyle = shade(color, 0.45); x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(40, 20); x.quadraticCurveTo(27, 32, 40, 44); x.stroke();
    x.strokeStyle = shade(color, -0.3); x.lineWidth = 2;
    x.beginPath(); x.moveTo(31, 24); x.quadraticCurveTo(21, 32, 31, 40); x.stroke();
  } else if (shape === 'star') {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? 13 : 30; x.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); }
    x.closePath(); x.fillStyle = grad(); x.fill(); x.strokeStyle = shade(color, -0.45); x.lineWidth = 2.5; x.stroke();
  } else if (shape === 'heart') {
    // Herz, Spitze nach hinten (Richtung Schwanz)
    x.save(); x.translate(32, 32); x.rotate(Math.PI / 2);
    x.beginPath(); x.moveTo(0, 26); x.bezierCurveTo(-34, 4, -22, -28, 0, -12); x.bezierCurveTo(22, -28, 34, 4, 0, 26); x.closePath();
    x.restore();
    x.fillStyle = grad(); x.fill(); x.strokeStyle = shade(color, -0.45); x.lineWidth = 2.5; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(40, 22, 6, 4, -0.6, 0, 7); x.fill();
  }
  cache.set(key, c);
  return c;
}
