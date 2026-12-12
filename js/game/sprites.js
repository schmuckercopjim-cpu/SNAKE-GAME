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

// Dekorationen für die Wiese
export function decor(type, world) {
  const key = 'd' + type + world.id;
  if (cache.has(key)) return cache.get(key);
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
  if (type === 'bush') {
    blob(64, 78, 40, 'rgba(0,0,0,0.12)');
    [[44, 68, 28], [80, 64, 30], [62, 48, 30]].forEach(([a, b, r]) => blob(a, b, r, '#3e9e3a'));
    [[48, 62, 20], [80, 58, 22], [62, 42, 22]].forEach(([a, b, r]) => blob(a, b, r, '#56bb48'));
    [[54, 36], [86, 52], [40, 58], [70, 66]].forEach(([a, b]) => blob(a, b, 5, '#ff6f91'));
  } else if (type === 'mushroom') {
    blob(64, 98, 26, 'rgba(0,0,0,0.12)');
    x.fillStyle = '#fff4e0'; x.fillRect(54, 60, 20, 36);
    x.fillStyle = '#ff4d5e'; x.beginPath(); x.ellipse(64, 62, 40, 28, 0, Math.PI, 0); x.fill();
    [[48, 50], [70, 42], [84, 56], [60, 58]].forEach(([a, b]) => blob(a, b, 6, '#ffffff'));
  } else if (type === 'stone') {
    blob(66, 76, 34, 'rgba(0,0,0,0.12)');
    x.fillStyle = '#b8c2c8'; x.beginPath(); x.ellipse(64, 66, 38, 28, 0.2, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#d7dee2'; x.beginPath(); x.ellipse(56, 58, 22, 13, 0.2, 0, Math.PI * 2); x.fill();
  } else if (type === 'tree') {
    blob(66, 72, 52, 'rgba(0,0,0,0.14)');
    blob(64, 62, 52, '#2f8f3a');
    blob(56, 52, 36, '#45ad47');
    blob(48, 42, 16, '#6cc95c');
    [[80, 70], [44, 76], [74, 40]].forEach(([a, b]) => blob(a, b, 6, '#ff5252'));
  }
  cache.set(key, c);
  return c;
}

// Kachel für den Boden – wird als Muster wiederholt
export function groundTile(world, quality) {
  const key = 'g' + world.id + quality;
  if (cache.has(key)) return cache.get(key);
  const S = 512, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = world.ground; x.fillRect(0, 0, S, S);
  x.fillStyle = world.ground2;
  x.fillRect(0, 0, S / 2, S / 2); x.fillRect(S / 2, S / 2, S / 2, S / 2);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  x.strokeStyle = world.tuft; x.lineWidth = 3; x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const px = rnd() * S, py = rnd() * S;
    x.beginPath();
    x.moveTo(px - 5, py - 6); x.lineTo(px, py + 3); x.lineTo(px + 5, py - 7);
    x.moveTo(px, py + 3); x.lineTo(px, py - 9);
    x.stroke();
  }
  if (quality !== 'sparsam') {
    for (let i = 0; i < 26; i++) {
      const px = 10 + rnd() * (S - 20), py = 10 + rnd() * (S - 20);
      const col = world.flowers[Math.floor(rnd() * world.flowers.length)];
      x.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        x.beginPath(); x.arc(px + Math.cos(a) * 5, py + Math.sin(a) * 5, 4, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#ffcf33'; x.beginPath(); x.arc(px, py, 3.2, 0, Math.PI * 2); x.fill();
    }
  }
  cache.set(key, c);
  return c;
}
