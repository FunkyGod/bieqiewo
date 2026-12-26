import * as THREE from 'three';
import { makeWoodTexture, makeTileTexture, loadOverride, canvasTex } from '../core/textures.js';
import { rand } from '../core/utils.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
const mesh = (geo, mat, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

export function buildKitchen(scene) {
  scene.background = new THREE.Color(0x0c0705);
  scene.fog = new THREE.Fog(0x140b07, 8.5, 17);

  // ---------- 灯光 ----------
  const hemi = new THREE.HemisphereLight(0xffe3c2, 0x2b160a, 0.34);
  scene.add(hemi);

  const key = new THREE.SpotLight(0xffd9a8, 100, 13, 0.8, 0.6, 1.7);
  key.position.set(0.6, 3.7, 2.3);
  key.target.position.set(0, 0, 0.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0007;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 11;
  scene.add(key, key.target);

  const rim = new THREE.PointLight(0x7fb2ff, 8, 9, 2);
  rim.position.set(-0.3, 2.0, -2.5);
  scene.add(rim);

  const stoveGlow = new THREE.PointLight(0x42bdeb, 16, 4.2, 2);
  stoveGlow.position.set(1.15, 1.0, -2.35);
  scene.add(stoveGlow);

  const warmFill = new THREE.PointLight(0xffa45c, 16, 6.5, 2);
  warmFill.position.set(-1.9, 1.35, 1.3);
  scene.add(warmFill);

  const backFill = new THREE.PointLight(0xffc98a, 5, 5, 2);
  backFill.position.set(1.5, 1.6, -1.9);
  scene.add(backFill);

  // ---------- 地面 / 墙 ----------
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x18120e, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.86;
  floor.receiveShadow = true;
  scene.add(floor);

  const tileTex = makeTileTexture();
  loadOverride('assets/tex_tile_wall.png', tileTex);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 6.6),
    new THREE.MeshStandardMaterial({ map: tileTex, color: 0xa8a19a, roughness: 0.48, metalness: 0.04 })
  );
  wall.position.set(0, 1.8, -3.55);
  scene.add(wall);

  // 墙面搁架 + 罐子
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.7 });
  for (const sy of [1.62, 2.22]) {
    const shelf = mesh(box(4.6, 0.07, 0.34), shelfMat);
    shelf.position.set(0, sy, -3.28);
    scene.add(shelf);
  }
  const jarColors = [0xb8862a, 0x6a3a1a, 0xdfe6ee, 0x8a4a22, 0x4f7a36];
  for (let i = 0; i < 9; i++) {
    const x = -2.0 + i * 0.5 + (i % 2) * 0.08;
    const h = 0.22 + (i % 3) * 0.07;
    const jar = mesh(cyl(0.1, 0.1, h, 12), new THREE.MeshStandardMaterial({
      color: jarColors[i % jarColors.length], roughness: 0.3, metalness: 0.15,
    }));
    jar.position.set(x, 1.66 + h / 2, -3.26);
    scene.add(jar);
    const lid = mesh(cyl(0.105, 0.105, 0.035, 12), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.5, roughness: 0.4 }));
    lid.position.set(x, 1.66 + h + 0.017, -3.26);
    scene.add(lid);
  }
  // 挂着的平底锅 / 汤勺
  const steel = new THREE.MeshStandardMaterial({ color: 0x8f979c, metalness: 0.85, roughness: 0.35 });
  for (const [px, pr] of [[-1.9, 0.22], [-1.35, 0.17]]) {
    const pan = mesh(cyl(pr, pr, 0.05, 22), steel);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.72, -3.42);
    scene.add(pan);
    const handle = mesh(box(0.05, 0.34, 0.04), steel);
    handle.position.set(px, 3.02, -3.42);
    scene.add(handle);
  }
  for (const lx of [1.55, 1.85, 2.15]) {
    const ladle = mesh(cyl(0.02, 0.02, 0.55, 8), steel);
    ladle.position.set(lx, 2.72, -3.4);
    scene.add(ladle);
    const bowl = mesh(new THREE.SphereGeometry(0.085, 12, 8), steel);
    bowl.scale.set(1, 0.6, 1);
    bowl.position.set(lx, 2.44, -3.4);
    scene.add(bowl);
  }

  // ---------- 长案板 ----------
  const woodTex = makeWoodTexture();
  loadOverride('assets/tex_wood_board.png', woodTex);
  const woodSide = new THREE.MeshStandardMaterial({ color: 0x884a26, roughness: 0.75 });
  const boardMats = [
    woodSide, woodSide,
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.58, metalness: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0x4a2a12, roughness: 0.9 }),
    woodSide, woodSide,
  ];
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.16, 3.08), boardMats);
  board.position.set(0, -0.08, 0.55);
  board.receiveShadow = true;
  board.castShadow = true;
  scene.add(board);

  // 桌体
  const table = mesh(box(2.08, 0.62, 3.9), new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: 0.85 }));
  table.position.set(0, -0.47, 0.55);
  scene.add(table);

  // 后厨台面
  const counter = mesh(box(7.4, 1.32, 0.75), new THREE.MeshStandardMaterial({ color: 0x2a201a, roughness: 0.85 }));
  counter.position.set(0, 0.1, -2.9);
  scene.add(counter);
  const counterTop = mesh(box(7.5, 0.07, 0.86), new THREE.MeshStandardMaterial({ color: 0x3d312a, roughness: 0.4, metalness: 0.55 }));
  counterTop.position.set(0, 0.78, -2.9);
  scene.add(counterTop);

  // 灶台 + 蓝火
  const grate = mesh(box(1.8, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 0.55, metalness: 0.65 }));
  grate.position.set(0, 0.84, -2.76);
  scene.add(grate);
  const flames = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x42bdeb, transparent: true, opacity: 0.95 });
  const flameCore = new THREE.MeshBasicMaterial({ color: 0xd6f1ff, transparent: true, opacity: 0.92 });
  const POT_X = 1.25, POT_Z = -2.74;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.19, 10), flameMat);
    outer.position.y = 0.095;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), flameCore);
    inner.position.y = 0.06;
    g.add(outer, inner);
    g.position.set(POT_X + Math.cos(a) * 0.17, 0.86, POT_Z + Math.sin(a) * 0.17);
    scene.add(g);
    flames.push(g);
  }
  const flameDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.25, 24),
    new THREE.MeshBasicMaterial({ color: 0x2f86e8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  flameDisc.rotation.x = -Math.PI / 2;
  flameDisc.position.set(POT_X, 0.875, POT_Z);
  scene.add(flameDisc);

  // 铜锅 + 蒸汽
  const copper = new THREE.MeshStandardMaterial({ color: 0xbb6c3d, metalness: 0.82, roughness: 0.3 });
  const pots = [[-1.2, 0.26, 0.38], [1.25, 0.23, 0.32]];
  for (const [px, pr, ph] of pots) {
    const pot = mesh(cyl(pr, pr * 0.9, ph, 26), copper);
    pot.position.set(px, 0.82 + ph / 2, -2.74);
    scene.add(pot);
    const rimRing = mesh(new THREE.TorusGeometry(pr, 0.02, 8, 26), copper);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.set(px, 0.82 + ph, -2.74);
    scene.add(rimRing);
    const lid = mesh(cyl(pr * 1.02, pr * 1.02, 0.028, 26), copper);
    lid.position.set(px, 0.82 + ph + 0.015, -2.74);
    scene.add(lid);
    const knob = mesh(new THREE.SphereGeometry(0.045, 10, 8), copper);
    knob.position.set(px, 0.82 + ph + 0.06, -2.74);
    scene.add(knob);
  }

  // 蒸汽粒子
  const steamTex = canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const steam = [];
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const potX = pots[i % 2][0] + rand(-0.12, 0.12);
    sp.position.set(potX, 1.3 + Math.random() * 0.4, -2.7);
    sp.scale.setScalar(0.3 + Math.random() * 0.25);
    scene.add(sp);
    steam.push({ sp, mat, life: Math.random(), speed: 0.16 + Math.random() * 0.14, x: potX, base: 0.3 + Math.random() * 0.25 });
  }

  // 抽油烟机
  const hood = mesh(box(4.6, 0.55, 1.45), new THREE.MeshStandardMaterial({ color: 0x211c18, roughness: 0.5, metalness: 0.55 }));
  hood.position.set(0, 2.92, -2.5);
  scene.add(hood);
  const hoodLip = mesh(box(4.7, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: 0x3a332d, roughness: 0.4, metalness: 0.6 }));
  hoodLip.position.set(0, 2.63, -2.5);
  scene.add(hoodLip);

  // 吊灯（参考图顶部白色灯条）
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff4e0 });
  const lamp = new THREE.Mesh(cyl(0.05, 0.05, 0.85, 12), lampMat);
  lamp.position.set(0.12, 2.8, -1.0);
  scene.add(lamp);
  const lampCone = mesh(cyl(0.03, 0.23, 0.16, 18, true), new THREE.MeshStandardMaterial({
    color: 0x1c1714, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide,
  }));
  lampCone.position.set(0.12, 2.34, -1.0);
  scene.add(lampCone);
  // 暖色小灯罩（两侧）
  for (const lx of [-2.3, 2.3]) {
    const cord = new THREE.Mesh(cyl(0.012, 0.012, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    cord.position.set(lx, 3.3, -2.1);
    scene.add(cord);
    const shade = mesh(new THREE.ConeGeometry(0.26, 0.24, 18, 1, true), new THREE.MeshStandardMaterial({
      color: 0x8a3a1e, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide,
    }));
    shade.position.set(lx, 2.82, -2.1);
    scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
    bulb.position.set(lx, 2.72, -2.1);
    scene.add(bulb);
  }

  // 暖光格子灯笼（对齐主视觉）
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xca8a45, metalness: 0.65, roughness: 0.34 });
  const lanternBodyMat = new THREE.MeshStandardMaterial({ color: 0xffb85a, emissive: 0xff9a3a, emissiveIntensity: 1.15, roughness: 0.55 });
  const lanternRibMat = new THREE.MeshStandardMaterial({ color: 0x5a2412, roughness: 0.6 });
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0xc4261a, roughness: 0.8 });
  for (const lx of [-1.12, 1.12]) {
    const lg = new THREE.Group();
    const cord = new THREE.Mesh(cyl(0.008, 0.008, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x221100 }));
    cord.position.y = 0.44; lg.add(cord);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.28, 18), lanternBodyMat);
    lg.add(body);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(box(0.016, 0.29, 0.016), lanternRibMat);
      const a = (i / 6) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.165, 0, Math.sin(a) * 0.165);
      lg.add(rib);
    }
    for (const ry of [-0.09, 0.09]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.012, 6, 22), lanternRibMat);
      hoop.rotation.x = Math.PI / 2; hoop.position.y = ry; lg.add(hoop);
    }
    const c1 = mesh(cyl(0.19, 0.17, 0.05, 16), goldMat); c1.position.y = 0.165; lg.add(c1);
    const c2 = mesh(cyl(0.17, 0.15, 0.05, 16), goldMat); c2.position.y = -0.165; lg.add(c2);
    const tassel = mesh(cyl(0.022, 0.04, 0.26, 8), tasselMat);
    tassel.position.y = -0.32; lg.add(tassel);
    lg.position.set(lx, 2.02, -2.55);
    scene.add(lg);
    const lLight = new THREE.PointLight(0xffa860, 2.0, 3.2, 2);
    lLight.position.set(lx, 1.86, -2.25);
    scene.add(lLight);
  }

  // 月夜窗（右侧墙面，蓝夜+圆月+竹影+窗格）
  const winTex = canvasTex(160, 224, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#10224a'); g.addColorStop(0.6, '#1c3d70'); g.addColorStop(1, '#0b1830');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const mg = ctx.createRadialGradient(w * 0.7, h * 0.26, 4, w * 0.7, h * 0.26, 38);
    mg.addColorStop(0, 'rgba(255,250,225,1)'); mg.addColorStop(0.55, 'rgba(220,236,255,0.85)'); mg.addColorStop(1, 'rgba(180,210,255,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w * 0.7, h * 0.26, 38, 0, Math.PI * 2); ctx.fill();
    // 竹影
    ctx.strokeStyle = 'rgba(10,24,20,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w * 0.16, h); ctx.quadraticCurveTo(w * 0.2, h * 0.55, w * 0.12, h * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.28, h); ctx.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.24, h * 0.36); ctx.stroke();
    ctx.fillStyle = 'rgba(10,24,20,0.9)';
    for (const [lx, ly, a] of [[0.2, 0.42, -0.5], [0.24, 0.5, 0.4], [0.14, 0.3, -0.3], [0.3, 0.66, 0.6], [0.17, 0.62, -0.6]]) {
      ctx.save(); ctx.translate(w * lx, h * ly); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // 窗格
    ctx.strokeStyle = 'rgba(20,12,8,0.96)'; ctx.lineWidth = 8;
    for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, (i * h) / 3); ctx.lineTo(w, (i * h) / 3); ctx.stroke(); }
    for (let i = 1; i < 2; i++) { ctx.beginPath(); ctx.moveTo((i * w) / 2, 0); ctx.lineTo((i * w) / 2, h); ctx.stroke(); }
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.28), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(1.02, 1.92, -3.52);
  scene.add(win);
  const winGlow = new THREE.PointLight(0x6fa8ff, 2.5, 3.2, 2);
  winGlow.position.set(0.95, 1.9, -3.0);
  scene.add(winGlow);

  // 青花瓷罐
  for (const [px, ph] of [[-0.55, 0.34], [0.55, 0.3]]) {
    const jar = mesh(cyl(0.11, 0.13, ph, 16), new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.3, metalness: 0.05 }));
    jar.position.set(px, 2.26 + ph / 2, -3.26);
    scene.add(jar);
    const band = mesh(cyl(0.112, 0.118, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0x2b5aa8, roughness: 0.4 }));
    band.position.set(px, 2.26 + ph * 0.6, -3.26);
    scene.add(band);
    const lid = mesh(cyl(0.115, 0.115, 0.035, 16), goldMat);
    lid.position.set(px, 2.26 + ph + 0.017, -3.26);
    scene.add(lid);
  }

  // 两侧瓶子
  const glassColors = [0x1f4a2c, 0x4a2410, 0x14110f, 0x2a1208, 0x1c2e36, 0x3a2a10];
  const bottleSpots = [
    [-1.04, 0.02, 0.52], [-1.2, 0.52, 0.62], [-1.0, 1.02, 0.46], [-1.18, 1.52, 0.56], [-1.06, 1.95, 0.42],
    [1.06, 0.1, 0.5], [1.22, 0.6, 0.58], [1.02, 1.08, 0.44], [1.2, 1.6, 0.52], [1.08, 2.0, 0.4],
  ];
  bottleSpots.forEach(([bx, bz, bh], i) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: glassColors[i % glassColors.length], roughness: 0.15, metalness: 0.3,
    });
    const body = mesh(cyl(0.072, 0.082, bh, 14), mat);
    body.position.y = bh / 2;
    const shoulder = mesh(cyl(0.03, 0.072, 0.1, 14), mat);
    shoulder.position.y = bh + 0.05;
    const neck = mesh(cyl(0.027, 0.03, 0.16, 10), mat);
    neck.position.y = bh + 0.18;
    const cap = mesh(cyl(0.033, 0.033, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0xd0a84e, metalness: 0.75, roughness: 0.3 }));
    cap.position.y = bh + 0.27;
    g.add(body, shoulder, neck, cap);
    g.position.set(bx, -0.14, bz);
    scene.add(g);
  });

  // 碗堆
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0xece2cc, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const bowl = mesh(cyl(0.135, 0.085, 0.1, 20), bowlMat);
    bowl.position.set(1.04, -0.1 + i * 0.085, 0.4);
    scene.add(bowl);
  }
  const redBowl = mesh(cyl(0.115, 0.07, 0.095, 20), new THREE.MeshStandardMaterial({ color: 0x8c3b2a, roughness: 0.45 }));
  redBowl.position.set(-1.08, -0.1, 1.98);
  scene.add(redBowl);
  // 小调料碟
  const dish = mesh(cyl(0.07, 0.055, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xf0e8d6, roughness: 0.4 }));
  dish.position.set(1.1, -0.12, 2.2);
  scene.add(dish);

  // 案板前景装饰：小葱、香菇、红椒（位于可玩区外侧）
  const onionGreen = new THREE.MeshStandardMaterial({ color: 0x5e9a34, roughness: 0.6 });
  const onionWhite = new THREE.MeshStandardMaterial({ color: 0xf2ead2, roughness: 0.55 });
  for (let i = 0; i < 4; i++) {
    const len = 0.5 + i * 0.06;
    const stalk = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, len, 4, 8), onionGreen);
    stalk.rotation.x = Math.PI / 2;
    stalk.rotation.z = (i - 1.5) * 0.12;
    stalk.position.set(-0.64 + i * 0.035, 0.035, 1.55 + i * 0.03);
    stalk.castShadow = true;
    scene.add(stalk);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), onionWhite);
    bulb.position.set(-0.64 + i * 0.035, 0.035, 1.28 + i * 0.03);
    bulb.scale.set(1, 0.9, 1.6);
    scene.add(bulb);
  }
  const mushroomCap = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.65 });
  const mushroomStem = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.6 });
  for (const [mx, mz, ms] of [[0.63, 1.5, 1], [-0.6, -0.25, 0.8], [0.66, 1.86, 0.7]]) {
    const mg = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.09, 12), mushroomStem);
    stem.position.y = 0.045; mg.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), mushroomCap);
    cap.scale.set(1, 0.55, 1); cap.position.y = 0.095; mg.add(cap);
    mg.position.set(mx, 0, mz); mg.scale.setScalar(ms);
    mg.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(mg);
  }
  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xc9271c, roughness: 0.4 });
  const chili = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.18, 4, 10), chiliMat);
  chili.rotation.z = Math.PI / 2; chili.rotation.y = 0.35;
  chili.position.set(0.56, 0.035, 2.0);
  chili.castShadow = true;
  scene.add(chili);
  const chiliStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 6), onionGreen);
  chiliStem.position.set(0.42, 0.035, 1.99); chiliStem.rotation.z = Math.PI / 2; scene.add(chiliStem);

  function update(dt, time) {
    // 灶火跳动
    const flick = 0.85 + Math.sin(time * 17) * 0.1 + Math.sin(time * 29.3) * 0.06;
    stoveGlow.intensity = 16 * flick;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      f.scale.set(1 + Math.sin(time * 21 + i * 2) * 0.08, 0.85 + Math.sin(time * 24 + i * 1.7) * 0.22, 1);
    }
    // 蒸汽
    for (const s of steam) {
      s.life += dt * s.speed;
      if (s.life > 1) s.life = 0;
      s.sp.position.y = 1.3 + s.life * 1.15;
      s.sp.position.x = s.x + Math.sin(s.life * 5 + s.x * 3) * 0.09;
      s.mat.opacity = Math.sin(s.life * Math.PI) * 0.34;
      s.sp.scale.setScalar(s.base + s.life * 0.35);
    }
    // 暖光呼吸
    warmFill.intensity = 16 + Math.sin(time * 1.7) * 1.5;
  }

  return { key, rim, stoveGlow, update };
}
