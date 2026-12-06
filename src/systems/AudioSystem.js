// AudioSystem.js — effets et musique synthétisés avec la Web Audio API (aucun fichier son).
const midi = note => 440 * Math.pow(2, (note - 69) / 12);

// ---- Musique : séquenceur de 4 mesures de 16 pas, en la mineur (Am - F - Dm - E).
const CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
const BASS = [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0];   // 1 = fondamentale, 2 = octave
const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
const LEAD = [
  76, 0, 0, 72, 0, 0, 69, 0, 72, 0, 0, 76, 0, 0, 0, 0,
  77, 0, 0, 72, 0, 0, 69, 0, 72, 0, 77, 0, 76, 0, 0, 0,
  74, 0, 0, 69, 0, 0, 65, 0, 69, 0, 0, 74, 0, 77, 0, 0,
  76, 0, 0, 71, 0, 0, 68, 0, 71, 0, 76, 0, 80, 0, 76, 0,
];

// ---- Effets : gap = délai minimal entre deux déclenchements (évite la bouillie à 300 ennemis).
const SFX = {
  shoot:   { gap: 0.05, play: (a, t) => a.tone('square', 760, 380, 0.07, 0.05, t) },
  shard:   { gap: 0.05, play: (a, t) => a.tone('triangle', 1500, 750, 0.09, 0.1, t) },
  throw:   { gap: 0.05, play: (a, t) => a.tone('sine', 300, 620, 0.16, 0.1, t) },
  hit:     { gap: 0.045, play: (a, t) => a.noise(0.04, 0.1, 3200, 900, t, 'bandpass') },
  kill:    { gap: 0.04, play: (a, t) => { a.noise(0.08, 0.1, 1800, 300, t); a.tone('triangle', 300, 90, 0.08, 0.1, t); } },
  xp:      { gap: 0.025, play: (a, t) => {            // la note monte quand on ramasse à la chaîne
    a.combo = t - a.lastXp < 0.4 ? Math.min(a.combo + 1, 14) : 0;
    a.lastXp = t;
    a.tone('square', midi(76 + a.combo), midi(76 + a.combo), 0.05, 0.035, t);
  } },
  coin:    { gap: 0.03, play: (a, t) => { a.tone('square', 1568, 1568, 0.05, 0.05, t); a.tone('square', 2093, 2093, 0.09, 0.05, t + 0.05); } },
  heal:    { gap: 0.1, play: (a, t) => [72, 76, 79, 84].forEach((n, i) => a.tone('sine', midi(n), midi(n), 0.14, 0.14, t + i * 0.07)) },
  magnet:  { gap: 0.1, play: (a, t) => a.tone('sine', 260, 1300, 0.35, 0.14, t) },
  levelup: { gap: 0.1, play: (a, t) => [72, 76, 79, 84, 88].forEach((n, i) => a.tone('square', midi(n), midi(n), 0.11, 0.08, t + i * 0.06)) },
  chest:   { gap: 0.1, play: (a, t) => [67, 72, 76, 79, 84, 91].forEach((n, i) => a.tone('square', midi(n), midi(n), 0.16, 0.08, t + i * 0.08)) },
  hurt:    { gap: 0.1, play: (a, t) => { a.tone('sawtooth', 210, 55, 0.22, 0.2, t); a.noise(0.12, 0.2, 900, 200, t); } },
  spit:    { gap: 0.08, play: (a, t) => a.tone('square', 330, 190, 0.09, 0.04, t) },
  fuse:    { gap: 0.1, play: (a, t) => a.tone('square', 500, 1400, 0.4, 0.05, t) },
  charge:  { gap: 0.2, play: (a, t) => { a.tone('sawtooth', 70, 190, 0.5, 0.16, t); a.noise(0.4, 0.1, 300, 1400, t); } },
  boom:    { gap: 0.06, play: (a, t) => { a.noise(0.35, 0.35, 900, 90, t); a.tone('sine', 130, 40, 0.3, 0.35, t); } },
  bomb:    { gap: 0.3, play: (a, t) => { a.noise(0.9, 0.5, 2400, 60, t); a.tone('sine', 180, 30, 0.8, 0.5, t); } },
  warn:    { gap: 0.5, play: (a, t) => [0, 0.3, 0.6].forEach(d => { a.tone('sawtooth', 196, 185, 0.22, 0.14, t + d); a.tone('sawtooth', 98, 92, 0.22, 0.14, t + d); }) },
  death:   { gap: 0.5, play: (a, t) => { a.tone('sawtooth', 420, 36, 1.1, 0.25, t); a.noise(0.9, 0.2, 1500, 80, t); } },
  victory: { gap: 0.5, play: (a, t) => [69, 73, 76, 81, 85, 88, 93].forEach((n, i) => a.tone('square', midi(n), midi(n), 0.3, 0.09, t + i * 0.11)) },
  move:    { gap: 0.03, play: (a, t) => a.tone('square', 520, 520, 0.03, 0.05, t) },
  select:  { gap: 0.05, play: (a, t) => a.tone('square', 660, 1320, 0.09, 0.07, t) },
  deny:    { gap: 0.05, play: (a, t) => a.tone('square', 180, 120, 0.12, 0.07, t) },
};

class AudioSystem {
  constructor() {
    this.ctx = null;
    this.musicVol = 0.6; this.sfxVol = 0.8;
    this.mode = 'menu';       // 'menu' | 'game' | 'boss' | 'off'
    this.intensity = 0;       // 0..1 : monte avec le chrono de la partie
    this.step = 0; this.nextTime = 0;
    this.last = {}; this.combo = 0; this.lastXp = 0;
  }

  /** À appeler sur un geste de l'utilisateur : les navigateurs bloquent l'audio avant. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const c = this.ctx = new Ctx();
    const out = c.createDynamicsCompressor();   // évite la saturation quand tout sonne en même temps
    out.connect(c.destination);
    this.sfxGain = c.createGain(); this.sfxGain.connect(out);
    this.musicGain = c.createGain(); this.musicGain.connect(out);
    this.setVolumes(this.musicVol, this.sfxVol);
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    setInterval(() => this.schedule(), 25);
  }

  /** Volumes de 0 à 1. */
  setVolumes(music, sfx) {
    this.musicVol = music; this.sfxVol = sfx;
    if (!this.ctx) return;
    this.musicGain.gain.value = music * 0.45;
    this.sfxGain.gain.value = sfx;
  }

  tone(type, f0, f1, dur, vol, t, dest = this.sfxGain) {
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, f0, f1, t, type = 'lowpass', dest = this.sfxGain) {
    const c = this.ctx, src = c.createBufferSource(), filter = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf; src.loop = true;
    filter.type = type;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(dest);
    src.start(t, Math.random()); src.stop(t + dur + 0.02);
  }

  sfx(name) {
    const c = this.ctx, def = SFX[name];
    if (!c || c.state !== 'running' || this.sfxVol <= 0) return;
    if (c.currentTime - (this.last[name] ?? -1) < def.gap) return;
    this.last[name] = c.currentTime;
    def.play(this, c.currentTime);
  }

  setMode(mode) { this.mode = mode; }

  // Planifie les notes un peu en avance sur l'horloge audio (précis même si une frame est en retard).
  schedule() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    if (this.nextTime < c.currentTime) this.nextTime = c.currentTime + 0.05;
    while (this.nextTime < c.currentTime + 0.15) {
      if (this.mode !== 'off' && this.musicVol > 0) this.playStep(this.step, this.nextTime);
      const bpm = this.mode === 'boss' ? 152 : this.mode === 'menu' ? 84 : 104 + this.intensity * 38;
      this.nextTime += 60 / bpm / 4;
      this.step = (this.step + 1) % 64;
    }
  }

  // Les pistes s'ajoutent quand l'intensité monte : basse, arpège, batterie, mélodie.
  playStep(step, t) {
    const x = this.mode === 'boss' ? 1 : this.mode === 'menu' ? 0.12 : this.intensity;
    const i = step & 15, chord = CHORDS[step >> 4], m = this.musicGain;
    if (BASS[i]) { const f = midi(chord[0] - 24 + (BASS[i] === 2 ? 12 : 0)); this.tone('triangle', f, f, 0.2, 0.5, t, m); }
    if (x >= 0.1 && (x >= 0.55 || i % 2 === 0)) { const f = midi(chord[ARP[i % 8]] + 12); this.tone('square', f, f, 0.09, 0.07, t, m); }
    if (x >= 0.4 && LEAD[step]) { const f = midi(LEAD[step]); this.tone('sawtooth', f, f, 0.22, 0.06, t, m); }
    if (x >= 0.2 && (i % 8 === 0 || (x >= 0.7 && i % 4 === 0))) this.tone('sine', 150, 40, 0.13, 0.6, t, m);           // grosse caisse
    if (x >= 0.5 && i % 8 === 4) this.noise(0.1, 0.22, 2600, 900, t, 'bandpass', m);                                    // caisse claire
    if (x >= 0.3 && (i % 4 === 2 || (x >= 0.8 && i % 2 === 1))) this.noise(0.03, 0.07, 9000, 7000, t, 'highpass', m);   // charleston
    if (this.mode === 'boss' && i % 2 === 0) { const f = midi(chord[0] - 12); this.tone('sawtooth', f, f, 0.1, 0.07, t, m); }
  }
}

export const audio = new AudioSystem();
