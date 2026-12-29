// 构建 TapTap 开发者平台 H5 包（仅此包包含可选激励视频入口；主版本 index.html/app.js 不变）
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outRoot = path.join(root, 'dist', 'taptap-platform');
const pkgDir = path.join(outRoot, 'bieqiewo');
const assetsDir = path.join(pkgDir, 'assets');

fs.mkdirSync(assetsDir, { recursive: true });
// 清除旧的入口文件与脚本，保留 assets/*.webp 原图
for (const name of ['index.html', 'app.js', 'tap-ad-manager.js', 'taptap-ad.js']) {
  fs.rmSync(path.join(pkgDir, name), { force: true });
}
for (const name of [
  'card_carrot.webp', 'card_tofu.webp', 'card_tuna.webp', 'logo.webp',
  'tex_chef_coat.webp', 'tex_tile_wall.webp', 'tex_tuna.webp', 'tex_wood_board.webp',
]) {
  if (!fs.existsSync(path.join(assetsDir, name))) throw new Error('missing asset ' + name);
}

// index.html：资源改 webp + 注入广告按钮样式/结构与两个脚本
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replaceAll('assets/logo.png', 'assets/logo.webp');
const adCss = `<style id="tap-ad-css">
  #tap-ad-box { margin-top: 10px; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  #tap-ad-box.hidden { display: none !important; }
  #tap-ad-double {
    width: 100%; height: 42px; border-radius: 14px; cursor: pointer; font-family: inherit;
    font-size: 14px; font-weight: 900; letter-spacing: .5px; color: #ffe9c9;
    background: rgba(255,255,255,0.1); border: 1.5px dashed rgba(255,200,140,0.55);
    transition: transform .08s, background .15s, opacity .15s;
  }
  #tap-ad-double:active { transform: translateY(2px); }
  #tap-ad-double:disabled { opacity: .62; cursor: default; }
  #tap-ad-status { font-size: 10px; line-height: 1.35; font-weight: 700; color: #ffcf87; text-align: center; min-height: 0; }
  #tap-ad-status:empty { display: none; }
</style>
`;
const adMarkup = `      <div id="tap-ad-box" class="hidden">
        <button id="tap-ad-double" type="button">📺 看视频 · 本局得分翻倍</button>
        <div id="tap-ad-status"></div>
      </div>
`;
html = html.replace('</head>', adCss + '</head>');
html = html.replace(
  /<div id="result-btns">[\s\S]*?<\/div>/,
  (block) => block + '\n' + adMarkup + '      <script src="tap-ad-manager.js"></script>\n      <script src="taptap-ad.js"></script>'
);
if (!html.includes('id="tap-ad-double"')) throw new Error('failed to inject ad markup into index.html');
if (!html.includes('tap-ad-manager.js')) throw new Error('failed to inject ad scripts into index.html');
fs.writeFileSync(path.join(pkgDir, 'index.html'), html);

// app.js：只替换图片扩展名为 webp，其他逻辑保持主版本一致
let js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
js = js
  .replaceAll('assets/card_${i}.png', 'assets/card_${i}.webp')
  .replaceAll('assets/tex_chef_coat.png', 'assets/tex_chef_coat.webp')
  .replaceAll('assets/tex_tile_wall.png', 'assets/tex_tile_wall.webp')
  .replaceAll('assets/tex_tuna.png', 'assets/tex_tuna.webp')
  .replaceAll('assets/tex_wood_board.png', 'assets/tex_wood_board.webp');
fs.writeFileSync(path.join(pkgDir, 'app.js'), js);

// 广告代码：官方生成模板 + 业务适配脚本
fs.copyFileSync(path.join(root, 'src', 'taptap-ad-manager.js'), path.join(pkgDir, 'tap-ad-manager.js'));
fs.copyFileSync(path.join(root, 'src', 'taptap-ad.js'), path.join(pkgDir, 'taptap-ad.js'));

// 打包 zip（根目录 bieqiewo/，用 Python zipfile 写入，避免系统缺少 zip 命令）
const zipPath = path.join(outRoot, 'bieqiewo-h5.zip');
fs.rmSync(zipPath, { force: true });
const py = `import os, zipfile
root = r'${outRoot}'
out = r'${zipPath}'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for base, dirs, files in os.walk(os.path.join(root, 'bieqiewo')):
        dirs.sort(); files.sort()
        for f in files:
            full = os.path.join(base, f)
            z.write(full, os.path.relpath(full, root).replace(os.sep, '/'))
`;
execFileSync('python', ['-c', py], { stdio: 'inherit' });
console.log('built', pkgDir);
console.log('zip', zipPath, fs.statSync(zipPath).size, 'bytes');
