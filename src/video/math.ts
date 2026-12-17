export const TAU = Math.PI * 2;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Ease = (t: number) => number;

export const lin: Ease = (t) => t;
export const inOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const inOutSine: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const out3: Ease = (t) => 1 - Math.pow(1 - t, 3);
export const out5: Ease = (t) => 1 - Math.pow(1 - t, 5);
export const in3: Ease = (t) => t * t * t;
export const in2: Ease = (t) => t * t;
export const outBack: Ease = (t) => {
  const c1 = 1.1;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Normalised, eased progress of `t` between `a` and `b`. */
export const seg = (t: number, a: number, b: number, e: Ease = lin) => e(clamp((t - a) / (b - a)));

/** 0 → 1 → 0 smooth envelope between a and b. */
export const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * clamp((t - a) / (b - a)));

/** Deterministic pseudo random in [0,1) from an integer-ish seed. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

export const rad = (deg: number) => (deg * Math.PI) / 180;
