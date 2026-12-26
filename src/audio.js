// WebAudio 合成音效（无外部文件依赖）
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  tone({ freq = 440, to = null, dur = 0.12, type = 'sine', gain = 0.2, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }
  noise({ dur = 0.15, gain = 0.2, freq = 1200, q = 0.8, delay = 0, sweepTo = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.ceil(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
  }
  // ---- 具体音效 ----
  countBeep(final) {
    this.tone({ freq: final ? 880 : 520, dur: final ? 0.28 : 0.12, type: 'square', gain: 0.12 });
  }
  whoosh(power = 1) {
    this.noise({ dur: 0.16, gain: 0.22 * power, freq: 600, q: 0.7, sweepTo: 2400 });
  }
  charge(dur = 1.0) {
    if (!this.ctx || this.muted) return;
    this.tone({ freq: 180, to: 520, dur, type: 'sawtooth', gain: 0.06 });
  }
  chopHit() {
    this.noise({ dur: 0.12, gain: 0.45, freq: 2600, q: 0.5 });
    this.tone({ freq: 140, to: 55, dur: 0.16, type: 'triangle', gain: 0.42 });
  }
  chopBoard() {
    this.noise({ dur: 0.09, gain: 0.28, freq: 1400, q: 0.6 });
    this.tone({ freq: 110, to: 60, dur: 0.1, type: 'triangle', gain: 0.25 });
  }
  dodge(combo = 1, perfect = false) {
    const base = 660 + Math.min(combo, 8) * 55;
    this.tone({ freq: base, dur: 0.08, type: 'sine', gain: 0.15 });
    this.tone({ freq: base * 1.5, dur: 0.12, type: 'sine', gain: 0.13, delay: 0.05 });
    if (perfect) {
      this.tone({ freq: 1320, dur: 0.12, type: 'triangle', gain: 0.14, delay: 0.03 });
      this.tone({ freq: 1760, dur: 0.18, type: 'sine', gain: 0.12, delay: 0.1 });
    }
  }
  perfectSlow() {
    this.tone({ freq: 900, to: 300, dur: 0.18, type: 'sine', gain: 0.1 });
  }
  ready() {
    this.tone({ freq: 880, dur: 0.1, type: 'triangle', gain: 0.14 });
    this.tone({ freq: 1320, dur: 0.16, type: 'triangle', gain: 0.14, delay: 0.09 });
  }
  slowStart() {
    this.tone({ freq: 620, to: 180, dur: 0.35, type: 'sawtooth', gain: 0.12 });
    this.noise({ dur: 0.3, gain: 0.1, freq: 400, q: 0.6, sweepTo: 180 });
  }
  slowEnd() {
    this.tone({ freq: 200, to: 620, dur: 0.25, type: 'sine', gain: 0.12 });
  }
  tick(urgent) {
    this.tone({ freq: urgent ? 1100 : 880, dur: 0.05, type: 'square', gain: 0.07 });
  }
  result(rating) {
    const seq = rating === 'S' || rating === 'A' ? [523, 659, 784, 1046] : rating === 'B' ? [440, 554, 659] : [392, 330, 262];
    seq.forEach((f, i) => this.tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.11 }));
  }
  click() { this.tone({ freq: 700, to: 900, dur: 0.06, type: 'sine', gain: 0.14 }); }
}
