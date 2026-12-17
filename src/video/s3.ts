import { Ctx, dot, sCircle, sLine, stroke, text, textWidth, line, xform } from './gfx';
import { DH, drawDoc } from './icons';
import { inOut, lerp, out3, seg } from './math';

/* Scene 3 — One fortune has historical records behind it.  (5.05 – 7.73) */

/** Where the stack finally closes into a single rectangle (the magazine takes over from here). */
export const MC = { x: 960, y: 505 };
const FRONT = { x: 946, y: 554 };
const DOT = { x: 960, y: 291 };

export const STACK_END = 7.95;

const mix = (a: [number, number], b: [number, number], k: number): [number, number] => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
];

export function stackPose(t: number) {
  const fan2 = seg(t, 5.55, 6.0, out3);
  const fan3 = seg(t, 5.75, 6.2, out3);
  const align = seg(t, 6.25, 6.85, inOut);
  const close = seg(t, 7.55, STACK_END, inOut);
  const M: [number, number] = [MC.x, MC.y];

  const f = mix(mix([960, 540], [FRONT.x, FRONT.y], align), M, close);
  const d2 = mix(mix([960 + 58 * fan2, 540 - 8 * fan2], [FRONT.x + 14, FRONT.y - 14], align), M, close);
  const d3 = mix(mix([960 - 58 * fan3, 540 - 8 * fan3], [FRONT.x + 28, FRONT.y - 28], align), M, close);
  return {
    f,
    d2,
    d3,
    rot2: 0.1 * fan2 * (1 - align),
    rot3: -0.1 * fan3 * (1 - align),
    align,
    close,
  };
}

export function scene3(ctx: Ctx, t: number) {
  if (t < 4.95 || t >= STACK_END) return;
  const P = stackPose(t);

  // pages 3 and 2 slide out from behind the front page
  const a3 = seg(t, 5.7, 5.9);
  if (a3 > 0) {
    xform(ctx, P.d3[0], P.d3[1], 1, P.rot3, () =>
      drawDoc(ctx, { a: a3, v: 2, detail: seg(t, 5.85, 6.3) })
    );
  }
  const a2 = seg(t, 5.5, 5.7);
  if (a2 > 0) {
    xform(ctx, P.d2[0], P.d2[1], 1, P.rot2, () =>
      drawDoc(ctx, { a: a2, v: 1, detail: seg(t, 5.65, 6.1) })
    );
  }

  // front page: forms from the centre of the dissolving graphic
  const form = seg(t, 4.95, 5.5, out3);
  xform(ctx, P.f[0], P.f[1], lerp(0.15, 1, form), 0, () =>
    drawDoc(ctx, {
      a: seg(t, 4.95, 5.15),
      v: 0,
      p: form,
      fillA: seg(t, 5.1, 5.5),
      detail: seg(t, 5.4, 5.85),
      seal: seg(t, 5.75, 6.2),
      glow: 5 * (1 - seg(t, 5.5, 6.2)),
    })
  );

  // one thin line from the front page up to a single red dot: many records, one claim
  const out = 1 - seg(t, 7.4, 7.78);
  const lp = seg(t, 6.0, 6.45, out3);
  if (lp > 0 && out > 0) {
    const top = P.f[1] - DH / 2;
    stroke(ctx, sLine(DOT.x, top, DOT.x, DOT.y), { a: 0.85 * out, lw: 1.6, knock: 7 }, lp);
    const da = seg(t, 6.35, 6.55, out3) * out;
    dot(ctx, DOT.x, DOT.y, 5.5 + 2 * Math.sin(seg(t, 6.35, 6.7) * Math.PI), 'r', da, 18);
    stroke(ctx, sCircle(DOT.x, DOT.y, 15), { c: 'r', a: 0.5 * da, lw: 1.3 }, seg(t, 6.45, 6.85, out3));
  }

  // label with a restrained red underline
  const lk = seg(t, 6.4, 6.8, out3);
  const la = lk * (1 - seg(t, 7.45, 7.78));
  if (la > 0) {
    const y = 781 + (1 - lk) * 10;
    text(ctx, 'HISTORICAL RECORDS', 960, y, { size: 26, weight: 600, sp: 0.3, a: 0.95 * la });
    const w = textWidth(ctx, 'HISTORICAL RECORDS', 26, 600, 0.3);
    const up = seg(t, 6.75, 7.2, out3);
    line(ctx, 960 - (w / 2) * up, y + 24, 960 + (w / 2) * up, y + 24, { c: 'r', a: la, lw: 2, glow: 8 });
  }
}
