export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const smooth = (p) => p * p * (3 - 2 * p);
export const easeOutCubic = (p) => 1 - (1 - p) ** 3;
export const easeInQuad = (p) => p * p;
export const lerp = (a, b, t) => a + (b - a) * t;
