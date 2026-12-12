// Hintergrundmusik pro Welt – eigene, kurze Melodien, live mit Web Audio erzeugt.
// Keine Audiodateien → funktioniert offline und braucht kaum Speicher.
// Noten als MIDI-Nummern (60 = mittleres C), null = Pause. 32 Achtelschritte pro Durchlauf.

const _ = null;
const SONGS = {
  meadow: {
    bpm: 112, wave: 'triangle', vol: 0.05,
    mel: [72, _, 76, _, 79, _, 76, _, 77, _, 76, 74, 72, _, _, _, 74, _, 77, _, 81, _, 79, _, 77, 76, 74, _, 72, _, _, _],
    bass: [48, 48, 53, 53, 50, 55, 48, 48],
  },
  halloween: {
    bpm: 96, wave: 'square', vol: 0.03, wobble: true,
    mel: [69, _, 72, _, 71, _, 68, _, 69, _, _, _, 64, _, _, _, 69, _, 72, _, 76, _, 75, _, 74, _, 71, _, 69, _, _, _],
    bass: [45, 45, 41, 41, 45, 45, 40, 40],
  },
  xmas: {
    bpm: 120, wave: 'sine', vol: 0.06, bell: true,
    mel: [79, _, 83, 81, 79, _, 74, _, 76, _, 79, _, 78, _, _, _, 79, _, 83, _, 86, _, 84, 83, 81, _, 78, _, 79, _, _, _],
    bass: [43, 43, 48, 48, 43, 50, 43, 43],
  },
  beach: {
    bpm: 118, wave: 'triangle', vol: 0.05,
    mel: [76, _, 79, 81, 79, _, 76, _, 74, _, 76, _, 72, _, _, _, 76, _, 79, 81, 84, _, 81, _, 79, 76, 74, _, 76, _, _, _],
    bass: [48, 52, 45, 48, 41, 45, 43, 47],
  },
  jungle: {
    bpm: 124, wave: 'square', vol: 0.025,
    mel: [69, _, 72, 69, 74, _, 72, _, 69, _, 67, _, 69, _, _, _, 72, _, 74, 76, 79, _, 76, 74, 72, _, 69, _, 67, 69, _, _],
    bass: [45, 45, 43, 43, 41, 41, 43, 45],
  },
  easter: {
    bpm: 116, wave: 'sine', vol: 0.06,
    mel: [77, _, 81, _, 84, _, 81, 77, 79, _, 82, _, 81, _, _, _, 77, _, 81, _, 84, _, 86, 84, 82, _, 79, _, 77, _, _, _],
    bass: [41, 41, 46, 46, 48, 48, 41, 41],
  },
  // ---- Weltreise ----
  alps: { // Jodel-Walzer
    bpm: 128, wave: 'triangle', vol: 0.05,
    mel: [72, _, 76, 79, 84, _, 79, _, 76, _, 79, _, 77, _, 74, _, 71, _, 74, 77, 83, _, 79, _, 77, _, 74, _, 72, _, _, _],
    bass: [48, 55, 48, 55, 43, 50, 48, 48],
  },
  savanna: { // Pentatonik, Trommel-Gefühl
    bpm: 112, wave: 'triangle', vol: 0.05,
    mel: [69, _, 72, 74, 76, _, 74, 72, 69, _, 67, _, 69, _, _, _, 72, _, 74, 76, 79, _, 76, 74, 72, 74, 72, _, 69, _, _, _],
    bass: [45, 45, 40, 43, 45, 45, 43, 40],
  },
  sahara: { // orientalisch
    bpm: 100, wave: 'square', vol: 0.025, wobble: true,
    mel: [62, _, 63, _, 66, _, 67, 69, 70, _, 69, _, 67, 66, 63, _, 62, _, 66, 67, 69, _, 67, 66, 63, _, 66, 63, 62, _, _, _],
    bass: [38, 38, 38, 43, 38, 38, 45, 38],
  },
  sakura: { // japanische Tonleiter
    bpm: 96, wave: 'sine', vol: 0.06, bell: true,
    mel: [76, _, 77, _, 81, _, 83, _, 84, _, 83, 81, 77, _, _, _, 76, _, 81, _, 83, _, 77, _, 76, _, 72, _, 71, _, _, _],
    bass: [45, 45, 41, 41, 40, 40, 45, 45],
  },
  bamboo: { // ruhig, pentatonisch
    bpm: 90, wave: 'sine', vol: 0.06, bell: true,
    mel: [74, _, 76, _, 79, _, _, 81, 79, _, 76, _, 74, _, _, _, 71, _, 74, _, 76, _, 79, 76, 74, _, 71, _, 69, _, _, _],
    bass: [43, 43, 40, 40, 38, 38, 43, 43],
  },
  canyon: { // Western
    bpm: 122, wave: 'triangle', vol: 0.05,
    mel: [67, _, 71, 74, 79, _, 78, _, 76, _, 74, _, 71, _, _, _, 72, _, 76, 79, 81, _, 79, 76, 74, _, 71, _, 67, _, _, _],
    bass: [43, 50, 43, 50, 48, 55, 50, 43],
  },
  maple: { // Volkslied im Herbst
    bpm: 108, wave: 'triangle', vol: 0.05,
    mel: [74, _, 74, 76, 78, _, 81, _, 79, _, 78, _, 76, _, _, _, 74, _, 78, 79, 81, _, 83, 81, 79, _, 76, _, 74, _, _, _],
    bass: [50, 50, 55, 55, 52, 57, 50, 50],
  },
  andes: { // Panflöte
    bpm: 104, wave: 'sine', vol: 0.07, wobble: true,
    mel: [69, _, 72, _, 74, 76, 74, 72, 69, _, 67, _, 64, _, _, _, 69, _, 72, 74, 76, _, 79, 76, 74, 72, 69, _, 67, 69, _, _],
    bass: [45, 45, 43, 43, 40, 40, 45, 45],
  },
  outback: { // hüpfend wie ein Känguru
    bpm: 118, wave: 'triangle', vol: 0.05,
    mel: [72, 74, 76, _, 79, _, 76, _, 72, _, 74, _, 76, _, _, _, 79, 81, 79, _, 76, _, 74, _, 72, 74, 76, _, 72, _, _, _],
    bass: [36, 36, 36, 43, 41, 41, 43, 36],
  },
  antarctica: { // glitzerndes Eis
    bpm: 98, wave: 'sine', vol: 0.06, bell: true,
    mel: [84, _, 88, _, 91, _, 88, _, 86, _, 83, _, 84, _, _, _, 81, _, 84, _, 88, _, 86, 84, 83, _, 79, _, 81, _, _, _],
    bass: [45, 45, 41, 41, 48, 48, 43, 43],
  },
};

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Music {
  constructor(audio) { this.audio = audio; this.enabled = true; this.timer = null; this.song = null; }

  play(id) {
    const c = this.audio.ctx;
    if (!this.enabled || !c) return;
    const song = SONGS[id] || SONGS.meadow;
    if (this.timer && this.song === song) return;
    this.stop(true);
    this.song = song;
    this.step = 0;
    this.next = c.currentTime + 0.15;
    this.master = c.createGain();
    this.master.gain.setValueAtTime(0.0001, c.currentTime);
    this.master.gain.linearRampToValueAtTime(song.vol, c.currentTime + 1.2);
    this.master.connect(c.destination);
    this.timer = setInterval(() => this.tick(), 120);
    this.tick();
  }

  tick() {
    const c = this.audio.ctx;
    if (!c || c.state !== 'running' || !this.song) return;
    const spb = 60 / this.song.bpm / 2;
    if (this.next < c.currentTime - 0.2) this.next = c.currentTime + 0.05; // nach Pause nicht alles nachholen
    while (this.next < c.currentTime + 0.35) {
      const s = this.song, st = this.step;
      if (s.mel[st] != null) {
        this.voice(freq(s.mel[st]), this.next, spb * (s.bell ? 2.4 : 1.6), s.wave, 1);
        if (s.bell) this.voice(freq(s.mel[st] + 12), this.next, spb * 1.2, 'sine', 0.3);
      }
      if (st % 4 === 0) this.voice(freq(s.bass[st >> 2]), this.next, spb * 3.6, 'triangle', 0.9);
      this.next += spb;
      this.step = (st + 1) % 32;
    }
  }

  voice(f, t, dur, type, vol) {
    const c = this.audio.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (this.song.wobble) { o.frequency.linearRampToValueAtTime(f * 1.012, t + dur * 0.5); o.frequency.linearRampToValueAtTime(f, t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  stop(now = false) {
    clearInterval(this.timer);
    this.timer = null;
    const m = this.master, c = this.audio.ctx;
    this.master = null;
    this.song = null;
    if (m && c) {
      try {
        m.gain.cancelScheduledValues(c.currentTime);
        m.gain.setValueAtTime(m.gain.value, c.currentTime);
        m.gain.linearRampToValueAtTime(0.0001, c.currentTime + (now ? 0.05 : 0.4));
        setTimeout(() => m.disconnect(), 600);
      } catch { /* egal */ }
    }
  }
}
