import {MouthCue, MouthParams} from './types';

export const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutCubic = (t: number): number => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
export const easeOutBack = (t: number): number => {
  const u = clamp(t);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

// Seeded deterministic PRNG (never Math.random!)
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic eye blinks every 2.5 - 4.0s
export function getBlinkFactor(t: number, seed: number): number {
  const rng = mulberry32(seed);
  let cursor = 1.2 + rng() * 1.4;
  while (cursor <= t + 0.3) {
    const dur = 0.14;
    if (t >= cursor && t <= cursor + dur) {
      return Math.sin(((t - cursor) / dur) * Math.PI);
    }
    cursor += 2.5 + rng() * 1.5;
  }
  return 0;
}

const MOUTH_TABLE: Record<MouthCue['value'], MouthParams> = {
  A: {open: 0.04, width: 1.05, round: 0.10, teeth: 0.00, tongue: 0.00, lipThickness: 1.15},
  B: {open: 0.25, width: 1.08, round: 0.15, teeth: 0.88, tongue: 0.15, lipThickness: 0.95},
  C: {open: 0.56, width: 1.05, round: 0.25, teeth: 0.72, tongue: 0.55, lipThickness: 0.95},
  D: {open: 0.92, width: 1.00, round: 0.35, teeth: 0.58, tongue: 0.75, lipThickness: 0.90},
  E: {open: 0.62, width: 0.76, round: 0.80, teeth: 0.24, tongue: 0.45, lipThickness: 1.10},
  F: {open: 0.36, width: 0.54, round: 0.95, teeth: 0.08, tongue: 0.20, lipThickness: 1.28},
  G: {open: 0.22, width: 0.98, round: 0.22, teeth: 0.96, tongue: 0.10, lipThickness: 1.05},
  H: {open: 0.46, width: 1.02, round: 0.20, teeth: 0.65, tongue: 0.95, lipThickness: 0.95},
  X: {open: 0.02, width: 1.00, round: 0.08, teeth: 0.00, tongue: 0.00, lipThickness: 1.00},
};

function cueAt(cues: MouthCue[], t: number): MouthCue['value'] {
  if (!cues || cues.length === 0) return 'X';
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cues[mid];
    if (t < c.start) hi = mid - 1;
    else if (t >= c.end) lo = mid + 1;
    else return c.value;
  }
  return 'X';
}

export function getMouthParams(cues: MouthCue[], t: number, active: boolean): MouthParams {
  if (!active) return MOUTH_TABLE.X;
  const curVal = cueAt(cues, t);
  if (curVal === 'X') return MOUTH_TABLE.X;
  const cur = MOUTH_TABLE[curVal];
  const prev = MOUTH_TABLE[cueAt(cues, Math.max(0, t - 0.045))];
  return {
    open: lerp(prev.open, cur.open, 0.65),
    width: lerp(prev.width, cur.width, 0.65),
    round: lerp(prev.round, cur.round, 0.65),
    teeth: lerp(prev.teeth, cur.teeth, 0.65),
    tongue: lerp(prev.tongue, cur.tongue, 0.65),
    lipThickness: lerp(prev.lipThickness, cur.lipThickness, 0.65),
  };
}

export function shakeOffset(t: number, triggerTime: number, amp = 0.28, decay = 9.0, duration = 0.45): [number, number] {
  const dt = t - triggerTime;
  if (dt < 0 || dt > duration) return [0, 0];
  const e = Math.exp(-dt * decay) * amp;
  return [Math.sin(dt * 72) * e, Math.cos(dt * 58) * e * 0.72];
}
