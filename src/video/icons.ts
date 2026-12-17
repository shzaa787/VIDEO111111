import { Ctx, dot, fillDark, fillShape, line, sCircle, sPoly, sRect, stroke } from './gfx';
import { out3, seg } from './math';

export type Item = [number, number, number, number, number, number]; // x1,y1,x2,y2,alpha,lineWidth

export function drawItems(ctx: Ctx, items: Item[], detail: number, a: number, ox: number, oy: number) {
  const n = items.length;
  items.forEach((it, i) => {
    const s0 = (i / n) * 0.62;
    const p = seg(detail, s0, s0 + 0.38, out3);
    line(ctx, it[0] + ox, it[1] + oy, it[2] + ox, it[3] + oy, { a: it[4] * a, lw: it[5] }, p);
  });
}

/* ------------------------------------------------------------------ */
/* Record document                                                     */
/* ------------------------------------------------------------------ */

export const DW = 250;
export const DH = 330;

export interface DocOpts {
  a: number;
  v: 0 | 1 | 2;
  /** outline draw progress */
  p?: number;
  fillA?: number;
  /** content reveal 0–1 */
  detail?: number;
  /** red seal reveal 0–1 (front page only) */
  seal?: number;
  glow?: number;
}

export function drawDoc(ctx: Ctx, o: DocOpts) {
  const { a, v } = o;
  const p = o.p ?? 1;
  const detail = o.detail ?? 1;
  const ox = -DW / 2;
  const oy = -DH / 2;
  const outline = sRect(ox, oy, DW, DH, 6);
  fillDark(ctx, outline, o.fillA ?? 1);
  stroke(ctx, outline, { a: 0.92 * a, lw: 2, glow: o.glow ?? 0 }, p);
  // folded corner
  stroke(
    ctx,
    sPoly([
      [DW / 2 - 34, oy],
      [DW / 2 - 34, oy + 34],
      [DW / 2, oy + 34],
    ]),
    { a: 0.45 * a, lw: 1.4 },
    seg(p, 0.55, 1)
  );

  if (v === 0) {
    const items: Item[] = [
      [28, 40, 120, 40, 0.9, 4],
      [28, 66, 222, 66, 0.28, 1.3],
    ];
    [96, 122, 148, 174, 200].forEach((y, i) => {
      const L = [190, 160, 194, 120, 168][i];
      items.push([28, y, 28 + L, y, 0.42, 1.6]);
    });
    items.push([28, 262, 100, 262, 0.35, 1.5], [28, 282, 82, 282, 0.3, 1.5]);
    drawItems(ctx, items, detail, a, ox, oy);
    const sp = o.seal ?? 0;
    if (sp > 0) {
      const cx = 62;
      const cy = 107;
      stroke(ctx, sCircle(cx, cy, 26), { c: 'r', a: a, lw: 2.2, glow: 14 }, seg(sp, 0, 0.7, out3));
      stroke(ctx, sCircle(cx, cy, 17), { c: 'r', a: 0.75 * a, lw: 1.3 }, seg(sp, 0.25, 0.95, out3));
      dot(ctx, cx, cy, 3.2, 'r', a * seg(sp, 0.6, 1), 10);
    }
  } else if (v === 1) {
    stroke(ctx, sRect(ox + 28, oy + 28, 44, 44, 3), { a: 0.55 * a, lw: 1.6 }, seg(detail, 0, 0.5, out3));
    const items: Item[] = [
      [84, 36, 190, 36, 0.85, 3.5],
      [84, 56, 160, 56, 0.4, 1.5],
      [84, 70, 176, 70, 0.3, 1.4],
      [28, 100, 222, 100, 0.25, 1.3],
    ];
    [126, 150, 174, 198, 222, 246].forEach((y, i) => {
      items.push([28, y, 28 + [194, 190, 160, 194, 150, 100][i], y, 0.36, 1.5]);
    });
    drawItems(ctx, items, detail, a, ox, oy);
  } else {
    stroke(ctx, sRect(ox + 28, oy + 70, 194, 200, 3), { a: 0.5 * a, lw: 1.5 }, seg(detail, 0.1, 0.6, out3));
    const items: Item[] = [[28, 40, 150, 40, 0.85, 3.5]];
    [110, 150, 190, 230].forEach((y) => items.push([28, y, 222, y, 0.3, 1.3]));
    items.push([100, 70, 100, 270, 0.3, 1.3]);
    [90, 130, 170, 210, 250].forEach((y, i) => {
      items.push([40, y, 82, y, 0.5, 1.8]);
      items.push([112, y, 112 + [60, 80, 50, 70, 40][i], y, 0.38, 1.8]);
    });
    drawItems(ctx, items, detail, a, ox, oy);
  }
}

/* ------------------------------------------------------------------ */
/* Magazine                                                            */
/* ------------------------------------------------------------------ */

export const MW = 270;
export const MH = 352;

export interface MagOpts {
  a: number;
  p?: number;
  fillA?: number;
  detail?: number;
  glow?: number;
}

export function drawMagCover(ctx: Ctx, o: MagOpts) {
  const { a } = o;
  const p = o.p ?? 1;
  const detail = o.detail ?? 1;
  const ox = -MW / 2;
  const oy = -MH / 2;
  const outline = sRect(ox, oy, MW, MH, 5);
  fillDark(ctx, outline, o.fillA ?? 1);
  stroke(ctx, outline, { a: 0.92 * a, lw: 2, glow: o.glow ?? 0 }, p);
  // spine
  line(ctx, ox + 14, oy + 10, ox + 14, oy + MH - 10, { a: 0.22 * a, lw: 1.3 }, seg(detail, 0, 0.5));
  // abstract masthead (no title) + small red issue mark
  const m = sRect(ox + 34, oy + 36, 150, 18, 2);
  fillShape(ctx, m, 'w', 0.9 * a * seg(detail, 0, 0.35, out3));
  const rm = sRect(ox + 196, oy + 36, 18, 18, 2);
  fillShape(ctx, rm, 'r', a * seg(detail, 0.1, 0.45, out3), 10);
  line(ctx, ox + 34, oy + 70, ox + 236, oy + 70, { a: 0.3 * a, lw: 1.3 }, seg(detail, 0.1, 0.5, out3));
  // image placeholder
  stroke(ctx, sRect(ox + 34, oy + 86, 202, 140, 3), { a: 0.5 * a, lw: 1.6 }, seg(detail, 0.15, 0.65, out3));
  stroke(
    ctx,
    sPoly([
      [ox + 34, oy + 226],
      [ox + 94, oy + 166],
      [ox + 134, oy + 204],
      [ox + 170, oy + 172],
      [ox + 236, oy + 226],
    ]),
    { a: 0.42 * a, lw: 1.5 },
    seg(detail, 0.35, 0.85, out3)
  );
  stroke(ctx, sCircle(ox + 192, oy + 122, 13), { a: 0.5 * a, lw: 1.5 }, seg(detail, 0.4, 0.9, out3));
  // cover lines
  line(ctx, ox + 34, oy + 252, ox + 204, oy + 252, { a: 0.85 * a, lw: 4.5 }, seg(detail, 0.5, 0.85, out3));
  line(ctx, ox + 34, oy + 276, ox + 164, oy + 276, { a: 0.45 * a, lw: 1.8 }, seg(detail, 0.6, 0.95, out3));
  line(ctx, ox + 34, oy + 296, ox + 134, oy + 296, { a: 0.35 * a, lw: 1.6 }, seg(detail, 0.7, 1, out3));
}

/** Plain inside face of the cover when it is swung open. */
export function drawMagCoverBack(ctx: Ctx, a: number) {
  const ox = -MW / 2;
  const oy = -MH / 2;
  const outline = sRect(ox, oy, MW, MH, 5);
  fillDark(ctx, outline, 1);
  stroke(ctx, outline, { a: 0.5 * a, lw: 1.8 });
  line(ctx, ox + 40, oy + 40, ox + 220, oy + 40, { a: 0.14 * a, lw: 1.3 });
  line(ctx, ox + 40, oy + 60, ox + 170, oy + 60, { a: 0.1 * a, lw: 1.3 });
}

export const MAG_ROW_I = 3;
export const magRowY = (i: number) => -90 + 36 * i;
export const MAG_ROW = { x: -109, w: 218, h: 32 };

export function drawMagInterior(
  ctx: Ctx,
  o: { a: number; reveal: number; dim: number }
) {
  const { a } = o;
  const ox = -MW / 2;
  const oy = -MH / 2;
  const outline = sRect(ox, oy, MW, MH, 5);
  fillDark(ctx, outline, 1);
  stroke(ctx, outline, { a: 0.9 * a, lw: 2 });
  line(ctx, ox + 34, oy + 34, ox + 112, oy + 34, { a: 0.85 * a, lw: 4 }, seg(o.reveal, 0, 0.3, out3));
  line(ctx, ox + 34, oy + 54, ox + 236, oy + 54, { a: 0.28 * a, lw: 1.3 }, seg(o.reveal, 0, 0.35, out3));
  const L = [110, 134, 96, 150, 86, 122, 104];
  for (let i = 0; i < 7; i++) {
    const y = magRowY(i);
    const s0 = 0.15 + i * 0.1;
    const rp = seg(o.reveal, s0, s0 + 0.28, out3);
    const k = i === MAG_ROW_I ? 1 : 1 - 0.72 * o.dim;
    stroke(ctx, sCircle(ox + 46, y, 7), { a: 0.6 * a * k, lw: 1.5 }, rp);
    line(ctx, ox + 66, y, ox + 66 + L[i], y, { a: 0.55 * a * k, lw: 2.6 }, rp);
    line(ctx, ox + 196, y, ox + 226, y, { a: 0.38 * a * k, lw: 2.2 }, rp);
  }
}

/* ------------------------------------------------------------------ */
/* Browser                                                             */
/* ------------------------------------------------------------------ */

export const BW = 560;
export const BH = 350;

export function drawBrowser(
  ctx: Ctx,
  o: {
    a: number;
    /** undefined → outline is drawn elsewhere */
    frame?: number;
    glow?: number;
    bar?: number;
    content?: number;
    redDot?: boolean;
    dots?: number;
    fillA?: number;
  }
) {
  const { a } = o;
  if (o.frame !== undefined) {
    const outline = sRect(-BW / 2, -BH / 2, BW, BH, 8);
    fillDark(ctx, outline, o.fillA ?? 1);
    stroke(ctx, outline, { a: 0.9 * a, lw: 2.2, glow: o.glow ?? 0 }, o.frame);
  }
  const bar = o.bar ?? 1;
  const content = o.content ?? 1;
  const dots = o.dots ?? 1;

  line(ctx, -BW / 2, -137, BW / 2, -137, { a: 0.5 * a, lw: 1.6 }, seg(bar, 0, 0.7, out3));
  // window dots
  if (o.redDot) dot(ctx, -258, -156, 5, 'r', a, 10);
  stroke(ctx, sCircle(-238, -156, 5), { a: 0.6 * a, lw: 1.4 }, seg(dots, 0, 1, out3));
  stroke(ctx, sCircle(-218, -156, 5), { a: 0.6 * a, lw: 1.4 }, seg(dots, 0.2, 1, out3));
  stroke(ctx, sRect(-190, -166, 340, 20, 10), { a: 0.4 * a, lw: 1.4 }, seg(bar, 0.3, 1, out3));

  const items: Item[] = [
    [-24, -100, 196, -100, 0.75, 5],
    [-24, -74, 120, -74, 0.75, 5],
    [-24, -40, 248, -40, 0.3, 1.6],
    [-24, -20, 228, -20, 0.3, 1.6],
    [-24, 0, 200, 0, 0.3, 1.6],
    [-24, 20, 238, 20, 0.3, 1.6],
  ];
  drawItems(ctx, items, content, a, 0, 0);
  stroke(ctx, sRect(-250, -112, 200, 96, 4), { a: 0.38 * a, lw: 1.5 }, seg(content, 0, 0.5, out3));
  stroke(ctx, sCircle(-212, -86, 9), { a: 0.3 * a, lw: 1.4 }, seg(content, 0.2, 0.7, out3));
  stroke(
    ctx,
    sPoly([
      [-250, -16],
      [-190, -62],
      [-150, -36],
      [-110, -70],
      [-50, -16],
    ]),
    { a: 0.3 * a, lw: 1.4 },
    seg(content, 0.25, 0.75, out3)
  );
  [-250, -75, 100].forEach((x, i) => {
    const s0 = 0.4 + i * 0.12;
    const cp = seg(content, s0, s0 + 0.4, out3);
    stroke(ctx, sRect(x, 56, 150, 86, 4), { a: 0.32 * a, lw: 1.5 }, cp);
    line(ctx, x + 16, 82, x + 100, 82, { a: 0.5 * a, lw: 3 }, cp);
    line(ctx, x + 16, 104, x + 124, 104, { a: 0.25 * a, lw: 1.5 }, cp);
    line(ctx, x + 16, 120, x + 96, 120, { a: 0.25 * a, lw: 1.5 }, cp);
  });
}
