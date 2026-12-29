// TapTap 开发者平台 H5 激励视频本地验收：无 SDK 降级 / 完整观看发奖 / 提前关闭不发奖 / 加载失败降级 / 小屏布局
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const DIR = path.resolve(process.argv[2] || 'dist/taptap-platform/bieqiewo');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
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
const fails = [];
const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) { ok = false; fails.push(msg); } };

async function openPage(w, h, mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  if (mode) {
    await page.evaluateOnNewDocument((mode) => {
      let closeCb = null, errorCb = null;
      window.__adCalls = [];
      window.tap = {
        createRewardedVideoAd(opts) {
          window.__adCalls.push({ type: 'create', opts });
          return {
            onLoad(cb) { window.__adCalls.push({ type: 'onLoad' }); },
            onError(cb) { errorCb = cb; },
            onClose(cb) { closeCb = cb; },
            load() {
              window.__adCalls.push({ type: 'load' });
              if (mode === 'error') return Promise.reject({ errno: '2004', errMsg: 'no fill' });
              if (mode === 'showfail') return Promise.resolve();
              return Promise.resolve();
            },
            show() {
              window.__adCalls.push({ type: 'show' });
              if (mode === 'showfail') return Promise.reject({ errCode: 1003, errMsg: 'internal error' });
              setTimeout(() => {
                if (mode === 'complete') closeCb && closeCb({ isEnded: true });
                else if (mode === 'cancel') closeCb && closeCb({ isEnded: false });
                else if (mode === 'onerror') errorCb && errorCb({ errCode: '1004', errMsg: 'no fill' });
              }, 80);
              return Promise.resolve();
            },
          };
        },
      };
    }, mode);
  }
  await page.goto(`http://localhost:${port}/index.html`, { waitUntil: 'networkidle0' });
  await sleep(600);
  return { page, errors };
}

async function reachResult(page, score = 120) {
  await page.click('#btn-start');
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    if (await page.evaluate(() => window.__state && window.__state.mode === 'playing')) break;
    await sleep(100);
  }
  await page.evaluate((score) => { window.__state.score = score; window.__endGame(); }, score);
  await sleep(400);
}

// 1) 无 SDK：入口隐藏，原流程正常
{
  const { page, errors } = await openPage(390, 844, null);
  check(await page.evaluate(() => document.getElementById('tap-ad-box').classList.contains('hidden')), '[no-sdk] ad box hidden');
  check(await page.evaluate(() => !!window.__tapRewarded && !window.__tapRewarded.isAvailable()), '[no-sdk] sdk detected unavailable');
  await reachResult(page, 120);
  const base0 = await page.evaluate(() => window.__state.score);
  check(await page.evaluate((b) => document.getElementById('rating-score').textContent.startsWith(String(b)), base0), `[no-sdk] result score normal ${base0}`);
  check(await page.evaluate(() => document.getElementById('tap-ad-box').classList.contains('hidden')), '[no-sdk] box still hidden on result');
  await page.click('#btn-again');
  await sleep(150);
  check(await page.evaluate(() => window.__state.mode === 'countdown'), '[no-sdk] again works');
  check(errors.length === 0, '[no-sdk] no page/console errors ' + errors.join(';'));
  await page.close();
}

// 2) 完整观看：按钮显示，点击后发双倍得分，按钮禁用
{
  const { page, errors } = await openPage(390, 844, 'complete');
  await reachResult(page, 120);
  check(await page.evaluate(() => !document.getElementById('tap-ad-box').classList.contains('hidden')), '[complete] ad box visible on result');
  check((await page.$eval('#tap-ad-double', (el) => el.textContent)).includes('本局得分翻倍'), '[complete] button label');
  await page.click('#tap-ad-double');
  await sleep(250);
  check(await page.evaluate(() => document.getElementById('rating-score').textContent.startsWith('240')), '[complete] score doubled 120 -> 240');
  check(await page.evaluate(() => document.getElementById('tap-ad-double').disabled), '[complete] button disabled after reward');
  check(await page.evaluate(() => window.__tapRewarded.isRewarded() && !window.__tapRewarded.isPending()), '[complete] rewarded state true');
  check((await page.evaluate(() => document.getElementById('tap-ad-status').textContent)).includes('翻倍'), '[complete] reward status text');
  const calls = await page.evaluate(() => window.__adCalls.map((c) => c.type));
  check(calls.includes('load') && calls.includes('show'), '[complete] official load->show called ' + JSON.stringify(calls));
  // 新一轮重置
  await page.click('#btn-again');
  await sleep(200);
  const t1 = Date.now();
  while (Date.now() - t1 < 30000) {
    if (await page.evaluate(() => window.__state.mode === 'playing')) break;
    await sleep(100);
  }
  await page.evaluate(() => { window.__state.score = 80; window.__endGame(); });
  await sleep(500);
  check(await page.evaluate(() => window.__state.mode === 'result' && !window.__tapRewarded.isRewarded() && !document.getElementById('tap-ad-double').disabled), '[complete] reset for next result');
  check(errors.length === 0, '[complete] no page/console errors ' + errors.join(';'));
  await page.close();
}

// 3) 提前关闭：不发奖，可正常继续
{
  const { page, errors } = await openPage(390, 844, 'cancel');
  await reachResult(page, 120);
  await page.click('#tap-ad-double');
  await sleep(250);
  const base1 = await page.evaluate(() => window.__state.score);
  check(await page.evaluate((b) => document.getElementById('rating-score').textContent.startsWith(String(b)), base1), `[cancel] score stays ${base1}`);
  check(await page.evaluate(() => !window.__tapRewarded.isRewarded() && !window.__tapRewarded.isPending()), '[cancel] not rewarded');
  check((await page.evaluate(() => document.getElementById('tap-ad-status').textContent)).includes('未看完'), '[cancel] cancel message');
  check(!(await page.evaluate(() => document.getElementById('tap-ad-double').disabled)), '[cancel] can retry');
  check(errors.length === 0, '[cancel] no page/console errors ' + errors.join(';'));
  await page.close();
}

// 4) 加载失败 / 展示失败 / onError：不发奖、不阻断、不抛错
for (const mode of ['error', 'showfail', 'onerror']) {
  const { page, errors } = await openPage(390, 844, mode);
  await reachResult(page, 120);
  await page.click('#tap-ad-double');
  await sleep(400);
  const baseM = await page.evaluate(() => window.__state.score);
  check(await page.evaluate((b) => document.getElementById('rating-score').textContent.startsWith(String(b)), baseM), `[${mode}] score stays ${baseM}`);
  check(await page.evaluate(() => !window.__tapRewarded.isRewarded() && !window.__tapRewarded.isPending()), `[${mode}] not rewarded / not pending`);
  check((await page.evaluate(() => document.getElementById('tap-ad-status').textContent)).includes('不影响'), `[${mode}] graceful message`);
  check(errors.length === 0, `[${mode}] no page/console errors ` + errors.join(';'));
  await page.click('#btn-again');
  await sleep(150);
  check(await page.evaluate(() => window.__state.mode === 'countdown'), `[${mode}] main flow still works`);
  await page.close();
}

// 5) 小屏布局与尺寸
for (const [w, h] of [[320, 568], [390, 844]]) {
  const { page } = await openPage(w, h, 'complete');
  await reachResult(page, 120);
  const layout = await page.evaluate(() => {
    const box = document.getElementById('tap-ad-box').getBoundingClientRect();
    const card = document.getElementById('result-card').getBoundingClientRect();
    const btn = document.getElementById('tap-ad-double').getBoundingClientRect();
    return { boxInViewport: box.top >= 0 && box.bottom <= window.innerHeight, cardTop: card.top, cardBottom: card.bottom, innerHeight: window.innerHeight, btnW: btn.width, btnH: btn.height, overflowX: document.documentElement.scrollWidth > window.innerWidth };
  });
  const btnCss = await page.$eval('#tap-ad-double', (el) => { const cs = getComputedStyle(el); return { height: parseFloat(cs.height), width: parseFloat(cs.width) }; });
  check(layout.boxInViewport, `[${w}x${h}] ad box within viewport ${JSON.stringify(layout)}`);
  check(btnCss.width > 150 && btnCss.height >= 42, `[${w}x${h}] ad button CSS size ${btnCss.width.toFixed(0)}x${btnCss.height.toFixed(0)}`);
  check(!layout.overflowX, `[${w}x${h}] no horizontal overflow`);
  await page.close();
}

console.log('fails:', fails.length ? fails.join(' | ') : '(none)');
console.log(ok ? 'TAPTAP ADS VERIFY OK' : 'TAPTAP ADS VERIFY FAILED');
await browser.close();
server.close();
process.exit(ok ? 0 : 1);
