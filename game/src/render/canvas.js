// Drawing helpers for the canvas: rounded panels, bars, wrapped text and the icons the cards and foes use.
const UI_FONT = '"Trebuchet MS", Verdana, sans-serif';
const DISPLAY_FONT = 'Georgia, "Times New Roman", serif';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A dark panel with a thin warm border, the frame for every block of HUD.
function drawPanel(ctx, x, y, w, h, options = {}) {
  const { fill = 'rgba(14, 12, 18, 0.82)', border = 'rgba(230, 190, 120, 0.45)', radius = 10 } = options;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = border;
  ctx.stroke();
}

// A labelled bar: a background track, a coloured fill to the ratio, and optional text on it.
function drawBar(ctx, x, y, w, h, ratio, fill, label) {
  const clamped = Math.max(0, Math.min(1, ratio));
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();
  if (clamped > 0) {
    roundRectPath(ctx, x, y, Math.max(h, w * clamped), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (label) {
    ctx.fillStyle = '#fbf3e4';
    ctx.font = `bold ${Math.max(11, Math.round(h * 0.75))}px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
}

// Text on one line, with the given font, colour and alignment.
function drawText(ctx, text, x, y, options = {}) {
  const { font = `16px ${UI_FONT}`, color = '#f3e6cc', align = 'left', baseline = 'alphabetic' } = options;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
}

// Break text into lines no wider than maxWidth at the current font.
function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Draw wrapped text from the top-left corner; returns the y below the last line.
function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, options = {}) {
  const { font = `13px ${UI_FONT}`, color = '#f3e6cc', align = 'left' } = options;
  ctx.font = font;
  const lines = wrapLines(ctx, text, maxWidth);
  let cursor = y;
  for (const line of lines) {
    drawText(ctx, line, x, cursor, { font, color, align, baseline: 'top' });
    cursor += lineHeight;
  }
  return cursor;
}

// Small icons, drawn with paths, used on cards, intents and the map. Centre (x, y), size s.
function drawGlyph(ctx, glyph, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = s / 2;
  switch (glyph) {
    case 'spark':
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const len = i % 2 === 0 ? r : r * 0.42;
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'slash':
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.6);
      ctx.lineTo(r * 0.9, -r * 0.6);
      ctx.moveTo(-r * 0.4, r * 0.95);
      ctx.lineTo(r * 0.95, -r * 0.2);
      ctx.stroke();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, -r * 0.55);
      ctx.lineTo(r * 0.7, r * 0.3);
      ctx.quadraticCurveTo(0, r * 1.1, -r * 0.7, r * 0.3);
      ctx.lineTo(-r * 0.85, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      break;
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 0.95, r, 0);
      ctx.quadraticCurveTo(0, r * 0.95, -r, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.45);
      ctx.quadraticCurveTo(-r * 0.7, -r * 0.9, 0, -r * 0.9);
      ctx.quadraticCurveTo(r * 0.7, -r * 0.9, r * 0.7, r * 0.45);
      ctx.lineTo(r * 0.9, r * 0.7);
      ctx.lineTo(-r * 0.9, r * 0.7);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.9, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.1, r * 0.45, r * 0.6);
      ctx.quadraticCurveTo(0, r * 1.05, -r * 0.45, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.9, -r * 0.1, 0, -r);
      ctx.fill();
      break;
    case 'skull':
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, r * 0.75, Math.PI, 0);
      ctx.lineTo(r * 0.75, r * 0.45);
      ctx.lineTo(-r * 0.75, r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(10,8,12,0.9)';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.1, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.1, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, r * 0.8);
      ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.5, -r * 1.1, 0, -r * 0.4);
      ctx.bezierCurveTo(r * 0.5, -r * 1.1, r * 1.3, -r * 0.1, 0, r * 0.8);
      ctx.fill();
      break;
    case 'sword':
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.16, r * 0.2);
      ctx.lineTo(-r * 0.16, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-r * 0.45, r * 0.2, r * 0.9, r * 0.14);
      ctx.fillRect(-r * 0.08, r * 0.34, r * 0.16, r * 0.42);
      break;
    case 'cross':
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.8);
      ctx.lineTo(r * 0.8, r * 0.8);
      ctx.moveTo(r * 0.8, -r * 0.8);
      ctx.lineTo(-r * 0.8, r * 0.8);
      ctx.stroke();
      break;
    case 'candle':
      roundRectPath(ctx, -r * 0.35, -r * 0.1, r * 0.7, r * 0.95, r * 0.12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(0, -r * 0.5);
      ctx.stroke();
      break;
    case 'chest':
      roundRectPath(ctx, -r * 0.85, -r * 0.3, r * 1.7, r * 1.1, r * 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, 0);
      ctx.lineTo(r * 0.85, 0);
      ctx.stroke();
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.6);
      ctx.lineTo(-r * 0.85, -r * 0.4);
      ctx.lineTo(-r * 0.4, 0);
      ctx.lineTo(0, -r * 0.7);
      ctx.lineTo(r * 0.4, 0);
      ctx.lineTo(r * 0.85, -r * 0.4);
      ctx.lineTo(r * 0.85, r * 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

// An intent bubble: the move a foe will make, its icon and number.
function drawIntentBubble(ctx, move, value, x, y) {
  const color = move.op === 'attack' ? '#ff8a6a' : move.op === 'guard' ? '#8ec5ff' : '#c9a6ff';
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 10, 16, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  if (move.op === 'hex') {
    drawGlyph(ctx, 'eye', x, y, 30, color);
  } else {
    const glyph = move.op === 'attack' ? 'sword' : 'shield';
    drawGlyph(ctx, glyph, x - 13, y, 18, color);
    drawText(ctx, String(value), x + 8, y + 6, {
      font: `bold 18px ${UI_FONT}`, color, align: 'left', baseline: 'alphabetic',
    });
  }
  ctx.restore();
}
