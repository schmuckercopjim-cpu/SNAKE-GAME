// Spiel-Engine: Spielschleife, Kollisionen, Futter, Power-ups, Kamera und Zeichnen.
// Unterstützt 1 Spieler (Runde endet beim Zusammenstoß, fortsetzbar) und
// 2 Spieler im Team auf geteiltem Bildschirm (Zeitrunde, Spieler kommen nach 3 s zurück).
import { GAME, SKINS, ENEMY_NAMES, POWERUPS, diffById } from '../config.js';
import { Snake } from './snake.js';
import { updateAI } from './ai.js';
import { Input } from './input.js';
import * as SP from './sprites.js';
import * as FX from './skinfx.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const newStats = () => ({ score: 0, gems: 0, food: 0, kills: 0, maxLength: 0, seconds: 0, powerups: 0, finished: 0 });
const POWER_KEYS = Object.keys(POWERUPS);
const MAX_POWERUPS = 5;
const RESPAWN_TIME = 3;
const HEAD_ZONE = 2;   // Segmente 0–2 zählen als Kopf
const MIN_LEFT = 4;    // so kurz darf eine Schlange werden, bevor sie besiegt ist

export class Game {
  // opts: canvas, hud, players:[{profile, skin}], world, settings, difficulty, audio, music,
  //       timeLimit (nur 2 Spieler), onGem(pi), onProgress(), onTick(), onEnd(result)
  constructor(opts) {
    this.o = opts;
    this.canvas = opts.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.world = opts.world;
    this.settings = opts.settings;
    this.audio = opts.audio;
    this.diff = diffById(opts.difficulty);
    this.hud = opts.hud;
    this.pdefs = opts.players;
    this.multi = this.pdefs.length > 1;

    this.food = [];
    this.gemCount = 0;
    this.snakes = [];
    this.players = [];
    this.powerups = [];
    this.particles = [];
    this.texts = [];
    this.decor = [];
    this.respawns = [];
    this.playerRespawn = this.pdefs.map(() => 0);
    this.time = 0;
    this.powerTimer = 3;
    this.timeLeft = this.multi ? (opts.timeLimit || 180) : Infinity;
    this.running = false;
    this.over = false;
    this.endTimer = 0;
    this.finale = 0;        // Restsekunden nach Erreichen der Maximallänge (1 Spieler)
    this.completed = false; // Ziel erreicht: Maximallänge geschafft
    this.cams = this.pdefs.map(() => ({ x: 0, y: 0, zoom: 1 }));
    this.pstats = this.pdefs.map(newStats);
    this.saveTimer = 0;
    this.hudTimer = 0;
    this.miniTimer = 0;
    this.lastEnergy = this.pdefs.map(() => -1);

    // Qualität: 'auto' startet hübsch und schaltet bei Ruckeln auf "sparsam"
    this.quality = this.settings.quality === 'sparsam' ? 'low' : 'high';
    this.fpsAcc = 0; this.fpsFrames = 0;

    this.inputs = this.pdefs.map((_, i) => new Input(this.canvas, this.hud.boosts[i], this.settings, this.multi ? {
      region: (x, y) => this.viewIndexAt(x, y) === i, keys: i === 0 ? 'wasd' : 'arrows', mouse: false,
    } : {}));
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.frame = this.frame.bind(this);
  }

  // Kompatibilität für den Ein-Spieler-Modus
  get player() { return this.players[0]; }
  get stats() { return this.pstats[0]; }

  // ---------- Aufbau ----------
  // snap: gespeicherter Rundenstand zum Fortsetzen (nur 1 Spieler)
  start(snap) {
    let restored = false;
    if (snap && !this.multi) {
      try { this.restore(snap); restored = true; } catch (e) {
        console.warn('Runde konnte nicht wiederhergestellt werden – neue Runde', e);
        this.food = []; this.gemCount = 0; this.snakes = []; this.players = []; this.decor = []; this.respawns = [];
        this.pstats = this.pdefs.map(newStats);
        this.time = 0;
      }
    }
    this.restored = restored;
    if (!restored) this.setupFresh();
    this.players.forEach((p, i) => { this.cams[i].x = p.head.x; this.cams[i].y = p.head.y; });
    this.resize();
    for (const p of this.players) this.addText(p.head.x, p.head.y - 60, restored ? 'Weiter geht’s!' : 'Los geht’s!', '#ffffff', 2);
    this.resume();
  }

  makePlayer(i, x, y, angle, mass = GAME.startMass) {
    const d = this.pdefs[i];
    const p = new Snake({ x, y, angle, mass, skin: d.skin, name: d.profile.name, isPlayer: true, shield: this.diff.shield });
    p.pi = i;
    p.pow = { magnet: 0, turbo: 0, double: 0 };
    return p;
  }

  setupFresh() {
    const half = GAME.arena / 2;
    for (let i = 0; i < 70; i++) {
      this.decor.push({ x: rand(-half + 80, half - 80), y: rand(-half + 80, half - 80), type: pick(this.world.decor), s: rand(70, 130) });
    }
    for (let i = 0; i < GAME.foodTarget; i++) this.spawnFood();
    for (let i = 0; i < GAME.gemTarget; i++) this.spawnGem();
    this.pdefs.forEach((_, i) => {
      const p = this.makePlayer(i, this.multi ? (i ? 160 : -160) : 0, 0, -Math.PI / 2);
      this.players.push(p);
      this.snakes.push(p);
    });
    for (let i = 0; i < this.diff.enemies; i++) this.spawnEnemy(true);
    for (let i = 0; i < 2; i++) this.spawnPowerup();
  }

  // ---------- Schnappschuss (Runde fortsetzen, nur 1 Spieler) ----------
  snapshot() {
    if (this.multi || this.over || !this.player.alive) return null;
    const R = Math.round;
    const snake = (s) => ({
      n: s.name, k: s.skin.id, m: +s.mass.toFixed(1), a: +s.angle.toFixed(3), e: +s.energy.toFixed(2),
      ki: s.kills, sh: +Math.max(0, s.shield).toFixed(1), g: s.segs.flatMap((p) => [R(p.x), R(p.y)]),
    });
    return {
      v: 1, savedAt: Date.now(), world: this.world.id, difficulty: this.o.difficulty, time: +this.time.toFixed(1),
      fin: this.completed ? +Math.max(1, this.finale).toFixed(1) : 0,
      stats: { ...this.stats },
      player: snake(this.player),
      enemies: this.snakes.filter((s) => s.alive && !s.isPlayer).map(snake),
      respawns: this.respawns.length,
      food: this.food.map((f) => (f.gem ? [R(f.x), R(f.y), 'g'] : [R(f.x), R(f.y), f.value, f.r, f.color, f.dropped ? Math.max(1, R(f.life)) : 0])),
      decor: this.decor.map((d) => [R(d.x), R(d.y), d.type, R(d.s)]),
      powerups: this.powerups.map((q) => [R(q.x), R(q.y), q.type]),
    };
  }

  restore(s) {
    if (!s || s.v !== 1 || !s.player || !Array.isArray(s.player.g) || s.player.g.length < 6) throw new Error('ungültig');
    const half = GAME.arena / 2;
    const clamp = (v) => Math.max(-half, Math.min(half, +v || 0));
    const make = (d, isPlayer) => {
      const g = d.g;
      const mass = Math.max(3, Math.min(GAME.maxMass, +d.m || GAME.startMass));
      const sn = isPlayer ? this.makePlayer(0, clamp(g[0]), clamp(g[1]), +d.a || 0, mass) : new Snake({
        x: clamp(g[0]), y: clamp(g[1]), angle: +d.a || 0, mass,
        skin: SKINS.find((k) => k.id === d.k) || SKINS[1],
        name: String(d.n || 'Schlange').slice(0, 20),
        shield: Math.max(+d.sh || 0, 0.5), speedFactor: this.diff.speed,
      });
      sn.segs = [];
      for (let i = 0; i + 1 < g.length; i += 2) sn.segs.push({ x: clamp(g[i]), y: clamp(g[i + 1]) });
      sn.energy = Math.min(1, Math.max(0, +d.e || 1));
      sn.kills = +d.ki || 0;
      sn.targetAngle = sn.angle;
      return sn;
    };
    const p = make(s.player, true);
    p.shield = Math.max(this.diff.shield, GAME.playerShield);
    this.players = [p];
    this.snakes = [p, ...(s.enemies || []).filter((d) => Array.isArray(d.g) && d.g.length >= 6).map((d) => make(d, false))];
    for (let i = this.snakes.length - 1; i < this.diff.enemies; i++) this.respawns.push(rand(1, 3));
    for (const f of s.food || []) {
      if (f[2] === 'g') { this.food.push({ x: clamp(f[0]), y: clamp(f[1]), value: 0, r: 13, phase: Math.random() * 6.28, life: Infinity, gem: true }); this.gemCount++; }
      else this.spawnFood(clamp(f[0]), clamp(f[1]), { value: +f[2] || 1, r: +f[3] || 7, color: /^#[0-9a-f]{6}$/i.test(f[4]) ? f[4] : this.world.food[0], dropped: f[5] > 0, life: f[5] > 0 ? f[5] : Infinity });
    }
    this.decor = (s.decor || []).filter((d) => this.world.decor.includes(d[2])).map((d) => ({ x: +d[0], y: +d[1], type: d[2], s: +d[3] || 100 }));
    this.powerups = (s.powerups || []).filter((q) => POWERUPS[q[2]]).map((q) => ({ x: clamp(q[0]), y: clamp(q[1]), type: q[2], phase: Math.random() * 6 }));
    const st = s.stats || {};
    for (const k of Object.keys(this.stats)) this.stats[k] = +st[k] || 0;
    this.time = +s.time || 0;
    if (+s.fin > 0) { this.completed = true; this.finale = Math.min(GAME.finaleTime, +s.fin); }
  }

  spawnFood(x, y, opts = {}) {
    const half = GAME.arena / 2 - 40;
    const big = !opts.dropped && Math.random() < 0.08;
    this.food.push({
      x: x ?? rand(-half, half), y: y ?? rand(-half, half),
      value: opts.value ?? (big ? 3 : 1), r: opts.r ?? (big ? 11 : 7),
      color: opts.color ?? pick(this.world.food), phase: Math.random() * 6.28,
      life: opts.life ?? Infinity, dropped: !!opts.dropped, gem: false,
    });
  }

  spawnGem(x, y) {
    const half = GAME.arena / 2 - 80;
    this.food.push({ x: x ?? rand(-half, half), y: y ?? rand(-half, half), value: 0, r: 13, phase: Math.random() * 6.28, life: Infinity, gem: true });
    this.gemCount++;
  }

  spawnPowerup() {
    if (this.powerups.length >= MAX_POWERUPS) return;
    const half = GAME.arena / 2 - 150;
    // nicht direkt vor der Nase eines Spielers
    let x = 0, y = 0;
    for (let t = 0; t < 10; t++) {
      x = rand(-half, half); y = rand(-half, half);
      if (this.players.every((p) => Math.hypot(p.head.x - x, p.head.y - y) > 300)) break;
    }
    this.powerups.push({ x, y, type: pick(POWER_KEYS), phase: Math.random() * 6 });
  }

  // Referenz-Spieler für die Gegnergröße: der kleinste lebende Spieler
  refPlayer() {
    const alive = this.players.filter((p) => p.alive);
    return alive.sort((a, b) => a.mass - b.mass)[0] || this.players[0];
  }

  spawnEnemy(initial) {
    const half = GAME.arena / 2 - 200;
    const p = this.refPlayer();
    let x = 0, y = 0;
    for (let t = 0; t < 30; t++) {
      x = rand(-half, half); y = rand(-half, half);
      const far = this.players.every((pl) => Math.hypot(x - pl.head.x, y - pl.head.y) > (initial ? 600 : 900));
      if (far && this.snakes.every((s) => !s.alive || Math.hypot(s.head.x - x, s.head.y - y) > 250)) break;
    }
    // Größe relativ zum Spieler, damit es immer Beute und Gefahr gibt
    const smaller = this.snakes.filter((s) => !s.isPlayer && s.alive && s.length < p.length).length;
    let f = rand(this.diff.sizeMin, this.diff.sizeMax);
    if (smaller < 3) f = rand(0.35, 0.8);
    const mass = Math.max(8, Math.min(380, Math.round(p.mass * f)));
    const used = new Set(this.snakes.filter((s) => s.alive).map((s) => s.name));
    const name = pick(ENEMY_NAMES.filter((n) => !used.has(n))) || 'Schlange';
    const skin = pick(SKINS.filter((s) => !this.pdefs.some((d) => d.skin.id === s.id)));
    this.snakes.push(new Snake({ x, y, angle: rand(-3.14, 3.14), mass, skin, name, shield: GAME.enemyShield, speedFactor: this.diff.speed }));
  }

  // ---------- Bildschirm / Ansichten ----------
  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    const maxDpr = this.quality === 'high' ? (this.settings.quality === 'hoch' ? 2 : 1.5) : 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.cssW = W; this.cssH = H;
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.pattern = this.ctx.createPattern(SP.groundTile(this.world, this.quality === 'high' ? 'hoch' : 'sparsam'), 'repeat');
    // Ansichten: eine pro Spieler. Querformat: links/rechts, Hochformat: oben/unten.
    if (!this.multi) this.views = [{ x: 0, y: 0, w: W, h: H }];
    else if (W >= H) this.views = [{ x: 0, y: 0, w: W / 2, h: H }, { x: W / 2, y: 0, w: W / 2, h: H }];
    else this.views = [{ x: 0, y: 0, w: W, h: H / 2 }, { x: 0, y: H / 2, w: W, h: H / 2 }];
    for (const v of this.views) v.base = Math.min(v.w, v.h) / (this.multi ? 540 : 620);
    this.hud.root.classList.toggle('portrait', this.multi && W < H);
    if (!this.running) this.render();
  }

  viewIndexAt(x, y) {
    if (!this.views) return 0;
    return this.views.findIndex((v) => x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h);
  }

  // ---------- Schleife ----------
  pause() {
    this.o.music?.stop();
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  resume() {
    if (this.running || this.over && this.endTimer <= 0) return;
    this.running = true;
    if (!this.over) this.o.music?.play(this.world.id);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  frame(ts) {
    if (!this.running) return;
    const raw = (ts - this.last) / 1000;
    this.last = ts;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.measure(raw);
    this.update(dt);
    this.render();
    if (this.running) this.raf = requestAnimationFrame(this.frame);
  }

  measure(raw) {
    if (this.settings.quality !== 'auto' || this.quality === 'low' || this.time < 2) return;
    this.fpsAcc += raw; this.fpsFrames++;
    if (this.fpsAcc >= 3) {
      const fps = this.fpsFrames / this.fpsAcc;
      this.fpsAcc = 0; this.fpsFrames = 0;
      if (fps < 45) { this.quality = 'low'; this.resize(); }
    }
  }

  update(dt) {
    this.time += dt;

    // Spieler steuern, Power-ups ablaufen lassen
    this.players.forEach((p, i) => {
      const inp = this.inputs[i];
      inp.poll();
      if (!p.alive) return;
      if (inp.angle !== null) p.targetAngle = inp.angle;
      p.boost = inp.boost;
      if (p.bumpT) p.bumpT = Math.max(0, p.bumpT - dt);
      if (p.skin.shape === 'truck' && p.boosting && !p.wasBoost) this.audio.play('horn');
      p.wasBoost = p.boosting;
      this.pstats[i].seconds += dt;
      for (const k in p.pow) if (p.pow[k] > 0) p.pow[k] = Math.max(0, p.pow[k] - dt);
      if (p.pow.turbo > 0) p.energy = 1;
    });
    for (const s of this.snakes) if (s.alive && !s.isPlayer) updateAI(s, this, dt, this.diff);
    for (const s of this.snakes) if (s.alive) s.update(dt);

    this.eat(dt);
    this.collectPowerups();
    this.collide();
    this.checkFinale(dt);

    // Futter auffüllen, liegengebliebenes Futter verschwindet langsam
    for (let i = this.food.length - 1; i >= 0; i--) {
      const f = this.food[i];
      if (f.dropped && (f.life -= dt) <= 0) this.removeFood(i);
    }
    let spawn = 6;
    while (this.food.length - this.gemCount < GAME.foodTarget && spawn-- > 0) this.spawnFood();
    if (this.gemCount < GAME.gemTarget && Math.random() < dt * 0.5) this.spawnGem();
    if ((this.powerTimer -= dt) <= 0) { this.powerTimer = rand(5, 9); this.spawnPowerup(); }

    for (let i = this.respawns.length - 1; i >= 0; i--) {
      if ((this.respawns[i] -= dt) <= 0) { this.respawns.splice(i, 1); this.spawnEnemy(false); }
    }
    // Zwei Spieler: besiegte Spieler kommen nach kurzer Zeit zurück
    if (this.multi && !this.over) {
      this.players.forEach((p, i) => {
        if (p.alive || (this.playerRespawn[i] -= dt) > 0) return;
        const np = this.makePlayer(i, rand(-1200, 1200), rand(-1200, 1200), rand(-3, 3));
        this.players[i] = np;
        this.snakes.push(np);
        this.addText(np.head.x, np.head.y - 60, 'Wieder da!', '#ffffff', 1.6);
      });
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.over = true; this.endTimer = 1.6;
        for (const p of this.players) if (p.alive) this.addText(p.head.x, p.head.y - 60, 'Zeit um!', '#ffe14d', 2);
        this.audio.play('win');
        this.o.music?.stop();
      }
    }
    if (this.snakes.length > 26) this.snakes = this.snakes.filter((s) => s.alive);

    // Spuren der Skins (Funken, Blasen, Schnee) – nur für Schlangen in der Nähe eines Spielers
    for (const sn of this.snakes) {
      if (!sn.alive || !sn.skin.trail) continue;
      if (!sn.isPlayer && (this.quality !== 'high' || !this.nearAnyCam(sn.head.x, sn.head.y, 700))) continue;
      sn.trailT = (sn.trailT || 0) - dt;
      if (sn.trailT > 0 || this.particles.length > 200) continue;
      sn.trailT = (sn.boosting ? 0.025 : 0.06) * (this.quality === 'high' ? 1 : 2);
      const tail = sn.segs[Math.max(0, sn.segs.length - 2)];
      this.particles.push(FX.trailParticle(sn.skin, tail.x, tail.y));
    }

    // Partikel und schwebende Texte
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94;
      if (q.grow) q.size += q.grow * dt;
      if (q.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt; t.y -= 40 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    // Kameras
    const k = Math.min(1, dt * 7);
    this.players.forEach((p, i) => {
      const c = this.cams[i];
      c.x += (p.head.x - c.x) * k;
      c.y += (p.head.y - c.y) * k;
      const zt = 1 / (1 + (p.r - 10) / 28);
      c.zoom += (zt - c.zoom) * Math.min(1, dt * 2);
      if (p.alive) this.pstats[i].maxLength = Math.max(this.pstats[i].maxLength, p.length);
    });

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.25; this.updateHud(); this.o.onTick?.(); }
    this.miniTimer -= dt;
    if (this.miniTimer <= 0) { this.miniTimer = 0.2; this.drawMinimap(); }
    this.players.forEach((p, i) => {
      if (Math.abs(p.energy - this.lastEnergy[i]) > 0.01) {
        this.lastEnergy[i] = p.energy;
        this.hud.boosts[i].style.setProperty('--e', p.energy.toFixed(2));
      }
    });

    this.saveTimer += dt;
    if (this.saveTimer >= GAME.autosaveEvery) { this.saveTimer = 0; this.o.onProgress?.(); }

    if (this.over) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) { this.pause(); this.o.onEnd?.(this.result()); }
    }
  }

  result() {
    return {
      multi: this.multi, completed: this.completed, finisher: this.finisher ?? null,
      players: this.pstats.map((st, i) => ({ ...st, name: this.pdefs[i].profile.name })), killerName: this.killerName,
    };
  }

  // ---------- Ziel: Maximallänge erreicht → noch eine Minute spielen, dann ist die Runde geschafft ----------
  checkFinale(dt) {
    if (this.over) return;
    if (!this.completed) {
      const pi = this.players.findIndex((p) => p.alive && p.mass >= GAME.maxMass);
      if (pi < 0) return;
      this.completed = true;
      this.finisher = pi;
      const st = this.pstats[pi], p = this.players[pi];
      st.score += GAME.finishBonus;
      st.finished = 1;
      this.addText(p.head.x, p.head.y - 70, `🏆 +${GAME.finishBonus} Riesen-Bonus!`, '#ffe14d', 3);
      this.burst(p.head.x, p.head.y, '#ffe14d', 30);
      this.audio.play('win');
      if (this.multi) this.timeLeft = Math.min(this.timeLeft, GAME.finaleTime);
      else this.finale = GAME.finaleTime;
      this.o.onFinale?.(pi);
      this.updateHud();
      return;
    }
    if (this.multi || this.finale <= 0) return;
    this.finale -= dt;
    if (this.finale <= 0) {
      this.finale = 0;
      this.over = true; this.endTimer = 1.6;
      if (this.player.alive) this.addText(this.player.head.x, this.player.head.y - 60, 'Geschafft! 🏆', '#ffe14d', 2);
      this.audio.play('win');
      this.o.music?.stop();
    }
  }

  nearAnyCam(x, y, m) {
    return this.cams.some((c) => Math.abs(c.x - x) < m && Math.abs(c.y - y) < m);
  }

  removeFood(i) {
    const f = this.food[i];
    if (f.gem) this.gemCount--;
    this.food[i] = this.food[this.food.length - 1];
    this.food.pop();
  }

  eat(dt) {
    const food = this.food;
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const h = s.head;
      const eatR = s.r + 8;
      const magnet = s.pow && s.pow.magnet > 0;
      const magR = (s.r * 2.5 + 40) * (magnet ? 3.2 : 1);
      const pull = magnet ? 560 : 320;
      for (let i = food.length - 1; i >= 0; i--) {
        const f = food[i];
        const dx = h.x - f.x, dy = h.y - f.y;
        if (dx > magR || dx < -magR || dy > magR || dy < -magR) continue;
        const d2 = dx * dx + dy * dy;
        const er = eatR + f.r;
        if (d2 < er * er) {
          this.consume(s, f);
          this.removeFood(i);
        } else if (d2 < magR * magR) {
          const d = Math.sqrt(d2);
          const m = Math.min(d, pull * dt) / d;
          f.x += dx * m; f.y += dy * m;
        }
      }
    }
  }

  points(s, n) { return s.pow && s.pow.double > 0 ? n * 2 : n; }

  consume(s, f) {
    if (f.gem) {
      s.grow(2);
      if (s.isPlayer) {
        const st = this.pstats[s.pi];
        st.gems++; st.score += this.points(s, 5);
        this.o.onGem?.(s.pi);
        this.addText(f.x, f.y - 20, '+1 💎', '#bff6ff', 1.2);
        this.burst(f.x, f.y, '#7ff3ff', 10);
        this.audio.play('gem');
      }
      return;
    }
    s.grow(f.value);
    if (s.isPlayer) {
      const st = this.pstats[s.pi];
      st.score += this.points(s, f.value);
      st.food += f.value;
      this.audio.play('eat');
      if (f.value >= 3 && this.quality === 'high') this.burst(f.x, f.y, f.color, 5);
    }
  }

  collectPowerups() {
    for (const p of this.players) {
      if (!p.alive) continue;
      const h = p.head;
      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const q = this.powerups[i];
        const r = p.r + 26;
        if ((h.x - q.x) ** 2 + (h.y - q.y) ** 2 > r * r) continue;
        this.powerups.splice(i, 1);
        this.applyPower(p, q.type);
      }
    }
  }

  applyPower(p, type) {
    const def = POWERUPS[type];
    if (type === 'shield') p.shield = Math.max(p.shield, def.dur);
    else if (type === 'gemrain') {
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; this.spawnGem(p.head.x + Math.cos(a) * 140, p.head.y + Math.sin(a) * 140); }
    } else p.pow[type] = def.dur;
    this.pstats[p.pi].powerups++;
    this.addText(p.head.x, p.head.y - 50, `${def.icon} ${def.name}!`, '#ffffff', 1.6);
    this.burst(p.head.x, p.head.y, def.color, 14);
    this.audio.play('power');
  }

  // Zusammenstoß-Regeln (kinderfreundlich):
  // • Kopf an Kopf: die längere Schlange frisst die kürzere.
  // • Kopf in einen fremden Körper: Ist man länger, frisst man sich durch – der hintere Teil der anderen
  //   Schlange zerfällt zu Futter, ihr Kopf-Teil fährt weiter. Ist man kürzer, prallt man ab wie an einem Stein.
  // • Wird eine Schlange bis kurz hinter den Kopf aufgefressen, ist sie besiegt.
  collide() {
    const ss = this.snakes;
    for (const a of ss) {
      if (!a.alive) continue;
      const h = a.head;
      for (const b of ss) {
        if (b === a || !b.alive || !a.alive) continue;
        if (a.isPlayer && b.isPlayer) continue; // Mitspieler sind Freunde
        const bb = b.bbox;
        if (h.x < bb.x0 - a.r || h.x > bb.x1 + a.r || h.y < bb.y0 - a.r || h.y > bb.y1 + a.r) continue;
        const rr = (a.r + b.r) * 0.78, rr2 = rr * rr;
        const segs = b.segs;
        let hit = -1, best = rr2;
        for (let i = 0; i < segs.length; i++) {
          const dx = h.x - segs[i].x, dy = h.y - segs[i].y, d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; hit = i; }
        }
        if (hit < 0) continue;
        const bigger = a.size > b.size;
        if (hit <= HEAD_ZONE) {
          // Kopf an Kopf
          if (bigger && b.shield <= 0) this.kill(b, a);
          else if (b.size > a.size && a.shield <= 0) this.kill(a, b);
          else this.bounce(a, segs[hit], rr);
        } else if (bigger) {
          if (b.shield <= 0) this.cut(b, hit, a);
        } else {
          this.bounce(a, segs[hit], rr);
        }
      }
    }
  }

  // Kopf aus dem Hindernis schieben und an ihm entlang gleiten lassen
  bounce(s, seg, rr) {
    const h = s.head;
    let nx = h.x - seg.x, ny = h.y - seg.y;
    let d = Math.hypot(nx, ny);
    if (d < 0.01) { nx = -Math.cos(s.angle); ny = -Math.sin(s.angle); d = 1; }
    nx /= d; ny /= d;
    h.x = seg.x + nx * rr; h.y = seg.y + ny * rr;
    let dx = Math.cos(s.angle), dy = Math.sin(s.angle);
    const dot = dx * nx + dy * ny;
    if (dot < 0) {
      dx -= dot * nx * 1.3; dy -= dot * ny * 1.3; // Richtung zur Seite drehen (leicht weg vom Hindernis)
      s.angle = Math.atan2(dy, dx);
      if (!s.isPlayer) { s.targetAngle = s.angle; s.wanderAngle = s.angle; }
    }
    if (s.isPlayer && !s.bumpT) { s.bumpT = 0.4; this.audio.play('click'); }
  }

  // Schlange v ab Segment idx abbeißen: der Schwanz wird zu Futter
  cut(v, idx, eater) {
    if (idx <= MIN_LEFT) return this.kill(v, eater);
    const tail = v.segs.splice(idx);
    v.mass = Math.min(v.mass, idx);
    const cols = v.skin.colors;
    for (let i = 0; i < tail.length; i += 2) {
      if (this.food.length >= GAME.foodMax) break;
      const q = tail[i];
      this.spawnFood(q.x + rand(-8, 8), q.y + rand(-8, 8), {
        dropped: true, value: 1, r: 9, color: cols[Math.floor((idx + i) / v.skin.stripe) % cols.length], life: rand(22, 32),
      });
    }
    if (this.quality === 'high') this.burst(tail[0].x, tail[0].y, cols[0], 8);
    if (eater.isPlayer) {
      this.pstats[eater.pi].score += this.points(eater, 3);
      this.addText(tail[0].x, tail[0].y - 20, 'Schnapp!', '#ffe14d', 1);
      this.audio.play('nibble');
    } else if (v.isPlayer) {
      this.addText(v.head.x, v.head.y - 40, 'Autsch, Schwanz weg!', '#ffd0d0', 1.4);
      this.audio.play('nibble');
    }
  }

  kill(v, killer) {
    v.alive = false;
    const segs = v.segs, cols = v.skin.colors;
    for (let i = 0; i < segs.length; i += 2) {
      if (this.food.length >= GAME.foodMax) break;
      const q = segs[i];
      this.spawnFood(q.x + rand(-8, 8), q.y + rand(-8, 8), {
        dropped: true, value: 1, r: 9, color: cols[Math.floor(i / v.skin.stripe) % cols.length], life: rand(22, 32),
      });
    }
    this.burst(v.head.x, v.head.y, cols[0], 18);
    if (killer) {
      killer.kills++;
      if (killer.isPlayer) {
        const st = this.pstats[killer.pi];
        const bonus = this.points(killer, 10 + Math.floor(v.length / 2));
        st.score += bonus;
        st.kills++;
        this.addText(v.head.x, v.head.y - 30, `+${bonus} Mampf!`, '#ffe14d', 1.6);
        // Belohnung: große besiegte Schlangen lassen Edelsteine fallen
        const drops = v.length >= 80 ? 3 : v.length >= 30 ? 1 : 0;
        for (let g = 0; g < drops; g++) this.spawnGem(v.head.x + rand(-30, 30), v.head.y + rand(-30, 30));
        this.audio.play('gulp');
      } else if (v.isPlayer) {
        this.killerName = killer.name;
      }
    }
    if (v.isPlayer) {
      this.audio.play('lose');
      if (this.multi) {
        this.playerRespawn[v.pi] = RESPAWN_TIME;
      } else {
        this.over = true;
        this.endTimer = 1.6;
        this.o.music?.stop();
      }
    } else {
      this.respawns.push(rand(2, 4));
    }
  }

  burst(x, y, color, n) {
    if (this.quality !== 'high') n = Math.ceil(n / 3);
    for (let i = 0; i < n && this.particles.length < 220; i++) {
      const a = Math.random() * 6.28, sp = rand(60, 220);
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.4, 0.8), max: 0.8, color, size: rand(6, 12) });
    }
  }

  addText(x, y, text, color, life) {
    this.texts.push({ x, y, text, color, life, max: life });
  }

  // Meldung über dem Kopf eines Spielers (z. B. "Erfolg geschafft!")
  notify(pi, text, color = '#ffe14d', k = 0) {
    const p = this.players[pi];
    if (p) this.addText(p.head.x, p.head.y - 80 - k * 30, text, color, 3 + k * 0.3);
  }

  // ---------- HUD ----------
  updateHud() {
    const h = this.hud;
    this.players.forEach((p, i) => {
      const el = h.stats[i], st = this.pstats[i];
      el.score.textContent = st.score;
      el.length.textContent = p.alive ? p.length : st.maxLength;
      el.gems.textContent = this.pdefs[i].profile.progress.gems;
      // aktive Power-ups mit Restzeit
      const act = [];
      for (const k in p.pow) if (p.pow[k] > 0) act.push([POWERUPS[k].icon, Math.ceil(p.pow[k])]);
      if (p.alive && p.shield > 0.5) act.push(['🛡️', Math.ceil(p.shield)]);
      const html = act.map(([ic, t]) => `<span>${ic}<b>${t}</b></span>`).join('');
      if (el.lastPow !== html) { el.pow.innerHTML = html; el.lastPow = html; }
    });
    if (this.multi) {
      const t = Math.ceil(this.timeLeft), m = Math.floor(t / 60), s = String(t % 60).padStart(2, '0');
      h.timer.textContent = `${this.completed ? '🏆' : '⏱'} ${m}:${s}`;
      h.timer.classList.toggle('hurry', t <= 15);
      return;
    }
    if (h.finale) {
      const on = this.completed && (this.finale > 0 || this.over);
      if (h.finale.hidden === on) h.finale.hidden = !on;
      if (on) {
        const t = Math.ceil(this.finale), txt = `🏆 Ziel erreicht! Runde endet in ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
        if (h.finale.textContent !== txt) h.finale.textContent = txt;
        h.finale.classList.toggle('hurry', t <= 10);
      }
    }
    const p = this.player;
    const alive = this.snakes.filter((s) => s.alive).sort((a, b) => b.length - a.length);
    const rank = alive.indexOf(p);
    const rows = alive.slice(0, 5).map((s, i) => [i + 1, s]);
    if (rank >= 5) rows.push([rank + 1, p]);
    const html = rows.map(([i, s]) =>
      `<li class="${s.isPlayer ? 'me' : ''}"><b>${i}</b><i style="background:${s.skin.colors[0]}"></i><span>${esc(s.name)}</span><em>${s.length}</em></li>`).join('');
    if (html !== this.lastBoard) { h.board.innerHTML = html; this.lastBoard = html; }
  }

  drawMinimap() {
    const c = this.hud.mini, x = c.getContext('2d');
    const S = c.width, half = GAME.arena / 2, k = S / GAME.arena;
    const ref = this.refPlayer();
    x.clearRect(0, 0, S, S);
    x.fillStyle = 'rgba(20,60,20,0.45)';
    x.beginPath(); x.roundRect ? x.roundRect(0, 0, S, S, S * 0.12) : x.rect(0, 0, S, S); x.fill();
    for (const q of this.powerups) {
      x.fillStyle = POWERUPS[q.type].color;
      x.fillRect((q.x + half) * k - 3, (q.y + half) * k - 3, 6, 6);
    }
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const px = (s.head.x + half) * k, py = (s.head.y + half) * k;
      const r = s.isPlayer ? 6 : 2.5 + Math.min(4, s.length / 60);
      x.fillStyle = s.isPlayer ? '#ffffff' : s.size > ref.size ? '#ff5d5d' : s.size === ref.size ? '#ffffff' : '#ffe14d';
      x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill();
      if (s.isPlayer) { x.strokeStyle = s.pi ? '#3a86ff' : '#2b9a3b'; x.lineWidth = 3; x.stroke(); }
    }
  }

  // ---------- Zeichnen ----------
  render() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.world.outside;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.views || !this.players.length) return;
    this.views.forEach((v, i) => this.renderView(i, v));
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.multi) {
      ctx.fillStyle = '#ffffff';
      const v = this.views[1];
      if (v.x > 0) ctx.fillRect(v.x - 2, 0, 4, this.cssH); else ctx.fillRect(0, v.y - 2, this.cssW, 4);
    }
    // Joysticks
    for (const inp of this.inputs) {
      const j = inp.joy;
      if (!j || inp.mode !== 'joystick') continue;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(j.ox, j.oy, 62, 0, 6.29); ctx.fill(); ctx.stroke();
      let dx = j.x - j.ox, dy = j.y - j.oy; const d = Math.hypot(dx, dy);
      if (d > 62) { dx = dx / d * 62; dy = dy / d * 62; }
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(j.ox + dx, j.oy + dy, 28, 0, 6.29); ctx.fill();
    }
  }

  renderView(vi, view) {
    const ctx = this.ctx, dpr = this.dpr;
    const cam = this.cams[vi];
    const W = view.w, H = view.h, ox = view.x, oy = view.y;
    const sc = view.base * cam.zoom;
    const cx = cam.x, cy = cam.y;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath(); ctx.rect(ox, oy, W, H); ctx.clip();
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox + W / 2 - cx * sc), dpr * (oy + H / 2 - cy * sc));

    const vx0 = cx - W / 2 / sc, vx1 = cx + W / 2 / sc, vy0 = cy - H / 2 / sc, vy1 = cy + H / 2 / sc;
    const half = GAME.arena / 2;
    const gx0 = Math.max(vx0, -half), gx1 = Math.min(vx1, half), gy0 = Math.max(vy0, -half), gy1 = Math.min(vy1, half);
    if (gx1 > gx0 && gy1 > gy0) { ctx.fillStyle = this.pattern; ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0); }

    // Zaun / Hecke am Rand
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this.world.fence; ctx.lineWidth = 34;
    ctx.strokeRect(-half - 17, -half - 17, GAME.arena + 34, GAME.arena + 34);
    ctx.strokeStyle = this.world.fenceDash || 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5;
    ctx.setLineDash([26, 22]);
    ctx.strokeRect(-half - 17, -half - 17, GAME.arena + 34, GAME.arena + 34);
    ctx.setLineDash([]);

    const inView = (x, y, m) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;
    const t = this.time;

    const bob = this.world.bob || [];
    for (const d of this.decor) {
      if (!inView(d.x, d.y, d.s)) continue;
      const by = bob.includes(d.type) ? Math.sin(t * 2 + d.x) * 8 : 0;
      ctx.drawImage(SP.decor(d.type, this.world), d.x - d.s / 2, d.y - d.s / 2 + by, d.s, d.s);
    }

    // Futter und Edelsteine
    const gemImg = SP.gem();
    for (const f of this.food) {
      if (!inView(f.x, f.y, 30)) continue;
      const pulse = 1 + Math.sin(t * 4 + f.phase) * 0.12;
      if (f.gem) {
        const s = 40 * pulse;
        ctx.drawImage(gemImg, f.x - s / 2, f.y - s / 2 + Math.sin(t * 3 + f.phase) * 3, s, s);
      } else if (!f.dropped && f.value >= 3 && this.world.bigFood) {
        const s = f.r * 4.2 * pulse;
        ctx.drawImage(SP.bigFood(this.world.bigFood), f.x - s / 2, f.y - s / 2, s, s);
      } else {
        const s = f.r * 3.4 * pulse;
        if (f.dropped && f.life < 3) ctx.globalAlpha = Math.max(0, f.life / 3);
        ctx.drawImage(SP.orb(f.color), f.x - s / 2, f.y - s / 2, s, s);
        ctx.globalAlpha = 1;
      }
    }

    // Power-ups: schwebende Blasen
    for (const q of this.powerups) {
      if (!inView(q.x, q.y, 50)) continue;
      const s = 62 + Math.sin(t * 3 + q.phase) * 5;
      ctx.drawImage(SP.powerBubble(POWERUPS[q.type]), q.x - s / 2, q.y - s / 2 + Math.sin(t * 2 + q.phase) * 6, s, s);
    }

    // Schlangen: kleine zuerst, Spieler ganz oben
    const order = this.snakes.filter((s) => s.alive).sort((a, b) => (a.isPlayer - b.isPlayer) || (a.length - b.length));
    for (const s of order) this.drawSnake(s, inView);

    for (const q of this.particles) {
      if (!inView(q.x, q.y, 20)) continue;
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      if (q.shape === 'bubble') {
        ctx.strokeStyle = q.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.size / 2, 0, 6.29); ctx.stroke();
      } else if (q.shape === 'snow') {
        ctx.strokeStyle = q.color; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const an = k * 1.047 + q.life * 2, c = Math.cos(an) * q.size / 2, d = Math.sin(an) * q.size / 2;
          ctx.moveTo(q.x - c, q.y - d); ctx.lineTo(q.x + c, q.y + d);
        }
        ctx.stroke();
      } else {
        ctx.drawImage(SP.ball(q.color, 32), q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
      }
    }
    ctx.globalAlpha = 1;

    // ---- Bildschirm-Koordinaten dieser Ansicht: Stimmung, Namen, Texte ----
    ctx.setTransform(dpr, 0, 0, dpr, dpr * ox, dpr * oy);
    this.drawAmbient(ctx, W, H, sc, view, cam);
    if (this.world.vignette && this.quality === 'high') ctx.drawImage(SP.vignette(this.world.vignette), 0, 0, W, H);
    const toS = (x, y) => [(x - cx) * sc + W / 2, (y - cy) * sc + H / 2];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const ref = this.players[vi];
    if (this.settings.showNames) {
      ctx.font = '700 13px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      for (const s of order) {
        if (!inView(s.head.x, s.head.y, 60)) continue;
        const [x, y] = toS(s.head.x, s.head.y - s.r - 18 - (s.skin.acc ? s.r * 0.9 : 0));
        const label = `${s.name} · ${s.length}${s.giant ? ' 👑' : ''}`;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.strokeText(label, x, y);
        ctx.fillStyle = s.isPlayer ? '#ffffff' : s.size > ref.size ? '#ffd0d0' : s.size === ref.size ? '#ffffff' : '#fff6b0';
        ctx.fillText(label, x, y);
      }
    }
    ctx.font = '800 22px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    for (const tx of this.texts) {
      if (!inView(tx.x, tx.y, 200)) continue;
      const [x, y] = toS(tx.x, tx.y);
      ctx.globalAlpha = Math.min(1, tx.life / tx.max * 2);
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.strokeText(tx.text, x, y);
      ctx.fillStyle = tx.color; ctx.fillText(tx.text, x, y);
    }
    ctx.globalAlpha = 1;

    // Wartezeit nach Zusammenstoß (2 Spieler)
    if (this.multi && !ref.alive && !this.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.font = '900 30px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`Gleich bist du wieder da … ${Math.ceil(Math.max(0, this.playerRespawn[vi]))}`, W / 2, H / 2);
    }

    const [hx, hy] = toS(ref.head.x, ref.head.y);
    this.inputs[vi].headScreen.x = ox + hx; this.inputs[vi].headScreen.y = oy + hy;
    ctx.restore();
  }

  // Wetter/Stimmung: Schneeflocken, Glühwürmchen, Blütenblätter, Schmetterlinge.
  // Bildschirmkoordinaten + leichte Parallaxe – sehr günstig zu zeichnen.
  drawAmbient(ctx, W, H, sc, view, cam) {
    const type = this.world.ambient;
    if (!type) return;
    const want = { snow: 70, fireflies: 22, petals: 18, leaves: 14, butterflies: 6 }[type] * (this.quality === 'high' ? 1 : 0.5) * (this.multi ? 0.6 : 1) | 0;
    const a = view.amb || (view.amb = []);
    while (a.length < want) a.push({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random(), ph: Math.random() * 6.28 });
    if (a.length > want) a.length = want;
    const dx = view.ambCam ? (cam.x - view.ambCam.x) * sc : 0, dy = view.ambCam ? (cam.y - view.ambCam.y) * sc : 0;
    view.ambCam = { x: cam.x, y: cam.y };
    const t = this.time, dt = Math.min(0.05, Math.max(0, t - (view.ambT ?? t))); view.ambT = t;
    for (const q of a) {
      q.x -= dx * 0.6 * q.s; q.y -= dy * 0.6 * q.s;
      if (type === 'snow') { q.y += 40 * q.s * dt; q.x += Math.sin(t + q.ph) * 15 * dt; }
      else if (type === 'fireflies') { q.x += Math.cos(t * 0.7 + q.ph) * 20 * dt; q.y += Math.sin(t * 0.9 + q.ph) * 20 * dt; }
      else if (type === 'petals' || type === 'leaves') { q.y += 25 * q.s * dt; q.x += 30 * dt; }
      else { q.x += Math.cos(t * 0.5 + q.ph) * 40 * dt; q.y += Math.sin(t * 0.8 + q.ph) * 30 * dt; }
      q.x = ((q.x % (W + 40)) + W + 40) % (W + 40); q.y = ((q.y % (H + 40)) + H + 40) % (H + 40);
      const x = q.x - 20, y = q.y - 20;
      if (type === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = 'rgba(110,150,200,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 2 + q.s * 2, 0, 6.29); ctx.fill(); ctx.stroke();
      } else if (type === 'fireflies') {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + q.ph));
        ctx.drawImage(SP.orb('#d9ff6b', 32), x - 9, y - 9, 18, 18);
        ctx.globalAlpha = 1;
      } else if (type === 'petals') {
        ctx.fillStyle = q.ph > 3 ? 'rgba(255,170,210,0.85)' : 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.ellipse(x, y, 5 * q.s + 2, 2.5 * q.s + 1, t * 2 + q.ph, 0, 6.29); ctx.fill();
      } else if (type === 'leaves') {
        ctx.fillStyle = ['#e8343b', '#ff8a1f', '#ffd23f'][(q.ph * 10 | 0) % 3];
        ctx.beginPath(); ctx.ellipse(x, y, 7 * q.s + 3, 3.5 * q.s + 1.5, t * 1.5 + q.ph, 0, 6.29); ctx.fill();
      } else {
        const flap = Math.abs(Math.sin(t * 10 + q.ph)) * 6 + 2;
        ctx.fillStyle = ['#ff8fb6', '#ffe066', '#9fd8ff'][(q.ph * 10 | 0) % 3];
        ctx.beginPath(); ctx.ellipse(x - flap / 2, y, flap / 2 + 1, 5, 0, 0, 6.29); ctx.ellipse(x + flap / 2, y, flap / 2 + 1, 5, 0, 0, 6.29); ctx.fill();
      }
    }
  }

  drawSnake(s, inView) {
    const ctx = this.ctx, segs = s.segs, n = segs.length, r = s.r;
    const size = r * 2.15;

    if (this.quality === 'high') {
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = r * 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(segs[0].x + 5, segs[0].y + 8);
      for (let i = 2; i < n; i += 2) ctx.lineTo(segs[i].x + 5, segs[i].y + 8);
      ctx.stroke();
    }

    // Magnet: sichtbarer Anziehungsring
    if (s.pow && s.pow.magnet > 0) {
      ctx.strokeStyle = 'rgba(255,93,115,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.arc(segs[0].x, segs[0].y, (s.r * 2.5 + 40) * 3.2 * (0.9 + 0.1 * Math.sin(this.time * 6)), 0, 6.29); ctx.stroke();
      ctx.setLineDash([]);
    }

    const blink = s.shield > 0 && s.shield < 2 && Math.floor(this.time * 8) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.6;
    FX.drawBody(ctx, segs, r, s.skin, this.time, inView);
    ctx.globalAlpha = 1;
    FX.drawOverlay(ctx, segs, r, s.skin, this.time, inView, this.quality);

    const h = segs[0];
    if (!inView(h.x, h.y, size * 2)) return;
    const a = s.angle, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx;

    // Zunge beim Sprinten
    if (s.boosting && s.skin.shape !== 'truck') {
      const tx = h.x + dx * r * 1.25, ty = h.y + dy * r * 1.25;
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = r * 0.18; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(h.x + dx * r * 0.8, h.y + dy * r * 0.8); ctx.lineTo(tx, ty);
      ctx.lineTo(tx + dx * r * 0.35 + px * r * 0.25, ty + dy * r * 0.35 + py * r * 0.25);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + dx * r * 0.35 - px * r * 0.25, ty + dy * r * 0.35 - py * r * 0.25);
      ctx.stroke();
    }
    FX.drawHead(ctx, h, a, s.targetAngle, r, s.skin);
    FX.drawAccessory(ctx, h, r, s.skin, this.time);
    if (s.shield > 0) {
      ctx.strokeStyle = 'rgba(150,230,255,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(h.x, h.y, r * 1.9, 0, 6.29); ctx.stroke();
    }
    // Spieler-Markierung im Zwei-Spieler-Modus
    if (this.multi && s.isPlayer) {
      ctx.fillStyle = s.pi ? '#3a86ff' : '#2fbf52';
      ctx.beginPath(); ctx.moveTo(h.x - 9, h.y + r * 1.6); ctx.lineTo(h.x + 9, h.y + r * 1.6); ctx.lineTo(h.x, h.y + r * 1.6 + 12); ctx.fill();
    }
  }

  destroy() {
    this.pause();
    this.o.music?.stop();
    for (const inp of this.inputs) inp.destroy();
    window.removeEventListener('resize', this.onResize);
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
