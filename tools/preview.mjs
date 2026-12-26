import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 8765;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webp': 'image/webp',
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));

const outDir = path.join(ROOT, 'shots');
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[err] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const waitFor = async (fn, timeout = 30000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await page.evaluate(fn)) return true;
    await sleep(100);
  }
  return false;
};
const shot = async (name) => page.screenshot({ path: path.join(outDir, name) });

await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle0' });
await sleep(900);
await shot('01_select.png');

await page.click('.card[data-id="tuna"]');
await sleep(500);
await shot('02_select_tuna.png');
await page.click('.card[data-id="tofu"]');
await sleep(250);
await page.click('#btn-start');
await waitFor(() => window.__state && window.__state.mode === 'playing', 30000);
await sleep(500);
await shot('04_play_start.png');

// 强制直劈，抓前摇与判定帧
await page.evaluate(() => window.__forceAttack('chop'));
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'chop' && window.__state.worldT - a.t0 > 0.3), 20000);
await shot('05_chop_tele.png');
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'chop' && window.__state.worldT - a.t0 > 0.52), 20000);
await shot('06_chop_active.png');
await sleep(500);
await shot('07_chop_after.png');

// 横扫
await page.evaluate(() => { window.__state.nextAttackAt = 1e9; window.__forceAttack('sweep'); });
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'sweep' && window.__state.worldT - a.t0 > 0.42), 20000);
await shot('08_sweep_tele.png');

// 二连斩
await page.evaluate(() => { window.__state.nextAttackAt = 1e9; window.__forceAttack('double'); });
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'double' && window.__state.worldT - a.t0 > 0.38), 20000);
await shot('09_double_tele.png');

// 蓄力重斩
await page.evaluate(() => { window.__state.nextAttackAt = 1e9; window.__forceAttack('heavy'); });
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'heavy' && window.__state.worldT - a.t0 > 0.62), 20000);
await shot('10_heavy_tele.png');
await waitFor(() => window.__state.attacks.some((a) => a.move.id === 'heavy' && window.__state.worldT - a.t0 > 0.92), 20000);
await shot('11_heavy_active.png');

// 满能量 → 慢放
await page.evaluate(() => { window.__state.energy = 100; window.__state.slowCd = 0; });
await sleep(400);
await shot('12_ability_ready.png');
await page.click('#btn-ability');
await waitFor(() => window.__state.slowT > 0, 4000);
await sleep(350);
await shot('13_slowmo.png');

// 拖动
const drag = async (x0, x1) => {
  await page.mouse.move(x0, 560);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(x0 + ((x1 - x0) * i) / 8, 560); await sleep(25); }
  await page.mouse.up();
};
await drag(195, 80);
await sleep(300);
await shot('14_drag.png');

// 结算
await page.evaluate(() => { window.__state.score = 1575; window.__state.perfects = 2; window.__state.maxCombo = 12; window.__state.dodges = 14; window.__state.weight = 0.88; window.__endGame(); });
await sleep(600);
await shot('15_result.png');

// 换个食材 → 金枪鱼
await page.click('#btn-change');
await sleep(300);
await page.click('.card[data-id="tuna"]');
await sleep(400);
await page.click('#btn-start');
await waitFor(() => window.__state && window.__state.mode === 'playing', 30000);
await sleep(350);
await shot('18_play_tuna.png');
await page.evaluate(() => window.__endGame());
await sleep(400);

// 换个食材 → 胡萝卜
await page.click('#btn-change');
await sleep(350);
await page.click('.card[data-id="carrot"]');
await sleep(500);
await shot('16_select_carrot.png');
await page.click('#btn-start');
await waitFor(() => window.__state && window.__state.mode === 'playing', 30000);
await sleep(350);
await shot('17_play_carrot.png');

console.log('logs:', logs.join('\n') || '(none)');
await browser.close();
server.close();
