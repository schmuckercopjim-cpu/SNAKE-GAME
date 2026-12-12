// Spiel-Engine: Spielschleife, Kollisionen, Futter, Kamera und Zeichnen.
import { GAME, DIFFICULTY, SKINS, ENEMY_NAMES } from '../config.js';
import { Snake } from './snake.js';
import { updateAI } from './ai.js';
import { Input } from './input.js';
import * as SP from './sprites.js';
import * as FX from './skinfx.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class Game {
  constructor(opts) {
    this.o = opts;
    this.canvas = opts.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.world = opts.world;
    this.settings = opts.settings;
    this.audio = opts.audio;
    this.diff = DIFFICULTY[this.settings.difficulty] || DIFFICULTY.normal;
    this.hud = opts.hud;

    this.food = [];
    this.gemCount = 0;
    this.snakes = [];
    this.particles = [];
    this.texts = [];
    this.decor = [];
    this.respawns = [];
    this.time = 0;
    this.running = false;
    this.over = false;
    this.endTimer = 0;
    this.cam = { x: 0, y: 0, zoom: 1 };
    this.stats = { score: 0, gems: 0, food: 0, kills: 0, maxLength: 0, seconds: 0 };
    this.saveTimer = 0;
    this.hudTimer = 0;
    this.miniTimer = 0;
    this.lastEnergy = -1;

    // Qualität: 'auto' startet hübsch und schaltet bei Ruckeln auf "sparsam"
    this.quality = this.settings.quality === 'sparsam' ? 'low' : 'high';
    this.fpsAcc = 0; this.fpsFrames = 0;

    this.input = new Input(this.canvas, this.hud.boost, this.settings);
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.frame = this.frame.bind(this);
  }

  // ---------- Aufbau ----------
  // snap: gespeicherter Rundenstand zum Fortsetzen (optional)
  start(snap) {
    let restored = false;
    if (snap) {
      try { this.restore(snap); restored = true; } catch (e) {
        console.warn('Runde konnte nicht wiederhergestellt werden – neue Runde', e);
        this.food = []; this.gemCount = 0; this.snakes = []; this.decor = []; this.respawns = [];
        this.stats = { score: 0, gems: 0, food: 0, kills: 0, maxLength: 0, seconds: 0 };
        this.time = 0;
      }
    }
    this.restored = restored;
    if (!restored) this.setupFresh();
    this.cam.x = this.player.head.x; this.cam.y = this.player.head.y;
    this.resize();
    this.addText(this.player.head.x, this.player.head.y - 60, restored ? 'Weiter geht’s!' : 'Los geht’s!', '#ffffff', 2);
    this.resume();
  }

  setupFresh() {
    const half = GAME.arena / 2;
    for (let i = 0; i < 70; i++) {
      this.decor.push({ x: rand(-half + 80, half - 80), y: rand(-half + 80, half - 80), type: pick(this.world.decor), s: rand(70, 130) });
    }
    for (let i = 0; i < GAME.foodTarget; i++) this.spawnFood();
    for (let i = 0; i < GAME.gemTarget; i++) this.spawnGem();

    this.player = new Snake({
      x: 0, y: 0, angle: -Math.PI / 2, skin: this.o.skin, name: this.o.profile.name,
      isPlayer: true, shield: GAME.playerShield,
    });
    this.snakes.push(this.player);
    for (let i = 0; i < GAME.enemyCount; i++) this.spawnEnemy(true);
  }

  // ---------- Schnappschuss (Runde fortsetzen) ----------
  // Kompakt: Koordinaten werden gerundet, Segmente als flache Zahlenliste gespeichert.
  snapshot() {
    if (this.over || !this.player.alive) return null;
    const R = Math.round;
    const snake = (s) => ({
      n: s.name, k: s.skin.id, m: +s.mass.toFixed(1), a: +s.angle.toFixed(3), e: +s.energy.toFixed(2),
      ki: s.kills, sh: +Math.max(0, s.shield).toFixed(1), g: s.segs.flatMap((p) => [R(p.x), R(p.y)]),
    });
    return {
      v: 1, savedAt: Date.now(), world: this.world.id, time: +this.time.toFixed(1),
      stats: { ...this.stats },
      player: snake(this.player),
      enemies: this.snakes.filter((s) => s.alive && !s.isPlayer).map(snake),
      respawns: this.respawns.length,
      food: this.food.map((f) => (f.gem ? [R(f.x), R(f.y), 'g'] : [R(f.x), R(f.y), f.value, f.r, f.color, f.dropped ? Math.max(1, R(f.life)) : 0])),
      decor: this.decor.map((d) => [R(d.x), R(d.y), d.type, R(d.s)]),
    };
  }

  restore(s) {
    if (!s || s.v !== 1 || !s.player || !Array.isArray(s.player.g) || s.player.g.length < 6) throw new Error('ungültig');
    const half = GAME.arena / 2;
    const clamp = (v) => Math.max(-half, Math.min(half, +v || 0));
    const make = (d, isPlayer) => {
      const g = d.g;
      const sn = new Snake({
        x: clamp(g[0]), y: clamp(g[1]), angle: +d.a || 0, mass: Math.max(3, Math.min(GAME.maxMass, +d.m || GAME.startMass)),
        skin: isPlayer ? this.o.skin : (SKINS.find((k) => k.id === d.k) || SKINS[1]),
        name: isPlayer ? this.o.profile.name : String(d.n || 'Schlange').slice(0, 20),
        isPlayer, shield: isPlayer ? GAME.playerShield : Math.max(+d.sh || 0, 0.5),
        speedFactor: isPlayer ? 1 : this.diff.speed,
      });
      sn.segs = [];
      for (let i = 0; i + 1 < g.length; i += 2) sn.segs.push({ x: clamp(g[i]), y: clamp(g[i + 1]) });
      sn.energy = Math.min(1, Math.max(0, +d.e || 1));
      sn.kills = +d.ki || 0;
      sn.targetAngle = sn.angle;
      return sn;
    };
    this.player = make(s.player, true);
    this.snakes = [this.player, ...(s.enemies || []).filter((d) => Array.isArray(d.g) && d.g.length >= 6).map((d) => make(d, false))];
    for (let i = this.snakes.length - 1; i < GAME.enemyCount; i++) this.respawns.push(rand(1, 3));
    for (const f of s.food || []) {
      if (f[2] === 'g') { this.food.push({ x: clamp(f[0]), y: clamp(f[1]), value: 0, r: 13, phase: Math.random() * 6.28, life: Infinity, gem: true }); this.gemCount++; }
      else this.spawnFood(clamp(f[0]), clamp(f[1]), { value: +f[2] || 1, r: +f[3] || 7, color: /^#[0-9a-f]{6}$/i.test(f[4]) ? f[4] : this.world.food[0], dropped: f[5] > 0, life: f[5] > 0 ? f[5] : Infinity });
    }
    this.decor = (s.decor || []).filter((d) => this.world.decor.includes(d[2])).map((d) => ({ x: +d[0], y: +d[1], type: d[2], s: +d[3] || 100 }));
    const st = s.stats || {};
    for (const k of Object.keys(this.stats)) this.stats[k] = +st[k] || 0;
    this.time = +s.time || 0;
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

  spawnGem() {
    const half = GAME.arena / 2 - 80;
    this.food.push({ x: rand(-half, half), y: rand(-half, half), value: 0, r: 13, phase: Math.random() * 6.28, life: Infinity, gem: true });
    this.gemCount = (this.gemCount || 0) + 1;
  }

  spawnEnemy(initial) {
    const half = GAME.arena / 2 - 200;
    const p = this.player;
    let x = 0, y = 0;
    for (let t = 0; t < 30; t++) {
      x = rand(-half, half); y = rand(-half, half);
      const far = Math.hypot(x - p.head.x, y - p.head.y) > (initial ? 600 : 900);
      if (far && this.snakes.every((s) => !s.alive || Math.hypot(s.head.x - x, s.head.y - y) > 250)) break;
    }
    // Größe relativ zum Spieler, damit es immer Beute und Gefahr gibt
    const smaller = this.snakes.filter((s) => !s.isPlayer && s.alive && s.length < p.length).length;
    let f = rand(this.diff.sizeMin, this.diff.sizeMax);
    if (smaller < 3) f = rand(0.4, 0.85);
    const mass = Math.max(8, Math.min(380, Math.round(p.mass * f)));
    const used = new Set(this.snakes.filter((s) => s.alive).map((s) => s.name));
    const name = pick(ENEMY_NAMES.filter((n) => !used.has(n))) || 'Schlange';
    const skin = pick(SKINS.filter((s) => s.id !== this.o.skin.id));
    this.snakes.push(new Snake({ x, y, angle: rand(-3.14, 3.14), mass, skin, name, shield: GAME.enemyShield, speedFactor: this.diff.speed }));
  }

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
    this.baseScale = Math.min(W, H) / 620;
    if (!this.running) this.render();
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
    const p = this.player;

    if (p.alive) {
      this.input.poll();
      if (this.input.angle !== null) p.targetAngle = this.input.angle;
      p.boost = this.input.boost;
      this.stats.seconds += dt;
    }
    for (const s of this.snakes) if (s.alive && !s.isPlayer) updateAI(s, this, dt, this.diff);
    for (const s of this.snakes) if (s.alive) s.update(dt);

    this.eat(dt);
    this.collide();

    // Futter auffüllen, liegengebliebenes Futter verschwindet langsam
    for (let i = this.food.length - 1; i >= 0; i--) {
      const f = this.food[i];
      if (f.dropped && (f.life -= dt) <= 0) this.removeFood(i);
    }
    let spawn = 6;
    while (this.food.length - this.gemCount < GAME.foodTarget && spawn-- > 0) this.spawnFood();
    if (this.gemCount < GAME.gemTarget && Math.random() < dt * 0.5) this.spawnGem();

    for (let i = this.respawns.length - 1; i >= 0; i--) {
      if ((this.respawns[i] -= dt) <= 0) { this.respawns.splice(i, 1); this.spawnEnemy(false); }
    }
    if (this.snakes.length > 24) this.snakes = this.snakes.filter((s) => s.alive);

    // Spuren der Skins (Funken, Blasen, Schnee) – nur für Schlangen in der Nähe
    const v = this.view;
    for (const sn of this.snakes) {
      if (!sn.alive || !sn.skin.trail || !v) continue;
      if (!sn.isPlayer && (this.quality !== 'high' || sn.head.x < v.vx0 - 100 || sn.head.x > v.vx1 + 100 || sn.head.y < v.vy0 - 100 || sn.head.y > v.vy1 + 100)) continue;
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
      if (q.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt; t.y -= 40 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    // Kamera
    const k = Math.min(1, dt * 7);
    this.cam.x += (p.head.x - this.cam.x) * k;
    this.cam.y += (p.head.y - this.cam.y) * k;
    const zt = 1 / (1 + (p.r - 10) / 28);
    this.cam.zoom += (zt - this.cam.zoom) * Math.min(1, dt * 2);

    if (p.alive) this.stats.maxLength = Math.max(this.stats.maxLength, p.length);

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.25; this.updateHud(); }
    this.miniTimer -= dt;
    if (this.miniTimer <= 0) { this.miniTimer = 0.2; this.drawMinimap(); }
    if (Math.abs(p.energy - this.lastEnergy) > 0.01) {
      this.lastEnergy = p.energy;
      this.hud.boost.style.setProperty('--e', p.energy.toFixed(2));
    }

    this.saveTimer += dt;
    if (this.saveTimer >= GAME.autosaveEvery) { this.saveTimer = 0; this.o.onProgress?.(this.stats); }

    if (this.over) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) { this.pause(); this.o.onEnd?.(this.stats); }
    }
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
      const magR = s.r * 2.5 + 40;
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
          const m = Math.min(d, 320 * dt) / d;
          f.x += dx * m; f.y += dy * m;
        }
      }
    }
  }

  consume(s, f) {
    if (f.gem) {
      s.grow(2);
      if (s.isPlayer) {
        this.stats.gems++; this.stats.score += 5;
        this.o.onGem?.();
        this.addText(f.x, f.y - 20, '+1 💎', '#bff6ff', 1.2);
        this.burst(f.x, f.y, '#7ff3ff', 10);
        this.audio.play('gem');
      }
      return;
    }
    s.grow(f.value);
    if (s.isPlayer) {
      this.stats.score += f.value;
      this.stats.food += f.value;
      this.audio.play('eat');
      if (f.value >= 3 && this.quality === 'high') this.burst(f.x, f.y, f.color, 5);
    }
  }

  collide() {
    const ss = this.snakes;
    for (const a of ss) {
      if (!a.alive) continue;
      const h = a.head;
      for (const b of ss) {
        if (b === a || !b.alive) continue;
        const bb = b.bbox;
        if (h.x < bb.x0 - a.r || h.x > bb.x1 + a.r || h.y < bb.y0 - a.r || h.y > bb.y1 + a.r) continue;
        const rr = (a.r + b.r) * 0.78, rr2 = rr * rr;
        let hit = false;
        const segs = b.segs;
        for (let i = 0; i < segs.length; i++) {
          const dx = h.x - segs[i].x, dy = h.y - segs[i].y;
          if (dx * dx + dy * dy < rr2) { hit = true; break; }
        }
        if (!hit) continue;
        // Clash-Regel: die längere Schlange gewinnt, die kürzere zerfällt zu Futter
        if (a.length > b.length) {
          if (b.shield <= 0) this.kill(b, a);
        } else if (a.shield <= 0) {
          this.kill(a, b);
          break;
        }
      }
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
        const bonus = 10 + Math.floor(v.length / 2);
        this.stats.score += bonus;
        this.stats.kills++;
        this.addText(v.head.x, v.head.y - 30, `+${bonus} Mampf!`, '#ffe14d', 1.6);
        // Belohnung: große besiegte Schlangen lassen Edelsteine fallen
        const drops = v.length >= 80 ? 3 : v.length >= 30 ? 1 : 0;
        for (let g = 0; g < drops; g++) {
          this.food.push({ x: v.head.x + rand(-30, 30), y: v.head.y + rand(-30, 30), value: 0, r: 13, phase: Math.random() * 6.28, life: Infinity, gem: true });
          this.gemCount++;
        }
        this.audio.play('gulp');
      } else if (v.isPlayer) {
        this.killerName = killer.name;
      }
    }
    if (v.isPlayer) {
      this.over = true;
      this.endTimer = 1.6;
      this.audio.play('lose');
      this.o.music?.stop();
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

  // ---------- HUD ----------
  updateHud() {
    const p = this.player, h = this.hud;
    h.score.textContent = this.stats.score;
    h.length.textContent = p.alive ? p.length : this.stats.maxLength;
    h.gems.textContent = this.o.profile.progress.gems;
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
    x.clearRect(0, 0, S, S);
    x.fillStyle = 'rgba(20,60,20,0.45)';
    x.beginPath(); x.roundRect ? x.roundRect(0, 0, S, S, S * 0.12) : x.rect(0, 0, S, S); x.fill();
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const px = (s.head.x + half) * k, py = (s.head.y + half) * k;
      const r = s.isPlayer ? 5 : 2.5 + Math.min(4, s.length / 60);
      x.fillStyle = s.isPlayer ? '#ffffff' : s.length > this.player.length ? '#ff5d5d' : '#ffe14d';
      x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill();
      if (s.isPlayer) { x.strokeStyle = '#2b7a2b'; x.lineWidth = 2; x.stroke(); }
    }
  }

  // ---------- Zeichnen ----------
  render() {
    const ctx = this.ctx, W = this.cssW, H = this.cssH, dpr = this.dpr;
    const sc = this.baseScale * this.cam.zoom;
    this.sc = sc;
    const cx = this.cam.x, cy = this.cam.y;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.world.outside;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (W / 2 - cx * sc), dpr * (H / 2 - cy * sc));

    const vx0 = cx - W / 2 / sc, vx1 = cx + W / 2 / sc, vy0 = cy - H / 2 / sc, vy1 = cy + H / 2 / sc;
    this.view = { vx0, vx1, vy0, vy1 };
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

    const bob = this.world.bob || [];
    for (const d of this.decor) {
      if (!inView(d.x, d.y, d.s)) continue;
      const oy = bob.includes(d.type) ? Math.sin(this.time * 2 + d.x) * 8 : 0;
      ctx.drawImage(SP.decor(d.type, this.world), d.x - d.s / 2, d.y - d.s / 2 + oy, d.s, d.s);
    }

    // Futter und Edelsteine
    const t = this.time;
    const gemImg = SP.gem();
    for (const f of this.food) {
      if (!inView(f.x, f.y, 30)) continue;
      const pulse = 1 + Math.sin(t * 4 + f.phase) * 0.12;
      if (f.gem) {
        const s = 40 * pulse;
        ctx.drawImage(gemImg, f.x - s / 2, f.y - s / 2 + Math.sin(t * 3 + f.phase) * 3, s, s);
      } else {
        if (!f.dropped && f.value >= 3 && this.world.bigFood) {
          const s = f.r * 4.2 * pulse;
          ctx.drawImage(SP.bigFood(this.world.bigFood), f.x - s / 2, f.y - s / 2, s, s);
          continue;
        }
        const s = f.r * 3.4 * pulse;
        if (f.dropped && f.life < 3) ctx.globalAlpha = Math.max(0, f.life / 3);
        ctx.drawImage(SP.orb(f.color), f.x - s / 2, f.y - s / 2, s, s);
        ctx.globalAlpha = 1;
      }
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

    // ---- Bildschirm-Koordinaten: Stimmung, Namen, Texte, Joystick ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawAmbient(ctx, W, H, sc);
    if (this.world.vignette && this.quality === 'high') ctx.drawImage(SP.vignette(this.world.vignette), 0, 0, W, H);
    const toS = (x, y) => [(x - cx) * sc + W / 2, (y - cy) * sc + H / 2];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (this.settings.showNames) {
      ctx.font = '700 13px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
      for (const s of order) {
        if (!inView(s.head.x, s.head.y, 60)) continue;
        const [x, y] = toS(s.head.x, s.head.y - s.r - 18);
        const label = s.isPlayer ? `${s.name} · ${s.length}` : `${s.name} · ${s.length}`;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.strokeText(label, x, y);
        ctx.fillStyle = s.isPlayer ? '#ffffff' : s.length > this.player.length ? '#ffd0d0' : '#fff6b0';
        ctx.fillText(label, x, y);
      }
    }
    ctx.font = '800 22px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    for (const tx of this.texts) {
      const [x, y] = toS(tx.x, tx.y);
      ctx.globalAlpha = Math.min(1, tx.life / tx.max * 2);
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.strokeText(tx.text, x, y);
      ctx.fillStyle = tx.color; ctx.fillText(tx.text, x, y);
    }
    ctx.globalAlpha = 1;

    const ph = this.player.head;
    const [hx, hy] = toS(ph.x, ph.y);
    this.input.headScreen.x = hx; this.input.headScreen.y = hy;

    const j = this.input.joy;
    if (j && this.input.mode === 'joystick') {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(j.ox, j.oy, 62, 0, 6.29); ctx.fill(); ctx.stroke();
      let dx = j.x - j.ox, dy = j.y - j.oy; const d = Math.hypot(dx, dy);
      if (d > 62) { dx = dx / d * 62; dy = dy / d * 62; }
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(j.ox + dx, j.oy + dy, 28, 0, 6.29); ctx.fill();
    }
  }

  // Wetter/Stimmung: Schneeflocken, Glühwürmchen, Blütenblätter, Schmetterlinge.
  // Bildschirmkoordinaten + leichte Parallaxe – sehr günstig zu zeichnen.
  drawAmbient(ctx, W, H, sc) {
    const type = this.world.ambient;
    if (!type) return;
    const want = { snow: 70, fireflies: 22, petals: 18, butterflies: 6 }[type] * (this.quality === 'high' ? 1 : 0.5) | 0;
    const a = this.amb || (this.amb = []);
    while (a.length < want) a.push({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random(), ph: Math.random() * 6.28 });
    if (a.length > want) a.length = want;
    const dx = this.ambCam ? (this.cam.x - this.ambCam.x) * sc : 0, dy = this.ambCam ? (this.cam.y - this.ambCam.y) * sc : 0;
    this.ambCam = { x: this.cam.x, y: this.cam.y };
    const t = this.time, dt = Math.min(0.05, t - (this.ambT ?? t)); this.ambT = t;
    for (const q of a) {
      q.x -= dx * 0.6 * q.s; q.y -= dy * 0.6 * q.s;
      if (type === 'snow') { q.y += 40 * q.s * dt; q.x += Math.sin(t + q.ph) * 15 * dt; }
      else if (type === 'fireflies') { q.x += Math.cos(t * 0.7 + q.ph) * 20 * dt; q.y += Math.sin(t * 0.9 + q.ph) * 20 * dt; }
      else if (type === 'petals') { q.y += 25 * q.s * dt; q.x += 30 * dt; }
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

    const blink = s.shield > 0 && Math.floor(this.time * 8) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.6;
    FX.drawBody(ctx, segs, r, s.skin, this.time, inView);
    ctx.globalAlpha = 1;
    FX.drawOverlay(ctx, segs, r, s.skin, this.time, inView, this.quality);

    const h = segs[0];
    if (!inView(h.x, h.y, size * 2)) return;
    const a = s.angle, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx;

    // Zunge beim Sprinten
    if (s.boosting) {
      const tx = h.x + dx * r * 1.25, ty = h.y + dy * r * 1.25;
      ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = r * 0.18; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(h.x + dx * r * 0.8, h.y + dy * r * 0.8); ctx.lineTo(tx, ty);
      ctx.lineTo(tx + dx * r * 0.35 + px * r * 0.25, ty + dy * r * 0.35 + py * r * 0.25);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + dx * r * 0.35 - px * r * 0.25, ty + dy * r * 0.35 - py * r * 0.25);
      ctx.stroke();
    }
    FX.drawFace(ctx, h, a, s.targetAngle, r);
    FX.drawAccessory(ctx, h, r, s.skin, this.time);
    if (s.shield > 0) {
      ctx.strokeStyle = 'rgba(150,230,255,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(h.x, h.y, r * 1.9, 0, 6.29); ctx.stroke();
    }
  }

  destroy() {
    this.pause();
    this.o.music?.stop();
    this.input.destroy();
    window.removeEventListener('resize', this.onResize);
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
