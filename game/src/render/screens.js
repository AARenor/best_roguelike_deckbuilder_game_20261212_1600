// The screens between fights and the frame behind them: the title, the card reward, the relic
// choice, the rest candle, the forge (upgrading a card), and the end of a run. Each draw returns
// its buttons as rectangles so the same layout answers the clicks.

import { cardView, CARD_DEFS } from '../data/cards.js';
import { RELIC_DEFS } from '../data/relics.js';
import { RUN_LENGTHS } from '../core/run.js';
import { COLORS, cardFace, panel, roundRect, symbol, text, wrapText } from './draw.js';

/** The frost pass behind every screen: a night sky, a moon, far peaks, falling snow. */
export function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#07101c');
  sky.addColorStop(0.55, '#15263d');
  sky.addColorStop(1, '#263d58');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.beginPath();
  ctx.fillStyle = 'rgba(230,242,255,0.85)';
  ctx.arc(1080, 120, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = 'rgba(12,22,38,0.9)';
  ctx.arc(1098, 110, 44, 0, Math.PI * 2);
  ctx.fill();
  const peaks = [[0, 470, 180, 300], [160, 500, 250, 230], [420, 480, 200, 260], [700, 500, 260, 200], [960, 470, 220, 270]];
  for (const [x, base, w, h] of peaks) {
    ctx.beginPath();
    ctx.fillStyle = '#1d3350';
    ctx.moveTo(x, 720);
    ctx.lineTo(x + w * 0.5, base - h);
    ctx.lineTo(x + w, 720);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#dbeaf7';
    ctx.moveTo(x + w * 0.5 - w * 0.12, base - h + h * 0.22);
    ctx.lineTo(x + w * 0.5, base - h);
    ctx.lineTo(x + w * 0.5 + w * 0.12, base - h + h * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#0f1c2d';
  ctx.fillRect(0, 600, 1280, 120);
  ctx.fillStyle = 'rgba(230,242,255,0.9)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5 + t * (12 + (i % 5) * 4)) % 1280;
    const y = (i * 53.1 + t * (30 + (i % 7) * 6)) % 720;
    ctx.globalAlpha = 0.25 + (i % 4) * 0.15;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function button(ctx, id, x, y, w, h, label, hot, opts = {}) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.fill ?? (hot ? '#ffe08a' : '#ffd166');
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 8, { size: opts.size ?? 22, bold: true, color: opts.color ?? '#2a1a00', align: 'center' });
  return { id, x, y, w, h };
}

/** The title screen with the two run lengths and a line for the seed. */
export function drawTitle(ctx, view) {
  const { t, hover, seed } = view;
  drawBackdrop(ctx, t);
  text(ctx, 'RIMEWARD', 640, 180, { size: 104, bold: true, color: COLORS.gold, align: 'center', shadow: 'rgba(0,0,0,0.7)', blur: 14 });
  text(ctx, 'a deckbuilding roguelike of frost, ember and old bells', 640, 226, { size: 22, color: COLORS.ice, align: 'center' });
  const buttons = [];
  const shortRun = RUN_LENGTHS.short;
  const fullRun = RUN_LENGTHS.full;
  buttons.push(button(ctx, 'short', 420, 300, 440, 74, shortRun.label, hover === 'short'));
  text(ctx, shortRun.blurb, 640, 396, { size: 16, color: COLORS.ink, align: 'center' });
  buttons.push(button(ctx, 'full', 420, 430, 440, 74, fullRun.label, hover === 'full'));
  text(ctx, fullRun.blurb, 640, 526, { size: 16, color: COLORS.ink, align: 'center' });
  text(ctx, `Seed ${seed}   ·   Each seed deals a different road and different cards.`, 640, 580, { size: 14, color: COLORS.dim, align: 'center' });
  text(ctx, 'Build a deck of cards, spend energy each turn, read the intents,', 640, 630, { size: 15, color: COLORS.dim, align: 'center' });
  text(ctx, 'and clear the road to the boss. One death ends the run.', 640, 652, { size: 15, color: COLORS.dim, align: 'center' });
  return buttons;
}

/** Choose one card to add to the deck. `options` are card ids; `count` is the fights won so far. */
export function drawCardReward(ctx, view) {
  const { t, hover, options, heading } = view;
  drawBackdrop(ctx, t);
  text(ctx, heading ?? 'The room is clear', 640, 96, { size: 42, bold: true, color: COLORS.gold, align: 'center', shadow: 'rgba(0,0,0,0.6)' });
  text(ctx, 'Add one card to your deck, or skip', 640, 130, { size: 20, color: COLORS.ink, align: 'center' });
  const buttons = [];
  const w = 214;
  const h = 312;
  const gap = 40;
  const total = options.length * w + (options.length - 1) * gap;
  const left = 640 - total / 2;
  options.forEach((id, i) => {
    const x = left + i * (w + gap);
    const y = 170;
    const hot = hover === `card-${i}`;
    cardFace(ctx, cardView({ id, up: false }), x, y - (hot ? 12 : 0), w, h, { glow: hot });
    buttons.push({ id: `card-${i}`, x, y, w, h, cardId: id });
  });
  buttons.push(button(ctx, 'skip', 540, 520, 200, 56, 'Skip', hover === 'skip', { size: 20 }));
  return buttons;
}

/** Choose one relic from two. */
export function drawRelicReward(ctx, view) {
  const { t, hover, options } = view;
  drawBackdrop(ctx, t);
  text(ctx, 'A relic waits in the cache', 640, 120, { size: 42, bold: true, color: COLORS.gold, align: 'center', shadow: 'rgba(0,0,0,0.6)' });
  text(ctx, 'Relics stay with you for the rest of the run', 640, 156, { size: 20, color: COLORS.ink, align: 'center' });
  const buttons = [];
  options.forEach((id, i) => {
    const x = 340 + i * 360;
    const y = 220;
    const hot = hover === `relic-${i}`;
    panel(ctx, x, y, 320, 230, { r: 18, fill: hot ? 'rgba(30,44,66,0.97)' : 'rgba(12,20,34,0.92)', stroke: hot ? COLORS.gold : COLORS.line, width: hot ? 3 : 2 });
    symbol(ctx, 'heal', x + 52, y + 56, 22, COLORS.gold);
    text(ctx, RELIC_DEFS[id].name, x + 92, y + 66, { size: 24, bold: true, color: COLORS.gold });
    wrapText(ctx, RELIC_DEFS[id].text, x + 28, y + 118, 264, 24, { size: 18, color: COLORS.ink });
    buttons.push({ id: `relic-${i}`, x, y, w: 320, h: 230, relicId: id });
  });
  return buttons;
}

/** The rest candle: heal, or go to the forge. */
export function drawRest(ctx, view) {
  const { t, hover, run, healAmount } = view;
  drawBackdrop(ctx, t);
  text(ctx, 'A Rest Candle', 640, 120, { size: 46, bold: true, color: COLORS.gold, align: 'center', shadow: 'rgba(0,0,0,0.6)' });
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 640, 160, { size: 22, bold: true, color: COLORS.ink, align: 'center' });
  const buttons = [];
  buttons.push(button(ctx, 'rest', 300, 230, 680, 110, `Rest: heal ${healAmount} HP`, hover === 'rest', { size: 28 }));
  text(ctx, 'Recover about a third of your maximum HP.', 640, 370, { size: 17, color: COLORS.dim, align: 'center' });
  buttons.push(button(ctx, 'forge', 300, 410, 680, 110, 'Forge: upgrade one card', hover === 'forge', { size: 28 }));
  text(ctx, 'An upgraded card costs the same and does more.', 640, 550, { size: 17, color: COLORS.dim, align: 'center' });
  return buttons;
}

/** The forge: pick a card in the deck to upgrade it. */
export function drawForge(ctx, view) {
  const { t, hover, run } = view;
  drawBackdrop(ctx, t);
  text(ctx, 'The Forge', 640, 80, { size: 40, bold: true, color: COLORS.gold, align: 'center', shadow: 'rgba(0,0,0,0.6)' });
  text(ctx, 'Click a card to upgrade it. Upgraded cards are marked with a plus.', 640, 110, { size: 18, color: COLORS.ink, align: 'center' });
  const buttons = [];
  const w = 136;
  const h = 200;
  const perRow = 7;
  run.deck.forEach((card, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const x = 640 - ((perRow * w + (perRow - 1) * 14) / 2) + col * (w + 14);
    const y = 140 + row * (h + 14);
    const can = !card.up && CARD_DEFS[card.id].up;
    const hot = hover === `up-${i}`;
    cardFace(ctx, cardView(card), x, y - (hot ? 8 : 0), w, h, { dim: !can, glow: hot && can });
    if (can) buttons.push({ id: `up-${i}`, x, y, w, h, uid: card.uid });
  });
  buttons.push(button(ctx, 'back', 540, 650, 200, 52, 'Back', hover === 'back', { size: 20 }));
  return buttons;
}

/** The end of a run: victory or defeat, the run's numbers, and the choices to go on. */
export function drawEnd(ctx, view) {
  const { t, hover, run, won } = view;
  drawBackdrop(ctx, t);
  text(ctx, won ? 'VICTORY' : 'THE PASS CLAIMS YOU', 640, 150, { size: 84, bold: true, color: won ? COLORS.gold : COLORS.red, align: 'center', shadow: 'rgba(0,0,0,0.7)', blur: 12 });
  text(ctx, won ? 'The Glacier Regent falls and the bells ring again.' : 'The cold keeps the road. Start again with a new seed.', 640, 194, { size: 20, color: COLORS.ink, align: 'center' });
  panel(ctx, 340, 230, 600, 280, { r: 18 });
  const s = run.stats;
  const rows = [
    ['Length', run.lengthLabel],
    ['Rooms cleared', String(run.cleared.length)],
    ['Foes defeated', String(s.kills)],
    ['Damage dealt', String(s.damage)],
    ['Damage taken', String(s.damageTaken ?? 0)],
    ['Cards played', String(s.cardsPlayed)],
    ['Turns taken', String(s.turns)],
    ['Cards upgraded', String(s.upgrades)],
    ['Relics kept', run.relics.length ? run.relics.map((id) => RELIC_DEFS[id].name).join(', ') : 'none'],
    ['Seed', String(run.seed)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 268 + i * 24;
    text(ctx, label, 376, y, { size: 16, color: COLORS.dim });
    text(ctx, value, 904, y, { size: 16, bold: true, color: COLORS.ink, align: 'right' });
  });
  const buttons = [];
  buttons.push(button(ctx, 'new', 420, 560, 440, 74, 'Start a new run', hover === 'new', { size: 26 }));
  buttons.push(button(ctx, 'title', 420, 646, 440, 46, 'Title', hover === 'title', { size: 18, fill: 'rgba(20,30,46,0.9)', color: COLORS.ink }));
  return buttons;
}

