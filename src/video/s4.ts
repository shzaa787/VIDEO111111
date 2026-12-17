import { Ctx, text, xform } from './gfx';
import {
  DH,
  MAG_ROW,
  MAG_ROW_I,
  MH,
  MW,
  drawDoc,
  drawMagCover,
  drawMagCoverBack,
  drawMagInterior,
  magRowY,
} from './icons';
import { inOut, lerp, out3, seg } from './math';
import { MC, STACK_END } from './s3';

/* Scene 4 — Another comes from a magazine list.  (7.87 – 9.79, tails into scene 5) */

export const MAG_SHIFT = 50;

/** World rectangle of the highlighted list row once the magazine is open. */
export const ROW = {
  x0: MC.x + MAG_SHIFT + MAG_ROW.x,
  x1: MC.x + MAG_SHIFT + MAG_ROW.x + MAG_ROW.w,
  y0: MC.y + magRowY(MAG_ROW_I) - MAG_ROW.h / 2,
  y1: MC.y + magRowY(MAG_ROW_I) + MAG_ROW.h / 2,
  ym: MC.y + magRowY(MAG_ROW_I),
};

export function scene4(ctx: Ctx, t: number) {
  if (t < STACK_END || t > 10.35) return;
  const fo = 1 - seg(t, 9.85, 10.25);
  if (fo <= 0) return;

  const flip = seg(t, STACK_END, 8.5, inOut);
  if (flip < 1) {
    // the closed stack flips into a front-facing magazine cover
    const phi = Math.PI * flip;
    const hgt = lerp(DH, MH, phi / Math.PI);
    const sx = Math.max(0.0001, Math.abs(Math.cos(phi)));
    if (phi < Math.PI / 2) {
      xform(ctx, MC.x, MC.y, sx, 0, () => drawDoc(ctx, { a: 1, v: 0, seal: 1 }), hgt / DH);
    } else {
      xform(
        ctx,
        MC.x,
        MC.y,
        sx,
        0,
        () => drawMagCover(ctx, { a: 1, detail: seg(t, 8.2, 8.75) }),
        hgt / MH
      );
    }
    return;
  }

  // the magazine opens just enough to show a clean list
  const o = seg(t, 8.55, 9.0, inOut);
  const shift = MAG_SHIFT * o;
  const reveal = seg(t, 8.8, 9.3);
  const dim = seg(t, 9.25, 9.55, inOut);

  if (o > 0) {
    xform(ctx, MC.x + shift, MC.y, 1, 0, () => drawMagInterior(ctx, { a: fo, reveal, dim }));
  }
  const sxc = Math.cos(o * Math.PI * 0.62);
  xform(
    ctx,
    MC.x + shift - MW / 2,
    MC.y,
    sxc,
    0,
    () => {
      ctx.translate(MW / 2, 0);
      if (sxc > 0.001) drawMagCover(ctx, { a: fo, detail: seg(t, 8.2, 8.75) });
      else drawMagCoverBack(ctx, fo);
    },
    1
  );

  // label
  const lk = seg(t, 8.95, 9.3, out3);
  const la = lk * (1 - seg(t, 9.85, 10.1));
  if (la > 0) {
    text(ctx, 'MAGAZINE LIST', 960, MC.y + MH / 2 + 66 + (1 - lk) * 10, {
      size: 26,
      weight: 600,
      sp: 0.3,
      a: 0.95 * la,
    });
  }
}
