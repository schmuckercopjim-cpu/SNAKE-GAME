// Touch-, Maus- und Tastatursteuerung.
// Joystick: Finger irgendwo aufsetzen und in die gewünschte Richtung ziehen.
// Finger-Modus: Die Schlange schwimmt dorthin, wo der Finger ist.
// Zwei Spieler: Jeder Spieler bekommt eine Bildschirmhälfte (region) und eigene Tasten (keys).

const KEYSETS = {
  all:  { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], boost: ['Space'] },
  wasd: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], boost: ['Space', 'ShiftLeft'] },
  arrows: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], boost: ['Enter', 'ShiftRight'] },
};

export class Input {
  // region(x, y) → true, wenn ein Finger an dieser Stelle zu diesem Spieler gehört
  constructor(el, boostBtn, settings, { region = null, keys = 'all', mouse = true } = {}) {
    this.el = el;
    this.boostBtn = boostBtn;
    this.mode = settings.control;
    this.region = region;
    this.keyset = KEYSETS[keys];
    this.angle = null;          // gewünschte Richtung (null = keine Eingabe)
    this.boost = false;
    this.joy = null;            // {id, ox, oy, x, y}
    this.keys = new Set();
    this.boostPointers = new Set();
    this.mouseBoost = false;
    this.headScreen = { x: 0, y: 0 };
    this.handlers = [];

    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); this.handlers.push([t, ev, fn, opt]); };

    on(el, 'pointerdown', (e) => {
      if (this.region && !this.region(e.clientX, e.clientY)) return;
      e.preventDefault();
      if (e.pointerType === 'mouse') { if (mouse) { this.mouseBoost = true; this.pointTo(e.clientX, e.clientY); } return; }
      if (this.joy) return;
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
      if (this.mode === 'finger') this.pointTo(e.clientX, e.clientY);
    });
    on(el, 'pointermove', (e) => {
      if (e.pointerType === 'mouse') { if (mouse && (!this.region || this.region(e.clientX, e.clientY))) this.pointTo(e.clientX, e.clientY); return; }
      if (!this.joy || e.pointerId !== this.joy.id) return;
      e.preventDefault();
      this.joy.x = e.clientX; this.joy.y = e.clientY;
      if (this.mode === 'finger') { this.pointTo(e.clientX, e.clientY); return; }
      const dx = this.joy.x - this.joy.ox, dy = this.joy.y - this.joy.oy;
      const d = Math.hypot(dx, dy);
      if (d > 8) this.angle = Math.atan2(dy, dx);
      // Joystick-Zentrum wandert mit, wenn man weit zieht
      const max = 70;
      if (d > max) { this.joy.ox = this.joy.x - (dx / d) * max; this.joy.oy = this.joy.y - (dy / d) * max; }
    }, { passive: false });
    const end = (e) => {
      if (e.pointerType === 'mouse') { this.mouseBoost = false; return; }
      if (this.joy && e.pointerId === this.joy.id) this.joy = null;
    };
    on(el, 'pointerup', end);
    on(el, 'pointercancel', end);

    const bDown = (e) => { e.preventDefault(); e.stopPropagation(); this.boostPointers.add(e.pointerId); boostBtn.classList.add('on'); };
    const bUp = (e) => { this.boostPointers.delete(e.pointerId); if (!this.boostPointers.size) boostBtn.classList.remove('on'); };
    on(boostBtn, 'pointerdown', bDown);
    on(boostBtn, 'pointerup', bUp);
    on(boostBtn, 'pointercancel', bUp);
    on(boostBtn, 'pointerleave', bUp);

    on(window, 'keydown', (e) => { this.keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => { this.keys.clear(); this.boostPointers.clear(); this.joy = null; this.mouseBoost = false; });
  }

  pointTo(cx, cy) {
    const dx = cx - this.headScreen.x, dy = cy - this.headScreen.y;
    if (dx * dx + dy * dy > 100) this.angle = Math.atan2(dy, dx);
  }

  poll() {
    const k = this.keys, ks = this.keyset;
    const any = (list) => list.some((c) => k.has(c));
    let kx = 0, ky = 0;
    if (any(ks.left)) kx -= 1;
    if (any(ks.right)) kx += 1;
    if (any(ks.up)) ky -= 1;
    if (any(ks.down)) ky += 1;
    if (kx || ky) this.angle = Math.atan2(ky, kx);
    this.boost = this.boostPointers.size > 0 || any(ks.boost) || this.mouseBoost;
  }

  destroy() {
    for (const [t, ev, fn, opt] of this.handlers) t.removeEventListener(ev, fn, opt);
    this.handlers = [];
    this.boostBtn.classList.remove('on');
  }
}
