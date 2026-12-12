// Aussehen und Animationen der Schlangen-Skins. Wird im Spiel UND in der Shop-Vorschau benutzt.
import { ball, shapeSeg } from './sprites.js';

const has = (skin, fx) => !!skin.fx && skin.fx.includes(fx);

// Farbe eines Segments – bei "shift" wandern die Farben über den Körper.
export function segColor(skin, i, t) {
  const cols = skin.colors;
  const shift = has(skin, 'shift') ? Math.floor(t * 8) : 0;
  return cols[(Math.floor(i / skin.stripe) + shift) % cols.length];
}

// Körper zeichnen (Schwanz zuerst, damit der Kopf oben liegt)
export function drawBody(ctx, segs, r, skin, t, inView) {
  if (skin.shape === 'truck') return drawTruckBody(ctx, segs, r, skin, inView);
  const n = segs.length, size = r * 2.15 * (skin.scale || 1);
  const shape = skin.shape && skin.shape !== 'round' ? skin.shape : null;
  // Gedrehte Formen: Transformation direkt berechnen (schneller als save/rotate/restore auf dem iPad)
  const m = shape ? ctx.getTransform() : null;
  // Sterne und Herzen nur an jedem 3. Körperteil – sonst überlappen sie so stark, dass man die Form nicht erkennt
  const step = shape === 'star' || shape === 'heart' ? 3 : 1;
  for (let i = n - 1; i >= 0; i--) {
    if (i > 0 && i % step) continue;
    const p = segs[i];
    if (inView && !inView(p.x, p.y, size)) continue;
    const k = i / n;
    let sz = k > 0.7 ? size * (1 - (k - 0.7) * 1.4) : size;
    const col = i === 0 && skin.head ? skin.head : segColor(skin, step > 1 ? Math.floor(i / step) : i, t);
    // Kopf bei Stern/Herz rund, damit das Gesicht gut aussieht
    const shp = i === 0 && (shape === 'star' || shape === 'heart') ? null : shape;
    if (!shp) {
      if (m) ctx.setTransform(m);
      ctx.drawImage(ball(col), p.x - sz / 2, p.y - sz / 2, sz, sz);
      continue;
    }
    if (shp === 'dragon') sz *= 1.3;
    else if (shp === 'star' || shp === 'heart') sz *= 1.35;
    const q = i > 0 ? segs[i - 1] : p, o = i > 0 ? p : (segs[1] || p);
    const ang = i > 0 ? Math.atan2(q.y - o.y, q.x - o.x) : Math.atan2(p.y - o.y, p.x - o.x);
    const c = Math.cos(ang), s = Math.sin(ang);
    ctx.setTransform(m.a * c + m.c * s, m.b * c + m.d * s, -m.a * s + m.c * c, -m.b * s + m.d * c,
      m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f);
    ctx.drawImage(shapeSeg(shp, col), -sz / 2, -sz / 2, sz, sz);
  }
  if (m) ctx.setTransform(m);
}

// ---------- LKW: bunte Anhänger mit Rädern ----------
// Pro Anhänger nur zwei Linienzüge + vier Räder → sehr günstig zu zeichnen.
const TRUCK_K = 7; // Segmente pro Anhänger
function drawTruckBody(ctx, segs, r, skin, inView) {
  const n = segs.length;
  ctx.lineJoin = 'round';
  const line = (a, b, w, col, cap = 'butt') => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = cap;
    ctx.beginPath(); ctx.moveTo(segs[a].x, segs[a].y);
    for (let i = a + 1; i <= b; i++) ctx.lineTo(segs[i].x, segs[i].y);
    ctx.stroke();
  };
  const wheel = (i) => {
    const p = segs[i], q = segs[Math.max(0, i - 1)], o = segs[Math.min(n - 1, i + 1)];
    let dx = q.x - o.x, dy = q.y - o.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    for (const sg of [-1, 1]) {
      const wx = p.x - dy * r * 0.95 * sg, wy = p.y + dx * r * 0.95 * sg;
      ctx.fillStyle = '#2d2d3a'; ctx.beginPath(); ctx.arc(wx, wy, r * 0.42, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#c9d3dc'; ctx.beginPath(); ctx.arc(wx, wy, r * 0.16, 0, 6.29); ctx.fill();
    }
  };
  // Kupplung: dünne dunkle Linie durch den ganzen Zug
  if (n > 2) line(0, n - 1, r * 0.35, '#5a6470', 'round');
  for (let a = n - 1 - ((n - 2) % TRUCK_K); a >= 1; a -= TRUCK_K) {
    const b = Math.min(n - 1, a + TRUCK_K - 2);
    if (b - a < 1) continue;
    const m = segs[(a + b) >> 1];
    if (inView && !inView(m.x, m.y, r * TRUCK_K)) continue;
    wheel(Math.min(b, a + 1)); wheel(Math.max(a, b - 1));
    const col = skin.colors[Math.floor(a / TRUCK_K) % skin.colors.length];
    line(a, b, r * 2.1, 'rgba(0,0,0,0.35)');
    line(a, b, r * 1.8, col);
    line(a, b, r * 0.45, 'rgba(255,255,255,0.45)');
  }
}

// Führerhaus des LKW mit freundlichen Augen in der Windschutzscheibe
function drawTruckCab(ctx, h, angle, look, r, skin) {
  ctx.save();
  ctx.translate(h.x, h.y); ctx.rotate(angle);
  const W = r * 1.05;
  const rr = (x, y, w, hh, rad) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, rad) : ctx.rect(x, y, w, hh); };
  for (const sg of [-1, 1]) { ctx.fillStyle = '#2d2d3a'; ctx.beginPath(); ctx.arc(r * 0.45, W * sg, r * 0.42, 0, 6.29); ctx.fill(); }
  rr(-r * 1.1, -W, r * 2.45, W * 2, r * 0.35);
  ctx.fillStyle = skin.cab || '#e8343b'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = r * 0.12; ctx.stroke();
  rr(r * 0.05, -W * 0.82, r * 0.62, W * 1.64, r * 0.2); ctx.fillStyle = '#bfe9ff'; ctx.fill();
  // Augen in der Scheibe
  const la = look - angle, lx = Math.cos(la) * r * 0.08, ly = Math.sin(la) * r * 0.08;
  for (const sg of [-1, 1]) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(r * 0.36, W * 0.42 * sg, r * 0.27, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1d1d2b'; ctx.beginPath(); ctx.arc(r * 0.4 + lx, W * 0.42 * sg + ly, r * 0.14, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(r * 1.3, -W * 0.95, r * 0.16, W * 1.9); // Stoßstange
  ctx.fillStyle = '#fff6a8';
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(r * 1.18, W * 0.68 * sg, r * 0.18, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = '#ffcf3f'; ctx.fillRect(-r * 0.7, -W * 0.35, r * 0.5, W * 0.7); // Dachlicht
  ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(-r * 0.75, W * 0.72, r * 0.16, 0, 6.29); ctx.fill(); // Auspuff
  ctx.restore();
}

// Kopf zeichnen: normales Gesicht oder LKW-Führerhaus
export function drawHead(ctx, h, angle, look, r, skin) {
  if (skin.shape === 'truck') drawTruckCab(ctx, h, angle, look, r, skin);
  else drawFace(ctx, h, angle, look, r * (skin.scale || 1), skin.eyes);
}

// Glitzern, Sterne, Glanzstreifen – nur wenige Zeichenbefehle, daher auch fürs iPad 6 ok.
export function drawOverlay(ctx, segs, r, skin, t, inView, quality = 'high') {
  if (!skin.fx || quality !== 'high') return;
  const n = segs.length;
  if (has(skin, 'shine')) {
    // heller Streifen, der vom Kopf zum Schwanz läuft
    const pos = Math.floor(((t * 22) % (n + 20))) - 10;
    ctx.globalAlpha = 0.55;
    for (let i = Math.max(0, pos - 3); i < Math.min(n, pos + 4); i++) {
      const p = segs[i];
      if (inView && !inView(p.x, p.y, r * 2)) continue;
      const s = r * 1.7 * (1 - Math.abs(i - pos) / 4);
      ctx.drawImage(ball('#ffffff', 32), p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }
  if (has(skin, 'sparkle') || has(skin, 'stars')) {
    const star = has(skin, 'stars');
    const step = star ? 5 : 7;
    const ph = Math.floor(t * 6);
    ctx.fillStyle = star ? '#fff7a8' : '#ffffff';
    for (let i = (ph % step); i < n; i += step) {
      const p = segs[i];
      if (inView && !inView(p.x, p.y, r)) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7);
      if (tw < 0.35) continue;
      drawStar(ctx, p.x + Math.sin(i * 3.1) * r * 0.35, p.y + Math.cos(i * 2.3) * r * 0.35, r * (star ? 0.42 : 0.32) * tw);
    }
  }
}

function drawStar(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

// Augen mit Blickrichtung, Bäckchen
export function drawFace(ctx, h, angle, look, r, style = 'normal') {
  const dx = Math.cos(angle), dy = Math.sin(angle), px = -dy, py = dx;
  ctx.fillStyle = 'rgba(255,120,150,0.45)';
  if (style !== 'cool' && style !== 'dragon') for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.arc(h.x + dx * r * 0.05 + px * r * 0.68 * sgn, h.y + dy * r * 0.05 + py * r * 0.68 * sgn, r * 0.22, 0, 6.29); ctx.fill();
  }
  const lx = Math.cos(look) * r * 0.13, ly = Math.sin(look) * r * 0.13;
  const eye = (sgn, side = 0.42) => [h.x + dx * r * 0.38 + px * r * side * sgn, h.y + dy * r * 0.38 + py * r * side * sgn];
  if (style === 'cool') {
    // Sonnenbrille
    ctx.strokeStyle = '#1d1d2b'; ctx.lineWidth = r * 0.1;
    const [ax, ay] = eye(-1), [bx, by] = eye(1);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    for (const [ex, ey] of [[ax, ay], [bx, by]]) {
      ctx.fillStyle = '#1d1d2b'; ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.3, r * 0.4, angle, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(ex + dx * r * 0.08 - px * r * 0.1, ey + dy * r * 0.08 - py * r * 0.1, r * 0.07, r * 0.14, angle, 0, 6.29); ctx.fill();
    }
    return;
  }
  if (style === 'happy') {
    ctx.strokeStyle = '#1d1d2b'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) { const [ex, ey] = eye(sgn); ctx.beginPath(); ctx.arc(ex - dx * r * 0.08, ey - dy * r * 0.08, r * 0.22, angle - 1.3, angle + 1.3); ctx.stroke(); }
    return;
  }
  if (style === 'dragon') {
    for (const sgn of [-1, 1]) {
      const [ex, ey] = eye(sgn);
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.34, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,0,0.6)'; ctx.lineWidth = r * 0.06; ctx.stroke();
      ctx.fillStyle = '#1d1d2b'; ctx.beginPath(); ctx.ellipse(ex + lx * 0.7, ey + ly * 0.7, r * 0.07, r * 0.25, angle, 0, 6.29); ctx.fill();
    }
    return;
  }
  const big = style === 'big';
  const er = big ? 0.47 : 0.36, pr = big ? 0.27 : 0.19;
  for (const sgn of [-1, 1]) {
    if (big) {
      const [ex, ey] = eye(sgn, 0.46);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, r * er, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = r * 0.06; ctx.stroke();
      ctx.fillStyle = '#1d1d2b'; ctx.beginPath(); ctx.arc(ex + lx, ey + ly, r * pr, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + lx - r * 0.09, ey + ly - r * 0.09, r * 0.1, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lx + r * 0.08, ey + ly + r * 0.08, r * 0.05, 0, 6.29); ctx.fill();
      continue;
    }
    const ex = h.x + dx * r * 0.38 + px * r * 0.42 * sgn, ey = h.y + dy * r * 0.38 + py * r * 0.42 * sgn;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, ey, r * 0.36, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = r * 0.06; ctx.stroke();
    ctx.fillStyle = '#1d1d2b';
    ctx.beginPath(); ctx.arc(ex + lx, ey + ly, r * 0.19, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + lx - r * 0.06, ey + ly - r * 0.07, r * 0.07, 0, 6.29); ctx.fill();
  }
}

// Accessoires werden aufrecht über dem Kopf gezeichnet (wie ein Sticker) – so sind sie immer gut erkennbar.
export function drawAccessory(ctx, h, r, skin, t) {
  const a = skin.acc;
  if (!a) return;
  ctx.save();
  ctx.translate(h.x, h.y - r * 0.55);
  ctx.scale(r / 10, r / 10);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = (pts, fill, stroke, lw = 1.5) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const dot = (x, y, rr, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.29); ctx.fill(); };
  switch (a) {
    case 'crown':
      path([[-9, 0], [-10, -11], [-5, -5], [0, -13], [5, -5], [10, -11], [9, 0]], '#ffd23f', '#b07800');
      dot(0, -4, 2, '#ff4d6d'); dot(-6, -3, 1.5, '#4dabf7'); dot(6, -3, 1.5, '#69db7c');
      break;
    case 'santa':
      path([[-10, -1], [-2, -15], [8, -14], [11, -1]], '#e8343b', '#9e1f25');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-12, -3, 24, 6, 3) : ctx.rect(-12, -3, 24, 6); ctx.fill();
      dot(9, -14, 3.2, '#ffffff');
      break;
    case 'witch':
      path([[-14, 0], [14, 0], [9, -3], [-9, -3]], '#3a2a55', '#1f1630');
      path([[-7, -3], [7, -3], [3, -20], [-1, -21]], '#4b3570', '#1f1630');
      ctx.fillStyle = '#ff8a1f'; ctx.fillRect(-6.5, -6.5, 13, 3);
      break;
    case 'bunny': {
      const wig = Math.sin(t * 5) * 0.12;
      for (const s of [-1, 1]) {
        ctx.save(); ctx.rotate(s * (0.25 + wig));
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(s * 4, -11, 3.8, 10, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#ffb3d9'; ctx.beginPath(); ctx.ellipse(s * 4, -11, 1.8, 7, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'antenna': {
      const w = Math.sin(t * 6) * 2;
      ctx.strokeStyle = '#2d2266'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-6, -8, -8 + w, -15); ctx.moveTo(3, 0); ctx.quadraticCurveTo(6, -8, 8 + w, -15); ctx.stroke();
      dot(-8 + w, -15, 2.8, '#ffe14d'); dot(8 + w, -15, 2.8, '#ffe14d');
      break;
    }
    case 'flame': {
      const f = 1 + Math.sin(t * 18) * 0.08;
      ctx.scale(1, f);
      path([[-7, 0], [-9, -8], [-4, -6], [-3, -16], [2, -8], [6, -14], [8, -4], [7, 0]], '#ff6a2b');
      path([[-4, 0], [-5, -6], [-1, -5], [1, -11], [3, -5], [5, -7], [4, 0]], '#ffd23f');
      break;
    }
    case 'crystal':
      path([[-8, 0], [-10, -9], [-5, -3]], '#bdf3ff', '#5bb8e6', 1);
      path([[-4, 0], [0, -16], [4, 0]], '#e6fcff', '#5bb8e6', 1);
      path([[5, -3], [10, -9], [8, 0]], '#bdf3ff', '#5bb8e6', 1);
      break;
    case 'horns':
      path([[-8, 0], [-12, -12], [-4, -3]], '#fff4d6', '#b08a4a', 1.2);
      path([[8, 0], [12, -12], [4, -3]], '#fff4d6', '#b08a4a', 1.2);
      path([[-3, -1], [0, -7], [3, -1]], '#ff6a2b');
      break;
    case 'unicorn': {
      path([[-4, 0], [0, -20], [4, 0]], '#ffe680', '#e0a800', 1.2);
      ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, -7); ctx.moveTo(-2, -10); ctx.lineTo(2, -13); ctx.stroke();
      const hue = ['#ff8fc7', '#b98cff', '#7fd1ff'];
      hue.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(-8 + i * 2, -2 - i * 2, 4, 2.5, -0.6, 0, 6.29); ctx.fill(); });
      break;
    }
    case 'leaf':
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
      ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.ellipse(5, -9, 6, 3.2, -0.5, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(9, -11); ctx.stroke();
      break;
  }
  ctx.restore();
}

// Ein Partikel der Spur erzeugen (Funken, Blasen, Schnee …)
export function trailParticle(skin, x, y) {
  const c = skin.trail[Math.floor(Math.random() * skin.trail.length)];
  const shape = skin.trailShape || 'spark';
  if (shape === 'smoke') {
    const a = Math.random() * 6.28;
    return { x, y, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12 - 10, life: 0.9, max: 0.9, color: c, size: 12, grow: 22, shape: 'smoke' };
  }
  const a = Math.random() * 6.28, sp = shape === 'bubble' ? 15 : 35;
  return {
    x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6,
    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (shape === 'bubble' ? 25 : 0),
    life: shape === 'snow' ? 1.1 : 0.7, max: shape === 'snow' ? 1.1 : 0.7,
    color: c, size: shape === 'bubble' ? 9 : shape === 'snow' ? 7 : 6, shape,
  };
}

// Kleine Vorschau-Schlange für Shop und "Meine Schlangen" – bewegt sich, wenn animate = true
export function drawPreview(canvas, skin, t, opts = {}) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  x.clearRect(0, 0, W, H);
  const n = opts.n || 16, r = opts.r || 15, len = opts.len || 205, cx = opts.cx || 147, cy = opts.cy || 92;
  const segs = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    segs.push({ x: cx + len / 2 - k * len, y: cy + Math.sin(k * 5.2 - t * 4) * (opts.amp || 24) * Math.min(1, k * 2 + 0.25) });
  }
  // kleine Spur in der Vorschau
  if (skin.trail) {
    for (let i = 0; i < 6; i++) {
      const k = ((t * 0.9 + i / 6) % 1);
      const p = segs[n - 1];
      x.globalAlpha = 1 - k;
      const s = (skin.trailShape === 'bubble' ? 9 : 6) * (1 - k * 0.4);
      x.drawImage(ball(skin.trail[i % skin.trail.length], 32), p.x - 10 - k * 30 - s / 2, p.y + Math.sin(i * 2 + t * 3) * 10 - (skin.trailShape === 'bubble' ? k * 20 : 0) - s / 2, s, s);
    }
    x.globalAlpha = 1;
  }
  drawBody(x, segs, r, skin, t);
  drawOverlay(x, segs, r, skin, t);
  const h = segs[0], h1 = segs[1];
  const ang = Math.atan2(h.y - h1.y, h.x - h1.x);
  drawHead(x, h, ang, ang, r, skin);
  drawAccessory(x, h, r, skin, t);
}
