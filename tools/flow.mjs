import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 8768;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle0' });
await sleep(700);

let ok = true;
const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) ok = false; };
const waitMode = async (mode, timeout = 40000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await page.evaluate((m) => window.__state.mode === m, mode)) return true;
    await sleep(120);
  }
  return false;
};

// 选胡萝卜
await page.click('.card[data-id="carrot"]');
await sleep(200);
check(await page.evaluate(() => window.__state.charId === 'carrot'), 'select carrot');
await page.click('#btn-start');
check(await waitMode('countdown', 3000), 'enter countdown');
check(await waitMode('playing', 30000), 'countdown -> playing');
await sleep(300);
const t1 = await page.evaluate(() => window.__state.roundT);
await page.click('#btn-pause');
check(await waitMode('paused', 2000), 'pause');
const t2 = await page.evaluate(() => window.__state.roundT);
await sleep(900);
const t3 = await page.evaluate(() => window.__state.roundT);
check(Math.abs(t3 - t2) < 0.06, `paused time frozen (${t2.toFixed(2)} -> ${t3.toFixed(2)})`);
await page.click('#btn-resume');
check(await waitMode('playing', 2000), 'resume');
await sleep(600);
const t4 = await page.evaluate(() => window.__state.roundT);
check(t4 > t3 + 0.1, `time advances after resume (${t3.toFixed(2)} -> ${t4.toFixed(2)})`);
// 暂停界面 → 换个食材
await page.click('#btn-pause');
await waitMode('paused', 2000);
await page.click('#btn-quit');
check(await waitMode('select', 2000), 'quit -> select');
check(await page.evaluate(() => document.getElementById('select').classList.contains('hidden') === false), 'select screen visible');
// 开局 → 直接结算 → 再躲一局
await page.click('#btn-start');
check(await waitMode('playing', 30000), 'restart -> playing');
await page.evaluate(() => window.__endGame());
check(await waitMode('result', 2000), 'end -> result');
check(await page.evaluate(() => document.getElementById('rating-letter').textContent === 'S'), 'perfect run rated S');
await page.click('#btn-again');
check(await waitMode('countdown', 3000), 'again -> countdown');
check(await page.evaluate(() => window.__state.weight === 1 && window.__state.dodges === 0), 'state reset on restart');
console.log(ok ? 'FLOW OK' : 'FLOW FAILED');
console.log('errors:', errors.join('\n') || '(none)');
await browser.close();
server.close();
