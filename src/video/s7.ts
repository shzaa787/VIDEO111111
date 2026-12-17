import { Ctx, dot, line, sCircle, sPoly, stroke, textRuns } from './gfx';
import { out3, inOut, seg } from './math';

/* Scene 7 — Who really had the most money?  (15.80 – 18.38, then fade to black) */

export const MAIN = { x: 960, y: 465, r: 54 };
const RINGS = [94, 134, 174];
const LINE_TOP = 278;

export const MAIN_FROM = 16.2;

export function scene7(ctx: Ctx, t: number) {
  if (t < MAIN_FROM) return;

  // the single outlined circle left over from the contenders
  stroke(ctx, sCircle(MAIN.x, MAIN.y, MAIN.r), { a: 0.9, lw: 2.4, glow: 8 });

  // red point inside it
  const pt = seg(t, 16.1, 16.4, out3);
  if (pt > 0) dot(ctx, MAIN.x, MAIN.y, 6 * pt + 1.2 * Math.sin(Math.PI * seg(t, 16.1, 16.6)), 'r', 1, 18);

  // three thin rings drawn outward, one after another
  RINGS.forEach((r, i) => {
    const s0 = 16.35 + i * 0.2;
    stroke(
      ctx,
      sCircle(MAIN.x, MAIN.y, r),
      { a: [0.5, 0.36, 0.24][i], lw: 1.5 },
      seg(t, s0, s0 + 0.55, out3)
    );
  });

  // a narrow red line rises from the point and stops short of the crown
  const lp = seg(t, 16.9, 17.4, out3);
  if (lp > 0) {
    stroke(ctx, sPoly([[MAIN.x, MAIN.y - 7], [MAIN.x, LINE_TOP]]), { c: 'r', a: 1, lw: 2.2, glow: 12 }, lp);
    dot(ctx, MAIN.x, LINE_TOP, 3, 'r', seg(lp, 0.85, 1), 10);
  }

  // abstract crown outline
  const cp = seg(t, 17.2, 17.65, inOut);
  if (cp > 0) {
    const crown = sPoly(
      [
        [922, 248],
        [916, 214],
        [940, 232],
        [960, 208],
        [980, 232],
        [1004, 214],
        [998, 248],
      ],
      true
    );
    stroke(ctx, crown, { a: 0.92, lw: 2, glow: 6 }, cp);
    line(ctx, 928, 257, 992, 257, { a: 0.55, lw: 1.5 }, seg(cp, 0.4, 1));
    const da = seg(t, 17.5, 17.75, out3);
    dot(ctx, 916, 211, 3.2, 'w', 0.9 * da, 8);
    dot(ctx, 960, 205, 3.2, 'w', 0.9 * da, 8);
    dot(ctx, 1004, 211, 3.2, 'w', 0.9 * da, 8);
  }

  // the question
  const k1 = seg(t, 16.55, 17.0, out3);
  if (k1 > 0) {
    textRuns(ctx, [{ s: 'WHO REALLY HAD', red: 0 }], 960, 717 + (1 - k1) * 12, {
      size: 48,
      weight: 800,
      sp: 0.1,
      a: k1,
    });
  }
  const k2 = seg(t, 17.2, 17.65, out3);
  if (k2 > 0) {
    const red = seg(t, 17.65, 18.0, inOut);
    textRuns(
      ctx,
      [
        { s: 'THE ', red: 0 },
        { s: 'MOST MONEY', red },
        { s: '?', red: 0 },
      ],
      960,
      779 + (1 - k2) * 12,
      { size: 48, weight: 800, sp: 0.1, a: k2, glow: 12 * red }
    );
  }
}
