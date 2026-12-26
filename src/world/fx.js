import * as THREE from 'three';

export class FX {
  constructor(scene) {
    this.scene = scene;

    // 碎屑粒子
    this.items = [];
    const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.items.push({ mesh, mat, vel: new THREE.Vector3(), life: 0, maxLife: 1, spin: new THREE.Vector3() });
    }
    this.idx = 0;

    // 刀光弧
    this.slashes = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.3, 28, 1, Math.PI * 0.06, Math.PI * 0.88), mat);
      mesh.visible = false;
      scene.add(mesh);
      this.slashes.push({ mesh, mat, life: 0, maxLife: 0.2 });
    }

    // 冲击波（案板上扩散的圆环）
    this.waves = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 36), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      this.waves.push({ mesh, mat, life: 0, maxLife: 0.35, scale: 1 });
    }

    // 命中闪光点光源
    this.flashLight = new THREE.PointLight(0xffd9a0, 0, 4, 2);
    this.flashLight.position.set(0, 0.7, 0.7);
    scene.add(this.flashLight);
    this.flash = 0;
  }

  burst(x, y, z, color, n = 12, power = 1) {
    for (let i = 0; i < n; i++) {
      const it = this.items[this.idx];
      this.idx = (this.idx + 1) % this.items.length;
      it.mesh.visible = true;
      it.mesh.position.set(x + (Math.random() - 0.5) * 0.22, y + Math.random() * 0.12, z + (Math.random() - 0.5) * 0.16);
      it.mesh.scale.setScalar(0.55 + Math.random() * 1.15);
      it.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      it.vel.set((Math.random() - 0.5) * 2.3 * power, (1.3 + Math.random() * 2.1) * power, (Math.random() - 0.2) * 1.7 * power);
      it.spin.set((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11);
      it.mat.color.setHex(color);
      it.life = 0;
      it.maxLife = 0.5 + Math.random() * 0.45;
    }
  }

  slash(zone, moveId) {
    const s = this.slashes.find((x) => !x.mesh.visible) || this.slashes[0];
    s.life = 0;
    s.maxLife = moveId === 'heavy' ? 0.28 : 0.2;
    s.mesh.visible = true;
    const sweep = moveId === 'sweep';
    if (sweep) {
      s.mesh.position.set(zone.x, 0.14, 0.6);
      s.mesh.rotation.set(-Math.PI / 2, 0, 0);
      s.mesh.scale.set(Math.max(1.4, zone.w * 2.3), 2.2, 1);
    } else {
      s.mesh.position.set(zone.x, 0.34, 0.55);
      s.mesh.rotation.set(0, 0, moveId === 'heavy' ? Math.PI * 0.6 : Math.PI * 0.16);
      s.mesh.scale.set(moveId === 'heavy' ? 2.0 : 1.45, moveId === 'heavy' ? 1.6 : 1.15, 1);
    }
    s.mat.color.setHex(moveId === 'heavy' ? 0xff6a3a : 0xffd9a0);
    s.mat.opacity = 0.78;
  }

  shockwave(x, z, color = 0xffffff, scale = 1, maxLife = 0.32) {
    const w = this.waves.find((it) => !it.mesh.visible) || this.waves[0];
    w.life = 0;
    w.maxLife = maxLife;
    w.scale = scale;
    w.mesh.position.set(x, 0.02, z);
    w.mesh.scale.setScalar(0.4 * scale);
    w.mat.color.setHex(color);
    w.mat.opacity = 0.85;
    w.mesh.visible = true;
  }

  hitFlash(x, y, z, power = 1) {
    this.flashLight.position.set(x, y + 0.3, z);
    this.flash = Math.max(this.flash, 18 * power);
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.mesh.visible) continue;
      it.life += dt;
      if (it.life >= it.maxLife) { it.mesh.visible = false; continue; }
      it.vel.y -= 7.8 * dt;
      it.mesh.position.addScaledVector(it.vel, dt);
      if (it.mesh.position.y < 0.03) {
        it.mesh.position.y = 0.03;
        it.vel.y *= -0.35;
        it.vel.x *= 0.6;
        it.vel.z *= 0.6;
      }
      it.mesh.rotation.x += it.spin.x * dt;
      it.mesh.rotation.y += it.spin.y * dt;
      it.mesh.rotation.z += it.spin.z * dt;
      const k = 1 - it.life / it.maxLife;
      it.mesh.scale.setScalar(Math.max(0.05, k * 1.15));
    }
    for (const s of this.slashes) {
      if (!s.mesh.visible) continue;
      s.life += dt;
      if (s.life >= s.maxLife) { s.mesh.visible = false; continue; }
      const p = s.life / s.maxLife;
      s.mat.opacity = (1 - p) * 0.78;
      s.mesh.scale.x *= 1 + dt * 2.2;
      s.mesh.scale.y *= 1 + dt * 2.2;
    }
    for (const w of this.waves) {
      if (!w.mesh.visible) continue;
      w.life += dt;
      if (w.life >= w.maxLife) { w.mesh.visible = false; continue; }
      const p = w.life / w.maxLife;
      w.mesh.scale.setScalar((0.4 + p * 1.8) * w.scale);
      w.mat.opacity = (1 - p) * 0.85;
    }
    this.flash = Math.max(0, this.flash - dt * 60);
    this.flashLight.intensity = this.flash;
  }

  clear() {
    for (const it of this.items) it.mesh.visible = false;
    for (const s of this.slashes) s.mesh.visible = false;
    for (const w of this.waves) w.mesh.visible = false;
    this.flash = 0;
    this.flashLight.intensity = 0;
  }
}
