import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PLAY_W, PLAY_HALF, PLAYER_Z, GAME_DURATION, COUNTDOWN_TIME, MIN_WEIGHT,
  MOVE_SPEED, ACCEL, HITSTOP, CHARS, CHAR_ORDER, MOVES, PHASES, BEAT_PATTERN,
  PERFECT_EDGE, ENERGY_MAX, ENERGY_DODGE, ENERGY_PERFECT, ENERGY_HIT,
  SLOWMO_DURATION, SLOWMO_SCALE, SLOWMO_COOLDOWN, SLOWMO_BUFFER,
  SCORE_DODGE, SCORE_PERFECT, comboMultiplier, RATING_MSG,
} from './config.js';
import { clamp, rand, pick } from './core/utils.js';
import { makeZoneTexture } from './core/textures.js';
import { buildKitchen } from './world/kitchen.js';
import { createChef } from './world/chef.js';
import { createIngredient } from './world/ingredient.js';
import { FX } from './world/fx.js';
import { Sfx } from './audio.js';

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('game');
const hudEl = $('hud');
const timerEl = $('timer');
const weightBarEl = $('weight-bar');
const weightFillEl = $('weight-fill');
const weightLabelEl = $('weight-label');
const comboEl = $('combo-count');
const comboCardEl = $('combo-chip');
const energyEl = $('energy-count');
const energyCardEl = $('energy-chip');
const pauseBtn = $('btn-pause');
const muteBtn = $('btn-mute');
const abilityWrap = $('ability-wrap');
const btnAbility = $('btn-ability');
const abilityCore = $('ability-core');
const abilityTip = $('ability-tip');
const calloutEl = $('callout');
const popupsEl = $('popups');
const hintEl = $('hint');
const hitFlashEl = $('hit-flash');
const selectEl = $('select');
const cardsEl = $('cards');
const btnStart = $('btn-start');
const countdownEl = $('countdown');
const cdTextEl = $('countdown-text');
const cdSubEl = $('countdown-sub');
const resultEl = $('result');
const ratingEl = $('rating-letter');
const ratingKeepEl = $('rating-keep');
const ratingScoreEl = $('rating-score');
const resultMsgEl = $('result-msg');
const resultSubEl = $('result-sub');
const statDodgeEl = $('stat-dodge');
const statPerfectEl = $('stat-perfect');
const statComboEl = $('stat-combo');
const btnAgain = $('btn-again');
const btnChange = $('btn-change');
const pauseEl = $('pause');
const btnResume = $('btn-resume');
const btnQuit = $('btn-quit');
const btnSound = $('btn-sound');

// ---------- 渲染器 / 场景 ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40);
const CAM = {
  select: { pos: new THREE.Vector3(0, 1.62, 5.0), look: new THREE.Vector3(0, 0.1, 0.05) },
  play: { pos: new THREE.Vector3(0, 1.9, 3.8), look: new THREE.Vector3(0, 0.55, 0.0) },
};
const camPos = CAM.select.pos.clone();
const camLook = CAM.select.look.clone();

// 环境反射（让刀、铜锅更有质感）
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.06;

const kitchen = buildKitchen(scene);
const chef = createChef();
chef.group.position.set(0, 0, -1.15);
scene.add(chef.group);
const fx = new FX(scene);
const sfx = new Sfx();

const playerModels = new Map();
let player = null;
let currentModelId = null;
function setPlayerModel(charId) {
  if (player) scene.remove(player.group);
  currentModelId = charId;
  if (!playerModels.has(charId)) playerModels.set(charId, createIngredient(charId));
  player = playerModels.get(charId);
  player.reset();
  player.group.rotation.set(0,0,0);
  player.group.scale.setScalar(1);
  player.group.position.set(0, 0, PLAYER_Z);
  scene.add(player.group);
}

// ---------- 刀区贴图与对象池 ----------
const zoneTex = makeZoneTexture();
const ZONE_Z = 0.55;
const ZONE_DEPTH = 2.4;
const HEAVY_ORANGE = new THREE.Color(0xffa030);
const HEAVY_RED = new THREE.Color(0xff2412);

const zonePool = [];
function getZoneMesh() {
  let m = zonePool.find((z) => !z.inUse);
  if (!m) {
    const mat = new THREE.MeshBasicMaterial({
      map: zoneTex, transparent: true, depthWrite: false, color: 0x2fd0ff, opacity: 0,
    });
    m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 5;
    m.visible = false;
    scene.add(m);
    zonePool.push(m);
  }
  m.inUse = true;
  m.visible = true;
  return m;
}
function freeZoneMesh(m) {
  m.visible = false;
  m.inUse = false;
}

// ---------- 状态 ----------
const state = {
  mode: 'select',
  charId: 'tofu',
  char: CHARS.tofu,
  roundT: 0,           // 真实时钟（30 秒）
  worldT: 0,           // 世界时钟（慢放时变慢，驱动攻击）
  weight: 1,
  combo: 0, maxCombo: 0,
  dodges: 0, perfects: 0, hits: 0,
  score: 0, energy: 0,
  slowT: 0, slowCd: 0, slowPending: 0, perfectSlowT: 0,
  x: 0, targetX: 0, vx: 0,
  attacks: [],
  nextAttackAt: 0.8,
  attackCount: 0,
  lastMove: null,
  phaseIdx: 0, phaseMoveIdx: 0, phaseHeavy: false, beatIdx: 0,
  hitStop: 0, shake: 0, squash: 0,
  countdownT: 0, lastCount: null,
  lastTickSec: -1, lastTimerSec: -1,
  hintTimer: 0,
};
const keys = { left: false, right: false };
let abilityUiKey = '';

// ---------- Logo（美术 logo.png 存在时替换文字标题） ----------
const logoImg = $('logo-img');
const titleEl = $('title');
function applyLogo() {
  if (logoImg.complete && logoImg.naturalWidth > 0) {
    logoImg.style.display = 'block';
    titleEl.style.display = 'none';
  }
}
logoImg.addEventListener('load', applyLogo);
logoImg.addEventListener('error', () => { logoImg.style.display = 'none'; });
applyLogo();

// ---------- 选角 UI ----------
CHAR_ORDER.forEach((id) => {
  const ch = CHARS[id];
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.id = id;
  card.innerHTML = `
    <div class="art"><img src="assets/card_${id}.png" alt=""><span class="emoji">${ch.emoji}</span></div>
    <div class="cname">${ch.name}</div>
    <div class="csub">初始 ${ch.mass}g</div>
    <div class="ctrait">${ch.trait}</div>`;
  const img = card.querySelector('img');
  img.addEventListener('load', () => {
    if (img.naturalWidth > 0) {
      img.style.display = 'block';
      card.querySelector('.emoji').style.display = 'none';
    }
  });
  img.addEventListener('error', () => { img.style.display = 'none'; });
  card.addEventListener('click', () => selectChar(id));
  cardsEl.appendChild(card);
});

function selectChar(id) {
  state.charId = id;
  state.char = CHARS[id];
  setPlayerModel(id);
  for (const c of cardsEl.children) c.classList.toggle('sel', c.dataset.id === id);
  sfx.init(); sfx.resume(); sfx.click();
}

// ---------- 流程 ----------
function showScreen(name) {
  selectEl.classList.toggle('hidden', name !== 'select');
  countdownEl.classList.toggle('hidden', name !== 'countdown');
  resultEl.classList.toggle('hidden', name !== 'result');
  pauseEl.classList.toggle('hidden', name !== 'pause');
  const playing = name === 'play';
  const inGame = playing || name === 'countdown' || name === 'pause';
  hudEl.classList.toggle('hidden', !inGame);
  pauseBtn.classList.toggle('hidden', !inGame);
  muteBtn.classList.toggle('hidden', !inGame);
  abilityWrap.classList.toggle('hidden', !(playing || name === 'countdown'));
  if (name !== 'play') hintEl.classList.add('hidden');
}

function clearAttacks() {
  for (const a of state.attacks) for (const z of a.zones) freeZoneMesh(z.mesh);
  state.attacks = [];
  fx.clear();
  calloutEl.classList.remove('show');
}

function resetRound() {
  state.roundT = 0; state.worldT = 0;
  state.weight = 1;
  state.combo = 0; state.maxCombo = 0;
  state.dodges = 0; state.perfects = 0; state.hits = 0;
  state.score = 0; state.energy = 0;
  state.slowT = 0; state.slowCd = 0; state.slowPending = 0; state.perfectSlowT = 0;
  state.x = 0; state.targetX = 0; state.vx = 0;
  state.nextAttackAt = 0.8;
  state.attackCount = 0;
  state.lastMove = null;
  state.phaseIdx = 0; state.phaseMoveIdx = 0; state.phaseHeavy = false; state.beatIdx = 0;
  state.hitStop = 0; state.shake = 0; state.squash = 0;
  state.lastTickSec = -1; state.lastTimerSec = -1;
  stage.classList.remove('slowmo');
  clearAttacks();
  player.reset();
  player.group.position.set(0, 0, PLAYER_Z);
  player.group.rotation.set(0, 0, 0);
  player.group.scale.set(1, 1, 1);
  chef.update(0,0,null,0);
  abilityUiKey = '';
  comboCardEl.classList.remove('pop');
  updateHud();
  updateAbilityUI();
}

function startGame(charId) {
  sfx.init(); sfx.resume();
  state.charId = charId;
  state.char = CHARS[charId];
  if (!player || currentModelId !== charId) setPlayerModel(charId);
  resetRound();
  state.mode = 'countdown';
  state.countdownT = COUNTDOWN_TIME;
  state.lastCount = null;
  showScreen('countdown');
  cdTextEl.textContent = '3';
  cdTextEl.className = '';
  cdSubEl.textContent = '准备好了吗？';
}

function toSelect() {
  state.mode = 'select';
  stage.classList.remove('slowmo');
  resetRound();
  showScreen('select');
  for (const c of cardsEl.children) c.classList.toggle('sel', c.dataset.id === state.charId);
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  showScreen('pause');
  updateSoundLabels();
}
function resumeGame() {
  if (state.mode !== 'paused') return;
  state.mode = 'playing';
  showScreen('play');
}

function endGame() {
  // 收尾：未结算且未命中的攻击组按普通躲避结算，保证统计一致
  for (const a of state.attacks) {
    if (!a.resolved && !a.hitAny) {
      a.resolved = true;
      onDodge(a, false);
    }
  }
  state.mode = 'result';
  stage.classList.remove('slowmo');
  clearAttacks();
  const w = state.weight;
  const rating = w >= 0.90 ? 'S' : w >= 0.75 ? 'A' : w >= 0.50 ? 'B' : 'C';
  ratingEl.textContent = rating;
  ratingEl.className = rating;
  const grams = Math.round(state.char.mass * w);
  ratingKeepEl.textContent = `保住 ${Math.round(w * 100)}% 体重`;
  ratingScoreEl.innerHTML = `${state.score}<small>分</small>`;
  resultMsgEl.textContent = RATING_MSG[rating];
  resultSubEl.textContent = `剩余 ${grams}g / 初始 ${state.char.mass}g · 被砍 ${state.hits} 刀`;
  statDodgeEl.textContent = state.dodges;
  statPerfectEl.textContent = state.perfects;
  statComboEl.textContent = state.maxCombo;
  showScreen('result');
  sfx.result(rating);
}

function updateSoundLabels() {
  muteBtn.textContent = sfx.muted ? '🔇' : '🔊';
  btnSound.textContent = sfx.muted ? '🔇 音效：关' : '🔊 音效：开';
}
function toggleSound() {
  sfx.init();
  sfx.setMuted(!sfx.muted);
  updateSoundLabels();
  sfx.click();
}

// ---------- 出招调度 ----------
function intervalAt(t) {
  return clamp(2.0 - t * 0.0383, 0.85, 2.0);
}

function chooseMove(roundT) {
  const phase = Math.min(PHASES.length - 1, Math.floor(roundT / 5));
  if (phase !== state.phaseIdx) {
    state.phaseIdx = phase;
    state.phaseMoveIdx = 0;
    state.phaseHeavy = false;
  }
  const list = PHASES[phase].moves;
  const prog = (roundT - phase * 5) / 5;
  const idx = Math.min(list.length - 1, Math.max(0, Math.floor(prog * list.length)));
  let id = list[idx];
  const last = state.lastMove;
  // 15 秒后每个 5 秒阶段保底安排一次重斩（不紧邻二连斩）
  if (phase >= 3 && !state.phaseHeavy && prog >= 0.5 && last !== 'double') id = 'heavy';
  if (phase >= 3 && !state.phaseHeavy && id === 'double' && prog >= 0.22 && last !== 'heavy') id = 'heavy';
  if (id === 'heavy' && state.phaseHeavy) id = last === 'chop' ? 'sweep' : 'chop';
  // 不连出同一招（开场 0-5s 允许连续直劈）
  if (id === last && !(phase === 0 && id === 'chop')) {
    for (let k = 1; k <= list.length; k++) {
      const cand = list[(idx + k) % list.length];
      if (cand !== last) { id = cand; break; }
    }
  }
  // 重斩不与二连斩相邻
  if ((id === 'heavy' && last === 'double') || (id === 'double' && last === 'heavy')) {
    id = last === 'heavy' ? 'sweep' : 'chop';
    if (id === last) id = id === 'chop' ? 'sweep' : 'chop';
  }
  return id;
}

function showCallout(move) {
  const txt = move.id === 'heavy' ? '蓄力重斩！！' : move.id === 'double' ? '二连斩！' : move.id === 'sweep' ? '横扫！' : '直劈！';
  calloutEl.textContent = txt;
  calloutEl.className = move.id === 'sweep' || move.id === 'double' || move.id === 'heavy' ? move.id : '';
  void calloutEl.offsetWidth;
  calloutEl.classList.add('show');
}

function trySpawnAttack() {
  const t = state.worldT;
  let moveId = chooseMove(state.roundT);
  if (window.__nextMove) { moveId = window.__nextMove; window.__nextMove = null; }
  const move = MOVES[moveId];
  const activeEnd = moveId === 'double' ? move.tele + move.gap + move.active : move.tele + move.active;
  const total = activeEnd + move.recover;
  // 真实剩余时间必须覆盖整组攻击（慢放时世界时间只会更慢），保证最后一组有效帧在 30s 前结束
  if (GAME_DURATION - state.roundT < activeEnd + 0.35 || t + activeEnd > GAME_DURATION - 0.2) {
    state.nextAttackAt = Infinity;
    return;
  }
  const zones = [];
  const px = state.x;
  if (moveId === 'chop') {
    const w = move.zoneW * PLAY_W;
    zones.push({ x: clamp(px, -PLAY_HALF + w / 2, PLAY_HALF - w / 2), w, tStart: move.tele, tEnd: move.tele + move.active, appearAt: 0 });
  } else if (moveId === 'sweep') {
    const gw = move.gap * PLAY_W;
    const gapC = pick([-0.25, 0, 0.25]) + rand(-0.02, 0.02);
    const gL = gapC - gw / 2, gR = gapC + gw / 2;
    if (gL > -PLAY_HALF + 0.06) zones.push({ x: (-PLAY_HALF + gL) / 2, w: gL + PLAY_HALF, tStart: move.tele, tEnd: move.tele + move.active, appearAt: 0 });
    if (gR < PLAY_HALF - 0.06) zones.push({ x: (gR + PLAY_HALF) / 2, w: PLAY_HALF - gR, tStart: move.tele, tEnd: move.tele + move.active, appearAt: 0 });
  } else if (moveId === 'double') {
    const w = move.zoneW * PLAY_W;
    const a = rand(-0.3, 0.3);
    let dir = Math.random() < 0.5 ? -1 : 1;
    let b = a + dir * (0.3 * PLAY_W + rand(0, 0.05));
    if (b > PLAY_HALF - w / 2 || b < -PLAY_HALF + w / 2) b = a - dir * (0.3 * PLAY_W + rand(0, 0.05));
    b = clamp(b, -PLAY_HALF + w / 2, PLAY_HALF - w / 2);
    zones.push({ x: a, w, tStart: move.tele, tEnd: move.tele + move.active, appearAt: 0 });
    zones.push({ x: b, w, tStart: move.tele + move.gap, tEnd: move.tele + move.gap + move.active, appearAt: move.gap });
  } else {
    const w = move.zoneW * PLAY_W;
    const side = Math.random() < 0.5 ? -1 : 1;
    zones.push({ x: side * (PLAY_HALF - w / 2), w, tStart: move.tele, tEnd: move.tele + move.active, appearAt: 0 });
  }
  zones.forEach((z) => {
    z.hit = false; z.triggered = false;
    z.mesh = getZoneMesh();
    z.mesh.position.set(z.x, 0.008, ZONE_Z);
    z.mesh.scale.set(z.w, ZONE_DEPTH, 1);
    z.mesh.material.opacity = 0;
    z.mesh.visible = false;
  });
  state.attacks.push({
    move, t0: t,
    totalActiveEnd: activeEnd,
    totalDuration: total,
    zones, hitAny: false, resolved: false, minGap: Infinity,
  });
  state.lastMove = moveId;
  state.attackCount++;
  if (moveId === 'heavy') state.phaseHeavy = true;
  showCallout(move);
  if (moveId === 'heavy') sfx.charge(move.tele);
  const beatMul = BEAT_PATTERN[state.beatIdx % BEAT_PATTERN.length];
  state.beatIdx++;
  state.nextAttackAt = t + Math.max(intervalAt(state.roundT) * beatMul, total);
  if (window.__attackLog) {
    window.__attackLog.push({
      t: +t.toFixed(2), rt: +state.roundT.toFixed(2), move: moveId, activeEnd: +(t + activeEnd).toFixed(2),
      total: +(t + total).toFixed(2),
      zones: zones.map((z) => ({ x: +z.x.toFixed(3), w: +z.w.toFixed(3), a: +(t + z.tStart).toFixed(2), b: +(t + z.tEnd).toFixed(2) })),
    });
  }
}

// ---------- 事件 ----------
function onHit(a, z) {
  const ch = state.char;
  const isHeavy = a.move.id === 'heavy';
  const loss = isHeavy ? ch.heavyLoss : a.move.dmg * ch.loss;
  const before = state.weight;
  state.weight = Math.max(MIN_WEIGHT, state.weight - loss);
  const actual = before - state.weight;
  state.combo = 0;
  state.hits++;
  state.energy = Math.max(0, state.energy + ENERGY_HIT);
  state.hitStop = HITSTOP;
  state.shake = Math.max(state.shake, isHeavy ? 0.11 : 0.055);
  state.squash = 1;
  const lost = 1 - state.weight;
  const level = lost < 0.18 ? 0 : lost < 0.45 ? 1 : lost < 0.72 ? 2 : 3;
  player.setCut(level);
  fx.burst(state.x, 0.2, PLAYER_Z, ch.particle, isHeavy ? 20 : 13, isHeavy ? 1.35 : 1);
  fx.shockwave(state.x, PLAYER_Z, isHeavy ? 0xff7a4a : 0xffd9a0, isHeavy ? 1.5 : 1.0, isHeavy ? 0.4 : 0.3);
  fx.hitFlash(state.x, 0.3, PLAYER_Z, isHeavy ? 1.4 : 1);
  sfx.chopHit();
  popup(`-${Math.round(actual * 100)}%`, 'red', new THREE.Vector3(state.x, 0.44, PLAYER_Z));
  weightBarEl.classList.remove('flash');
  void weightBarEl.offsetWidth;
  weightBarEl.classList.add('flash');
  hitFlashEl.classList.remove('on');
  void hitFlashEl.offsetWidth;
  hitFlashEl.classList.add('on');
  comboCardEl.classList.remove('pop');
  void comboCardEl.offsetWidth;
}

function onDodge(a, perfect) {
  state.dodges++;
  if (perfect) state.perfects++;
  state.combo += perfect ? 2 : 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  const mult = comboMultiplier(state.combo);
  const base = Math.round(SCORE_DODGE * mult);
  state.score += base + (perfect ? SCORE_PERFECT : 0);
  const beforeEnergy = state.energy;
  state.energy = Math.min(ENERGY_MAX, state.energy + ENERGY_DODGE + (perfect ? ENERGY_PERFECT : 0));
  sfx.dodge(state.combo, perfect);
  const pos = new THREE.Vector3(state.x, 0.5, PLAYER_Z);
  if (perfect) {
    popup('漂亮闪避 +100', 'perfect', pos);
    state.perfectSlowT = 0.06;
    fx.shockwave(state.x, PLAYER_Z, 0x8fe0ff, 0.85, 0.3);
    fx.burst(state.x, 0.32, PLAYER_Z, 0xd8f4ff, 7, 0.75);
    sfx.perfectSlow();
  } else {
    popup(`躲开 +${base}`, 'gold', pos);
  }
  if (state.combo >= 3 && state.combo % 5 === 0) {
    popup(`连击 ×${state.combo}!`, 'combo', new THREE.Vector3(state.x, 0.74, PLAYER_Z));
  }
  comboCardEl.classList.remove('pop');
  void comboCardEl.offsetWidth;
  comboCardEl.classList.add('pop');
  if (beforeEnergy < ENERGY_MAX && state.energy >= ENERGY_MAX) sfx.ready();
}

function updateAttacks() {
  const t = state.worldT;
  for (let i = state.attacks.length - 1; i >= 0; i--) {
    const a = state.attacks[i];
    const rel = t - a.t0;
    for (const z of a.zones) {
      const m = z.mesh;
      if (rel < (z.appearAt || 0) || rel > z.tEnd + 0.12) { m.visible = false; continue; }
      m.visible = true;
      if (rel >= z.tStart && rel < z.tEnd) {
        m.material.color.setHex(0xffffff);
        m.material.opacity = 0.95;
        m.position.y = 0.014;
        if (!z.triggered) {
          z.triggered = true;
          sfx.whoosh(a.move.id === 'heavy' ? 1.5 : 1);
          sfx.chopBoard();
          fx.slash(z, a.move.id);
        }
        if (!z.hit) {
          const half = z.w / 2 + (state.char.boxW * PLAY_W) / 2;
          const gap = Math.abs(state.x - z.x) - half;
          if (gap < 0) {
            z.hit = true;
            a.hitAny = true;
            onHit(a, z);
          } else if (gap < a.minGap) {
            a.minGap = gap;
          }
        }
      } else if (rel < z.tStart) {
        const p = Math.min(1, rel / z.tStart);
        if (a.move.id === 'heavy') {
          m.material.color.copy(HEAVY_ORANGE).lerp(HEAVY_RED, p);
          m.material.opacity = 0.6 + 0.36 * p + 0.08 * Math.sin(rel * 16);
        } else {
          m.material.color.setHex(a.move.color);
          m.material.opacity = 0.74 + 0.24 * Math.sin(rel * 20) ** 2;
        }
        m.position.y = 0.008;
      } else {
        const p = (rel - z.tEnd) / 0.12;
        m.material.color.setHex(0xffffff);
        m.material.opacity = 0.7 * (1 - p);
        m.position.y = 0.01;
      }
    }
    if (!a.resolved && rel > a.totalActiveEnd) {
      a.resolved = true;
      if (!a.hitAny) {
        const perfect = a.minGap <= PERFECT_EDGE;
        onDodge(a, perfect);
      }
    }
    if (rel > a.totalDuration) {
      for (const z of a.zones) freeZoneMesh(z.mesh);
      state.attacks.splice(i, 1);
    }
  }
}

// ---------- 玩家 ----------
function updatePlayer(dt, vdt) {
  const ch = state.char;
  const maxV = MOVE_SPEED * ch.speed;
  const boxHalf = (ch.boxW * PLAY_W) / 2;
  const limit = PLAY_HALF - boxHalf - 0.01;
  const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (kx !== 0) state.targetX += kx * maxV * 0.85 * dt;
  state.targetX = clamp(state.targetX, -limit, limit);

  const dx = state.targetX - state.x;
  const desired = clamp(dx / 0.045, -maxV, maxV);
  const reversing = Math.abs(desired) < Math.abs(state.vx) || Math.sign(desired) !== Math.sign(state.vx);
  const a = reversing ? ch.decel : ACCEL;
  state.vx += clamp(desired - state.vx, -a * dt, a * dt);
  state.x += state.vx * dt;
  if (Math.abs(dx) < 0.003 && Math.abs(state.vx) < 0.06) {
    state.x = state.targetX;
    state.vx = 0;
  }
  state.x = clamp(state.x, -limit, limit);

  player.group.position.x = state.x;
  player.group.rotation.z = clamp(-state.vx * 0.045, -0.16, 0.16);
  state.squash = Math.max(0, state.squash - vdt * 5.5);
  const sq = state.squash;
  player.group.scale.set(1 + sq * 0.16, 1 - sq * 0.28, 1 + sq * 0.16);
}

// ---------- 厨师动作（由 world/chef.js 的 IK 雕塑厨师驱动） ----------
function updateChef(vdt, time) {
  let cur = null;
  if (state.mode === 'playing' || state.mode === 'paused') {
    const t = state.worldT;
    for (const a of state.attacks) {
      const rel = t - a.t0;
      if (rel >= -0.02 && rel <= a.totalDuration) {
        if (!cur || a.t0 > cur.t0) cur = a;
      }
    }
  }
  chef.update(vdt, state.x, cur, state.worldT);
}

// ---------- HUD / 浮字 ----------
function updateHud() {
  const remain = Math.max(0, GAME_DURATION - state.roundT);
  timerEl.textContent = remain.toFixed(1);
  timerEl.classList.toggle('urgent', remain <= 10 && state.mode === 'playing');
  const sec = Math.floor(remain);
  if (state.mode === 'playing' && sec !== state.lastTimerSec) {
    state.lastTimerSec = sec;
    timerEl.classList.remove('beat');
    void timerEl.offsetWidth;
    timerEl.classList.add('beat');
  }
  const pct = state.weight * 100;
  weightLabelEl.textContent = `体重 ${pct.toFixed(0)}% · ${Math.round(state.char.mass * state.weight)}g`;
  weightFillEl.style.width = pct + '%';
  comboEl.textContent = state.combo;
  energyEl.textContent = `${Math.round(state.energy)}%`;
  energyCardEl.classList.toggle('full', state.energy >= ENERGY_MAX);
}

function updateAbilityUI() {
  const ready = state.energy >= ENERGY_MAX && state.slowCd <= 0 && state.slowT <= 0 && state.slowPending <= 0;
  let key, html;
  if (state.slowCd > 0) {
    key = 'cd' + Math.ceil(state.slowCd);
    html = `<span>${Math.ceil(state.slowCd)}</span><small>冷却</small>`;
  } else if (state.slowT > 0 || state.slowPending > 0) {
    key = 'slow';
    html = '<span>❄</span><small>慢放中</small>';
  } else if (state.energy >= ENERGY_MAX) {
    key = 'ready';
    html = '<span>慢</span><small>就绪</small>';
  } else {
    key = 'e' + Math.round(state.energy);
    html = `<span>慢</span><small>${Math.round(state.energy)}%</small>`;
  }
  if (key === abilityUiKey) return;
  abilityUiKey = key;
  abilityCore.innerHTML = html;
  btnAbility.style.setProperty('--p', state.energy);
  btnAbility.classList.toggle('ready', ready);
  btnAbility.classList.toggle('cooling', state.slowCd > 0);
  abilityTip.textContent = ready ? '点我 · 刀光慢放' : '';
  abilityTip.classList.toggle('on', ready);
}

function popup(text, cls, worldPos) {
  if (!worldPos) return;
  const v = worldPos.clone().project(camera);
  const x = (v.x * 0.5 + 0.5) * stage.clientWidth;
  const y = (-v.y * 0.5 + 0.5) * stage.clientHeight;
  const el = document.createElement('div');
  el.className = 'pop ' + (cls || '');
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  popupsEl.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function showHint() {
  hintEl.classList.remove('hidden', 'fade');
  hintEl.textContent = '👆 拖动躲刀 · 能量满了点「慢」';
  state.hintTimer = 0;
}

function useAbility() {
  if (state.mode !== 'playing') return;
  if (state.energy < ENERGY_MAX || state.slowCd > 0 || state.slowT > 0 || state.slowPending > 0) return;
  state.slowPending = SLOWMO_BUFFER;
  window.__slowUses = (window.__slowUses || 0) + 1;
  sfx.click();
  updateAbilityUI();
}

// ---------- 倒数 / 主循环 ----------
function updateCountdown(dt) {
  state.countdownT -= dt;
  const t = state.countdownT;
  let label, cls = '';
  if (t > 1.2) label = '3';
  else if (t > 0.8) label = '2';
  else if (t > 0.4) label = '1';
  else if (t > 0) { label = '开躲！'; cls = 'go'; }
  else {
    state.mode = 'playing';
    state.roundT = 0;
    state.worldT = 0;
    state.nextAttackAt = 0.8;
    countdownEl.classList.add('hidden');
    showHint();
    return;
  }
  if (label !== state.lastCount) {
    state.lastCount = label;
    cdTextEl.textContent = label;
    cdTextEl.className = cls;
    cdTextEl.style.animation = 'none';
    void cdTextEl.offsetWidth;
    cdTextEl.style.animation = '';
    cdSubEl.textContent = cls ? '别让刀碰到你！' : '准备好了吗？';
    sfx.countBeep(cls === 'go');
  }
}

function updatePlaying(dt) {
  // ---- 时钟：真实 30 秒 + 世界时钟（慢放缩放） ----
  state.roundT += dt;

  if (state.slowPending > 0) {
    state.slowPending -= dt;
    if (state.slowPending <= 0) {
      state.slowPending = 0;
      state.slowT = SLOWMO_DURATION;
      state.slowCd = SLOWMO_COOLDOWN;
      state.energy = 0;
      stage.classList.add('slowmo');
      sfx.slowStart();
      popup('❄ 刀光慢放！', 'perfect', new THREE.Vector3(0, 0.9, 0.2));
    }
  }
  let scale = 1;
  if (state.slowT > 0) {
    state.slowT -= dt;
    scale = SLOWMO_SCALE;
    if (state.slowT <= 0) {
      state.slowT = 0;
      stage.classList.remove('slowmo');
      sfx.slowEnd();
    }
  } else if (state.perfectSlowT > 0) {
    state.perfectSlowT -= dt;
    scale = 0.35;
  }
  state.slowCd = Math.max(0, state.slowCd - dt);
  const worldDt = dt * scale;
  state.worldT += worldDt;

  // ---- 出招 ----
  let guard = 0;
  while (state.nextAttackAt !== Infinity && state.worldT >= state.nextAttackAt && guard++ < 4) {
    const prev = state.nextAttackAt;
    trySpawnAttack();
    if (state.nextAttackAt === prev) state.nextAttackAt = Infinity;
  }
  updateAttacks();

  // ---- 玩家 / 特效 ----
  const vdt = state.hitStop > 0 ? 0 : dt;
  state.hitStop = Math.max(0, state.hitStop - dt);
  updatePlayer(dt, vdt);
  fx.update(vdt);
  updateChef(vdt ? worldDt : 0);

  // ---- 提示淡出 ----
  if (state.hintTimer >= 0) {
    state.hintTimer += dt;
    if (state.hintTimer > 2.4 && !hintEl.classList.contains('fade')) hintEl.classList.add('fade');
    if (state.hintTimer > 3.2) { hintEl.classList.add('hidden'); state.hintTimer = -1; }
  }
  // ---- 最后 5 秒滴答 ----
  const remain = GAME_DURATION - state.roundT;
  if (remain <= 5 && remain > 0) {
    const sec = Math.ceil(remain);
    if (sec !== state.lastTickSec) { state.lastTickSec = sec; sfx.tick(sec <= 3); }
  }
  updateHud();
  updateAbilityUI();
  if (state.roundT >= GAME_DURATION) endGame();
}

let lastNow = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastNow) / 1000;
  lastNow = now;
  dt = clamp(dt, 0.001, 0.05);
  const time = now / 1000;

  kitchen.update(dt, time);

  if (state.mode === 'countdown') {
    updateCountdown(dt);
    fx.update(dt);
    updateChef(dt);
    updateAbilityUI();
    player.group.position.y = 0.01 + Math.sin(time * 2.2) * 0.012;
    player.group.rotation.y = Math.sin(time * 0.8) * 0.25;
  } else if (state.mode === 'playing') {
    updatePlaying(dt);
  } else if (state.mode === 'paused') {
    // 冻结
  } else if (state.mode === 'select') {
    fx.update(dt);
    updateChef(dt);
    if (player) {
      player.group.position.y = 0.01 + Math.sin(time * 2.2) * 0.016;
      player.group.rotation.y = Math.sin(time * 0.85) * 0.55;
    }
  } else if (state.mode === 'result') {
    fx.update(dt);
    updateChef(dt);
  }

  // 震屏
  state.shake = Math.max(0, state.shake - dt * 0.55);
  const sh = state.shake;
  const shakeOff = new THREE.Vector3(
    (Math.random() - 0.5) * sh * 2.2,
    (Math.random() - 0.5) * sh * 1.8,
    0
  );

  // 相机
  const targetCam = state.mode === 'select' ? CAM.select : CAM.play;
  const k = 1 - Math.exp(-dt * (state.mode === 'select' ? 5 : 9));
  camPos.lerp(targetCam.pos, k);
  camLook.lerp(targetCam.look, k);
  camera.position.copy(camPos).add(shakeOff);
  camera.lookAt(camLook);

  renderer.render(scene, camera);
}

function resize() {
  const w = stage.clientWidth || window.innerWidth;
  const h = stage.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.52 ? 50 : 46;
  camera.updateProjectionMatrix();
}

// ---------- 输入 ----------
let pointerId = null, dragStartX = 0, dragStartTarget = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'playing' || pointerId !== null) return;
  pointerId = e.pointerId;
  dragStartX = e.clientX;
  dragStartTarget = state.targetX;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointerId) return;
  const dx = e.clientX - dragStartX;
  const wpp = (PLAY_W * 1.6) / Math.max(240, window.innerWidth);
  state.targetX = dragStartTarget + dx * wpp;
  e.preventDefault();
});
const endDrag = (e) => { if (e.pointerId === pointerId) pointerId = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

btnAbility.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
btnAbility.addEventListener('click', (e) => { e.stopPropagation(); useAbility(); });

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === ' ' || e.key === 'Enter') {
    if (state.mode === 'select') btnStart.click();
    else if (state.mode === 'result') btnAgain.click();
  }
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused') resumeGame();
  }
  if (e.key === 's' || e.key === 'S') useAbility();
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

comboCardEl.addEventListener('animationend', () => comboCardEl.classList.remove('pop'));
btnStart.addEventListener('click', () => startGame(state.charId));
btnAgain.addEventListener('click', () => startGame(state.charId));
btnChange.addEventListener('click', () => toSelect());
pauseBtn.addEventListener('click', () => pauseGame());
btnResume.addEventListener('click', () => { sfx.click(); resumeGame(); });
btnQuit.addEventListener('click', () => { sfx.click(); toSelect(); });
btnSound.addEventListener('click', toggleSound);
muteBtn.addEventListener('click', toggleSound);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'playing') pauseGame();
});
window.addEventListener('resize', resize);

// ---------- 调试 / 验收钩子 ----------
window.__state = state;
window.__selectChar = selectChar;
window.__audit = () => {
  const out = {};
  const box = new THREE.Box3();
  const saved = state.charId;
  for (const id of CHAR_ORDER) {
    setPlayerModel(id);
    player.reset();
    box.setFromObject(player.group);
    const s = box.getSize(new THREE.Vector3());
    out[id] = { w: +s.x.toFixed(3), h: +s.y.toFixed(3), d: +s.z.toFixed(3) };
  }
  setPlayerModel(saved);
  player.reset();
  box.setFromObject(chef.group);
  const cs = box.getSize(new THREE.Vector3());
  out.chef = { w: +cs.x.toFixed(3), h: +cs.y.toFixed(3), minY: +box.min.y.toFixed(3), maxY: +box.max.y.toFixed(3) };
  return out;
};
window.__endGame = () => { state.roundT = GAME_DURATION - 0.01; };
window.__forceAttack = (id) => { window.__nextMove = id; state.nextAttackAt = state.worldT; };
window.__useAbility = useAbility;
window.__sim = (mode) => {
  window.__attackLog = [];
  window.__slowUses = 0;
  startGame(state.charId);
  state.mode = 'playing';
  state.roundT = 0;
  state.worldT = 0;
  state.nextAttackAt = 0.8;
  showScreen('play');
  const dt = 1 / 60;
  let steps = 0;
  while (state.mode === 'playing' && steps < 4000) {
    if (mode !== 'idle' && state.energy >= ENERGY_MAX && state.slowCd <= 0 && state.slowT <= 0 && state.slowPending <= 0) {
      useAbility();
    }
    if (mode !== 'idle') {
      const ch = state.char;
      const limit = PLAY_HALF - (ch.boxW * PLAY_W) / 2 - 0.01;
      const t = state.worldT;
      let best = state.targetX, bestScore = -1e9;
      for (let i = 0; i <= 24; i++) {
        const x = -limit + (2 * limit * i) / 24;
        let score = 0;
        for (const a of state.attacks) {
          const rel = t - a.t0;
          for (const z of a.zones) {
            if (rel < z.tEnd + 0.05 && rel > z.tStart - 0.9) {
              const half = z.w / 2 + (ch.boxW * PLAY_W) / 2 + 0.025;
              const d = Math.abs(x - z.x) - half;
              score += d < 0 ? d * 10 - 5 : Math.min(d, 0.12);
            }
          }
        }
        score -= Math.abs(x - state.targetX) * 0.5;
        if (score > bestScore) { bestScore = score; best = x; }
      }
      state.targetX = best;
    }
    updatePlaying(dt);
    steps++;
  }
  return {
    slowUses: window.__slowUses || 0,
    steps, mode: state.mode, weight: +state.weight.toFixed(3), dodges: state.dodges,
    perfects: state.perfects, maxCombo: state.maxCombo, hits: state.hits,
    attacks: state.attackCount, score: state.score, energy: Math.round(state.energy),
    log: window.__attackLog,
  };
};

// ---------- 启动 ----------
resize();
selectChar('tofu');
showScreen('select');
updateSoundLabels();
requestAnimationFrame(frame);
