import {
  Ctx,
  Pt,
  dot,
  fillDark,
  line,
  polyAt,
  polyLen,
  sCircle,
  sPoly,
  sRect,
  stroke,
  text,
  textWidth,
  xform,
} from './gfx';
import { BH, BW, DW, MW, drawBrowser, drawDoc, drawMagCover } from './icons';
import { inOut, lerp, out3, seg } from './math';
import { ROW } from './s4';

/* Scene 5 — A website published in 2012.  (9.91 – 13.34, group tails into scene 6) */

const BC = { x: 960, y: 490 };
const BX0 = BC.x - BW / 2;
const BX1 = BC.x + BW / 2;
const BY0 = BC.y - BH / 2;
const BY1 = BC.y + BH / 2;

const SHRINK_AT = 12.9;

/** Final compact group: records → magazine → website */
const sD = 0.54;
const sM = 0.54;
const sB = 0.5;
const wD = DW * sD;
const wM = MW * sM;
const wB = BW * sB;
const GAP = 92;
const total = wD + wM + wB + GAP * 2;
const left = 960 - total / 2;
export const GROUP = {
  y: 520,
  xD: left + wD / 2,
  xM: left + wD + GAP + wM / 2,
  xB: left + wD + GAP + wM + GAP + wB / 2,
  wD,
  wM,
  wB,
};

function rowFrame(ctx: Ctx, t: number) {
  const draw = seg(t, 9.2, 9.5, inOut);
  if (draw <= 0) return;
  const k = seg(t, 10.05, 10.6, inOut);
  const x0 = lerp(ROW.x0, BX0, k);
  const x1 = lerp(ROW.x1, BX1, k);
  const y0 = lerp(ROW.y0, BY0, k);
  const y1 = lerp(ROW.y1, BY1, k);
  const rect = sRect(x0, y0, x1 - x0, y1 - y0, lerp(4, 8, k));
  fillDark(ctx, rect, seg(t, 10.2, 10.6));
  const kc = seg(t, 10.3, 10.75);
  stroke(ctx, rect, { c: 'r', a: 1 - kc, lw: 2.4, glow: 18 }, draw);
  stroke(ctx, rect, { a: 0.9 * kc, lw: 2.2, glow: 5 * kc }, draw);

  // small red dot runs along the edge of the highlighted row, then rides the corner outward
  const path1: Pt[] = [
    [ROW.x0, ROW.ym],
    [ROW.x0, ROW.y0],
    [ROW.x1, ROW.y0],
  ];
  const path3: Pt[] = [
    [BX1, BY0],
    [BX0 + 22, BY0],
    [BX0 + 22, BY0 + 19],
  ];
  let x: number;
  let y: number;
  if (t < 9.8) {
    const q = polyAt(path1, polyLen(path1) * seg(t, 9.4, 9.8, inOut));
    x = q.x;
    y = q.y;
  } else if (t < 10.65) {
    x = lerp(ROW.x1, BX1, k);
    y = lerp(ROW.y0, BY0, k);
  } else {
    const q = polyAt(path3, polyLen(path3) * seg(t, 10.65, 11.05, inOut));
    x = q.x;
    y = q.y;
  }
  const da = seg(t, 9.38, 9.46);
  // once settled in the title bar it is simply the first window dot
  dot(ctx, x, y, 4.6, 'r', da, 14);
}

function browserBuild(ctx: Ctx, t: number) {
  // interior of the browser, built in stages
  const bar = seg(t, 10.7, 11.1);
  const dots = seg(t, 10.95, 11.25);
  const content = seg(t, 11.05, 11.8);
  if (bar > 0) {
    xform(ctx, BC.x, BC.y, 1, 0, () => drawBrowser(ctx, { a: 1, bar, dots, content }));
  }

  // marker → line → 2012
  const out = 1 - seg(t, SHRINK_AT, 13.1);
  if (out <= 0) return;
  const mx = 960;
  const my = 589;
  const mk = seg(t, 11.7, 11.95, out3);
  if (mk > 0) {
    stroke(ctx, sCircle(mx, my, 9), { a: 0.95 * out, lw: 1.8, glow: 8 }, mk);
    dot(ctx, mx, my, 3.4, 'w', mk * out, 8);
    const pk = seg(t, 11.9, 12.4);
    if (pk > 0 && pk < 1) {
      stroke(ctx, sCircle(mx, my, 9 + 18 * out3(pk)), { a: 0.5 * (1 - pk) * out, lw: 1.3 });
    }
  }
  const lp = seg(t, 11.95, 12.3, out3);
  line(ctx, mx, my + 10, mx, 712, { a: 0.7 * out, lw: 1.5, knock: 7 }, lp);

  const ka = seg(t, 12.25, 12.55, out3);
  if (ka > 0) {
    const bright = seg(t, 12.5, 12.85, inOut);
    const s = lerp(1.08, 1, ka);
    xform(ctx, 960, 772, s, 0, () =>
      text(ctx, '2012', 0, 0, {
        size: 88,
        weight: 800,
        sp: 0.06,
        c: 'r',
        a: ka * out * (0.82 + 0.18 * bright),
        glow: 10 + 22 * bright,
      })
    );
    const w = textWidth(ctx, '2012', 88, 800, 0.06);
    const bp = seg(t, 12.5, 12.9, out3);
    const hw = w / 2 + 30;
    const bs = { a: 0.85 * out, lw: 1.8, glow: 5 };
    stroke(
      ctx,
      sPoly([
        [960 - hw + 16, 772 - 52],
        [960 - hw, 772 - 52],
        [960 - hw, 772 + 52],
        [960 - hw + 16, 772 + 52],
      ]),
      bs,
      bp
    );
    stroke(
      ctx,
      sPoly([
        [960 + hw - 16, 772 - 52],
        [960 + hw, 772 - 52],
        [960 + hw, 772 + 52],
        [960 + hw - 16, 772 + 52],
      ]),
      bs,
      bp
    );
  }
}

function arrow(ctx: Ctx, x1: number, x2: number, y: number, a: number, p: number) {
  line(ctx, x1, y, x2, y, { a: 0.8 * a, lw: 1.6 }, p);
  if (p > 0.85) {
    const k = seg(p, 0.85, 1);
    const s = { a: 0.8 * a * k, lw: 1.6 };
    line(ctx, x2, y, x2 - 8, y - 6, s);
    line(ctx, x2, y, x2 - 8, y + 6, s);
  }
}

/** The three source icons: records → magazine → website. */
function sourceGroup(ctx: Ctx, t: number) {
  if (t < SHRINK_AT || t > 14.0) return;
  const G = GROUP;
  const con = seg(t, 13.5, 13.95, inOut);
  const k = 1 - con;
  if (k <= 0) return;
  const sh = seg(t, SHRINK_AT, 13.3, inOut);
  const ia = seg(t, 12.98, 13.3, out3);
  const cx = 960;
  const cy = G.y;
  const place = (x: number) => lerp(cx, x, k);

  // records + magazine slide out from behind the browser
  if (ia > 0) {
    xform(ctx, lerp(cx, place(G.xD), ia), cy, lerp(0.15, sD, ia) * k, 0, () =>
      drawDoc(ctx, { a: ia * (1 - con * 0.6), v: 0, seal: 1 })
    );
    xform(ctx, lerp(cx, place(G.xM), ia), cy, lerp(0.15, sM, ia) * k, 0, () =>
      drawMagCover(ctx, { a: ia * (1 - con * 0.6) })
    );
  }
  // website (shrunken browser)
  xform(ctx, lerp(lerp(BC.x, G.xB, sh), cx, con), lerp(lerp(BC.y, cy, sh), cy, con), lerp(1, sB, sh) * k, 0, () =>
    drawBrowser(ctx, { a: 1 - con * 0.6, frame: 1, glow: 5, redDot: true })
  );

  const fade = 1 - seg(con, 0, 0.5);
  const y = cy;
  arrow(ctx, G.xD + G.wD / 2 + 16, G.xM - G.wM / 2 - 16, y, fade, seg(t, 13.12, 13.36, out3));
  arrow(ctx, G.xM + G.wM / 2 + 16, G.xB - G.wB / 2 - 16, y, fade, seg(t, 13.2, 13.44, out3));

  const la = seg(t, 13.25, 13.5, out3) * fade * 0.55;
  const ly = cy + 142;
  text(ctx, 'RECORDS', G.xD, ly, { size: 16, weight: 600, sp: 0.3, a: la });
  text(ctx, 'MAGAZINE', G.xM, ly, { size: 16, weight: 600, sp: 0.3, a: la });
  text(ctx, 'WEBSITE', G.xB, ly, { size: 16, weight: 600, sp: 0.3, a: la });
}

export function scene5(ctx: Ctx, t: number) {
  if (t < 9.2 || t > 14.0) return;
  if (t < SHRINK_AT) {
    rowFrame(ctx, t);
    browserBuild(ctx, t);
  }
  sourceGroup(ctx, t);
}
