// The fight screen: the top bar with the win and lose conditions, the route strip of the rooms so far,
// the foes with their intents, your HP, block and energy, the piles, the hand and the End Turn button.
const HAND_X = 340;
const HAND_Y = 468;
const HAND_CARD_W = 124;
const HAND_CARD_H = 178;
const HAND_GAP = 10;

function drawCombatScreen(ctx, game) {
  const { run, fight } = game;
  drawBackdrop(ctx, game.clock);
  drawTopBar(ctx, run, fight);
  drawRouteStrip(ctx, run);
  drawFoes(ctx, game);
  drawPlayerPanel(ctx, run, fight);
  drawHand(ctx, game);
  drawEndTurn(ctx, game);
  drawFooter(ctx, game);
}

function drawTopBar(ctx, run, fight) {
  drawPanel(ctx, 12, 8, 1256, 46);
  drawText(ctx, 'TALLOWMERE', 28, 37, { font: `bold 20px ${DISPLAY_FONT}`, color: '#f0cf8a' });
  drawText(ctx, floorLabel(run), 196, 37, { font: `15px ${UI_FONT}`, color: '#d9c7a4' });

  const winChip = 'WIN  clear every foe in this room';
  const loseChip = 'LOSE  your HP reaches 0';
  drawChip(ctx, 430, 22, 'WIN', '#5fbf6a');
  drawText(ctx, winChip.slice(5), 490, 37, { font: `14px ${UI_FONT}`, color: '#eaf5e6' });
  drawChip(ctx, 740, 22, 'LOSE', '#d9685a');
  drawText(ctx, loseChip.slice(6), 800, 37, { font: `14px ${UI_FONT}`, color: '#f6e0da' });

  drawText(ctx, `Turn ${fight.turn}`, 1256, 37, { font: `bold 15px ${UI_FONT}`, color: '#f3e6cc', align: 'right' });
}

// A small coloured tag with a word in it, like WIN and LOSE.
function drawChip(ctx, x, y, word, color) {
  ctx.font = `bold 13px ${UI_FONT}`;
  const w = ctx.measureText(word).width + 16;
  roundRectPath(ctx, x, y, w, 22, 6);
  ctx.fillStyle = color;
  ctx.fill();
  drawText(ctx, word, x + w / 2, y + 11, { font: `bold 13px ${UI_FONT}`, color: '#101a10', align: 'center', baseline: 'middle' });
}

// The route: one station per floor, then the Warden. Cleared rooms show their icon; the rest are unknown.
function drawRouteStrip(ctx, run) {
  drawPanel(ctx, 12, 62, 1256, 52);
  const stations = [0, 1, 2, 3, 4];
  const cleared = stations.map((floor) => run.cleared.map((id) => run.map.byId[id]).find((room) => room.floor === floor));
  const currentFloor = run.current ? run.map.byId[run.current].floor : -1;
  stations.forEach((floor, i) => {
    if (i === 0) return;
    const x = 170 + i * 240;
    ctx.beginPath();
    ctx.moveTo(x - 240 + 16, 88);
    ctx.lineTo(x - 16, 88);
    ctx.lineWidth = 3;
    ctx.strokeStyle = cleared[i - 1] ? '#f0cf8a' : 'rgba(240,207,138,0.25)';
    ctx.stroke();
  });
  stations.forEach((floor, i) => {
    const x = 170 + i * 240;
    const y = 88;
    const room = cleared[i];
    const isBoss = floor === MAP_FLOORS;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fillStyle = room ? '#5a3f6a' : 'rgba(20,16,24,0.9)';
    ctx.fill();
    ctx.lineWidth = floor === currentFloor ? 3 : 1.5;
    ctx.strokeStyle = floor === currentFloor ? '#ffe27a' : 'rgba(240,207,138,0.5)';
    ctx.stroke();
    if (room) {
      drawGlyph(ctx, room.kind === 'elite' ? 'crown' : room.kind === 'rest' ? 'candle' : room.kind === 'reward' ? 'chest' : 'sword', x, y, 18, '#fbeccb');
      drawStationLabel(ctx, ROOM_LABELS[room.kind], x + 24, y, '#eadbbd');
    } else {
      drawText(ctx, '?', x, y + 1, { font: `bold 14px ${UI_FONT}`, color: '#8a7b63', align: 'center', baseline: 'middle' });
      drawStationLabel(ctx, isBoss ? 'The Warden' : `Floor ${floor + 1}`, x + 24, y, '#8a7b63');
    }
  });
}

// A station's name on a dark tag, so the route line does not run through the letters.
function drawStationLabel(ctx, text, x, y, color) {
  ctx.font = `13px ${UI_FONT}`;
  const w = ctx.measureText(text).width + 12;
  roundRectPath(ctx, x - 4, y - 10, w, 20, 5);
  ctx.fillStyle = 'rgba(14, 12, 18, 0.95)';
  ctx.fill();
  drawText(ctx, text, x + 2, y + 1, { font: `13px ${UI_FONT}`, color, baseline: 'middle' });
}

// The foes in a row above the hand. Each shows its sprite, HP, block, statuses and the intent bubble.
function drawFoes(ctx, game) {
  const foes = game.fight.foes;
  const count = foes.length;
  foes.forEach((foe, i) => {
    const cx = 640 + (i - (count - 1) / 2) * 280;
    const alive = foe.hp > 0;
    const flash = effectState.flashes[foe.uid] || 0;
    const targeting = game.selected !== null && alive && cardNeedsFoe(game.fight.hand[game.selected] || { effects: [] });

    if (targeting && game.target === i) {
      ctx.beginPath();
      ctx.ellipse(cx, 282, 100, 98, 0, 0, Math.PI * 2);
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffe27a';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (alive) {
      ctx.save();
      if (flash > 0) ctx.globalAlpha = 0.6 + Math.sin(flash * 60) * 0.4;
      drawFoe(ctx, foe, cx, 282, foe.elite || foe.boss ? 168 : 146, game.clock * 2 + i);
      ctx.restore();
    } else {
      drawText(ctx, 'fallen', cx, 300, { font: `italic 20px ${DISPLAY_FONT}`, color: '#776a58', align: 'center', baseline: 'middle' });
    }

    if (alive) {
      const move = foeIntent(foe);
      const value = intentNumber(foe);
      drawIntentBubble(ctx, move, value, cx, 160);
      const label = move.op === 'attack' ? `Attacks for ${value}` : move.op === 'guard' ? `Guards ${move.amount}` : 'Hexes you: one card fewer next draw';
      drawText(ctx, label, cx + 34, 152, { font: `13px ${UI_FONT}`, color: '#d9c7a4', baseline: 'middle' });

      drawText(ctx, foe.name, cx, 402, { font: `bold 19px ${DISPLAY_FONT}`, color: foe.boss ? '#ffb86b' : '#f5e6c8', align: 'center', baseline: 'middle' });
      drawBar(ctx, cx - 90, 418, 180, 20, foe.hp / foe.maxHp, '#c4483c', `HP ${foe.hp} / ${foe.maxHp}`);
      const tags = [];
      if (foe.block > 0) tags.push(`Block ${foe.block}`);
      if (foe.weak > 0) tags.push(`Weak ${foe.weak}`);
      if (foe.vulnerable > 0) tags.push(`Vulnerable ${foe.vulnerable}`);
      if (tags.length) drawText(ctx, tags.join('  ·  '), cx, 452, { font: `13px ${UI_FONT}`, color: '#a9d6ff', align: 'center', baseline: 'middle' });

      addRegion(`foe-${i}`, cx - 100, 200, 200, 240, () => onFoeClick(game, i));
    }
  });
}

function drawPlayerPanel(ctx, run, fight) {
  drawPanel(ctx, 24, 430, 276, 218);
  drawText(ctx, 'Lantern-bearer', 40, 456, { font: `bold 18px ${DISPLAY_FONT}`, color: '#f5e6c8' });
  drawBar(ctx, 40, 468, 244, 22, run.hp / run.maxHp, '#b8402f', `HP ${run.hp} / ${run.maxHp}`);

  drawGlyph(ctx, 'shield', 52, 508, 22, '#8ec5ff');
  drawText(ctx, `Block ${fight.you.block}`, 70, 508, { font: `bold 15px ${UI_FONT}`, color: '#cfe6ff', baseline: 'middle' });

  // Energy: the orb shows how much is left this turn out of the maximum.
  const orbX = 96;
  const orbY = 556;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 40, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(orbX - 10, orbY - 12, 6, orbX, orbY, 42);
  orb.addColorStop(0, '#ffe9a6');
  orb.addColorStop(1, '#b4761e');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#4a2b0c';
  ctx.stroke();
  drawText(ctx, `${fight.energy}/${COMBAT_MAX_ENERGY + (fight.turn === 1 ? relicTotal(run.relics, 'firstTurnEnergy') : 0)}`, orbX, orbY + 1, {
    font: `bold 26px ${DISPLAY_FONT}`, color: '#2a1a08', align: 'center', baseline: 'middle',
  });
  drawText(ctx, 'ENERGY', orbX, orbY + 48, { font: `bold 11px ${UI_FONT}`, color: '#f0cf8a', align: 'center', baseline: 'middle' });

  const powers = [];
  if (fight.you.ward > 0) powers.push(`Ward ${fight.you.ward}`);
  if (fight.you.ember > 0) powers.push(`Ember +${fight.you.ember}`);
  const bonus = relicTotal(run.relics, 'attackBonus');
  if (bonus > 0) powers.push(`Thimble +${bonus}`);
  drawWrapped(ctx, powers.length ? powers.join('  ·  ') : 'No powers yet', 152, 574, 136, 18, {
    font: `13px ${UI_FONT}`, color: '#d9c7a4',
  });

  drawPile(ctx, 40, 620, 110, 'Draw pile', fight.drawPile.length);
  drawPile(ctx, 160, 620, 128, 'Discard', fight.discardPile.length);
}

function drawPile(ctx, x, y, w, label, count) {
  roundRectPath(ctx, x, y, w, 30, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,207,138,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawText(ctx, `${label}  ${count}`, x + w / 2, y + 15, { font: `bold 13px ${UI_FONT}`, color: '#eadbbd', align: 'center', baseline: 'middle' });
}

function drawHand(ctx, game) {
  const { fight } = game;
  fight.hand.forEach((card, i) => {
    const x = HAND_X + i * (HAND_CARD_W + HAND_GAP);
    const selected = game.selected === i;
    const y = selected ? HAND_Y - 18 : HAND_Y;
    const playable = canPlay(fight, card);
    const state = selected ? 'selected' : playable ? 'normal' : 'dim';
    drawCardFace(ctx, card, x, y, HAND_CARD_W, HAND_CARD_H, state);
    addRegion(`card-${i}`, x, y, HAND_CARD_W, HAND_CARD_H, () => onCardClick(game, i));
  });
}

function drawEndTurn(ctx, game) {
  const { fight } = game;
  const live = fight.phase === 'player' && !fight.result;
  drawButton(ctx, 'end-turn', 'End turn  (E)', 1040, 520, 216, 60, () => onEndTurn(game), { primary: true, disabled: !live });
  drawText(ctx, 'Foes move after you. Unspent energy is lost.', 1148, 602, {
    font: `12px ${UI_FONT}`, color: '#cdbb98', align: 'center', baseline: 'middle',
  });
}

function drawFooter(ctx, game) {
  const hint = game.selected !== null
    ? 'Choose a foe: click one, or Tab to pick and Enter to play.  Esc cancels.'
    : '1-5 play a card   ·   click a card, then a foe   ·   E end turn   ·   Enter plays a selected card on the chosen foe';
  drawText(ctx, hint, 640, 700, { font: `13px ${UI_FONT}`, color: '#bfae8d', align: 'center', baseline: 'middle' });
}
