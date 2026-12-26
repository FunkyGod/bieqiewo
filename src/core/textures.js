import * as THREE from 'three';

export function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// 若 assets/ 下存在同名贴图则异步替换（file:// 打开失败时保留程序纹理）
export function loadOverride(url, texture) {
  const loader = new THREE.TextureLoader();
  loader.load(
    url,
    (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.wrapS = texture.wrapS;
      t.wrapT = texture.wrapT;
      t.repeat.copy(texture.repeat);
      texture.image = t.image;
      texture.needsUpdate = true;
    },
    undefined,
    () => {}
  );
}

// ---------- 案板木纹 ----------
export function makeWoodTexture() {
  return canvasTex(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#b4743a');
    g.addColorStop(0.28, '#cf8e4c');
    g.addColorStop(0.55, '#dc9c57');
    g.addColorStop(0.8, '#c78543');
    g.addColorStop(1, '#b0703a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 木板拼缝（沿 z 方向）
    const planks = 5;
    for (let i = 1; i < planks; i++) {
      const x = (i * w) / planks;
      ctx.fillStyle = 'rgba(74,40,16,0.45)';
      ctx.fillRect(x - 2, 0, 4, h);
      ctx.fillStyle = 'rgba(255,220,170,0.10)';
      ctx.fillRect(x + 2, 0, 3, h);
    }
    // 木纹长丝
    for (let i = 0; i < 520; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 40 + Math.random() * 220;
      const dark = Math.random() > 0.45;
      ctx.strokeStyle = dark
        ? `rgba(112,62,24,${0.05 + Math.random() * 0.13})`
        : `rgba(250,214,160,${0.04 + Math.random() * 0.10})`;
      ctx.lineWidth = 0.7 + Math.random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + (Math.random() - 0.5) * 10, y + len * 0.33,
        x + (Math.random() - 0.5) * 10, y + len * 0.66,
        x + (Math.random() - 0.5) * 8, y + len
      );
      ctx.stroke();
    }
    // 木节
    for (let i = 0; i < 5; i++) {
      const kx = 40 + Math.random() * (w - 80);
      const ky = 60 + Math.random() * (h - 120);
      for (let r = 16; r > 0; r -= 3) {
        ctx.strokeStyle = `rgba(90,48,18,${0.10 + (16 - r) * 0.012})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 0.55, r, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // 刀痕
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const len = 20 + Math.random() * 70;
      const a = (Math.random() - 0.5) * 1.2;
      ctx.strokeStyle = 'rgba(255,235,200,0.10)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * len, y + Math.cos(a) * len);
      ctx.stroke();
    }
    // 中段受光
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.52, 12, w * 0.5, h * 0.52, w * 0.78);
    rad.addColorStop(0, 'rgba(255,232,180,0.22)');
    rad.addColorStop(0.6, 'rgba(255,210,150,0.05)');
    rad.addColorStop(1, 'rgba(50,24,8,0.28)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  });
}

// ---------- 后厨瓷砖墙 ----------
export function makeTileTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(0, 0, w, h);
    const tw = 64, th = 32;
    for (let row = 0; row * th < h; row++) {
      const off = (row % 2) * (tw / 2);
      for (let x = -tw; x < w + tw; x += tw) {
        const v = 34 + Math.random() * 20;
        ctx.fillStyle = `rgb(${v + 16},${v + 8},${v + 2})`;
        roundRect(ctx, x + off + 2, row * th + 2, tw - 4, th - 4, 4);
        ctx.fill();
        // 高光
        ctx.fillStyle = 'rgba(255,230,190,0.05)';
        ctx.fillRect(x + off + 6, row * th + 4, tw - 16, 3);
      }
    }
    // 烟熏与污渍
    for (let i = 0; i < 10; i++) {
      const gx = Math.random() * w, gy = Math.random() * h;
      const gr = ctx.createRadialGradient(gx, gy, 4, gx, gy, 80 + Math.random() * 60);
      gr.addColorStop(0, 'rgba(0,0,0,0.22)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
    const vg = ctx.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(0,0,0,0.45)');
    vg.addColorStop(0.45, 'rgba(255,190,120,0.06)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: [2, 1] });
}

// ---------- 金枪鱼红肉白脂纹 ----------
export function makeTunaTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e9564c');
    g.addColorStop(0.5, '#d8453f');
    g.addColorStop(1, '#c93a36');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,226,218,0.85)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = -h; i < w + h; i += 46) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.bezierCurveTo(i + 26, h * 0.33, i + 8, h * 0.66, i + 40, h);
      ctx.stroke();
    }
    // 肉面颗粒
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '255,180,160' : '150,30,30'},${0.05 + Math.random() * 0.08})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2);
    }
    const hl = ctx.createLinearGradient(0, 0, 0, h * 0.5);
    hl.addColorStop(0, 'rgba(255,255,255,0.16)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(0, 0, w, h * 0.5);
  });
}

// ---------- 刀区警示贴图（圆角 + 斜纹 + 发光描边） ----------
export function makeZoneTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.shadowColor = 'rgba(255,255,255,0.95)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  roundRect(ctx, 12, 12, 104, 104, 22);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.98)';
  ctx.lineWidth = 9;
  roundRect(ctx, 13, 13, 102, 102, 22);
  ctx.stroke();
  ctx.save();
  roundRect(ctx, 13, 13, 102, 102, 22);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 7;
  for (let i = -128; i < 256; i += 30) {
    ctx.beginPath();
    ctx.moveTo(i, 128);
    ctx.lineTo(i + 128, 0);
    ctx.stroke();
  }
  ctx.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- 圆形柔光（粒子 / 光斑 / 冲击波） ----------
export function makeGlowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeStreakTexture() {
  return canvasTex(256, 32, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.quadraticCurveTo(w * 0.6, 0, w, h / 2);
    ctx.quadraticCurveTo(w * 0.6, h, 0, h / 2);
    ctx.fill();
  });
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
