// 离线渲染《别切我！》WebAudio 音效为 WAV（随后转 44.1kHz MP3）
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const OUT = path.resolve('dist/douyin/assets/audio');
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
const sounds = await page.evaluate(async () => {
  const SR = 44100;
  const render = async (dur, fn) => {
    const ctx = new OfflineAudioContext(1, Math.ceil(SR * dur), SR);
    const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const tone = ({ freq = 440, to = null, dur: d = 0.12, type = 'sine', gain = 0.2, delay = 0 }) => {
      const t0 = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + d);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(master); o.start(t0); o.stop(t0 + d + 0.03);
    };
    const noise = ({ dur: d = 0.15, gain = 0.2, freq = 1200, q = 0.8, delay = 0, sweepTo = null }) => {
      const t0 = ctx.currentTime + delay;
      const len = Math.ceil(SR * d);
      const buf = ctx.createBuffer(1, len, SR);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.setValueAtTime(freq, t0);
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + d);
      f.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      src.connect(f).connect(g).connect(master); src.start(t0);
    };
    fn({ tone, noise });
    const buf = await ctx.startRendering();
    const data = buf.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    const scale = peak > 0.98 ? 0.98 / peak : 1;
    const bytes = new Uint8Array(44 + data.length * 2);
    const dv = new DataView(bytes.buffer);
    const wstr = (o, s) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i); };
    wstr(0, 'RIFF'); dv.setUint32(4, 36 + data.length * 2, true); wstr(8, 'WAVEfmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, SR, true); dv.setUint32(28, SR * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    wstr(36, 'data'); dv.setUint32(40, data.length * 2, true);
    for (let i = 0; i < data.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i] * scale)) * 32767, true);
    let bin = ''; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(bin);
  };
  const defs = {
    click: [0.2, ({tone}) => tone({ freq: 700, to: 900, dur: 0.06, type: 'sine', gain: 0.14 })],
    count: [0.35, ({tone}) => tone({ freq: 520, dur: 0.12, type: 'square', gain: 0.12 })],
    countGo: [0.5, ({tone}) => tone({ freq: 880, dur: 0.28, type: 'square', gain: 0.12 })],
    whoosh: [0.45, ({noise}) => noise({ dur: 0.16, gain: 0.22, freq: 600, q: 0.7, sweepTo: 2400 })],
    charge: [1.1, ({tone}) => tone({ freq: 180, to: 520, dur: 0.9, type: 'sawtooth', gain: 0.06 })],
    chopHit: [0.45, ({tone, noise}) => { noise({ dur: 0.12, gain: 0.45, freq: 2600, q: 0.5 }); tone({ freq: 140, to: 55, dur: 0.16, type: 'triangle', gain: 0.42 }); }],
    chopBoard: [0.35, ({tone, noise}) => { noise({ dur: 0.09, gain: 0.28, freq: 1400, q: 0.6 }); tone({ freq: 110, to: 60, dur: 0.1, type: 'triangle', gain: 0.25 }); }],
    dodge1: [0.4, ({tone}) => { const b = 660 + 55; tone({ freq: b, dur: 0.08, type: 'sine', gain: 0.15 }); tone({ freq: b * 1.5, dur: 0.12, type: 'sine', gain: 0.13, delay: 0.05 }); }],
    dodge4: [0.4, ({tone}) => { const b = 660 + 4 * 55; tone({ freq: b, dur: 0.08, type: 'sine', gain: 0.15 }); tone({ freq: b * 1.5, dur: 0.12, type: 'sine', gain: 0.13, delay: 0.05 }); }],
    dodge8: [0.4, ({tone}) => { const b = 660 + 8 * 55; tone({ freq: b, dur: 0.08, type: 'sine', gain: 0.15 }); tone({ freq: b * 1.5, dur: 0.12, type: 'sine', gain: 0.13, delay: 0.05 }); }],
    perfect: [0.55, ({tone}) => { const b = 660 + 4 * 55; tone({ freq: b, dur: 0.08, type: 'sine', gain: 0.15 }); tone({ freq: b * 1.5, dur: 0.12, type: 'sine', gain: 0.13, delay: 0.05 }); tone({ freq: 1320, dur: 0.12, type: 'triangle', gain: 0.14, delay: 0.03 }); tone({ freq: 1760, dur: 0.18, type: 'sine', gain: 0.12, delay: 0.1 }); }],
    perfectSlow: [0.35, ({tone}) => tone({ freq: 900, to: 300, dur: 0.18, type: 'sine', gain: 0.1 })],
    ready: [0.5, ({tone}) => { tone({ freq: 880, dur: 0.1, type: 'triangle', gain: 0.14 }); tone({ freq: 1320, dur: 0.16, type: 'triangle', gain: 0.14, delay: 0.09 }); }],
    slowStart: [0.6, ({tone, noise}) => { tone({ freq: 620, to: 180, dur: 0.35, type: 'sawtooth', gain: 0.12 }); noise({ dur: 0.3, gain: 0.1, freq: 400, q: 0.6, sweepTo: 180 }); }],
    slowEnd: [0.45, ({tone}) => tone({ freq: 200, to: 620, dur: 0.25, type: 'sine', gain: 0.12 })],
    tick: [0.25, ({tone}) => tone({ freq: 880, dur: 0.05, type: 'square', gain: 0.07 })],
    tickUrgent: [0.25, ({tone}) => tone({ freq: 1100, dur: 0.05, type: 'square', gain: 0.07 })],
    resultS: [1.1, ({tone}) => [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.11 }))],
    resultB: [0.9, ({tone}) => [440, 554, 659].forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.11 }))],
    resultC: [0.9, ({tone}) => [392, 330, 262].forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.11 }))],
  };
  const out = {};
  for (const [name, [dur, fn]] of Object.entries(defs)) out[name] = await render(dur, fn);
  return out;
});
for (const [name, b64] of Object.entries(sounds)) {
  fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.from(b64, 'base64'));
}
console.log('rendered', Object.keys(sounds).length);
await browser.close();
