// 通用适配包验收：node tools/verify-adapter.mjs <目录> [入口index.html]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const DIR = path.resolve(process.argv[2] || '.');
const ENTRY = process.argv[3] || 'index.html';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/' + ENTRY;
  const file = path.join(DIR, p);
  if (!file.startsWith(DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
let ok = true;
const errors = [];
for (const [w, h] of [[390, 844], [320, 568]]) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => errors.push(`${w}x${h}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${w}x${h} console: ${m.text()}`); });
  await page.goto(`http://localhost:${port}/${ENTRY}`, { waitUntil: 'networkidle0' });
  await sleep(800);
  const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + `[${w}x${h}] ` + msg); if (!cond) ok = false; };
  check(await page.evaluate(() => !!window.__state && window.__state.mode === 'select'), 'select mode');
  await page.click('.card[data-id="carrot"]');
  await sleep(150);
  check(await page.evaluate(() => window.__state.charId === 'carrot'), 'select carrot');
  await page.click('#btn-start');
  const waitMode = async (mode, timeout = 35000) => { const t0 = Date.now(); while (Date.now() - t0 < timeout) { if (await page.evaluate((m) => window.__state && window.__state.mode === m, mode)) return true; await sleep(100); } return false; };
  check(await waitMode('countdown', 3000), 'countdown');
  check(await waitMode('playing', 30000), 'playing');
  await sleep(300);
  // 拖动
  const x0 = await page.evaluate(() => window.__state.x ?? 0);
  const cdp = await page.createCDPSession();
  const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tp('touchStart', w / 2, h * 0.62);
  for (let i = 1; i <= 8; i++) { await tp('touchMove', w / 2 - i * 12, h * 0.62); await sleep(20); }
  await tp('touchEnd');
  await sleep(250);
  const x1 = await page.evaluate(() => window.__state.x ?? 0);
  check(Math.abs(x1 - x0) > 0.2, `drag moves character (${Number(x0).toFixed(2)} -> ${Number(x1).toFixed(2)})`);
  // 强制招式并测试慢放
  await page.evaluate(() => { window.__state.nextAttackAt = 1e9; window.__forceAttack('sweep'); });
  await sleep(600);
  await page.evaluate(() => { window.__state.energy = 100; window.__state.slowCd = 0; });
  await sleep(250);
  await page.click('#btn-ability');
  await sleep(1200);
  const slowInfo = await page.evaluate(() => ({ slowT: window.__state.slowT, slowPending: window.__state.slowPending, uses: window.__slowUses||0, energy: window.__state.energy }));
  check(slowInfo.slowT > 0, 'slow-mo activates ' + JSON.stringify(slowInfo));
  await page.evaluate(() => window.__endGame());
  check(await waitMode('result', 2500), 'result');
  check(await page.evaluate(() => document.getElementById('rating-letter').textContent === 'S'), 'rating S');
  await page.click('#btn-again');
  check(await waitMode('countdown', 3000), 'again -> countdown');
  await page.close();
}
console.log('errors:', errors.join('\n') || '(none)');
console.log(ok && !errors.length ? 'ADAPTER OK' : 'ADAPTER FAILED');
await browser.close();
server.close();
process.exit(ok && !errors.length ? 0 : 1);
