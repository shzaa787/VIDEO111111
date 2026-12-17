import { Ctx, dot, fillDark, fillShape, fx, line, sCircle, sRect, stroke, xform } from './gfx';
import { drawItems, Item } from './icons';
import { inOut, lerp, out3, seg } from './math';

/* Scene 1 — The records, the actual numbers.  (0.00 – 2.17, tails into scene 2) */

export const PC = { x: 960, y: 540 };
const PW = 330;
const PH = 430;
/** highlighted section, in page-local top-left coordinates */
const HLr = { x: 104, y: 206, w: 190, h: 88 };
const HLc = {
  x: PC.x - PW / 2 + HLr.x + HLr.w / 2,
  y: PC.y - PH / 2 + HLr.y + HLr.h / 2,
};
const CAM_S = 2.15;
export const SQ = 34;

function cam(t: number) {
  const k = seg(t, 1.3, 2.55, inOut);
  return { s: lerp(1, CAM_S, k), x: lerp(PC.x, HLc.x, k), y: lerp(PC.y, HLc.y, k) };
}

/** The solid red square the scan frame contracts into (shared with scene 2). */
export function redSquare(ctx: Ctx, cx: number, cy: number, size: number, a: number, glow: number, rot = 0) {
  const draw = () => {
    const sh = sRect(-size / 2, -size / 2, size, size, 2);
    fillShape(ctx, sh, 'r', 0.95 * a, glow);
    stroke(ctx, sh, { c: 'r', a, lw: 2.6 });
  };
  xform(ctx, cx, cy, 1, rot, draw);
}

function records(ctx: Ctx, t: number) {
  const fade = 1 - seg(t, 2.3, 2.85, inOut);
  if (fade <= 0) return;
  const dim = seg(t, 1.3, 1.9, inOut);
  const A = (1 - 0.62 * dim) * fade;
  const x0 = PC.x - PW / 2;
  const y0 = PC.y - PH / 2;

  // 1) a point switches on…
  const pa = seg(t, 0.03, 0.07) * (1 - seg(t, 0.3, 0.5));
  const pop = Math.max(0, 1 - (t - 0.05) / 0.2);
  dot(ctx, PC.x, PC.y, 3 + 5 * pop, 'w', pa, 22);

  // 2) …stretches into a thin line…
  if (t > 0.1 && t < 0.52) {
    const L = (PW / 2) * seg(t, 0.1, 0.44, out3);
    line(ctx, PC.x - L, PC.y, PC.x + L, PC.y, { a: 0.95 * (1 - seg(t, 0.42, 0.52)), lw: 1.8, glow: 10 });
  }

  // 3) …which opens into the front page; two more pages show their corners behind it.
  const split = seg(t, 0.42, 0.92, inOut);
  [
    { dx: 17, dy: -15, rot: 0.02 },
    { dx: -15, dy: -24, rot: -0.03 },
  ].forEach((b, i) => {
    const k = seg(t, 0.62 + 0.12 * i, 1.1 + 0.12 * i, out3);
    if (k <= 0) return;
    xform(ctx, PC.x + b.dx * k, PC.y + b.dy * k, 1, b.rot * k, () => {
      const sh = sRect(-PW / 2, -PH / 2, PW, PH, 4);
      fillDark(ctx, sh, fade);
      stroke(ctx, sh, { a: 0.5 * k * A, lw: 1.8 });
    });
  });

  if (t >= 0.42) {
    const hh = (PH / 2) * split;
    const page = sRect(x0, PC.y - hh, PW, hh * 2, 4);
    fillDark(ctx, page, fade);
    stroke(ctx, page, { a: 0.92 * A, lw: 2 });

    // fine written entries
    const build = seg(t, 0.85, 1.6);
    const items: Item[] = [
      [28, 38, 128, 38, 0.9, 3.5],
      [28, 66, 302, 66, 0.28, 1.3],
    ];
    [98, 128, 158, 188].forEach((y, i) => {
      items.push([28, y, 44, y, 0.6, 2.5], [60, y, 60 + [220, 190, 246, 160][i], y, 0.4, 1.5]);
    });
    [322, 352, 382].forEach((y, i) => {
      items.push([28, y, 44, y, 0.6, 2.5], [60, y, 60 + [214, 134, 230][i], y, 0.4, 1.5]);
    });
    if (split > 0.9) {
      drawItems(ctx, items, build, A, x0, y0);
      stroke(ctx, sCircle(x0 + 292, y0 + 38, 9), { a: 0.5 * A, lw: 1.4 }, seg(build, 0.2, 0.8, out3));
    }

    // neutral placeholders inside the highlighted section (no figures)
    const ph = seg(t, 1.5, 2.0, out3) * fade;
    if (ph > 0) {
      [226, 250, 274].forEach((y, i) => {
        const L = [92, 120, 66][i];
        const p = seg(ph, i * 0.12, i * 0.12 + 0.6, out3);
        stroke(ctx, sRect(x0 + 122, y0 + y - 5.5, 11, 11, 2), { a: 0.8 * fade, lw: 1.4 }, p);
        line(ctx, x0 + 146, y0 + y, x0 + 146 + L, y0 + y, { a: 0.75 * fade, lw: 2.4 }, p);
        line(ctx, x0 + 268, y0 + y, x0 + 282, y0 + y, { a: 0.5 * fade, lw: 2 }, p);
      });
    }
  }
}

function scan(ctx: Ctx, t: number, c: { s: number; x: number; y: number }) {
  const draw = seg(t, 1.15, 1.62, inOut);
  if (draw <= 0 || t >= 2.95) return;
  const con = seg(t, 2.2, 2.78, inOut);
  const w0 = HLr.w * c.s;
  const h0 = HLr.h * c.s;
  const cxS = 960 + (HLc.x - c.x) * c.s;
  const cyS = 540 + (HLc.y - c.y) * c.s;
  const w = lerp(w0, SQ, con);
  const h = lerp(h0, SQ, con);
  const cx = lerp(cxS, 960, con);
  const cy = lerp(cyS, 540, con);
  const rect = sRect(cx - w / 2, cy - h / 2, w, h, lerp(3, 2, con));

  fillShape(ctx, rect, 'r', 0.07 * seg(t, 1.5, 1.9) * (1 - con));
  const fillSq = seg(con, 0.45, 1, out3);
  if (fillSq > 0) fillShape(ctx, rect, 'r', 0.95 * fillSq, 20);
  const breathe = 1 + 0.15 * Math.sin(t * 6);
  stroke(ctx, rect, { c: 'r', a: 1, lw: 2.6, glow: 24 * breathe }, draw);

  // scanner corner ticks and one slow scan sweep
  const free = (1 - con) * seg(draw, 0.6, 1);
  if (free > 0.01) {
    const o = 9;
    const l = 18;
    const a = 0.85 * free;
    const x1 = cx - w / 2 - o;
    const x2 = cx + w / 2 + o;
    const y1 = cy - h / 2 - o;
    const y2 = cy + h / 2 + o;
    const s = { c: 'r' as const, a, lw: 1.8 };
    line(ctx, x1, y1, x1 + l, y1, s);
    line(ctx, x1, y1, x1, y1 + l, s);
    line(ctx, x2, y1, x2 - l, y1, s);
    line(ctx, x2, y1, x2, y1 + l, s);
    line(ctx, x1, y2, x1 + l, y2, s);
    line(ctx, x1, y2, x1, y2 - l, s);
    line(ctx, x2, y2, x2 - l, y2, s);
    line(ctx, x2, y2, x2, y2 - l, s);
    const sp = seg(t, 1.6, 2.05, inOut);
    if (sp > 0 && sp < 1) {
      const y = cy - h / 2 + h * sp;
      line(ctx, cx - w / 2 + 6, y, cx + w / 2 - 6, y, { c: 'r', a: 0.8 * Math.sin(Math.PI * sp) * free, lw: 1.6, glow: 10 });
    }
  }
}

export function scene1(ctx: Ctx, t: number) {
  if (t > 3.0) return;
  const c = cam(t);
  ctx.save();
  ctx.translate(960, 540);
  ctx.scale(c.s, c.s);
  ctx.translate(-c.x, -c.y);
  const z = fx.zoom;
  fx.zoom = z * c.s;
  records(ctx, t);
  fx.zoom = z;
  ctx.restore();
  scan(ctx, t, c);
}
