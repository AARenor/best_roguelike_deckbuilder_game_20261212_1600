// The look of the foes and the cards: each foe is a shape in its own colour, each card a face with a cost
// gem, a name, an icon and its rules text. Everything is drawn with paths, so the game ships no images.
function drawFoe(ctx, foe, cx, cy, size, wobble) {
  const s = size / 2;
  const bob = Math.sin(wobble) * 3;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = foe.tint;
  ctx.strokeStyle = 'rgba(10, 8, 12, 0.85)';
  ctx.lineWidth = 3;
  switch (foe.shape) {
    case 'moth': {
      ctx.beginPath();
      ctx.ellipse(-s * 0.55, -s * 0.2, s * 0.55, s * 0.4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(s * 0.55, -s * 0.2, s * 0.55, s * 0.4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.15, s * 0.22, s * 0.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2a2430';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.55, s * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#e8d9a0';
      ctx.fill();
      break;
    }
    case 'lantern': {
      ctx.beginPath();
      roundRectPath(ctx, -s * 0.55, -s * 0.7, s * 1.1, s * 1.4, s * 0.25);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe9a6';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.7);
      ctx.lineTo(0, -s * 1.05);
      ctx.lineTo(s * 0.55, -s * 0.7);
      ctx.fillStyle = foe.tint;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'hound': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.85, s * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.7, -s * 0.35, s * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd08a';
      ctx.beginPath();
      ctx.arc(s * 0.8, -s * 0.4, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = foe.tint;
      for (const lx of [-0.5, -0.1, 0.35]) {
        ctx.fillRect(s * lx, s * 0.25, s * 0.16, s * 0.5);
      }
      break;
    }
    case 'reliquary': {
      roundRectPath(ctx, -s * 0.75, -s * 0.6, s * 1.5, s * 1.3, s * 0.2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.6);
      ctx.lineTo(0, -s * 0.95);
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.1);
      ctx.lineTo(0, -s * 0.2);
      ctx.lineTo(s * 0.4, s * 0.1);
      ctx.lineTo(0, s * 0.4);
      ctx.closePath();
      ctx.fillStyle = '#fff0b8';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'warden': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.9);
      ctx.lineTo(-s * 0.5, -s * 0.3);
      ctx.lineTo(-s * 0.35, -s * 0.8);
      ctx.lineTo(s * 0.35, -s * 0.8);
      ctx.lineTo(s * 0.5, -s * 0.3);
      ctx.lineTo(s * 0.8, s * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.95, s * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd6a0';
      ctx.fill();
      ctx.stroke();
      drawGlyph(ctx, 'crown', 0, -s * 1.35, s * 0.42, '#ffd27a');
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

// A card face: a coloured frame by kind, the cost gem, the name, the icon, the kind and the rules text.
// `state` is 'normal', 'selected' (raised with a gold rim) or 'dim' (no energy to play it).
function drawCardFace(ctx, card, x, y, w, h, state = 'normal') {
  const palette = {
    attack: { top: '#7a2e2a', bottom: '#3d1714', rim: '#e0866e' },
    skill: { top: '#2b4a63', bottom: '#14253a', rim: '#8fc0e6' },
    power: { top: '#6b5420', bottom: '#33270d', rim: '#f0cf72' },
  }[card.kind];
  ctx.save();
  if (state === 'dim') ctx.globalAlpha = 0.55;
  roundRectPath(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, palette.top);
  grad.addColorStop(1, palette.bottom);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = state === 'selected' ? 4 : 2;
  ctx.strokeStyle = state === 'selected' ? '#ffe27a' : palette.rim;
  ctx.stroke();

  // The art panel: a light disc behind the icon.
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.44, w * 0.27, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 240, 210, 0.12)';
  ctx.fill();
  drawGlyph(ctx, card.glyph, x + w / 2, y + h * 0.44, w * 0.36, palette.rim);

  // The cost gem.
  ctx.beginPath();
  ctx.arc(x + 4, y + 4, 16, 0, Math.PI * 2);
  ctx.fillStyle = card.cost === 0 ? '#9fd39a' : '#f6e7b8';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2a1b10';
  ctx.stroke();
  drawText(ctx, String(card.cost), x + 4, y + 10, {
    font: `bold 18px ${UI_FONT}`, color: '#2a1b10', align: 'center', baseline: 'alphabetic',
  });

  drawText(ctx, card.name, x + w / 2, y + h * 0.1 + 16, {
    font: `bold ${Math.round(w * 0.1)}px ${DISPLAY_FONT}`, color: '#fff4dc', align: 'center', baseline: 'alphabetic',
  });
  drawText(ctx, card.kind.toUpperCase(), x + w / 2, y + h * 0.66, {
    font: `bold ${Math.max(9, Math.round(w * 0.065))}px ${UI_FONT}`, color: palette.rim, align: 'center', baseline: 'alphabetic',
  });
  ctx.font = `${Math.round(w * 0.085)}px ${UI_FONT}`;
  drawWrapped(ctx, card.text, x + 9, y + h * 0.7, w - 18, Math.round(w * 0.1), {
    font: `${Math.round(w * 0.085)}px ${UI_FONT}`, color: '#f6ead2', align: 'left',
  });
  ctx.restore();
}
