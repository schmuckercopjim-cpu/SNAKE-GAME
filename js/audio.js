// Kleine Soundeffekte, direkt mit der Web Audio API erzeugt – keine Audiodateien nötig,
// funktioniert also auch offline.

export class Audio {
  constructor() { this.ctx = null; this.enabled = true; this.lastEat = 0; this.combo = 0; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    switch (name) {
      case 'eat': {
        if (now - this.lastEat < 60) return;
        this.combo = now - this.lastEat < 400 ? Math.min(this.combo + 1, 12) : 0;
        this.lastEat = now;
        this.tone(520 + this.combo * 40, 0.07, 'sine', 0.08, 200);
        break;
      }
      case 'gem': [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.12, 0, i * 0.06)); break;
      case 'gulp': this.tone(300, 0.25, 'square', 0.08, -180); this.tone(660, 0.18, 'triangle', 0.1, 300, 0.12); break;
      case 'lose': [440, 370, 300, 220].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, -30, i * 0.13)); break;
      case 'power': [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.1, 'square', 0.06, 40, i * 0.05)); break;
      case 'horn': [0, 0.22].forEach((d) => { this.tone(330, 0.18, 'square', 0.06, 0, d); this.tone(415, 0.18, 'square', 0.05, 0, d); }); break;
      case 'nibble': this.tone(520, 0.08, 'square', 0.06, -200); this.tone(380, 0.1, 'triangle', 0.08, -150, 0.07); break;
      case 'click': this.tone(700, 0.05, 'sine', 0.08, 120); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.12, 0, i * 0.09)); break;
    }
  }
}
