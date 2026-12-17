import {
  Ctx,
  Pt,
  burst,
  dot,
  fillDark,
  fillShape,
  halo,
  line,
  sCircle,
  sRect,
  stroke,
  textRuns,
} from './gfx';
import { inOut, lerp, out3, seg } from './math';
import { MAIN, MAIN_FROM } from './s7';

/* Scene 6 — Eleven contenders, one tier list.  (13.52 – 15.68, tails into scene 7) */

const P = { x: 960, y: 520 };

// eleven markers: loose 6 + 5 group first …
const INIT: Pt[] = Array.from({ length: 11 }, (_, i) =>
  i < 6 ? ([960 + (i - 2.5) * 68, 312] as Pt) : ([960 + (i - 6 - 2) * 68, 372] as Pt)
);
// … then a tight cluster over the tier list (4 · 3 · 4, deliberately not aligned to its rows)
const CL = { x: 960, y: 570 };
const FIN: Pt[] = [
  ...[-63, -21, 21, 63].map((x) => [CL.x + x, CL.y - 40] as Pt),
  ...[-42, 0, 42].map((x) => [CL.x + x, CL.y] as Pt),
  ...[-63, -21, 21, 63].map((x) => [CL.x + x, CL.y + 40] as Pt),
];
const initOrder = INIT.map((_, i) => i).sort((a, b) => INIT[a][0] - INIT[b][0] || INIT[a][1] - INIT[b][1]);
const finSorted = [...FIN].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const TARGET: Pt[] = new Array(11);
initOrder.forEach((idx, k) => (TARGET[idx] = finSorted[k]));
const SURV = TARGET.findIndex((p) => p[0] === CL.x && p[1] === CL.y);

const TIER = { x: 680, y: 450, w: 560, h: 240 };

function tierList(ctx: Ctx, t: number, tf: number) {
  const p = seg(t, 14.25, 14.7, inOut);
  if (p <= 0 || tf <= 0) return;
  stroke(ctx, sRect(TIER.x, TIER.y, TIER.w, TIER.h, 6), { a: 0.75 * tf, lw: 1.8, glow: 4 }, p);
  for (let k = 1; k <= 4; k++) {
    const rp = seg(t, 14.45 + 0.06 * k, 14.85 + 0.06 * k, out3);
    const y = TIER.y + k * 48;
    line(ctx, TIER.x, y, TIER.x + TIER.w, y, { a: 0.38 * tf, lw: 1.4 }, rp);
  }
  line(ctx, TIER.x + 72, TIER.y, TIER.x + 72, TIER.y + TIER.h, { a: 0.35 * tf, lw: 1.4 }, seg(t, 14.5, 14.9, out3));
  for (let k = 0; k < 5; k++) {
    const rp = seg(t, 14.6 + 0.05 * k, 14.95 + 0.05 * k, out3);
    const y = TIER.y + k * 48 + 24;
    line(ctx, TIER.x + 22, y, TIER.x + 50, y, { a: 0.3 * tf, lw: 2 }, rp);
  }
}

function markers(ctx: Ctx, t: number) {
  const k7 = seg(t, 15.7, MAIN_FROM, inOut);
  const conv0 = seg(t, 14.75, 15.4, inOut);

  // soft red light gathers as they converge
  halo(ctx, CL.x, CL.y, 150, 'r', 0.16 * conv0 * (1 - k7));

  const sx = lerp(CL.x, MAIN.x, k7);
  const sy = lerp(CL.y, MAIN.y, k7);
  for (let i = 0; i < 11; i++) {
    const t0 = 13.92 + i * 0.025;
    const e = seg(t, t0, t0 + 0.55, out3);
    if (e <= 0) continue;
    const conv = seg(t, 14.75 + i * 0.012, 15.4 + i * 0.012, inOut);
    let x = lerp(lerp(P.x, INIT[i][0], e), TARGET[i][0], conv);
    let y = lerp(lerp(P.y, INIT[i][1], e), TARGET[i][1], conv);
    let r = lerp(lerp(4, 21, e), 16, conv);
    let a = seg(t, t0, t0 + 0.15);
    const lw = lerp(1.8, 2.4, k7);
    if (i === SURV) {
      x = lerp(x, MAIN.x, k7);
      y = lerp(y, MAIN.y, k7);
      r = lerp(r, MAIN.r, k7);
    } else {
      x = lerp(x, sx, k7);
      y = lerp(y, sy, k7);
      a *= 1 - seg(k7, 0, 0.75);
    }
    if (a <= 0.004) continue;
    const c = sCircle(x, y, r);
    fillDark(ctx, c, a);
    fillShape(ctx, c, 'r', (0.1 + 0.2 * conv) * a * (i === SURV ? 1 - k7 : 1));
    stroke(ctx, c, { a: 0.92 * a, lw, glow: 7 });
  }
}

export function scene6(ctx: Ctx, t: number) {
  if (t < 13.6 || t >= MAIN_FROM) return;

  // the three sources dissolve into a single glowing red point …
  const pa = seg(t, 13.62, 13.85) * (1 - seg(t, 13.95, 14.25));
  if (pa > 0) {
    halo(ctx, P.x, P.y, 90, 'r', 0.28 * pa);
    dot(ctx, P.x, P.y, 3.5 + 3 * seg(t, 13.62, 13.95), 'r', pa, 26);
  }
  // … which multiplies into eleven markers with one restrained low impact
  const rk = seg(t, 13.95, 14.6);
  if (rk > 0 && rk < 1) {
    stroke(ctx, sCircle(P.x, P.y, 8 + 130 * out3(rk)), { c: 'r', a: 0.35 * (1 - rk), lw: 1.4 });
  }
  burst(ctx, P.x, P.y, t, 13.95, { n: 16, dist: 120, dur: 0.8, seed: 11, r: 1.6, c: 'r', a: 0.7 });

  const tf = 1 - seg(t, 15.7, 16.1);
  tierList(ctx, t, tf);

  // supporting text
  const ta = seg(t, 14.2, 14.55, out3) * (1 - seg(t, 15.5, 15.85));
  if (ta > 0) {
    textRuns(
      ctx,
      [
        { s: '11', red: 1 },
        { s: ' CONTENDERS', red: 0 },
      ],
      960,
      764 + (1 - seg(t, 14.2, 14.55, out3)) * 10,
      { size: 42, weight: 700, sp: 0.14, a: ta }
    );
  }
  const tb = seg(t, 14.85, 15.2, out3) * (1 - seg(t, 15.5, 15.85));
  if (tb > 0) {
    textRuns(ctx, [{ s: 'ONE TIER LIST', red: 0 }], 960, 820 + (1 - seg(t, 14.85, 15.2, out3)) * 10, {
      size: 42,
      weight: 700,
      sp: 0.14,
      a: tb,
    });
  }

  markers(ctx, t);
}
