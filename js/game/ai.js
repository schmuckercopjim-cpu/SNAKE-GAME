// Einfache, aber "schlaue" Gegner-KI.
// Prioritäten: 1) größeren Schlangen ausweichen  2) kleinere jagen  3) Futter suchen  4) umherschlängeln
import { GAME } from '../config.js';

export function updateAI(s, game, dt, diff) {
  s.aiTimer -= dt;
  if (s.aiTimer > 0) return;
  s.aiTimer = diff.react * (0.7 + Math.random() * 0.6);
  // Ob diese Schlange gerade Spieler jagen "möchte" – wird nur ab und zu neu ausgewürfelt
  if (s.huntRoll === undefined || Math.random() < 0.05) s.huntRoll = Math.random();

  const h = s.head;
  const half = GAME.arena / 2;
  let ax = 0, ay = 0, threat = 0;
  let prey = null, preyD = Infinity;
  const sense = 260 + s.r * 6;

  for (const o of game.snakes) {
    if (o === s || !o.alive) continue;
    const b = o.bbox;
    if (h.x < b.x0 - sense || h.x > b.x1 + sense || h.y < b.y0 - sense || h.y > b.y1 + sense) continue;
    if (o.length >= s.length) {
      // Gefahr: Abstoßung von nahen Segmenten der größeren Schlange
      const danger = s.r * 5 + o.r * 2 + 40;
      const step = o.length > 60 ? 2 : 1;
      for (let i = 0; i < o.length; i += step) {
        const p = o.segs[i];
        const dx = h.x - p.x, dy = h.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < danger * danger) {
          const d = Math.sqrt(d2) || 1;
          const w = (danger - d) / danger;
          ax += (dx / d) * w; ay += (dy / d) * w;
          threat = Math.max(threat, w);
        }
      }
    } else if (o.shield <= 0 && (!o.isPlayer || s.huntRoll < diff.huntPlayer)) {
      const dx = o.head.x - h.x, dy = o.head.y - h.y;
      const d = Math.hypot(dx, dy);
      if (d < 520 && d < preyD) { prey = o; preyD = d; }
    }
  }

  // Wände
  const wm = 160;
  if (h.x > half - wm) { ax -= 1; threat = Math.max(threat, 0.3); }
  if (h.x < -half + wm) { ax += 1; threat = Math.max(threat, 0.3); }
  if (h.y > half - wm) { ay -= 1; threat = Math.max(threat, 0.3); }
  if (h.y < -half + wm) { ay += 1; threat = Math.max(threat, 0.3); }

  s.boost = false;
  if (threat > 0.12) {
    s.targetAngle = Math.atan2(ay, ax);
    if (threat > 0.5 && s.energy > 0.3) s.boost = true;
    return;
  }

  if (prey && Math.random() < diff.aggression) {
    const lead = Math.min(preyD * 0.4, 120);
    const tx = prey.head.x + Math.cos(prey.angle) * lead;
    const ty = prey.head.y + Math.sin(prey.angle) * lead;
    s.targetAngle = Math.atan2(ty - h.y, tx - h.x);
    if (preyD < 300 && s.energy > 0.4) s.boost = true;
    return;
  }

  // Futter: bestes Verhältnis aus Wert und Entfernung
  let best = null, bestScore = 0;
  for (const f of game.food) {
    const dx = f.x - h.x, dy = f.y - h.y;
    if (dx > 450 || dx < -450 || dy > 450 || dy < -450) continue;
    const d = Math.sqrt(dx * dx + dy * dy) + 30;
    const sc = (f.gem ? 2 : f.value) / d;
    if (sc > bestScore) { bestScore = sc; best = f; }
  }
  if (best) {
    s.targetAngle = Math.atan2(best.y - h.y, best.x - h.x);
  } else {
    s.wanderAngle += (Math.random() - 0.5) * 1.2;
    s.targetAngle = s.wanderAngle;
  }
}
