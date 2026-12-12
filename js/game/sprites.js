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
    // ===== Weltreise =====
    // --- Alpen (Europa) ---
    case 'fir':
      shadow(64, 112, 32, 9);
      x.fillStyle = '#7a4a24'; x.fillRect(57, 96, 14, 16);
      poly([[64, 52], [112, 102], [16, 102]], '#246530');
      poly([[64, 30], [104, 78], [24, 78]], '#2a7034');
      poly([[64, 8], [96, 54], [32, 54]], '#2f7d3a');
      poly([[64, 8], [77, 27], [70, 24], [64, 29], [57, 24], [51, 27]], '#ffffff');
      poly([[24, 78], [36, 78], [30, 72]], 'rgba(255,255,255,0.8)'); poly([[92, 78], [104, 78], [98, 72]], 'rgba(255,255,255,0.8)');
      break;
    case 'chalet':
      shadow(64, 108, 48, 9);
      x.fillStyle = '#b5763c'; x.fillRect(28, 60, 72, 46);
      x.strokeStyle = '#8f5a2a'; x.lineWidth = 2;
      for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(28, 68 + i * 9); x.lineTo(100, 68 + i * 9); x.stroke(); }
      poly([[16, 66], [64, 24], [112, 66]], '#7a3b20');
      poly([[16, 66], [64, 24], [112, 66], [104, 66], [64, 32], [24, 66]], '#ffffff');
      x.fillStyle = '#5a3418'; x.fillRect(56, 82, 16, 24);
      x.fillStyle = '#ffe9a8'; x.fillRect(34, 72, 14, 12); x.fillRect(80, 72, 14, 12);
      x.fillStyle = '#ff4d6d'; x.fillRect(32, 84, 18, 4); x.fillRect(78, 84, 18, 4);
      blob(64, 50, 6, '#ffe9a8');
      break;
    case 'cow':
      shadow(64, 106, 42, 9);
      x.fillStyle = '#ffffff';
      [[36, 82], [48, 84], [72, 84], [84, 82]].forEach(([a, b]) => x.fillRect(a, b, 8, 20));
      x.fillStyle = '#5a4030'; [[36, 100], [48, 100], [72, 100], [84, 100]].forEach(([a, b]) => x.fillRect(a, b, 8, 4));
      x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(28, 70); x.quadraticCurveTo(18, 80, 22, 92); x.stroke();
      ell(60, 74, 36, 21, '#ffffff');
      x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 2; x.beginPath(); x.ellipse(60, 74, 36, 21, 0, 0, 7); x.stroke();
      ell(48, 68, 11, 8, '#2d2d3a', 0.3); ell(72, 80, 9, 6, '#2d2d3a', -0.2); ell(66, 62, 6, 4, '#2d2d3a');
      ell(98, 60, 15, 13, '#ffffff'); ell(108, 68, 9, 7, '#ffb3c7');
      blob(105, 67, 1.6, '#c0607a'); blob(111, 67, 1.6, '#c0607a');
      ell(90, 48, 4, 7, '#e8d8b0', -0.6); ell(104, 46, 4, 7, '#e8d8b0', 0.6);
      blob(96, 56, 2.6, '#2d2d3a'); blob(104, 56, 2.6, '#2d2d3a');
      blob(92, 78, 6, '#ffd23f'); blob(92, 80, 2, '#a07a10');
      break;
    case 'edelweiss':
      shadow(64, 106, 34, 8);
      [[-0.9, 40, 96], [0.9, 88, 96], [0, 64, 100]].forEach(([r, a, b]) => ell(a, b, 18, 6, '#8fae7a', r));
      [[64, 58, 1], [38, 80, 0.7], [90, 80, 0.7]].forEach(([cx, cy, k]) => {
        for (let p = 0; p < 8; p++) {
          const an = (p / 8) * Math.PI * 2;
          ell(cx + Math.cos(an) * 14 * k, cy + Math.sin(an) * 14 * k, 10 * k, 5 * k, '#f4f6f0', an);
        }
        blob(cx, cy, 8 * k, '#e3d45a');
        for (let d = 0; d < 5; d++) blob(cx + Math.cos(d * 1.3) * 3 * k, cy + Math.sin(d * 1.3) * 3 * k, 1.6 * k, '#c9b23a');
      });
      break;
    // --- Savanne (Afrika) ---
    case 'acacia':
      shadow(64, 112, 52, 9);
      x.strokeStyle = '#7a4a24'; x.lineWidth = 9;
      x.beginPath(); x.moveTo(64, 112); x.lineTo(64, 70); x.lineTo(42, 42); x.moveTo(64, 70); x.lineTo(86, 40); x.stroke();
      ell(64, 38, 58, 15, '#5d8f2e'); ell(64, 31, 48, 12, '#76a83a'); ell(52, 27, 22, 6, '#8fbe4c');
      break;
    case 'giraffe':
      shadow(56, 110, 34, 8);
      x.fillStyle = '#e0a540'; [[36, 86], [46, 88], [60, 88], [70, 86]].forEach(([a, b]) => x.fillRect(a, b, 6, 22));
      ell(54, 82, 26, 14, '#f2c057');
      poly([[64, 78], [76, 78], [98, 22], [88, 18]], '#f2c057');
      ell(96, 18, 13, 8, '#f2c057', 0.3);
      x.strokeStyle = '#a5652a'; x.lineWidth = 3; x.beginPath(); x.moveTo(90, 10); x.lineTo(88, 2); x.moveTo(96, 10); x.lineTo(96, 2); x.stroke();
      blob(88, 2, 3, '#a5652a'); blob(96, 2, 3, '#a5652a');
      [[40, 78], [52, 86], [62, 76], [48, 72], [72, 62], [80, 46], [86, 32], [66, 84]].forEach(([a, b]) => blob(a, b, 4.5, '#b8742e'));
      blob(98, 15, 2.4, '#2d2d3a'); blob(108, 20, 1.6, '#7a4a24');
      x.strokeStyle = '#f2c057'; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 78); x.lineTo(24, 96); x.stroke();
      break;
    case 'elephant':
      shadow(64, 108, 44, 9);
      x.fillStyle = '#8693a0'; [[36, 86], [50, 88], [68, 88], [82, 86]].forEach(([a, b]) => x.fillRect(a, b, 12, 20));
      ell(58, 72, 36, 26, '#9aa7b4');
      blob(92, 62, 19, '#9aa7b4');
      ell(80, 62, 14, 19, '#b3bfca', -0.2); ell(80, 62, 9, 13, '#e8b8c0', -0.2);
      x.strokeStyle = '#9aa7b4'; x.lineWidth = 10; x.beginPath(); x.moveTo(104, 68); x.quadraticCurveTo(116, 82, 110, 102); x.stroke();
      x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.moveTo(98, 76); x.quadraticCurveTo(104, 84, 110, 82); x.stroke();
      blob(96, 56, 2.6, '#2d2d3a');
      x.strokeStyle = '#9aa7b4'; x.lineWidth = 3; x.beginPath(); x.moveTo(23, 70); x.lineTo(18, 88); x.stroke();
      break;
    case 'savgrass':
      shadow(64, 108, 34, 7);
      x.lineWidth = 3.5;
      for (let i = 0; i < 16; i++) {
        const an = -Math.PI / 2 + (i - 7.5) * 0.11, len = 44 + (i * 37 % 30);
        x.strokeStyle = i % 2 ? '#c9a444' : '#e0bf5c';
        x.beginPath(); x.moveTo(64 + (i - 7.5) * 1.6, 108);
        x.quadraticCurveTo(64 + Math.cos(an) * len * 0.5, 108 + Math.sin(an) * len * 0.6, 64 + Math.cos(an) * len * 1.1, 108 + Math.sin(an) * len); x.stroke();
      }
      break;
    // --- Sahara (Afrika) ---
    case 'pyramid':
      shadow(66, 108, 54, 8);
      poly([[10, 108], [64, 22], [118, 108]], '#e6b866');
      poly([[64, 22], [118, 108], [64, 108]], '#c99a4a');
      x.strokeStyle = 'rgba(120,80,30,0.3)'; x.lineWidth = 2;
      for (let i = 1; i < 6; i++) { const yy = 22 + i * 14.3, w = (yy - 22) * 0.63; x.beginPath(); x.moveTo(64 - w, yy); x.lineTo(64 + w, yy); x.stroke(); }
      x.fillStyle = '#5a3a18'; x.fillRect(58, 92, 12, 16);
      break;
    case 'camel':
      shadow(60, 108, 40, 8);
      x.fillStyle = '#c28a4c'; [[38, 80], [48, 82], [68, 82], [78, 80]].forEach(([a, b]) => x.fillRect(a, b, 6, 26));
      ell(60, 72, 32, 15, '#d9a05b');
      blob(48, 58, 13, '#d9a05b'); blob(70, 58, 13, '#d9a05b');
      x.fillStyle = '#e8343b'; x.fillRect(52, 62, 14, 14); x.fillStyle = '#ffd23f'; x.fillRect(52, 72, 14, 3);
      poly([[86, 68], [94, 72], [104, 44], [96, 40]], '#d9a05b');
      ell(104, 40, 13, 8, '#d9a05b', 0.2);
      blob(104, 37, 2.4, '#2d2d3a'); ell(98, 32, 3, 4, '#c28a4c');
      x.strokeStyle = '#c28a4c'; x.lineWidth = 3; x.beginPath(); x.moveTo(28, 70); x.lineTo(24, 86); x.stroke();
      break;
    case 'dune':
      ell(64, 96, 60, 20, 'rgba(0,0,0,0.08)');
      ell(64, 88, 58, 22, '#e2b05e'); ell(48, 82, 40, 18, '#f3d08a'); ell(86, 86, 30, 12, '#ecc078');
      x.strokeStyle = '#fbe3ad'; x.lineWidth = 3; x.beginPath(); x.moveTo(14, 84); x.quadraticCurveTo(46, 58, 82, 78); x.stroke();
      break;
    case 'oasis':
      ell(64, 88, 50, 22, '#e2c27a');
      ell(60, 88, 42, 16, '#3fb3e6'); ell(56, 85, 26, 8, '#7fd6ff');
      x.strokeStyle = '#a0662f'; x.lineWidth = 8; x.beginPath(); x.moveTo(94, 96); x.quadraticCurveTo(92, 66, 98, 40); x.stroke();
      [-2.8, -2, -1.2, -0.4, 0.4].forEach((a, i) => {
        x.save(); x.translate(98, 40); x.rotate(a);
        x.fillStyle = i % 2 ? '#2fae4a' : '#3cc45a'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(16, -10, 34, 3); x.quadraticCurveTo(16, -1, 0, 0); x.fill();
        x.restore();
      });
      [[24, 92], [34, 98], [86, 100]].forEach(([a, b]) => ell(a, b, 7, 4, '#5cb84a'));
      break;
    // --- Kirschblüten-Garten (Asien) ---
    case 'sakura':
      shadow(64, 112, 46, 9);
      x.strokeStyle = '#6b3f2a'; x.lineWidth = 9;
      x.beginPath(); x.moveTo(64, 112); x.lineTo(62, 74); x.lineTo(40, 52); x.moveTo(62, 74); x.lineTo(88, 50); x.stroke();
      [[40, 48, 24, '#ffb7d5'], [86, 46, 24, '#ffb7d5'], [64, 38, 28, '#ffc9df'], [48, 34, 18, '#ffd9e8'], [84, 32, 16, '#ff9cc6'], [62, 60, 18, '#ff9cc6']]
        .forEach(([a, b, r, col]) => blob(a, b, r, col));
      [[42, 40], [70, 28], [90, 44], [56, 52], [78, 58], [34, 54]].forEach(([a, b]) => blob(a, b, 3, '#ffffff'));
      break;
    case 'pagoda':
      shadow(64, 112, 42, 8);
      [[0, 30], [1, 24], [2, 18]].forEach(([i, w]) => {
        const yy = 100 - i * 28;
        x.fillStyle = '#c0392b'; x.fillRect(64 - w + 6, yy - 18, (w - 6) * 2, 18);
        x.fillStyle = '#ffe9a8'; x.fillRect(60, yy - 14, 8, 10);
        x.fillStyle = '#3a3a4a'; x.beginPath(); x.moveTo(64 - w - 10, yy - 16); x.quadraticCurveTo(64, yy - 30, 64 + w + 10, yy - 16);
        x.lineTo(64 + w, yy - 20); x.quadraticCurveTo(64, yy - 30, 64 - w, yy - 20); x.closePath(); x.fill();
        x.fillRect(64 - w - 2, yy - 22, (w + 2) * 2, 5);
      });
      x.fillStyle = '#3a3a4a'; x.fillRect(62, 8, 4, 16); blob(64, 8, 4, '#ffd23f');
      x.fillStyle = '#8a8a96'; x.fillRect(30, 100, 68, 8);
      break;
    case 'torii':
      shadow(64, 110, 46, 7);
      x.fillStyle = '#e8343b'; x.fillRect(32, 34, 10, 76); x.fillRect(86, 34, 10, 76);
      x.fillRect(24, 50, 80, 8);
      x.fillStyle = '#2d2d3a'; x.beginPath(); x.moveTo(12, 30); x.quadraticCurveTo(64, 38, 116, 30); x.lineTo(112, 22); x.quadraticCurveTo(64, 30, 16, 22); x.closePath(); x.fill();
      x.fillStyle = '#e8343b'; x.fillRect(20, 30, 88, 8);
      x.fillStyle = '#2d2d3a'; x.fillRect(30, 104, 14, 6); x.fillRect(84, 104, 14, 6);
      x.fillStyle = '#e8343b'; x.fillRect(60, 38, 8, 12);
      break;
    case 'lantern': {
      shadow(64, 112, 22, 6);
      const g = x.createRadialGradient(64, 62, 4, 64, 62, 56);
      g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      x.strokeStyle = '#2d2d3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 4); x.lineTo(64, 26); x.stroke();
      ell(64, 64, 28, 34, '#ff4d3a');
      x.strokeStyle = '#c0392b'; x.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(64, 64, Math.abs(i) * 7 + 0.1, 34, 0, 0, 7); x.stroke(); }
      ell(56, 54, 8, 14, 'rgba(255,230,160,0.5)');
      x.fillStyle = '#2d2d3a'; x.fillRect(50, 26, 28, 7); x.fillRect(50, 95, 28, 7);
      x.strokeStyle = '#ffd23f'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(56 + i * 4, 102); x.lineTo(56 + i * 4, 114); x.stroke(); }
      break;
    }
    // --- Bambuswald (Asien) ---
    case 'bamboo':
      shadow(64, 112, 40, 7);
      [[34, 14, '#7cbf45'], [56, 4, '#8fd052'], [78, 18, '#6aae3c'], [96, 28, '#7cbf45']].forEach(([a, top, col]) => {
        x.fillStyle = col; x.fillRect(a, top, 11, 112 - top);
        x.fillStyle = 'rgba(0,60,0,0.35)';
        for (let yy = top + 18; yy < 108; yy += 20) x.fillRect(a - 1, yy, 13, 3);
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(a + 2, top, 2, 112 - top);
      });
      [[30, 40, -0.6], [48, 26, 0.5], [70, 40, -0.4], [92, 50, 0.6], [62, 64, 0.4], [104, 34, -0.5]].forEach(([a, b, r]) => ell(a, b, 14, 4.5, '#4f9a3e', r));
      break;
    case 'panda':
      shadow(64, 108, 36, 8);
      ell(64, 84, 30, 24, '#ffffff');
      blob(42, 98, 10, '#2d2d3a'); blob(86, 98, 10, '#2d2d3a');
      ell(42, 78, 9, 13, '#2d2d3a', 0.5); ell(86, 78, 9, 13, '#2d2d3a', -0.5);
      blob(46, 34, 11, '#2d2d3a'); blob(82, 34, 11, '#2d2d3a');
      blob(64, 50, 25, '#ffffff');
      x.strokeStyle = 'rgba(0,0,0,0.1)'; x.lineWidth = 2; x.beginPath(); x.arc(64, 50, 25, 0, 7); x.stroke();
      ell(54, 48, 7, 9, '#2d2d3a', 0.5); ell(74, 48, 7, 9, '#2d2d3a', -0.5);
      blob(55, 47, 2.4, '#ffffff'); blob(73, 47, 2.4, '#ffffff');
      ell(64, 60, 5, 3.5, '#2d2d3a');
      x.strokeStyle = '#7cbf45'; x.lineWidth = 5; x.beginPath(); x.moveTo(86, 96); x.lineTo(104, 60); x.stroke();
      ell(106, 56, 9, 3.5, '#4f9a3e', -0.8);
      break;
    case 'lotus':
      ell(64, 86, 46, 22, '#3f9a4a');
      poly([[64, 86], [104, 74], [106, 84]], '#7fd1ff');
      ell(60, 82, 34, 14, '#52b05a');
      [[-1.1, 22], [-0.55, 26], [0, 28], [0.55, 26], [1.1, 22]].forEach(([a, l]) => {
        x.save(); x.translate(64, 80); x.rotate(a);
        x.fillStyle = '#ff9cc6'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-11, -l * 0.6, 0, -l); x.quadraticCurveTo(11, -l * 0.6, 0, 0); x.fill();
        x.fillStyle = '#ffd1e4'; x.beginPath(); x.moveTo(0, -2); x.quadraticCurveTo(-5, -l * 0.6, 0, -l + 6); x.quadraticCurveTo(5, -l * 0.6, 0, -2); x.fill();
        x.restore();
      });
      blob(64, 74, 5, '#ffd23f');
      break;
    case 'zenstone':
      shadow(64, 106, 38, 8);
      ell(64, 92, 36, 13, '#8a939c'); ell(64, 72, 27, 11, '#a3acb4'); ell(64, 55, 19, 9, '#8a939c'); ell(64, 41, 12, 7, '#b8c0c7');
      [[54, 89], [56, 69], [58, 52], [60, 39]].forEach(([a, b]) => ell(a, b, 8, 3, 'rgba(255,255,255,0.35)'));
      break;
    // --- Grand Canyon (Nordamerika) ---
    case 'cactus':
      shadow(64, 112, 30, 7);
      x.strokeStyle = '#3f9a4a'; x.lineCap = 'round';
      x.lineWidth = 15; x.beginPath(); x.moveTo(38, 46); x.lineTo(38, 72); x.lineTo(60, 72); x.moveTo(90, 34); x.lineTo(90, 60); x.lineTo(66, 60); x.stroke();
      x.lineWidth = 20; x.beginPath(); x.moveTo(64, 106); x.lineTo(64, 22); x.stroke();
      x.strokeStyle = 'rgba(0,70,20,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(60, 100); x.lineTo(60, 26); x.moveTo(68, 100); x.lineTo(68, 26); x.stroke();
      blob(64, 14, 6, '#ff6fa8'); blob(90, 27, 4, '#ffd23f');
      break;
    case 'mesa':
      shadow(64, 108, 54, 7);
      poly([[12, 108], [30, 46], [98, 46], [116, 108]], '#c0603a');
      x.fillStyle = '#d8784a'; x.fillRect(22, 62, 86, 8); x.fillStyle = '#a84e2c'; x.fillRect(18, 82, 94, 7);
      poly([[30, 46], [98, 46], [94, 40], [34, 40]], '#e0956a');
      poly([[98, 46], [116, 108], [100, 108]], 'rgba(0,0,0,0.15)');
      break;
    case 'tumble':
      shadow(64, 104, 30, 7);
      x.strokeStyle = '#b08850'; x.lineWidth = 2.2;
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, rr = 14 + (i * 7 % 18);
        x.beginPath(); x.arc(64 + Math.cos(a) * 6, 70 + Math.sin(a) * 6, rr, a, a + 2.2); x.stroke();
      }
      x.strokeStyle = '#8a6a3a'; x.beginPath(); x.arc(64, 70, 30, 0, 7); x.stroke();
      break;
    case 'rockarch':
      shadow(64, 108, 52, 7);
      x.strokeStyle = '#c0603a'; x.lineWidth = 24; x.lineCap = 'butt';
      x.beginPath(); x.moveTo(26, 108); x.lineTo(26, 70); x.arc(64, 70, 38, Math.PI, 0); x.lineTo(102, 108); x.stroke();
      x.strokeStyle = '#a84e2c'; x.lineWidth = 6; x.beginPath(); x.moveTo(34, 108); x.lineTo(34, 70); x.arc(64, 70, 30, Math.PI, 0); x.lineTo(94, 108); x.stroke();
      x.strokeStyle = '#e0956a'; x.lineWidth = 4; x.beginPath(); x.arc(64, 70, 48, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
      x.lineCap = 'round';
      break;
    // --- Ahornwald (Nordamerika) ---
    case 'maple':
      shadow(66, 84, 52, 18);
      blob(64, 62, 50, '#c0392b'); blob(48, 52, 30, '#e8343b'); blob(80, 48, 28, '#ff8a1f'); blob(62, 38, 22, '#ffb13b');
      [[36, 74], [90, 72], [70, 86], [52, 30]].forEach(([a, b]) => blob(a, b, 8, '#ffd23f'));
      break;
    case 'moose':
      shadow(60, 108, 40, 8);
      x.fillStyle = '#5a3420'; [[36, 80], [46, 82], [66, 82], [76, 80]].forEach(([a, b]) => x.fillRect(a, b, 7, 26));
      ell(56, 72, 32, 18, '#7a4a2a'); blob(40, 62, 12, '#7a4a2a');
      poly([[80, 66], [92, 70], [100, 50], [88, 46]], '#7a4a2a');
      ell(102, 52, 16, 10, '#7a4a2a', 0.5); ell(110, 60, 7, 6, '#6a3e22');
      blob(98, 46, 2.4, '#2d2d3a');
      ell(84, 30, 14, 7, '#d9b98a', -0.4); ell(106, 30, 14, 7, '#d9b98a', 0.4);
      x.strokeStyle = '#d9b98a'; x.lineWidth = 3;
      [[74, 26, 72, 18], [80, 22, 80, 14], [110, 22, 112, 14], [116, 26, 120, 20]].forEach(([a, b, c2, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); });
      x.strokeStyle = '#d9b98a'; x.lineWidth = 4; x.beginPath(); x.moveTo(92, 40); x.lineTo(90, 34); x.moveTo(98, 40); x.lineTo(100, 34); x.stroke();
      break;
    case 'cabin':
      shadow(64, 110, 48, 8);
      x.fillStyle = '#9a6236'; x.fillRect(26, 62, 76, 44);
      x.strokeStyle = '#6e4220'; x.lineWidth = 3;
      for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(24, 66 + i * 9); x.lineTo(104, 66 + i * 9); x.stroke(); }
      [[24, 66], [104, 66]].forEach(([a]) => { for (let i = 0; i < 5; i++) blob(a, 66 + i * 9, 3, '#c48a50'); });
      x.fillStyle = '#7a7f86'; x.fillRect(80, 30, 12, 26);
      [[86, 22, 6], [92, 12, 8], [100, 2, 9]].forEach(([a, b, r]) => blob(a, b, r, 'rgba(220,225,230,0.8)'));
      poly([[14, 66], [64, 28], [114, 66]], '#5a3a22');
      x.fillStyle = '#4a2a14'; x.fillRect(56, 82, 16, 24);
      x.fillStyle = '#ffe9a8'; x.fillRect(34, 74, 14, 12); x.fillRect(80, 74, 14, 12);
      break;
    case 'bear':
      shadow(64, 108, 36, 8);
      ell(64, 84, 30, 24, '#7a4a2a'); ell(64, 88, 18, 14, '#a8744a');
      blob(42, 100, 9, '#6a3e22'); blob(86, 100, 9, '#6a3e22');
      blob(44, 34, 9, '#7a4a2a'); blob(84, 34, 9, '#7a4a2a'); blob(44, 34, 4.5, '#c49a6c'); blob(84, 34, 4.5, '#c49a6c');
      blob(64, 50, 23, '#7a4a2a');
      ell(64, 60, 11, 8, '#c49a6c'); ell(64, 56, 5, 3.5, '#2d2d3a');
      blob(55, 46, 2.8, '#2d2d3a'); blob(73, 46, 2.8, '#2d2d3a');
      break;
    // --- Anden (Südamerika) ---
    case 'llama':
      shadow(60, 108, 36, 8);
      x.fillStyle = '#e6d6b8'; [[38, 82], [48, 84], [66, 84], [76, 82]].forEach(([a, b]) => x.fillRect(a, b, 7, 24));
      ell(58, 74, 30, 16, '#f2e6d0');
      x.fillStyle = '#e8343b'; x.fillRect(44, 60, 28, 14); x.fillStyle = '#ffd23f'; x.fillRect(44, 64, 28, 3); x.fillStyle = '#3a86ff'; x.fillRect(44, 70, 28, 3);
      x.fillStyle = '#f2e6d0'; x.fillRect(80, 30, 12, 46);
      ell(92, 30, 14, 9, '#f2e6d0');
      ell(84, 16, 3.5, 9, '#e6d6b8', -0.2); ell(92, 16, 3.5, 9, '#e6d6b8', 0.2);
      blob(92, 28, 2.4, '#2d2d3a'); blob(104, 32, 1.6, '#8a6a4a');
      ell(28, 70, 6, 8, '#f2e6d0');
      break;
    case 'ruins':
      shadow(64, 110, 54, 7);
      [[14, 90, 100, 18, '#a8a090'], [24, 72, 80, 18, '#b4ac9c'], [36, 54, 56, 18, '#a8a090'], [48, 38, 32, 16, '#b4ac9c']].forEach(([a, b, w, h, col]) => {
        x.fillStyle = col; x.fillRect(a, b, w, h);
        x.strokeStyle = 'rgba(80,70,60,0.35)'; x.lineWidth = 2;
        for (let i = a + 12; i < a + w; i += 14) { x.beginPath(); x.moveTo(i, b); x.lineTo(i, b + h); x.stroke(); }
      });
      x.fillStyle = '#5a5248'; x.fillRect(58, 42, 12, 12);
      [[20, 90], [96, 74], [40, 56], [84, 92]].forEach(([a, b]) => ell(a, b, 8, 4, '#6aa84f'));
      break;
    case 'peak':
      shadow(64, 110, 54, 7);
      poly([[8, 110], [64, 14], [120, 110]], '#7d8a99');
      poly([[64, 14], [120, 110], [70, 110]], '#66727f');
      poly([[64, 14], [82, 44], [74, 40], [66, 48], [58, 40], [46, 44]], '#ffffff');
      poly([[18, 110], [40, 70], [62, 110]], '#8e9aa8');
      break;
    case 'condor':
      ell(64, 104, 40, 8, 'rgba(0,0,0,0.12)');
      x.fillStyle = '#2d2d3a';
      x.beginPath(); x.moveTo(64, 58); x.quadraticCurveTo(30, 40, 4, 54); x.lineTo(14, 60); x.lineTo(8, 64); x.lineTo(20, 66); x.lineTo(16, 70); x.quadraticCurveTo(44, 64, 64, 72); x.fill();
      x.beginPath(); x.moveTo(64, 58); x.quadraticCurveTo(98, 40, 124, 54); x.lineTo(114, 60); x.lineTo(120, 64); x.lineTo(108, 66); x.lineTo(112, 70); x.quadraticCurveTo(84, 64, 64, 72); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(30, 54); x.quadraticCurveTo(46, 54, 58, 62); x.moveTo(98, 54); x.quadraticCurveTo(82, 54, 70, 62); x.stroke();
      ell(64, 70, 9, 16, '#2d2d3a');
      blob(64, 54, 7, '#ffffff'); blob(64, 46, 6, '#c98a7a'); poly([[61, 42], [67, 42], [64, 36]], '#e0c080');
      break;
    // --- Outback (Australien) ---
    case 'kangaroo':
      shadow(62, 108, 36, 7);
      x.strokeStyle = '#b06a38'; x.lineWidth = 9; x.beginPath(); x.moveTo(48, 92); x.quadraticCurveTo(24, 100, 14, 108); x.stroke();
      ell(60, 72, 18, 28, '#c47a45', -0.25);
      ell(56, 94, 20, 10, '#b06a38'); ell(70, 104, 14, 4, '#8a5028');
      ell(66, 78, 9, 14, '#e8b88a', -0.25);
      blob(72, 38, 12, '#c47a45'); ell(82, 42, 10, 6, '#c47a45', 0.3);
      ell(66, 22, 4, 11, '#c47a45', -0.2); ell(76, 22, 4, 11, '#c47a45', 0.2); ell(66, 22, 2, 7, '#e8b88a', -0.2);
      blob(74, 36, 2.4, '#2d2d3a'); blob(90, 43, 2, '#2d2d3a');
      x.strokeStyle = '#c47a45'; x.lineWidth = 4; x.beginPath(); x.moveTo(70, 58); x.lineTo(80, 66); x.stroke();
      break;
    case 'uluru':
      ell(64, 104, 60, 9, 'rgba(0,0,0,0.12)');
      x.save(); x.beginPath(); x.rect(0, 0, S, 102); x.clip();
      ell(64, 100, 58, 44, '#b84a26'); ell(58, 92, 46, 32, '#d0603a');
      x.strokeStyle = 'rgba(120,40,20,0.45)'; x.lineWidth = 3;
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(24 + i * 16, 70 + (i % 2) * 6); x.lineTo(20 + i * 17, 102); x.stroke(); }
      x.restore();
      break;
    case 'eucalyptus':
      shadow(66, 110, 40, 9);
      x.strokeStyle = '#e8e2d6'; x.lineWidth = 9; x.beginPath(); x.moveTo(64, 112); x.quadraticCurveTo(58, 80, 66, 50); x.moveTo(62, 80); x.lineTo(84, 58); x.stroke();
      x.strokeStyle = '#c0b8a8'; x.lineWidth = 2; x.beginPath(); x.moveTo(62, 104); x.lineTo(60, 84); x.stroke();
      [[50, 44, 22, '#6a9a78'], [82, 46, 22, '#7fae8a'], [66, 30, 24, '#8fbd98'], [88, 30, 14, '#6a9a78']].forEach(([a, b, r, col]) => blob(a, b, r, col));
      break;
    case 'koala':
      shadow(64, 108, 34, 8);
      ell(64, 84, 26, 24, '#9aa5b1'); ell(64, 90, 14, 12, '#d8dde3');
      blob(36, 40, 15, '#9aa5b1'); blob(92, 40, 15, '#9aa5b1'); blob(36, 40, 8, '#eceff3'); blob(92, 40, 8, '#eceff3');
      blob(64, 52, 24, '#9aa5b1');
      ell(64, 58, 7, 10, '#2d2d3a');
      blob(53, 48, 3, '#2d2d3a'); blob(75, 48, 3, '#2d2d3a');
      ell(42, 92, 7, 6, '#8a95a1'); ell(86, 92, 7, 6, '#8a95a1');
      break;
    // --- Antarktis ---
    case 'penguin':
      shadow(64, 110, 28, 7);
      ell(52, 108, 9, 4, '#ff9f1c'); ell(76, 108, 9, 4, '#ff9f1c');
      ell(64, 74, 28, 36, '#2d2d3a');
      ell(64, 80, 19, 28, '#ffffff');
      ell(36, 76, 7, 20, '#2d2d3a', 0.35); ell(92, 76, 7, 20, '#2d2d3a', -0.35);
      blob(64, 40, 20, '#2d2d3a');
      blob(56, 40, 6, '#ffffff'); blob(72, 40, 6, '#ffffff');
      blob(57, 41, 3, '#2d2d3a'); blob(71, 41, 3, '#2d2d3a');
      poly([[58, 48], [70, 48], [64, 58]], '#ff9f1c');
      blob(50, 52, 4, 'rgba(255,140,180,0.5)'); blob(78, 52, 4, 'rgba(255,140,180,0.5)');
      break;
    case 'iceberg':
      ell(64, 98, 58, 16, 'rgba(60,140,200,0.35)');
      poly([[14, 98], [30, 52], [48, 60], [62, 24], [84, 48], [100, 40], [114, 98]], '#eef8ff');
      poly([[62, 24], [84, 48], [100, 40], [114, 98], [70, 98]], '#bfe3f7');
      poly([[40, 70], [52, 64], [58, 80]], 'rgba(255,255,255,0.9)');
      x.strokeStyle = '#7fc8ef'; x.lineWidth = 3; x.beginPath(); x.moveTo(10, 98); x.lineTo(118, 98); x.stroke();
      break;
    case 'seal':
      shadow(64, 102, 46, 8);
      ell(56, 84, 40, 16, '#8a96a3');
      ell(56, 88, 30, 9, '#a8b3be');
      poly([[16, 84], [4, 74], [6, 94]], '#7a8693');
      blob(94, 70, 17, '#8a96a3');
      ell(76, 96, 10, 4, '#7a8693', 0.4);
      blob(92, 66, 4, '#2d2d3a'); blob(102, 66, 4, '#2d2d3a'); blob(93, 65, 1.4, '#ffffff'); blob(103, 65, 1.4, '#ffffff');
      ell(100, 76, 5, 3.5, '#2d2d3a');
      x.strokeStyle = '#5a6673'; x.lineWidth = 1.5;
      [[-1, 0], [1, 0], [-1, 4], [1, 4]].forEach(([s2, o]) => { x.beginPath(); x.moveTo(100 + s2 * 4, 78 + o / 2); x.lineTo(100 + s2 * 16, 76 + o); x.stroke(); });
      break;
    case 'igloo':
      shadow(64, 106, 52, 8);
      x.fillStyle = '#f4faff'; x.beginPath(); x.ellipse(64, 104, 48, 54, 0, Math.PI, 0); x.fill();
      x.strokeStyle = '#c9dcf0'; x.lineWidth = 2;
      [86, 68, 52].forEach((yy) => { const w = Math.sqrt(Math.max(0, 1 - ((104 - yy) / 54) ** 2)) * 48; x.beginPath(); x.moveTo(64 - w, yy); x.lineTo(64 + w, yy); x.stroke(); });
      [[40, 86, 104], [64, 86, 104], [88, 86, 104], [52, 68, 86], [76, 68, 86], [64, 52, 68]].forEach(([a, b, c2]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a, c2); x.stroke(); });
      x.fillStyle = '#d6e6f5'; x.beginPath(); x.ellipse(96, 104, 18, 20, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#4a6f94'; x.beginPath(); x.ellipse(98, 104, 10, 13, 0, Math.PI, 0); x.fill();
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
  } else if (type === 'cheese') {
    x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(10, 46); x.lineTo(54, 46); x.lineTo(54, 30); x.lineTo(10, 40); x.closePath(); x.fill();
    x.fillStyle = '#ffe27a'; x.beginPath(); x.moveTo(10, 40); x.lineTo(54, 30); x.lineTo(40, 18); x.closePath(); x.fill();
    x.fillStyle = '#e0a800'; [[22, 42, 3], [38, 40, 4], [48, 36, 2.5], [32, 30, 2.5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
  } else if (type === 'dates') {
    [[22, 36], [32, 30], [42, 36], [32, 42]].forEach(([a, b]) => {
      x.fillStyle = '#7a3f1c'; x.beginPath(); x.ellipse(a, b, 8, 12, 0.4, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,220,180,0.4)'; x.beginPath(); x.ellipse(a - 2, b - 4, 2.5, 5, 0.4, 0, 7); x.fill();
    });
  } else if (type === 'mochi') {
    x.strokeStyle = '#c8a060'; x.lineWidth = 3; x.beginPath(); x.moveTo(12, 52); x.lineTo(52, 12); x.stroke();
    [[22, 42, '#8fd96e'], [32, 32, '#ffffff'], [42, 22, '#ffa8cc']].forEach(([a, b, col]) => x.drawImage(ball(col, 32), a - 10, b - 10, 20, 20));
  } else if (type === 'fish') {
    x.fillStyle = '#3a86ff'; x.beginPath(); x.ellipse(28, 32, 17, 11, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(42, 32); x.lineTo(56, 20); x.lineTo(56, 44); x.closePath(); x.fill();
    x.fillStyle = '#9fd8ff'; x.beginPath(); x.ellipse(26, 36, 10, 4, 0, 0, 7); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(19, 29, 3.5, 0, 7); x.fill();
    x.fillStyle = '#2d2d3a'; x.beginPath(); x.arc(19, 29, 1.8, 0, 7); x.fill();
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
      if (world.holly) for (let i = 0; i < 10; i++) { // Stechpalme mit Beeren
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
      if (world.eggs) for (let i = 0; i < 6; i++) { // kleine versteckte Eier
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
