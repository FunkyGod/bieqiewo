import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 8767;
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
const outDir = path.join(ROOT, 'shots');

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const errors = [];
for (const [name, w, h] of [['small', 320, 568], ['tall', 430, 932], ['desk', 1280, 800]]) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 800, hasTouch: w < 800 });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle0' });
  await sleep(800);
  await page.screenshot({ path: path.join(outDir, `r_${name}_select.png`) });
  if (w < 800) await page.tap('#btn-start'); else await page.click('#btn-start');
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    if (await page.evaluate(() => window.__state && window.__state.mode === 'playing')) break;
    await sleep(150);
  }
  await sleep(500);
  await page.evaluate(() => { window.__state.nextAttackAt = 1e9; window.__forceAttack('sweep'); });
  await sleep(1300);
  await page.screenshot({ path: path.join(outDir, `r_${name}_play.png`) });
  // 检查 UI 溢出
  const overflow = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll('#hud, #hud *, #select *, #callout, #hint')) {
      if (el.offsetParent === null) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) {
        bad.push(`${el.id || el.className}: ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return bad;
  });
  console.log(name, 'overflow:', overflow.length ? overflow.join(' | ') : 'none');
  await page.close();
}
console.log('errors:', errors.join('\n') || '(none)');
await browser.close();
server.close();
