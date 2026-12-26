// 《别切我！》v2 轻快版配置（来源：design/GDD_v2.md）
export const PLAY_W = 0.84;          // 可玩宽度（世界单位）
export const PLAY_HALF = PLAY_W / 2;
export const PLAYER_Z = 0.72;
export const GAME_DURATION = 30;     // 每局 30 秒（真实时钟）
export const COUNTDOWN_TIME = 1.6;   // 3-2-1 快倒数
export const MIN_WEIGHT = 0.10;

export const MOVE_SPEED = 5.5;       // 基础最大横向速度
export const ACCEL = 32;
export const DECEL = 38;
export const HITSTOP = 0.07;

export const CHARS = {
  tofu: {
    id: 'tofu', name: '豆腐', emoji: '🍥', mass: 1000,
    loss: 0.12, heavyLoss: 0.18,
    boxW: 0.14, boxL: 0.18,
    speed: 1.15, decel: 42,
    trait: '轻巧灵活 · 移动 +15%',
    sub: '1000g · 一碰就掉渣',
    color: 0xfff4e0, particle: 0xfff1d6,
  },
  tuna: {
    id: 'tuna', name: '金枪鱼', emoji: '🐟', mass: 4000,
    loss: 0.08, heavyLoss: 0.12,
    boxW: 0.20, boxL: 0.24,
    speed: 0.85, decel: 34,
    trait: '重量扎实 · 单次掉重少',
    sub: '4000g · 块头大但皮实',
    color: 0xe24b43, particle: 0xf06a5e,
  },
  carrot: {
    id: 'carrot', name: '胡萝卜', emoji: '🥕', mass: 1500,
    loss: 0.06, heavyLoss: 0.09,
    boxW: 0.16, boxL: 0.22,
    speed: 1.00, decel: 38,
    trait: '有韧性 · 最耐砍',
    sub: '1500g · 怎么切都还有',
    color: 0xf58b2a, particle: 0xffa040,
  },
};
export const CHAR_ORDER = ['tofu', 'tuna', 'carrot'];

// 招式表（前摇 / 有效 / 恢复 秒；zoneW、gap 为可玩宽度的比例）
export const MOVES = {
  chop:   { id: 'chop',   name: '直劈',     tele: 0.50, active: 0.10, recover: 0.32, dmg: 1.0,  zoneW: 0.22, color: 0x2fd0ff },
  sweep:  { id: 'sweep',  name: '横扫',     tele: 0.60, active: 0.14, recover: 0.34, dmg: 1.0,  gap: 0.34,   color: 0x22e0b0 },
  double: { id: 'double', name: '二连斩',   tele: 0.50, active: 0.08, recover: 0.38, dmg: 0.60, zoneW: 0.17, gap: 0.25, color: 0x6aa8ff },
  heavy:  { id: 'heavy',  name: '蓄力重斩', tele: 0.90, active: 0.16, recover: 0.50, dmg: 1.5,  zoneW: 0.64, color: 0xff7a1e },
};

// 每 5 秒的招式编排（快、快、慢 的拍子由 BEAT_PATTERN 控制）
export const PHASES = [
  { t0: 0,  moves: ['chop', 'chop', 'sweep'] },
  { t0: 5,  moves: ['chop', 'sweep', 'double', 'chop'] },
  { t0: 10, moves: ['sweep', 'chop', 'double', 'sweep'] },
  { t0: 15, moves: ['chop', 'double', 'sweep', 'heavy'] },
  { t0: 20, moves: ['chop', 'sweep', 'double', 'heavy'] },
  { t0: 25, moves: ['chop', 'double', 'sweep', 'heavy'] },
];
export const BEAT_PATTERN = [1, 1, 1.22];

// 新机制
export const PERFECT_EDGE = 0.06 * PLAY_W;   // 完美闪避边缘距离
export const ENERGY_MAX = 100;
export const ENERGY_DODGE = 25;
export const ENERGY_PERFECT = 10;
export const ENERGY_HIT = -10;
export const SLOWMO_DURATION = 2.0;          // 真实秒
export const SLOWMO_SCALE = 0.55;            // 世界时间倍率
export const SLOWMO_COOLDOWN = 8.0;          // 真实秒
export const SLOWMO_BUFFER = 0.15;           // 启动缓冲

export const SCORE_DODGE = 50;
export const SCORE_PERFECT = 100;
export function comboMultiplier(combo) {
  if (combo >= 10) return 2;
  if (combo >= 5) return 1.5;
  return 1;
}

export const RATING_MSG = {
  S: '毫发无伤！这块食材拒绝上菜。',
  A: '刀刀落空，手艺还得练。',
  B: '切走不少，还是撑到了最后！',
  C: '今晚的主菜就是你了……再来一局？',
};
