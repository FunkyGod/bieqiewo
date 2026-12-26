import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 18782;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webp': 'image/webp',
};

import {buildSync} from 'esbuild';
const bundle=buildSync({stdin:{contents:fs.readFileSync('src/main.js','utf8')+`
window.pose=(name,kind,level,move,portion)=>{
 selectChar(kind);clearAttacks();
 state.mode=name;showScreen(name==='playing'?'play':'select');
 state.roundT=1;state.worldT=0;
 if(move){window.__nextMove=move;trySpawnAttack();state.worldT=state.attacks[0].move.tele*portion;updateAttacks()}
 player.setCut(level);player.group.position.set(0,0,PLAYER_Z);
 chef.update(.01,0,state.attacks[0],state.worldT);
 const preset=CAM[name==='playing'?'play':'select'];
 camera.position.copy(preset.pos);camera.lookAt(preset.look);
 renderer.render(scene,camera);
 return renderer.info.render.calls
}`,resolveDir:path.resolve('src')},bundle:true,write:false}).outputFiles[0].contents;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  if(p==='/app.js')res.end(bundle);else fs.createReadStream(file).pipe(res);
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
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[err] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));


try {
 await page.evaluateOnNewDocument(()=>{window.requestAnimationFrame=cb=>{window.lastFrame=cb;return 1}});
 await page.goto('http://localhost:'+PORT+'/',{waitUntil:'networkidle0'});
 for(const [key,kind,level,move,portion] of [['menu','tofu',0],['idle','tofu',0],['tele','tuna',1,'chop',.57],['impact','carrot',0,'chop',1.01],['late','carrot',3,'sweep',.38]]) {
    if(process.argv.length>2&&!process.argv.slice(2).includes(key))continue;
    const args=[key==='menu'?'select':'playing',kind,level,move,portion];
    console.log(key,await page.evaluate(a=>pose(...a),args));
    await sleep(280);
    await page.evaluate(a=>pose(...a),args);
    await page.screenshot({path:path.join(outDir,'rig_'+key+'.png')});
 }
}finally{console.log(logs);await browser.close();server.close();}
