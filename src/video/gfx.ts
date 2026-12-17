import { TAU, clamp, hash, out3 } from './math';

export type Ctx = CanvasRenderingContext2D;
export type Tone = 'w' | 'r';
export type Pt = [number, number];

export const FONT = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';

/** Global render state: glow quality and the current visual zoom (used to keep outlines thin). */
export const fx = { glow: 1, zoom: 1 };

export const rgba = (tone: Tone, a: number) =>
  tone === 'r' ? `rgba(255,38,58,${a.toFixed(3)})` : `rgba(246,246,248,${a.toFixed(3)})`;

const lwAdj = (lw: number) => lw / Math.pow(Math.max(0.05, fx.zoom), 0.6);

/* ------------------------------------------------------------------ */
/* transforms                                                          */
/* ------------------------------------------------------------------ */

export function xform(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  rot: number,
  fn: () => void,
  sy: number = s
) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(s, sy);
  const z = fx.zoom;
  fx.zoom = z * Math.max(0.05, Math.sqrt(Math.abs(s * sy)));
  fn();
  fx.zoom = z;
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* glow                                                                */
/* ------------------------------------------------------------------ */

const OFF = 6000;

/**
 * Draws only the blurred shadow of whatever `draw` paints (the source shape is
 * thrown off-canvas), so the crisp outline can be painted separately on top.
 */
function glowLayer(ctx: Ctx, tone: Tone, a: number, blur: number, draw: () => void) {
  if (fx.glow <= 0 || blur <= 0 || a <= 0.004) return;
  ctx.save();
  const m = ctx.getTransform();
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e - OFF, m.f);
  ctx.shadowOffsetX = OFF;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = blur * fx.glow;
  ctx.shadowColor = rgba(tone, Math.min(1, a));
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  draw();
  ctx.restore();
}

/** Soft radial light, used for gentle glows behind important points. */
export function halo(ctx: Ctx, x: number, y: number, r: number, tone: Tone, a: number) {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(tone, a));
  g.addColorStop(0.35, rgba(tone, a * 0.38));
  g.addColorStop(1, rgba(tone, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ------------------------------------------------------------------ */
/* shapes                                                              */
/* ------------------------------------------------------------------ */

export interface Shape {
  path: Path2D;
  len: number;
}

export function sLine(x1: number, y1: number, x2: number, y2: number): Shape {
  const path = new Path2D();
  path.moveTo(x1, y1);
  path.lineTo(x2, y2);
  return { path, len: Math.hypot(x2 - x1, y2 - y1) };
}

export function sPoly(pts: Pt[], closed = false): Shape {
  const path = new Path2D();
  let len = 0;
  pts.forEach((p, i) => {
    if (i === 0) path.moveTo(p[0], p[1]);
    else {
      path.lineTo(p[0], p[1]);
      len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    }
  });
  if (closed) {
    path.closePath();
    len += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  }
  return { path, len };
}

export function sRect(x: number, y: number, w: number, h: number, r = 0): Shape {
  w = Math.max(0.01, w);
  h = Math.max(0.01, h);
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  if (r > 0) p.arcTo(x + w, y, x + w, y + r, r);
  p.lineTo(x + w, y + h - r);
  if (r > 0) p.arcTo(x + w, y + h, x + w - r, y + h, r);
  p.lineTo(x + r, y + h);
  if (r > 0) p.arcTo(x, y + h, x, y + h - r, r);
  p.lineTo(x, y + r);
  if (r > 0) p.arcTo(x, y, x + r, y, r);
  p.closePath();
  return { path: p, len: 2 * (w - 2 * r) + 2 * (h - 2 * r) + TAU * r };
}

export function sCircle(cx: number, cy: number, r: number, start = -Math.PI / 2): Shape {
  const p = new Path2D();
  p.arc(cx, cy, Math.max(0.01, r), start, start + TAU);
  return { path: p, len: TAU * Math.max(0.01, r) };
}

/* ------------------------------------------------------------------ */
/* stroking & filling                                                  */
/* ------------------------------------------------------------------ */

export interface S {
  c?: Tone;
  a?: number;
  lw?: number;
  glow?: number;
  /** tone of the glow when it differs from the line */
  gc?: Tone;
  /** extra black underlay so the line cleanly cuts through whatever is behind it */
  knock?: number;
}

/** Strokes a shape. `p` (0–1) draws only that fraction of the outline. */
export function stroke(ctx: Ctx, sh: Shape, s: S, p = 1) {
  const a = s.a ?? 1;
  if (a <= 0.004 || p <= 0.0005) return;
  const tone = s.c ?? 'w';
  const lw = lwAdj(s.lw ?? 2);
  const dash = p < 0.9995 ? [sh.len * p, sh.len + 20] : [];

  if (s.knock) {
    ctx.save();
    ctx.setLineDash(dash);
    ctx.strokeStyle = '#020203';
    ctx.lineWidth = lw + lwAdj(s.knock);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(sh.path);
    ctx.restore();
  }
  if (s.glow && s.glow > 0) {
    glowLayer(ctx, s.gc ?? tone, a * 0.8, s.glow * 1.5, () => {
      ctx.setLineDash(dash);
      ctx.lineWidth = lw * 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(sh.path);
    });
  }
  ctx.save();
  ctx.setLineDash(dash);
  ctx.strokeStyle = rgba(tone, a);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(sh.path);
  ctx.restore();
}

export function fillShape(ctx: Ctx, sh: Shape | Path2D, tone: Tone, a: number, glow = 0) {
  if (a <= 0.004) return;
  const path = (sh as Shape).path ?? (sh as Path2D);
  if (glow > 0) glowLayer(ctx, tone, a * 0.9, glow, () => ctx.fill(path));
  ctx.fillStyle = rgba(tone, a);
  ctx.fill(path);
}

/** Opaque near-black fill used to hide pages stacked behind. */
export function fillDark(ctx: Ctx, sh: Shape, a = 1) {
  if (a <= 0.004) return;
  ctx.fillStyle = `rgba(4,4,6,${a.toFixed(3)})`;
  ctx.fill(sh.path);
}

export function dot(ctx: Ctx, x: number, y: number, r: number, tone: Tone, a: number, glow = 0) {
  if (a <= 0.004 || r <= 0) return;
  if (glow > 0) {
    glowLayer(ctx, tone, a * 0.95, glow, () => {
      ctx.beginPath();
      ctx.arc(x, y, r * 1.9, 0, TAU);
      ctx.fill();
    });
  }
  ctx.fillStyle = rgba(tone, a);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function line(
  ctx: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  s: S,
  p = 1
) {
  stroke(ctx, sLine(x1, y1, x2, y2), s, p);
}

/* ------------------------------------------------------------------ */
/* paths                                                               */
/* ------------------------------------------------------------------ */

export function polyLen(pts: Pt[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

export function polyAt(pts: Pt[], d: number) {
  let rem = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const sl = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (rem <= sl || i === pts.length - 1) {
      const k = sl === 0 ? 0 : Math.min(1, rem / sl);
      return {
        x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k,
        y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k,
        ang: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]),
      };
    }
    rem -= sl;
  }
  return { x: pts[0][0], y: pts[0][1], ang: 0 };
}

/** Evenly spaced dots that appear progressively along a polyline. */
export function dotted(
  ctx: Ctx,
  pts: Pt[],
  p: number,
  o: { gap?: number; r?: number; c?: Tone; a?: number; phase?: number }
) {
  const total = polyLen(pts);
  const reach = total * clamp(p);
  const gap = o.gap ?? 11;
  const r = o.r ?? 2;
  const tone = o.c ?? 'w';
  const a = o.a ?? 0.4;
  if (a <= 0.004 || p <= 0) return;
  for (let d = o.phase ?? 0; d <= reach + 0.01; d += gap) {
    const q = polyAt(pts, d);
    const edge = p >= 1 ? 1 : clamp((reach - d) / (gap * 2.5));
    ctx.fillStyle = rgba(tone, a * edge);
    ctx.beginPath();
    ctx.arc(q.x, q.y, r * (0.55 + 0.45 * edge), 0, TAU);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ */
/* particles                                                           */
/* ------------------------------------------------------------------ */

export function burst(
  ctx: Ctx,
  x: number,
  y: number,
  t: number,
  t0: number,
  o: { n: number; dist: number; dur: number; c?: Tone; seed: number; r?: number; a?: number }
) {
  const k = (t - t0) / o.dur;
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < o.n; i++) {
    const ang = hash(o.seed + i * 3.17) * TAU;
    const d = o.dist * (0.4 + 0.6 * hash(o.seed + i * 7.31));
    const e = out3(k) * d;
    const al = Math.pow(1 - k, 1.6) * (o.a ?? 0.8);
    dot(ctx, x + Math.cos(ang) * e, y + Math.sin(ang) * e, (o.r ?? 1.8) * (1 - k * 0.5), o.c ?? 'r', al, 0);
  }
}

/* ------------------------------------------------------------------ */
/* text                                                                */
/* ------------------------------------------------------------------ */

export interface TextOpts {
  size: number;
  weight?: number;
  /** tracking in em */
  sp?: number;
  align?: 'center' | 'left';
  c?: Tone;
  a?: number;
  glow?: number;
}

function setFont(ctx: Ctx, size: number, weight: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
}

export function textWidth(ctx: Ctx, s: string, size: number, weight = 700, sp = 0) {
  setFont(ctx, size, weight);
  let w = 0;
  for (const ch of s) w += ctx.measureText(ch).width + sp * size;
  return w - sp * size;
}

export interface Run {
  s: string;
  /** 0 = white, 1 = red (cross-fades in between) */
  red: number;
}

export function textRuns(ctx: Ctx, runs: Run[], x: number, y: number, o: TextOpts) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const size = o.size;
  const weight = o.weight ?? 700;
  const sp = (o.sp ?? 0) * size;
  setFont(ctx, size, weight);
  const chars: { ch: string; red: number; w: number }[] = [];
  runs.forEach((r) => {
    for (const ch of r.s) chars.push({ ch, red: r.red, w: ctx.measureText(ch).width });
  });
  const total = chars.reduce((acc, c) => acc + c.w + sp, 0) - sp;
  const x0 = o.align === 'left' ? x : x - total / 2;

  const paint = (pass: 'w' | 'r' | 'glow-w' | 'glow-r') => {
    setFont(ctx, size, weight);
    let cx = x0;
    for (const c of chars) {
      const isRedPass = pass === 'r' || pass === 'glow-r';
      const k = isRedPass ? c.red : 1 - c.red;
      if (k > 0.004 && !pass.startsWith('glow')) {
        ctx.fillStyle = rgba(isRedPass ? 'r' : 'w', a * k);
        ctx.fillText(c.ch, cx, y);
      } else if (k > 0.004) {
        ctx.fillText(c.ch, cx, y);
      }
      cx += c.w + sp;
    }
  };

  if (o.glow) {
    const anyRed = chars.some((c) => c.red > 0.5);
    glowLayer(ctx, 'w', a * 0.5, o.glow, () => paint('glow-w'));
    if (anyRed) glowLayer(ctx, 'r', a * 0.7, o.glow, () => paint('glow-r'));
  }
  ctx.save();
  paint('w');
  paint('r');
  ctx.restore();
}

export function text(ctx: Ctx, s: string, x: number, y: number, o: TextOpts) {
  textRuns(ctx, [{ s, red: o.c === 'r' ? 1 : 0 }], x, y, o);
}
