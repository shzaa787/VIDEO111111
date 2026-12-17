import { Ctx, fx } from './gfx';
import { hash, inOut, seg, TAU } from './math';
import { scene1 } from './s1';
import { scene2 } from './s2';
import { scene3 } from './s3';
import { scene4 } from './s4';
import { scene5 } from './s5';
import { scene6 } from './s6';
import { scene7 } from './s7';
import { DURATION } from './timeline';

export const W = 1920;
export const H = 1080;

const DUST = 64;

function background(ctx: Ctx, t: number) {
  ctx.fillStyle = '#030304';
  ctx.fillRect(0, 0, W, H);
  // an almost imperceptible warm light at the centre
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 820);
  g.addColorStop(0, 'rgba(96,14,28,0.085)');
  g.addColorStop(0.55, 'rgba(60,10,20,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // extremely faint, sparse dust
  for (let i = 0; i < DUST; i++) {
    const vx = (hash(i * 2.3) - 0.5) * 7;
    const vy = -1.5 - hash(i * 4.9) * 4;
    const x = (((hash(i * 1.7) * W + t * vx) % W) + W) % W;
    const y = (((hash(i * 3.1) * H + t * vy) % H) + H) % H;
    const tw = 0.6 + 0.4 * Math.sin(t * (0.5 + hash(i * 6.1)) + i);
    const a = (0.05 + 0.13 * hash(i * 5.3)) * tw;
    const r = 0.5 + hash(i * 8.7) * 0.9;
    ctx.fillStyle = hash(i * 9.9) > 0.86 ? `rgba(255,70,90,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

export function render(ctx: Ctx, t: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowColor = 'transparent';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  background(ctx, t);

  // very slow, restrained drift over the whole piece
  const z = 1 + 0.02 * (t / DURATION);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  fx.zoom = z;

  scene1(ctx, t);
  scene2(ctx, t);
  scene3(ctx, t);
  scene4(ctx, t);
  scene5(ctx, t);
  scene6(ctx, t);
  scene7(ctx, t);

  ctx.restore();
  fx.zoom = 1;

  // fade to black during the trailing silence
  const f = seg(t, 18.2, DURATION, inOut);
  if (f > 0) {
    ctx.fillStyle = `rgba(0,0,0,${f.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
