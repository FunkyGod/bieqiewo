import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'taptap-play');
fs.mkdirSync(path.join(out, 'locales'), { recursive: true });

// index.html：注入安全区样式与宿主桥，图片改 webp
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const safeCss = `<style id="tap-play-safe">
:root{--tap-t:0px;--tap-b:0px;--tap-r:0px;--tap-l:0px}
#hud{padding-top:calc(env(safe-area-inset-top,0px) + var(--tap-t) + 10px);padding-left:calc(env(safe-area-inset-left,0px) + var(--tap-l) + 14px);padding-right:calc(env(safe-area-inset-right,0px) + var(--tap-r) + 14px)}
#btn-pause{top:calc(env(safe-area-inset-top,0px) + var(--tap-t) + 10px);right:calc(env(safe-area-inset-right,0px) + var(--tap-r) + 12px)}
#btn-mute{top:calc(env(safe-area-inset-top,0px) + var(--tap-t) + 10px);right:calc(env(safe-area-inset-right,0px) + var(--tap-r) + 62px)}
#ability-wrap{bottom:calc(env(safe-area-inset-bottom,0px) + var(--tap-b) + 22px)}
#ability-tip{bottom:calc(env(safe-area-inset-bottom,0px) + var(--tap-b) + 98px)}
#callout{top:calc(env(safe-area-inset-top,0px) + var(--tap-t) + 142px)}
#hint{left:calc(env(safe-area-inset-left,0px) + var(--tap-l) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + var(--tap-b) + 30px)}
#select{padding-top:calc(env(safe-area-inset-top,0px) + var(--tap-t) + 16px);padding-bottom:calc(env(safe-area-inset-bottom,0px) + var(--tap-b) + 16px);padding-left:calc(env(safe-area-inset-left,0px) + var(--tap-l) + 14px);padding-right:calc(env(safe-area-inset-right,0px) + var(--tap-r) + 14px)}
#result{padding:calc(16px + var(--tap-t)) calc(16px + var(--tap-r)) calc(16px + var(--tap-b)) calc(16px + var(--tap-l))}
#pause{padding:calc(20px + var(--tap-t)) calc(20px + var(--tap-r)) calc(20px + var(--tap-b)) calc(20px + var(--tap-l))}
</style>
<script src="./tap-host-bridge.js"></script>
`;
html = html.replace('</head>', safeCss + '</head>');
html = html.replaceAll('assets/logo.png', 'assets/logo.webp');
fs.writeFileSync(path.join(out, 'index.html'), html);

// app.js：资源路径改 webp
let js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
js = js.replaceAll('assets/card_${i}.png', 'assets/card_${i}.webp')
       .replaceAll('assets/tex_chef_coat.png', 'assets/tex_chef_coat.webp')
       .replaceAll('assets/tex_tile_wall.png', 'assets/tex_tile_wall.webp')
       .replaceAll('assets/tex_tuna.png', 'assets/tex_tuna.webp')
       .replaceAll('assets/tex_wood_board.png', 'assets/tex_wood_board.webp');
fs.writeFileSync(path.join(out, 'app.js'), js);
console.log('taptap-play index/app built');
