import {
  Ctx,
  Pt,
  burst,
  dot,
  dotted,
  fillShape,
  halo,
  line,
  polyAt,
  sCircle,
  stroke,
  text,
  xform,
} from './gfx';
import { bump, inOut, lerp, out3, rad, seg } from './math';
import { SQ, redSquare } from './s1';

/* Scene 2 — What I found was stranger than the stories.  (2.30 – 5.05) */

const C = { x: 960, y: 540 };
const K = 1.35; // overall scale of this graphic
const FR_ANG = [-90, 30, 150].map(rad);
const FR: Pt[] = FR_ANG.map((a) => [C.x + Math.cos(a) * 40 * K, C.y + Math.sin(a) * 40 * K]);
const RAY = 150 * K;

// five orderly paths …
const NORMAL: Pt[][] = (
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 60],
    [2, 60],
  ] as [number, number][]
).map(([k, off]) => {
  const a = FR_ANG[k] + rad(off);
  return [FR[k], [FR[k][0] + Math.cos(a) * RAY, FR[k][1] + Math.sin(a) * RAY] as Pt];
});

// … and one that bends the wrong way
const aA = FR_ANG[0] + rad(60);
const BEND: Pt = [FR[0][0] + Math.cos(aA) * 100 * K, FR[0][1] + Math.sin(aA) * 100 * K];
const END: Pt = [BEND[0] + Math.cos(rad(-100)) * 90 * K, BEND[1] + Math.sin(rad(-100)) * 90 * K];
const ANOM_PRE: Pt[] = [FR[0], BEND];
const ANOM_POST: Pt[] = [BEND, END];

function magnifier(ctx: Ctx, x: number, y: number, a: number) {
  if (a <= 0.004) return;
  const lens = sCircle(x, y, 26 * K);
  fillShape(ctx, lens, 'w', 0.045 * a);
  const hx = Math.cos(Math.PI / 4);
  line(ctx, x + hx * 27 * K, y + hx * 27 * K, x + hx * 68 * K, y + hx * 68 * K, { a: 0.9 * a, lw: 5.5 });
  stroke(ctx, lens, { a: 0.95 * a, lw: 2.2, glow: 8 });
}

function body(ctx: Ctx, t: number, ga: number) {
  // thin white circle drawn around the contracted square
  stroke(ctx, sCircle(C.x, C.y, 74 * K), { a: 0.75 * ga, lw: 1.8, glow: 6 }, seg(t, 2.5, 3.0, inOut));

  // soft red glow behind the unusual point on "stranger"
  halo(ctx, BEND[0], BEND[1], 140 * K, 'r', 0.3 * bump(t, 3.95, 5.0) * ga);

  // the square separates into three fragments
  if (t >= 2.95) {
    const e = seg(t, 2.95, 3.45, out3);
    FR.forEach((f, k) => {
      const x = lerp(C.x, f[0], e);
      const y = lerp(C.y, f[1], e);
      const size = lerp(SQ, 14, e);
      redSquare(ctx, x, y, size, ga, k === 0 ? 20 * (1 - 0.35 * e) : 13 * e, (0.3 + k * 0.35) * e);
    });
    burst(ctx, C.x, C.y, t, 2.98, { n: 12, dist: 74 * K, dur: 0.75, seed: 3, r: 1.6, c: 'r' });
  }

  // dotted paths form an orderly pattern
  NORMAL.forEach((pts, i) => {
    const p = seg(t, 3.15 + 0.07 * i, 3.62 + 0.07 * i, out3);
    dotted(ctx, pts, p, { gap: 13, r: 2.3, a: 0.5 * ga });
    const end = pts[1];
    dot(ctx, end[0], end[1], 3, 'w', 0.5 * ga * seg(p, 0.9, 1), 0);
  });
  const pre = seg(t, 3.35, 3.8, out3);
  dotted(ctx, ANOM_PRE, pre, { gap: 13, r: 2.3, a: 0.5 * ga });

  // the unusual point: white node → red pulse
  const pk = seg(t, 3.95, 4.15);
  dot(ctx, BEND[0], BEND[1], 4, 'w', 0.55 * ga * seg(pre, 0.9, 1) * (1 - pk), 0);
  dot(ctx, BEND[0], BEND[1], 4.5 + 2.5 * bump(t, 3.95, 4.3), 'r', ga * pk, 16);
  const rk = seg(t, 3.95, 4.55);
  if (rk > 0 && rk < 1) {
    stroke(ctx, sCircle(BEND[0], BEND[1], 6 + 48 * K * out3(rk)), { c: 'r', a: 0.85 * (1 - rk) * ga, lw: 1.8, glow: 8 });
  }

  // the bent path, revealed in red
  const post = seg(t, 3.98, 4.45, out3);
  dotted(ctx, ANOM_POST, post, { gap: 13, r: 2.5, a: 0.85 * ga, c: 'r' });
  dot(ctx, END[0], END[1], 3.4, 'r', 0.9 * ga * seg(post, 0.9, 1), 10);

  // the magnifier follows the unusual path and stops on the bend
  const ma = seg(t, 3.45, 3.65);
  const mp = seg(t, 3.5, 4.0, inOut);
  const mpos = polyAt(ANOM_PRE, 100 * K * mp);
  magnifier(ctx, mpos.x, mpos.y, ma * ga);
}

export function scene2(ctx: Ctx, t: number) {
  if (t < 2.5 || t > 5.4) return;
  const gk = seg(t, 4.65, 5.3, inOut);
  const ga = 1 - seg(t, 4.85, 5.25);
  if (ga > 0) {
    xform(ctx, C.x, C.y, lerp(1, 0.08, gk), 0, () => {
      ctx.translate(-C.x, -C.y);
      body(ctx, t, ga);
    });
  }

  // brief supporting label
  const la = seg(t, 4.15, 4.5, out3) * (1 - seg(t, 4.6, 4.9));
  if (la > 0) {
    text(ctx, 'STRANGER', C.x, 830 + (1 - seg(t, 4.15, 4.5, out3)) * 8, {
      size: 22,
      weight: 600,
      sp: 0.5,
      a: 0.85 * la,
    });
  }
}
