// 录制 20s 真实游戏画面（780x1688，无浏览器 UI），供 TapTap 实机录屏上传
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'dist', 'taptap-platform', 'video-frames');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--mute-audio', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${port}/index.html`, { waitUntil: 'networkidle0' });
await sleep(600);
await page.click('.card[data-id="tofu"]');
await sleep(200);
await page.click('#btn-start');
const waitMode = async (m, timeout = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < timeout) { if (await page.evaluate((x) => window.__state && window.__state.mode === x, m)) return true; await sleep(60); } return false; };
await waitMode('playing');
await sleep(250);

const cdp = await page.createCDPSession();
await cdp.send('Page.enable');
const frames = [];
let done = false;
cdp.on('Page.screencastFrame', async (ev) => {
  try {
    if (!done) {
      const buf = Buffer.from(ev.data, 'base64');
      frames.push({ t: ev.metadata.timestamp, buf });
    }
    await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId });
  } catch (e) {}
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 780, maxHeight: 1688, everyFrame: true });

// 自动躲避：根据当前攻击 zones 选择安全位置，并偶尔触发慢放
const t0 = Date.now();
let lastSlow = 0;
while (Date.now() - t0 < 21000) {
  await page.evaluate(() => {
    const s = window.__state;
    if (!s || s.mode !== 'playing') return;
    const half = 1.6; // PLAY_HALF 近似，仅用于安全选点
    const zones = [];
    for (const a of (s.attacks || [])) {
      const z = a.zones || [];
      for (const zz of z) {
        if (zz.b > s.roundT - 0.12 && zz.a < s.roundT + 0.9) zones.push(zz);
      }
    }
    if (zones.length) {
      let best = 0, bestScore = -1e9;
      for (let i = 0; i <= 20; i++) {
        const x = -0.62 + (1.24 * i) / 20;
        let minDist = 9;
        for (const z of zones) {
          const lo = z.x - z.w / 2, hi = z.x + z.w / 2;
          const d = x < lo ? lo - x : (x > hi ? x - hi : 0);
          minDist = Math.min(minDist, d);
        }
        const score = Math.min(minDist, 0.28) - Math.abs(x - s.x) * 0.08;
        if (score > bestScore) { bestScore = score; best = x; }
      }
      s.targetX = best;
    }
    if (s.energy >= 100 && s.slowCd <= 0 && s.slowT <= 0 && s.slowPending <= 0) {
      document.getElementById('btn-ability')?.click();
    }
  });
  await sleep(70);
}
done = true;
await cdp.send('Page.stopScreencast');
await sleep(300);

const meta = [];
let prev = null;
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  if (prev === null) prev = f.t;
  const dur = Math.max(0.01, f.t - prev);
  prev = f.t;
  const name = `frame_${String(i).padStart(4, '0')}.jpg`;
  fs.writeFileSync(path.join(OUT, name), f.buf);
  meta.push({ name, dur });
}
const total = meta.reduce((a, b) => a + b.dur, 0);
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ total, count: meta.length, meta }, null, 1));
// ffmpeg concat 列表
const lines = [];
for (const m of meta) { lines.push(`file '${m.name}'`); lines.push(`duration ${m.dur.toFixed(4)}`); }
lines.push(`file '${meta[meta.length - 1].name}'`);
fs.writeFileSync(path.join(OUT, 'list.txt'), lines.join('\n') + '\n');
console.log(JSON.stringify({ frames: meta.length, seconds: +total.toFixed(2), errors }));
await browser.close();
server.close();
