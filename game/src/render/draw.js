// Drawing primitives shared by every screen: rounded panels, text with wrapping, bars, orbs, the
// small symbol icons used for intents and statuses, and the card face. Everything is drawn with
// the canvas 2D API; there are no images, fonts or sounds to load.

export const COLORS = {
  ink: '#eef6ff',
  dim: '#8fa6bd',
  gold: '#ffd166',
  ice: '#7fd8ff',
  ember: '#ff8a3d',
  red: '#e8574c',
  green: '#6fd69a',
  attack: '#c8473f',
  skill: '#3f7fc8',
  power: '#8a5fc9',
  panel: 'rgba(12, 20, 34, 0.88)',
  line: 'rgba(160, 196, 230, 0.35)',
};

const FONT = '"Trebuchet MS", "Segoe UI", Helvetica, Arial, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A rounded panel with an outline. `style` may set fill, stroke, width and radius. */
export function panel(ctx, x, y, w, h, style = {}) {
  roundRect(ctx, x, y, w, h, style.r ?? 14);
  ctx.fillStyle = style.fill ?? COLORS.panel;
  ctx.fill();
  ctx.lineWidth = style.width ?? 2;
  ctx.strokeStyle = style.stroke ?? COLORS.line;
  ctx.stroke();
}

/** Text in the game's face. `opts`: size, bold, color, align, baseline, shadow. */
export function text(ctx, value, x, y, opts = {}) {
  const weight = opts.bold ? 'bold ' : '';
  ctx.font = `${weight}${opts.size ?? 16}px ${FONT}`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow;
    ctx.shadowBlur = opts.blur ?? 6;
    ctx.shadowOffsetY = 2;
  }
  ctx.fillStyle = opts.color ?? COLORS.ink;
  ctx.fillText(value, x, y);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

/** Word-wraps `value` into `maxW` pixels and draws it; returns the number of lines drawn. */
export function wrapText(ctx, value, x, y, maxW, lineH, opts = {}) {
  const weight = opts.bold ? 'bold ' : '';
  ctx.font = `${weight}${opts.size ?? 14}px ${FONT}`;
  const words = String(value).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, opts));
  return lines.length;
}

/** A horizontal bar showing ratio in [0, 1]. */
export function bar(ctx, x, y, w, h, ratio, color, back = 'rgba(255,255,255,0.12)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const fill = Math.max(0, Math.min(1, ratio));
  if (fill > 0) {
    roundRect(ctx, x, y, Math.max(h, w * fill), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** A round token with a number or label in it (energy, cost, block). */
export function orb(ctx, x, y, r, fill, label, labelColor = '#101820') {
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, fill);
  grad.addColorStop(1, shade(fill, -40));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  if (label !== undefined) text(ctx, String(label), x, y + r * 0.36, { size: Math.round(r * 1.05), bold: true, color: labelColor, align: 'center' });
}

/** Darkens (negative) or lightens (positive) a #rrggbb colour by `amount` per channel. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 255) + amount);
  const b = clamp((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

/** The symbols that stand for intents and statuses: sword, shield, flame, heart, bolt, eye, arrow, skull, snow, drop. */
export function symbol(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'attack') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.7);
    ctx.lineTo(s * 0.7, -s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.7, -s * 0.2);
    ctx.lineTo(s * 0.7, -s * 0.7);
    ctx.lineTo(s * 0.2, -s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.1);
    ctx.lineTo(-s * 0.1, s * 0.5);
    ctx.stroke();
  } else if (kind === 'block') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.8);
    ctx.lineTo(s * 0.7, -s * 0.5);
    ctx.lineTo(s * 0.55, s * 0.25);
    ctx.quadraticCurveTo(s * 0.35, s * 0.7, 0, s * 0.85);
    ctx.quadraticCurveTo(-s * 0.35, s * 0.7, -s * 0.55, s * 0.25);
    ctx.lineTo(-s * 0.7, -s * 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'buff' || kind === 'strength') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.lineTo(s * 0.6, -s * 0.1);
    ctx.lineTo(s * 0.2, -s * 0.1);
    ctx.lineTo(s * 0.2, s * 0.8);
    ctx.lineTo(-s * 0.2, s * 0.8);
    ctx.lineTo(-s * 0.2, -s * 0.1);
    ctx.lineTo(-s * 0.6, -s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'burn') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.1, s * 0.45, s * 0.5);
    ctx.quadraticCurveTo(s * 0.3, s * 0.85, 0, s * 0.85);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.85, -s * 0.45, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.6, s * 0.1, 0, -s * 0.9);
    ctx.fill();
  } else if (kind === 'weak') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.2);
    ctx.lineTo(s * 0.8, -s * 0.2);
    ctx.lineTo(0, s * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'vulnerable') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.35);
    ctx.lineTo(s * 0.35, s * 0.35);
    ctx.moveTo(s * 0.35, -s * 0.35);
    ctx.lineTo(-s * 0.35, s * 0.35);
    ctx.stroke();
  } else if (kind === 'heal') {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.8);
    ctx.bezierCurveTo(-s * 1.1, 0, -s * 0.5, -s * 0.9, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.5, -s * 0.9, s * 1.1, 0, 0, s * 0.8);
    ctx.fill();
  } else if (kind === 'energy') {
    ctx.beginPath();
    ctx.moveTo(s * 0.2, -s * 0.9);
    ctx.lineTo(-s * 0.5, s * 0.1);
    ctx.lineTo(0, s * 0.1);
    ctx.lineTo(-s * 0.2, s * 0.9);
    ctx.lineTo(s * 0.5, -s * 0.1);
    ctx.lineTo(0, -s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'draw') {
    ctx.strokeRect(-s * 0.55, -s * 0.7, s * 1.1, s * 1.4);
  } else if (kind === 'skull') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.15, s * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,20,0.9)';
    ctx.beginPath();
    ctx.arc(-s * 0.25, -s * 0.2, s * 0.17, 0, Math.PI * 2);
    ctx.arc(s * 0.25, -s * 0.2, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, s * 0.5);
    ctx.lineTo(-s * 0.9, -s * 0.6);
    ctx.lineTo(-s * 0.35, -s * 0.1);
    ctx.lineTo(0, -s * 0.8);
    ctx.lineTo(s * 0.35, -s * 0.1);
    ctx.lineTo(s * 0.9, -s * 0.6);
    ctx.lineTo(s * 0.8, s * 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'chest') {
    ctx.strokeRect(-s * 0.8, -s * 0.35, s * 1.6, s * 1.1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.35);
    ctx.quadraticCurveTo(0, -s * 1.0, s * 0.8, -s * 0.35);
    ctx.stroke();
  } else if (kind === 'candle') {
    ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.9);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.35, -s * 0.4, 0, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.4, 0, -s * 0.9);
    ctx.fill();
  } else if (kind === 'snow') {
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 0.8);
      ctx.stroke();
    }
  } else if (kind === 'swords') {
    symbol(ctx, 'attack', -s * 0.25, 0, s * 0.7, color);
    symbol(ctx, 'attack', s * 0.25, 0, s * 0.7, color);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Symbol for each card art slot. Cards share a few symbols; their names and text tell them apart. */
const CARD_ART = {
  spear: 'attack', hail: 'snow', fang: 'skull', hook: 'swords', axe: 'attack', flame: 'burn',
  shard: 'vulnerable', bash: 'block', boulder: 'block', spark: 'energy', shield: 'block',
  hand: 'draw', bowl: 'heal', coal: 'burn', rune: 'vulnerable', snow: 'snow', wall: 'block',
  bellows: 'strength', brand: 'burn', eye: 'draw', heart: 'heal', gear: 'energy',
};

/**
 * One card face at (x, y), size w by h. `card` gives id, name, cost, type and the rules text.
 * `state`: 'hand', 'reward', 'forge', 'small'; `dim` fades it, `lift` raises it, `glow` outlines it.
 */
export function cardFace(ctx, view, x, y, w, h, opts = {}) {
  const color = view.type === 'attack' ? COLORS.attack : view.type === 'power' ? COLORS.power : COLORS.skill;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.5;
  if (opts.shadow !== false) {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
  }
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#18222f';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.save();
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 10);
  ctx.clip();
  ctx.fillStyle = '#f5ead2';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  ctx.fillStyle = color;
  ctx.fillRect(x + 3, y + 3, w - 6, h * 0.3);
  const artY = y + h * 0.3;
  const artH = h * 0.2;
  const grad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  grad.addColorStop(0, shade(color, 30));
  grad.addColorStop(1, shade(color, -30));
  ctx.fillStyle = grad;
  ctx.fillRect(x + 3, artY, w - 6, artH);
  ctx.restore();
  ctx.lineWidth = opts.glow ? 4 : 2;
  ctx.strokeStyle = opts.glow ? COLORS.gold : '#0b1118';
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  const s = w / 128;
  orb(ctx, x + 18 * s, y + 18 * s, 13 * s, '#ffd166', view.cost === 0 ? '0' : view.cost, '#2a1a00');
  symbol(ctx, CARD_ART[view.icon] ?? 'attack', x + w / 2, artY + artH / 2, h * 0.07, 'rgba(255,255,255,0.92)');
  const nameSize = Math.min(22, Math.round(15 * s));
  const bodySize = Math.min(19, Math.round(13 * s));
  const nameLines = wrapText(ctx, view.name, x + w / 2, artY + artH + 16 * s, w - 12 * s, nameSize + 2, { size: nameSize, bold: true, color: '#14202c', align: 'center' });
  const bodyY = artY + artH + 16 * s + nameLines * (nameSize + 2) + 6 * s;
  wrapText(ctx, view.text, x + 9 * s, bodyY, w - 18 * s, bodySize + 2, { size: bodySize, color: '#2a3340' });
  text(ctx, view.typeLabel, x + w / 2, y + h - 9 * s, { size: Math.max(9, Math.round(11 * s)), bold: true, color, align: 'center' });
  ctx.restore();
}
