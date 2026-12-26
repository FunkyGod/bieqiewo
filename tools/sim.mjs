import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 8766;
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

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));

const results = await page.evaluate(() => {
  const out = [];
  for (const id of ['tofu', 'tuna', 'carrot']) {
    window.__selectChar(id);
    for (let i = 0; i < 2; i++) { const r = window.__sim('bot'); r.char = id; out.push(r); }
  }
  window.__selectChar('tofu');
  { const r = window.__sim('bot'); r.char = 'ability'; out.push(r); }
  { const r = window.__sim('idle'); r.char = 'idle'; out.push(r); }
  return out;
});

let ok = true;
const check = (cond, msg) => { if (!cond) { ok = false; console.log('FAIL:', msg); } };

for (const [ri, r] of results.entries()) {
  const tag = `${r.char}#${ri}`;
  console.log(`${tag}: attacks=${r.attacks} hits=${r.hits} dodges=${r.dodges} perfect=${r.perfects} maxCombo=${r.maxCombo} score=${r.score} weight=${r.weight} energy=${r.energy} slow=${r.slowUses} mode=${r.mode}`);
  const log = r.log;
  check(r.mode === 'result', `${tag} should reach result`);
  check(log.length >= 14, `${tag} attack count >= 14 (got ${log.length})`);
  for (let i = 0; i < log.length; i++) {
    const a = log[i];
    if (a.rt < 5) check(a.move === 'chop' || a.move === 'sweep', `${tag} early moves (${a.rt} ${a.move})`);
    check(a.activeEnd <= 29.65, `${tag} activeEnd<=29.65 (${a.activeEnd})`);
    for (const z of a.zones) {
      check(z.x - z.w / 2 >= -0.421 && z.x + z.w / 2 <= 0.421, `${tag} zone in bounds x=${z.x} w=${z.w}`);
    }
    if (i > 0) {
      const p = log[i - 1];
      if (!(p.rt < 5 && a.rt < 5)) check(a.move !== p.move, `${tag} no repeat move ${p.rt}:${p.move} -> ${a.rt}:${a.move}`);
      if ((a.move === 'heavy' && p.move === 'double') || (a.move === 'double' && p.move === 'heavy')) check(false, `${tag} heavy adjacent to double`);
      const pEnd = Math.max(...p.zones.map((z) => z.b));
      const aStart = Math.min(...a.zones.map((z) => z.a));
      check(aStart >= pEnd - 0.001, `${tag} active windows overlap ${p.move}@${p.t} end ${pEnd} vs ${a.move}@${a.t} start ${aStart}`);
      const dt = a.t - p.t;
      check(dt >= 0.84 && dt <= 2.7, `${tag} interval ${dt.toFixed(2)} at t=${a.t}`);
      check(a.t >= p.total - 0.001, `${tag} next group before prev total ${p.total} vs ${a.t}`);
    }
  }
  const heavies = log.filter((a) => a.move === 'heavy');
  check(heavies.length >= 2 && heavies.length <= 3, `${tag} heavy count ${heavies.length}`);
  const doubles = log.filter((a) => a.move === 'double');
  check(doubles.length >= 2, `${tag} doubles>=2 (${doubles.length})`);
  check(log.some((a) => a.rt >= 5 && a.rt < 20 && a.move === 'sweep'), `${tag} sweep in phase2`);
  check(log.some((a) => a.rt >= 20), `${tag} phase3 exists`);
  if (r.char === 'idle') {
    check(r.hits > 0, `idle should get hit`);
    check(r.weight >= 0.1 && r.weight < 1, `idle weight in [0.1,1) (${r.weight})`);
    check(r.energy >= 0 && r.energy <= 100, `idle energy sane (${r.energy})`);
  } else {
    check(r.hits === 0, `${tag} bot should take 0 hits (got ${r.hits})`);
    check(r.dodges === log.length, `${tag} bot dodges==attacks (${r.dodges}/${log.length})`);
    check(r.weight === 1, `${tag} bot weight 1 (${r.weight})`);
    check(r.score >= r.dodges * 50, `${tag} score >= dodges*50 (${r.score})`);
    check(r.perfects >= 0 && r.perfects <= r.dodges, `${tag} perfects sane (${r.perfects})`);
    check(r.energy > 0 || r.slowUses > 0, `${tag} energy accrued (${r.energy})`);
  }
  if (r.char === 'ability') check(r.slowUses >= 1, `ability mode should trigger slow-mo (${r.slowUses})`);
  if (ri === 0) console.log('timeline:', log.map((a) => `${a.rt}:${a.move}`).join(' '));
}
console.log(ok ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
console.log('page errors:', errors.join('\n') || '(none)');
await browser.close();
server.close();
