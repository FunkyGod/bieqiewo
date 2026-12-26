import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeTunaTexture, loadOverride } from '../core/textures.js';

const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x3a2116, side: THREE.BackSide });

function outline(mesh, scale = 1.05) {
  const o = new THREE.Mesh(mesh.geometry, OUTLINE);
  o.scale.setScalar(scale);
  mesh.add(o);
  return mesh;
}

// 大眼睛 + 眉毛 + 张嘴 + 腮红（对齐 concept_ingredients.png）
// 返回可动部件，供受击 4 档表情切换
function addFace(root, opt) {
  const {
    x = 0, y, z, eyeW = 0.034, eyeH = 0.04, gap = 0.055,
    browY, mouthY, mouthZ, mouthW = 0.075,
    blush = true, blushX, blushY, blushZ,
  } = opt;
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.27 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x321c17, roughness: 0.25 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x321c17, roughness: 0.76 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x5e1714, roughness: 0.6 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xde695d, roughness: 0.55 });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xf39986, roughness: 0.7, transparent: true, opacity: 0.88 });

  const brows = [], eyes = [], cheeks = [];
  for (const sx of [-1, 1]) {
    const ex = x + gap * sx;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), scleraMat);
    sclera.scale.set(eyeW, eyeH, eyeW * 0.55);
    sclera.position.set(ex, y, z);
    root.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), pupilMat);
    pupil.scale.set(eyeW * 0.58, eyeH * 0.64, eyeW * 0.36);
    pupil.position.set(ex - sx * eyeW * 0.06, y - eyeH * 0.04, z + eyeW * 0.42);
    root.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(eyeW * 0.21, 8, 6), glintMat);
    glint.position.set(ex + eyeW * 0.18, y + eyeH * 0.24, z + eyeW * 0.72);
    root.add(glint);
    eyes.push({ sclera, pupil, glint, baseX: ex, baseY: y, baseZ: z, eyeW, eyeH });
    // 凶凶的眉毛
    const brow = new THREE.Mesh(new RoundedBoxGeometry(eyeW * 1.95, eyeW * 0.36, eyeW * 0.4, 2, eyeW * 0.14), browMat);
    brow.position.set(ex, browY, z + eyeW * 0.16);
    brow.rotation.z = sx * 0.36;
    brow.userData.baseY = browY;
    brow.userData.sx = sx;
    root.add(brow);
    brows.push(brow);
    if (blush) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), blushMat);
      b.scale.set(eyeW * 0.8, eyeH * 0.42, eyeW * 0.18);
      b.position.set(blushX ?? x + gap * sx * 1.85, blushY ?? y - eyeH * 0.9, blushZ ?? z - eyeW * 0.1);
      root.add(b);
      cheeks.push(b);
    }
  }
  // 张开的嘴 + 舌头
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(x, mouthY, mouthZ);
  root.add(mouthGroup);
  const mouth = new THREE.Mesh(new RoundedBoxGeometry(mouthW, mouthW * 0.72, mouthW * 0.3, 3, mouthW * 0.22), mouthMat);
  mouthGroup.add(mouth);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), tongueMat);
  tongue.scale.set(mouthW * 0.32, mouthW * 0.2, mouthW * 0.13);
  tongue.position.set(0, -mouthW * 0.15, mouthW * 0.17);
  mouthGroup.add(tongue);

  return {
    brows, eyes, cheeks, mouth, mouthGroup, tongue,
    // level 0 自信笑 / 1 惊讶圆嘴 / 2 担忧 / 3 惊慌
    setExpression(level) {
      for (const b of brows) {
        const sx = b.userData.sx;
        if (level === 0) { b.rotation.z = sx * 0.34; b.position.y = b.userData.baseY; }
        else if (level === 1) { b.rotation.z = sx * 0.06; b.position.y = b.userData.baseY + 0.012; }
        else if (level === 2) { b.rotation.z = -sx * 0.26; b.position.y = b.userData.baseY + 0.008; }
        else { b.rotation.z = -sx * 0.42; b.position.y = b.userData.baseY + 0.02; }
      }
      for (const e of eyes) {
        const k = level === 0 ? 1 : level === 1 ? 1.06 : level === 2 ? 1.1 : 1.16;
        e.sclera.scale.set(e.eyeW * k, e.eyeH * k, e.eyeW * 0.55);
        e.pupil.scale.set(e.eyeW * 0.58 * k, e.eyeH * 0.64 * k, e.eyeW * 0.36);
        if (level >= 2) {
          e.pupil.position.y = e.baseY - e.eyeH * 0.12;
          e.pupil.position.x = e.baseX + (e.baseX > 0 ? 1 : -1) * e.eyeW * 0.04;
        } else {
          e.pupil.position.y = e.baseY - e.eyeH * 0.04;
          e.pupil.position.x = e.baseX - Math.sign(e.baseX || 1) * e.eyeW * 0.06;
        }
      }
      if (level === 0) {
        mouth.scale.set(0.95, 0.72, 1);
      } else if (level === 1) {
        mouth.scale.set(0.72, 1.12, 1); // 张圆嘴
      } else if (level === 2) {
        mouth.scale.set(1.05, 1.02, 1);
      } else {
        mouth.scale.set(1.22, 1.34, 1); // 惊慌大嘴
      }
    },
  };
}

function addLimbs(root, color, { armY, armX, armZ = 0, armR = 0.028, footZ, footY = 0.032, footR = 0.03, footX = 0.02 }) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(armR, 12, 10), mat);
    arm.scale.set(0.95, 1.2, 0.95);
    arm.position.set(armX * sx, armY, armZ);
    arm.castShadow = true;
    root.add(arm);
    arms.push(arm);
  }
  const foot = new THREE.Mesh(new THREE.SphereGeometry(footR, 12, 10), mat);
  foot.scale.set(1.2, 0.82, 1.15);
  foot.position.set(footX, footY, footZ);
  foot.castShadow = true;
  root.add(foot);
  return { arms, foot };
}

// 切面缺口小块（右上角）
function addCutChip(root, color, { x, y, z, w = 0.05, h = 0.035, d = 0.05 }) {
  const chip = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.012), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
  chip.position.set(x, y, z);
  chip.rotation.set(0.3, 0.4, -0.35);
  chip.visible = false;
  root.add(chip);
  return chip;
}

export function createIngredient(type) {
  const g = new THREE.Group();     // 位置锚点（底面 y=0）
  const root = new THREE.Group();  // 受击缩放/倾斜
  g.add(root);
  const cutLines = [];
  let face = null, chip = null, limbs = null;

  if (type === 'tofu') {
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(0.27, 0.25, 0.22, 5, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfff3d9, roughness: 0.54 })
    );
    body.position.y = 0.125;
    body.castShadow = true;
    body.receiveShadow = true;
    outline(body, 1.045);
    root.add(body);
    // 顶面高光
    const top = new THREE.Mesh(
      new RoundedBoxGeometry(0.22, 0.03, 0.17, 3, 0.014),
      new THREE.MeshStandardMaterial({ color: 0xfff9ed, roughness: 0.36 })
    );
    top.position.y = 0.245;
    root.add(top);
    // 疏松小孔（边角）
    const holeMat = new THREE.MeshStandardMaterial({ color: 0xe6d2ad, roughness: 0.9 });
    for (const [hx, hy, hz] of [[-0.095, 0.2, 0.112], [-0.06, 0.235, 0.1], [0.1, 0.075, 0.112], [-0.105, 0.11, 0.11], [0.085, 0.21, 0.1]]) {
      const hole = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 5), holeMat);
      hole.position.set(hx, hy, hz);
      hole.scale.set(1, 1, 0.5);
      root.add(hole);
    }
    limbs = addLimbs(root, 0xffe0b0, { armY: 0.125, armX: 0.155, armR: 0.028, footZ: 0.13, footR: 0.032 });
    face = addFace(root, { y: 0.155, z: 0.108, eyeW: 0.033, eyeH: 0.042, gap: 0.056, browY: 0.22, mouthY: 0.085, mouthZ: 0.112, mouthW: 0.086 });
    chip = addCutChip(root, 0xfff3d9, { x: 0.105, y: 0.235, z: 0.08 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xd9c3a0, roughness: 0.8 });
    for (const y of [0.19, 0.125, 0.06]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.278, 0.008, 0.228), lineMat);
      line.position.y = y;
      line.visible = false;
      root.add(line);
      cutLines.push(line);
    }
  } else if (type === 'tuna') {
    const tex = makeTunaTexture();
    loadOverride('assets/tex_tuna.png', tex);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.41, metalness: 0.0 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.23, 0.24, 5, 0.045), mat);
    body.position.y = 0.115;
    body.castShadow = true;
    body.receiveShadow = true;
    outline(body, 1.04);
    root.add(body);
    limbs = addLimbs(root, 0xf0b09a, { armY: 0.115, armX: 0.185, armR: 0.03, footZ: 0.145, footR: 0.032 });
    face = addFace(root, { y: 0.145, z: 0.118, eyeW: 0.035, eyeH: 0.043, gap: 0.062, browY: 0.212, mouthY: 0.075, mouthZ: 0.122, mouthW: 0.086 });
    chip = addCutChip(root, 0xd94b45, { x: 0.125, y: 0.215, z: 0.085 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xffe0d8, roughness: 0.5 });
    for (const y of [0.17, 0.115, 0.06]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.328, 0.01, 0.248), lineMat);
      line.position.y = y;
      line.visible = false;
      root.add(line);
      cutLines.push(line);
    }
  } else {
    // 胡萝卜：横躺，叶在靠近厨师一侧，尖端朝玩家
    const orange = new THREE.MeshStandardMaterial({ color: 0xf58b2a, roughness: 0.52 });
    const orangeDark = new THREE.MeshStandardMaterial({ color: 0xd9751c, roughness: 0.6 });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.102, 0.44, 22), orange);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.102, 0.04);
    cone.castShadow = true;
    outline(cone, 1.05);
    root.add(cone);
    for (const z of [-0.06, 0.03, 0.12]) {
      const r = 0.098 - (z + 0.18) * 0.135;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.035, r), 0.007, 8, 20), orangeDark);
      ring.position.set(0, 0.102, z);
      root.add(ring);
    }
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x75a332, roughness: 0.72 });
    for (const [lx, ry, rz, len] of [[-0.055, 0.32, 0.16, 0.2], [0.055, -0.26, -0.15, 0.19], [0, 0.06, -0.02, 0.24], [-0.02, 0.5, -0.2, 0.18]]) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.042, len, 10), leafMat);
      leaf.position.set(lx, 0.128 + Math.abs(lx) * 0.4, -0.25);
      leaf.rotation.set(-1.28, ry, rz);
      root.add(leaf);
    }
    limbs = addLimbs(root, 0xffd9a0, { armY: 0.11, armX: 0.118, armR: 0.026, footZ: 0.155, footR: 0.028, footX: 0 });
    face = addFace(root, { y: 0.172, z: 0.105, eyeW: 0.027, eyeH: 0.033, gap: 0.046, browY: 0.224, mouthY: 0.146, mouthZ: 0.168, mouthW: 0.064, blush: true, blushX: 0.072, blushY: 0.15, blushZ: 0.1 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xffc37a, roughness: 0.5 });
    for (const z of [0.0, 0.09, 0.17]) {
      const r = 0.082 - z * 0.2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.03, r), 0.012, 8, 20), lineMat);
      ring.position.set(0, 0.102, z);
      ring.visible = false;
      root.add(ring);
      cutLines.push(ring);
    }
  }
  face.setExpression(0);

  return {
    group: g,
    root,
    face,
    cutLevel: 0,
    setCut(level) {
      level = Math.max(0, Math.min(3, level));
      if (level === this.cutLevel) return;
      this.cutLevel = level;
      cutLines.forEach((l, i) => { l.visible = i < level; });
      if (chip) chip.visible = level >= 1;
      if (face) face.setExpression(level);
      if (type === 'carrot') {
        root.scale.set(1 - level * 0.06, 1 - level * 0.12, 1 - level * 0.16);
        root.rotation.z = level * 0.05;
      } else {
        root.scale.set(1 + level * 0.025, 1 - level * 0.17, 1 + level * 0.025);
        root.rotation.z = level * 0.045;
      }
    },
    reset() {
      this.cutLevel = -1;
      this.setCut(0);
      root.rotation.set(0, 0, 0);
      root.scale.set(1, 1, 1);
    },
  };
}
