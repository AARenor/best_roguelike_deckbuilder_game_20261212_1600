// Draws one fight on the 1280 by 720 canvas: the goal strip, the road of rooms, the enemies with
// their intents, the player's panel (HP, Block, energy, statuses, incoming damage), the relics,
// the hand of cards, the End Turn button and the controls line. Also the hit tests that map a mouse
// position to a card, a foe or the button, so the view and the clicks use one layout.

import { cardView, CARD_DEFS } from '../data/cards.js';
import { RELIC_DEFS } from '../data/relics.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { incomingFor, incomingTotal } from '../core/combat.js';
import { roomLabel } from '../core/run.js';
import { COLORS, bar, orb, panel, roundRect, symbol, text, wrapText, cardFace } from './draw.js';
import { drawEnemy } from './enemyArt.js';

export const LAYOUT = {
  handY: 456,
  cardW: 124,
  cardH: 196,
  handLeft: 300,
  handRight: 1000,
  enemyY: 236,
  endButton: { x: 1040, y: 470, w: 200, h: 58 },
};

/** Where each hand card sits: x, y and width; the hovered or selected card is raised. */
export function handSlots(combat, hoverIndex = -1) {
  const n = combat.hand.length;
  const w = LAYOUT.cardW;
  const span = LAYOUT.handRight - LAYOUT.handLeft - w;
  const step = n > 1 ? Math.min(136, span / (n - 1)) : 0;
  const total = w + step * (n - 1);
  const left = LAYOUT.handLeft + (LAYOUT.handRight - LAYOUT.handLeft - total) / 2;
  return combat.hand.map((_, i) => {
    const lift = i === hoverIndex || i === combat.selected ? 22 : 0;
    return { x: left + i * step, y: LAYOUT.handY - lift, w, h: LAYOUT.cardH };
  });
}

/** Where each living enemy's art is centred; enemies are spread across the upper middle. */
export function enemySlots(combat) {
  const count = combat.enemies.length;
  const spacing = count > 2 ? 230 : 280;
  return combat.enemies.map((e, i) => {
    const size = e.boss ? 180 : 132;
    return { x: 650 + (i - (count - 1) / 2) * spacing, y: LAYOUT.enemyY, size, index: e.index };
  });
}

/** What is under the mouse: a card (its hand index), a foe (its index), the End Turn button or nothing. */
export function combatTarget(combat, mx, my) {
  if (combat.phase !== 'player') return null;
  const b = LAYOUT.endButton;
  if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return { type: 'end' };
  const slots = handSlots(combat);
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const s = slots[i];
    if (mx >= s.x && mx <= s.x + s.w && my >= s.y && my <= s.y + s.h) return { type: 'card', index: i };
  }
  for (const slot of enemySlots(combat)) {
    const enemy = combat.enemies[slot.index];
    if (enemy.dead) continue;
    if (Math.abs(mx - slot.x) <= slot.size * 0.6 && my >= 96 && my <= 372) return { type: 'enemy', index: enemy.index };
  }
  return null;
}

/** The whole fight screen. `view`: { combat, run, fx, t, hover, hoverFoe, legend }. */
export function drawCombat(ctx, view) {
  const { combat, run, t, hover } = view;
  drawTopBar(ctx, run, combat);
  drawRoad(ctx, run);
  drawEnemies(ctx, combat, t, view.hoverFoe ?? -1);
  drawPlayer(ctx, run, combat);
  drawRelics(ctx, run);
  drawHand(ctx, combat, hover);
  drawEndButton(ctx, combat, hover);
  drawLegend(ctx, combat);
}

function drawTopBar(ctx, run, combat) {
  panel(ctx, 12, 8, 1256, 46, { r: 12, fill: 'rgba(8,14,24,0.92)' });
  text(ctx, 'RIMEWARD', 28, 39, { size: 25, bold: true, color: COLORS.gold, shadow: 'rgba(0,0,0,0.6)' });
  const room = run.map.byId[run.current];
  const index = run.cleared.length;
  const total = run.map.normalRows + 1;
  text(ctx, `Room ${index} of ${total} · ${roomLabel(room)} · ${run.lengthLabel}`, 178, 38, { size: 15, color: COLORS.dim });
  chip(ctx, 500, 20, 'WIN', COLORS.green, 'clear every foe in this room');
  chip(ctx, 790, 20, 'LOSE', COLORS.red, 'your HP reaches 0');
  text(ctx, `Turn ${combat.turn}`, 1250, 38, { size: 17, bold: true, color: COLORS.ink, align: 'right' });
}

function chip(ctx, x, y, label, color, value) {
  ctx.font = 'bold 13px Trebuchet MS, Helvetica, Arial, sans-serif';
  const w = 52 + ctx.measureText(value).width;
  roundRect(ctx, x, y, 52, 24, 6);
  ctx.fillStyle = color;
  ctx.fill();
  text(ctx, label, x + 26, y + 17, { size: 13, bold: true, color: '#0b1520', align: 'center' });
  text(ctx, value, x + 60, y + 17, { size: 14, color: COLORS.ink });
  return w;
}

/** The road: one stop per row of rooms, the rooms already taken, the one you stand in, and the boss at the end. */
function drawRoad(ctx, run) {
  panel(ctx, 12, 60, 1256, 42, { r: 12, fill: 'rgba(8,14,24,0.8)' });
  const rows = run.map.normalRows + 1;
  const xs = [];
  const left = 110;
  const right = 1170;
  for (let r = 0; r < rows; r += 1) xs.push(left + (r * (right - left)) / (rows - 1));
  const currentRow = run.map.byId[run.current].row;
  const taken = run.cleared.map((id) => run.map.byId[id]);
  ctx.lineWidth = 4;
  for (let r = 0; r < rows - 1; r += 1) {
    ctx.strokeStyle = r < currentRow ? COLORS.gold : 'rgba(160,196,230,0.3)';
    ctx.beginPath();
    ctx.moveTo(xs[r], 81);
    ctx.lineTo(xs[r + 1], 81);
    ctx.stroke();
  }
  for (let r = 0; r < rows; r += 1) {
    const room = taken.find((n) => n.row === r);
    const here = r === currentRow;
    const isBoss = r === rows - 1;
    const color = here ? COLORS.gold : room ? '#ffe9b0' : 'rgba(160,196,230,0.45)';
    ctx.beginPath();
    ctx.fillStyle = room || here ? 'rgba(255,209,102,0.18)' : 'rgba(10,16,26,0.9)';
    ctx.arc(xs[r], 81, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = here ? 3 : 2;
    ctx.strokeStyle = color;
    ctx.stroke();
    const kind = isBoss ? 'crown' : room ? iconFor(room.type) : null;
    if (kind) symbol(ctx, kind, xs[r], 81, 8, color);
    else text(ctx, '?', xs[r], 87, { size: 16, bold: true, color: 'rgba(160,196,230,0.6)', align: 'center' });
  }
}

function iconFor(type) {
  return { fight: 'attack', elite: 'skull', rest: 'candle', treasure: 'chest', boss: 'crown' }[type] ?? 'attack';
}

function drawEnemies(ctx, combat, t, hoverFoe) {
  const targeting = combat.selected !== null && CARD_DEFS[combat.hand[combat.selected]?.id]?.target === 'enemy';
  for (const slot of enemySlots(combat)) {
    const enemy = combat.enemies[slot.index];
    if (enemy.dead) continue;
    const def = ENEMY_DEFS[enemy.id];
    const hot = hoverFoe === enemy.index;
    if (targeting) {
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = hot ? 5 : 3;
      ctx.strokeStyle = hot ? COLORS.gold : 'rgba(255,209,102,0.55)';
      ctx.beginPath();
      ctx.arc(slot.x, slot.y, slot.size * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawEnemy(ctx, def, slot.x, slot.y, slot.size, t + enemy.index, enemy.flash ?? 0);
    drawIntent(ctx, combat, enemy, slot.x, 118);
    text(ctx, enemy.name, slot.x, slot.y + slot.size * 0.5 + 28, { size: enemy.boss ? 20 : 17, bold: true, color: COLORS.ink, align: 'center', shadow: 'rgba(0,0,0,0.8)', blur: 4 });
    const barW = 160;
    bar(ctx, slot.x - barW / 2, slot.y + slot.size * 0.5 + 36, barW, 14, enemy.hp / enemy.maxHp, enemy.boss ? '#e0a33a' : COLORS.red);
    text(ctx, `${enemy.hp} / ${enemy.maxHp}`, slot.x, slot.y + slot.size * 0.5 + 47, { size: 11, bold: true, color: '#ffffff', align: 'center' });
    let chipX = slot.x - 84;
    const chips = [];
    if (enemy.block > 0) chips.push(['block', `Block ${enemy.block}`, '#8fc8ff']);
    if (enemy.str > 0) chips.push(['strength', `Str ${enemy.str}`, COLORS.ember]);
    if (enemy.statuses.weak > 0) chips.push(['weak', `Weak ${enemy.statuses.weak}`, '#c9b6ff']);
    if (enemy.statuses.vulnerable > 0) chips.push(['vulnerable', `Vuln ${enemy.statuses.vulnerable}`, '#ff9e9e']);
    if (enemy.statuses.burn > 0) chips.push(['burn', `Burn ${enemy.statuses.burn}`, COLORS.ember]);
    for (const [icon, label, color] of chips) {
      chipX += drawStatusChip(ctx, icon, label, chipX, slot.y + slot.size * 0.5 + 58, color);
    }
  }
}

function drawIntent(ctx, combat, enemy, x, y) {
  const move = enemy.intent;
  let label;
  let icon;
  let color;
  if (move.k === 'atk') {
    const perHit = incomingFor(combat, enemy) / (move.times ?? 1);
    label = `Attack ${perHit}${(move.times ?? 1) > 1 ? ` x${move.times}` : ''}`;
    icon = 'attack';
    color = COLORS.red;
    if (move.apply) label += ` + ${cap(move.apply.status)}`;
  } else if (move.k === 'blk') {
    label = `Shield ${move.n}`;
    icon = 'block';
    color = '#8fc8ff';
  } else if (move.k === 'buff') {
    label = `Gains ${move.n} Str`;
    icon = 'buff';
    color = COLORS.ember;
  } else {
    label = `${cap(move.status)} ${move.n}`;
    icon = move.status;
    color = '#c9b6ff';
  }
  ctx.font = 'bold 14px Trebuchet MS, Helvetica, Arial, sans-serif';
  const w = ctx.measureText(label).width + 36;
  panel(ctx, x - w / 2, y - 18, w, 30, { r: 15, fill: 'rgba(8,14,24,0.92)', stroke: color, width: 2 });
  symbol(ctx, icon, x - w / 2 + 14, y - 3, 7, color);
  text(ctx, label, x - w / 2 + 28, y + 3, { size: 14, bold: true, color: COLORS.ink });
}

function drawStatusChip(ctx, icon, label, x, y, color) {
  ctx.font = 'bold 11px Trebuchet MS, Helvetica, Arial, sans-serif';
  const w = ctx.measureText(label).width + 22;
  roundRect(ctx, x, y - 12, w, 19, 9);
  ctx.fillStyle = 'rgba(8,14,24,0.9)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  symbol(ctx, icon === 'block' ? 'block' : icon, x + 9, y - 3, 5, color);
  text(ctx, label, x + 18, y + 2, { size: 11, bold: true, color: COLORS.ink });
  return w + 6;
}

function drawPlayer(ctx, run, combat) {
  const p = combat.player;
  panel(ctx, 20, 386, 252, 306, { r: 16 });
  text(ctx, 'Warden of the Pass', 40, 414, { size: 18, bold: true, color: COLORS.gold });
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 40, 440, { size: 16, bold: true, color: COLORS.ink });
  bar(ctx, 40, 448, 212, 16, run.hp / run.maxHp, run.hp / run.maxHp > 0.4 ? '#e0573f' : '#b3261e');
  symbol(ctx, 'block', 50, 488, 11, '#8fc8ff');
  text(ctx, `Block ${p.block}`, 68, 494, { size: 17, bold: true, color: '#8fc8ff' });
  const energyCap = p.maxEnergy;
  for (let i = 0; i < energyCap; i += 1) {
    const filled = i < p.energy;
    orb(ctx, 60 + i * 52, 540, 20, filled ? '#ffd166' : '#3a4656');
  }
  text(ctx, 'ENERGY', 40, 575, { size: 11, bold: true, color: COLORS.dim });
  const statuses = [];
  if (p.str > 0) statuses.push(['strength', `Str ${p.str}`, COLORS.ember]);
  if (p.statuses.weak > 0) statuses.push(['weak', `Weak ${p.statuses.weak}`, '#c9b6ff']);
  if (p.statuses.vulnerable > 0) statuses.push(['vulnerable', `Vuln ${p.statuses.vulnerable}`, '#ff9e9e']);
  if (p.statuses.burn > 0) statuses.push(['burn', `Burn ${p.statuses.burn}`, COLORS.ember]);
  let sx = 40;
  for (const [icon, label, color] of statuses) sx += drawStatusChip(ctx, icon, label, sx, 596, color);
  const incoming = incomingTotal(combat);
  const soaked = Math.min(p.block, incoming);
  const landing = incoming - soaked;
  text(ctx, `Incoming ${incoming}`, 40, 630, { size: 15, bold: true, color: landing > 0 ? COLORS.red : COLORS.green });
  text(ctx, incoming ? `Block soaks ${soaked}, ${landing} lands` : 'No attacks coming', 40, 648, { size: 12, color: COLORS.dim });
  text(ctx, `Draw ${combat.draw.length}   Discard ${combat.discard.length}   Exhaust ${combat.exhaust.length}`, 40, 674, { size: 11, color: COLORS.dim });
}

function drawRelics(ctx, run) {
  panel(ctx, 1020, 112, 240, 252, { r: 16 });
  text(ctx, 'Relics', 1036, 138, { size: 17, bold: true, color: COLORS.gold });
  if (!run.relics.length) {
    text(ctx, 'None yet. Elites and caches hold relics.', 1036, 166, { size: 12, color: COLORS.dim });
    return;
  }
  let y = 162;
  for (const id of run.relics) {
    const def = RELIC_DEFS[id];
    symbol(ctx, 'heal', 1040, y - 4, 6, COLORS.gold);
    text(ctx, def.name, 1054, y, { size: 13, bold: true, color: COLORS.ink });
    const lines = wrapText(ctx, def.text, 1054, y + 15, 196, 13, { size: 11, color: COLORS.dim });
    y += 22 + lines * 13;
    if (y > 350) break;
  }
}

function drawHand(ctx, combat, hover) {
  const slots = handSlots(combat, hover?.handIndex ?? -1);
  const cards = combat.hand;
  for (let i = 0; i < cards.length; i += 1) {
    const s = slots[i];
    const view = cardView(cards[i]);
    const dim = combat.phase !== 'player' || view.cost > combat.player.energy;
    cardFace(ctx, view, s.x, s.y, s.w, s.h, { dim, glow: combat.selected === i });
  }
  if (!cards.length && combat.phase === 'player') {
    text(ctx, 'Hand empty: end your turn.', 650, 560, { size: 16, color: COLORS.dim, align: 'center' });
  }
}

function drawEndButton(ctx, combat, hover) {
  const b = LAYOUT.endButton;
  const active = combat.phase === 'player';
  const hot = hover?.endTurn;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = active ? (hot ? '#ffe08a' : '#ffd166') : '#4a5563';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, active ? 'End Turn' : 'Foes act...', b.x + b.w / 2, b.y + 36, { size: 21, bold: true, color: active ? '#2a1a00' : '#c8d0da', align: 'center' });
  if (active) text(ctx, '(E)', b.x + b.w / 2, b.y + 52, { size: 11, color: '#2a1a00', align: 'center' });
  panel(ctx, 1020, 544, 240, 124, { r: 16 });
  text(ctx, 'Energy left', 1036, 570, { size: 13, color: COLORS.dim });
  text(ctx, `${combat.player.energy} of ${combat.player.maxEnergy}`, 1036, 596, { size: 20, bold: true, color: COLORS.gold });
  text(ctx, 'Pick a card, then a foe.', 1036, 618, { size: 12, color: COLORS.dim });
  text(ctx, 'Attacks hit before Block.', 1036, 636, { size: 12, color: COLORS.dim });
}

function drawLegend(ctx, combat) {
  const hint = combat.selected !== null ? 'Click a foe to play the card · Esc cancels' : 'Click a card · 1-9 pick a card · Tab cycles foes · Enter plays · E ends turn';
  text(ctx, hint, 650, 706, { size: 14, color: COLORS.dim, align: 'center' });
}

function cap(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

