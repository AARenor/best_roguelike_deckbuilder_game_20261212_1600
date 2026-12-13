// Feedback that makes a hit land: floating numbers that rise and fade, a big banner for the moment
// (LETHAL!, BLOCKED, TURN 2), a short screen shake and spark bursts. The view adds effects when the
// rules report events; they only ever read the events and never change the game.

import { text, COLORS } from './draw.js';

export function createFx() {
  return { texts: [], banners: [], sparks: [], shake: 0 };
}

/** A number or word that rises from (x, y) and fades. */
export function floatText(fx, x, y, value, color = COLORS.ink, size = 30) {
  fx.texts.push({ x, y, value, color, size, t: 0, life: 1.1 });
}

/** A banner across the middle of the screen for `life` seconds. */
export function banner(fx, value, color = COLORS.gold, life = 1.3) {
  fx.banners.push({ value, color, t: 0, life });
}

/** A small burst of sparks at (x, y), coloured for what was hit. */
export function burst(fx, x, y, color, count = 14) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 120 + Math.random() * 180;
    fx.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t: 0, life: 0.5 + Math.random() * 0.3, color });
  }
}

/** Adds shake; the largest current shake wins. */
export function shake(fx, amount) {
  fx.shake = Math.max(fx.shake, amount);
}

/** Moves every effect forward by dt seconds and drops the finished ones. */
export function updateFx(fx, dt) {
  for (const f of fx.texts) f.t += dt;
  for (const b of fx.banners) b.t += dt;
  for (const s of fx.sparks) {
    s.t += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 420 * dt;
  }
  fx.texts = fx.texts.filter((f) => f.t < f.life);
  fx.banners = fx.banners.filter((b) => b.t < b.life);
  fx.sparks = fx.sparks.filter((s) => s.t < s.life);
  fx.shake = Math.max(0, fx.shake - dt * 40);
}

/** Draws the sparks, floating texts and banners, over everything else on the canvas. */
export function drawFx(ctx, fx) {
  for (const s of fx.sparks) {
    const a = 1 - s.t / s.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3 + 3 * a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.texts) {
    const p = f.t / f.life;
    const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.globalAlpha = Math.max(0, alpha);
    text(ctx, f.value, f.x, f.y - 60 * p, { size: f.size, bold: true, color: f.color, align: 'center', shadow: 'rgba(0,0,0,0.8)', blur: 6 });
  }
  ctx.globalAlpha = 1;
  for (const b of fx.banners) {
    const p = b.t / b.life;
    const pop = p < 0.15 ? 0.6 + 0.4 * (p / 0.15) : 1;
    const alpha = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(640, 300);
    ctx.scale(pop, pop);
    text(ctx, b.value, 0, 0, { size: 72, bold: true, color: b.color, align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.9)', blur: 10 });
    ctx.restore();
  }
}
