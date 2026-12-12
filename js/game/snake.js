import { GAME } from '../config.js';

let nextId = 1;
const TAU = Math.PI * 2;

export function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

export class Snake {
  constructor({ x, y, angle = 0, mass = GAME.startMass, skin, name, isPlayer = false, shield = 0, speedFactor = 1 }) {
    this.id = nextId++;
    this.name = name;
    this.skin = skin;
    this.isPlayer = isPlayer;
    this.mass = mass;
    this.angle = angle;
    this.targetAngle = angle;
    this.boost = false;
    this.energy = 1;
    this.alive = true;
    this.shield = shield;
    this.speedFactor = speedFactor;
    this.kills = 0;
    this.aiTimer = Math.random() * 0.2;
    this.wanderAngle = angle;
    this.segs = [];
    this.bbox = { x0: 0, y0: 0, x1: 0, y1: 0 };
    const n = Math.max(3, Math.floor(mass));
    const sp = this.spacingFor(n);
    for (let i = 0; i < n; i++) {
      this.segs.push({ x: x - Math.cos(angle) * i * sp, y: y - Math.sin(angle) * i * sp });
    }
    this.r = this.radiusFor(n);
  }

  get length() { return this.segs.length; }
  get head() { return this.segs[0]; }
  // Größe für "wer frisst wen": die echte Masse (ohne Verzögerung beim Nachwachsen der Körperteile),
  // gedeckelt – zwei Riesen-Schlangen am Maximum sind gleich groß und können sich nicht fressen.
  get size() { return Math.min(Math.floor(this.mass), GAME.giantSize); }
  get giant() { return this.mass >= GAME.giantSize; }

  radiusFor(n) { return 10 + Math.min(n, 400) * 0.035; }
  spacingFor(n) { return this.radiusFor(n) * 0.55; }

  update(dt) {
    const n = this.segs.length;
    this.r = this.radiusFor(n);
    if (this.shield > 0) this.shield -= dt;

    // sanftes Drehen zum Zielwinkel; große Schlangen drehen etwas langsamer
    const diff = wrapAngle(this.targetAngle - this.angle);
    const maxTurn = GAME.turnRate * dt * (1 - Math.min(n, 400) / 900);
    this.angle = wrapAngle(this.angle + Math.max(-maxTurn, Math.min(maxTurn, diff)));

    const boosting = this.boost && this.energy > 0.02;
    if (boosting) this.energy = Math.max(0, this.energy - dt * 0.42);
    else this.energy = Math.min(1, this.energy + dt * 0.16);
    this.boosting = boosting;
    const speed = (boosting ? GAME.boostSpeed : GAME.baseSpeed) * this.speedFactor;

    const h = this.segs[0];
    h.x += Math.cos(this.angle) * speed * dt;
    h.y += Math.sin(this.angle) * speed * dt;

    // Spielfeldrand: abprallen statt sterben (kinderfreundlich)
    const lim = GAME.arena / 2 - this.r;
    if (h.x < -lim || h.x > lim) {
      h.x = Math.max(-lim, Math.min(lim, h.x));
      this.angle = wrapAngle(Math.PI - this.angle);
      this.targetAngle = this.angle;
    }
    if (h.y < -lim || h.y > lim) {
      h.y = Math.max(-lim, Math.min(lim, h.y));
      this.angle = wrapAngle(-this.angle);
      this.targetAngle = this.angle;
    }

    // Körper folgt dem Kopf (Kettenprinzip) + Begrenzungsbox für schnelle Kollisionstests
    const sp = this.spacingFor(n);
    let x0 = h.x, y0 = h.y, x1 = h.x, y1 = h.y;
    for (let i = 1; i < n; i++) {
      const p = this.segs[i - 1], s = this.segs[i];
      const dx = p.x - s.x, dy = p.y - s.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > sp) {
        const k = (d - sp) / d;
        s.x += dx * k; s.y += dy * k;
      }
      if (s.x < x0) x0 = s.x; else if (s.x > x1) x1 = s.x;
      if (s.y < y0) y0 = s.y; else if (s.y > y1) y1 = s.y;
    }
    const pad = this.r;
    this.bbox.x0 = x0 - pad; this.bbox.y0 = y0 - pad; this.bbox.x1 = x1 + pad; this.bbox.y1 = y1 + pad;

    // Wachstum: Segmentanzahl folgt der Masse
    const target = Math.max(3, Math.floor(this.mass));
    if (this.segs.length < target) {
      const t = this.segs[this.segs.length - 1];
      this.segs.push({ x: t.x, y: t.y });
    } else if (this.segs.length > target) {
      this.segs.pop();
    }
  }

  grow(amount) {
    this.mass = Math.min(GAME.maxMass, this.mass + amount);
  }
}
