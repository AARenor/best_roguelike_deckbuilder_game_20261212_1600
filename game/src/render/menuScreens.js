// The title screen, the reward screen, the rest room and the run's end: the screens around the map.
function drawBackdrop(ctx, clock) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#1a1420');
  grad.addColorStop(1, '#0b0a0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Two candle glows that breathe slowly.
  for (const [x, y, r] of [[260, 600, 340], [1040, 560, 300]]) {
    const pulse = 1 + Math.sin(clock * 1.7 + x) * 0.04;
    const glow = ctx.createRadialGradient(x, y, 10, x, y, r * pulse);
    glow.addColorStop(0, 'rgba(255, 180, 90, 0.16)');
    glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1280, 720);
  }
  // Faint masonry lines, the ossuary wall.
  ctx.strokeStyle = 'rgba(240, 207, 138, 0.05)';
  ctx.lineWidth = 2;
  for (let y = 80; y < 720; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }
}

function drawTitleScreen(ctx, game) {
  drawBackdrop(ctx, game.clock);
  drawText(ctx, 'Tallowmere Descent', 640, 150, { font: `bold 74px ${DISPLAY_FONT}`, color: '#f0cf8a', align: 'center', baseline: 'middle' });
  drawText(ctx, 'A deckbuilding descent through a candle-lit ossuary, one room at a time.', 640, 220, {
    font: `italic 22px ${DISPLAY_FONT}`, color: '#d9c7a4', align: 'center', baseline: 'middle',
  });

  // A fan of starter cards, drawn from the same card faces the fights use.
  const fan = ['ember-jab', 'tallow-guard', 'wick-slash', 'hollow-step', 'ember-jab'];
  fan.forEach((id, i) => {
    const card = makeCardInstance(id);
    const offset = i - 2;
    ctx.save();
    ctx.translate(640 + offset * 96, 470 + Math.abs(offset) * 10);
    ctx.rotate(offset * 0.12);
    drawCardFace(ctx, card, -70, -100, 140, 200, 'normal');
    ctx.restore();
  });

  drawButton(ctx, 'start', 'Light the stair', 520, 580, 240, 60, () => onStartRun(game), { primary: true });
  drawText(ctx, 'Keyboard and mouse. A run takes a few minutes. Win by felling the Wick Warden.', 640, 668, {
    font: `15px ${UI_FONT}`, color: '#bfae8d', align: 'center', baseline: 'middle',
  });
}

function drawRewardScreen(ctx, game) {
  drawBackdrop(ctx, game.clock);
  const { reward } = game;
  const heading = reward.kind === 'relic' ? 'An elite falls. Choose a relic.' : 'The room is quiet. Choose a card for your deck.';
  drawText(ctx, 'Spoils', 640, 90, { font: `bold 46px ${DISPLAY_FONT}`, color: '#f0cf8a', align: 'center', baseline: 'middle' });
  drawText(ctx, heading, 640, 140, { font: `20px ${UI_FONT}`, color: '#d9c7a4', align: 'center', baseline: 'middle' });

  if (reward.kind === 'relic') {
    reward.offer.forEach((id, i) => {
      const relic = RELIC_BY_ID[id];
      const x = 340 + i * 300;
      drawPanel(ctx, x, 200, 260, 240, { border: 'rgba(255, 210, 122, 0.8)' });
      drawGlyph(ctx, 'crown', x + 130, 262, 60, '#ffd27a');
      drawText(ctx, relic.name, x + 130, 330, { font: `bold 22px ${DISPLAY_FONT}`, color: '#fff4dc', align: 'center', baseline: 'middle' });
      drawWrapped(ctx, relic.text, x + 24, 362, 212, 22, { font: `15px ${UI_FONT}`, color: '#eadbbd', align: 'center' });
      addRegion(`relic-${id}`, x, 200, 260, 240, () => onRewardPick(game, id));
    });
  } else {
    reward.offer.forEach((id, i) => {
      const card = makeCardInstance(id);
      const x = 300 + i * 240;
      drawCardFace(ctx, card, x, 190, 200, 280, 'normal');
      addRegion(`reward-${id}`, x, 190, 200, 280, () => onRewardPick(game, id));
    });
  }
  drawButton(ctx, 'skip', reward.kind === 'relic' ? 'Leave the relics' : 'Skip the reward', 520, 560, 240, 56, () => onRewardSkip(game));
}

function drawRestScreen(ctx, game) {
  drawBackdrop(ctx, game.clock);
  drawGlyph(ctx, 'candle', 640, 230, 160, '#ffd27a');
  drawText(ctx, 'A candle in the dark', 640, 340, { font: `bold 46px ${DISPLAY_FONT}`, color: '#f0cf8a', align: 'center', baseline: 'middle' });
  const { run } = game;
  const heal = Math.round(run.maxHp * REST_HEAL_SHARE);
  drawText(ctx, `Rest here to recover ${heal} HP (30% of your maximum). HP now ${run.hp} / ${run.maxHp}.`, 640, 392, {
    font: `20px ${UI_FONT}`, color: '#d9c7a4', align: 'center', baseline: 'middle',
  });
  drawButton(ctx, 'rest', 'Rest by the candle', 500, 450, 280, 60, () => onRest(game), { primary: true });
}

function drawEndScreen(ctx, game, won) {
  drawBackdrop(ctx, game.clock);
  const { run } = game;
  drawText(ctx, won ? 'The Wick Warden falls' : 'Your lantern goes out', 640, 170, {
    font: `bold 58px ${DISPLAY_FONT}`, color: won ? '#9be08f' : '#e8806e', align: 'center', baseline: 'middle',
  });
  drawText(ctx, won ? 'The stair is yours. Run complete.' : 'The descent ends here. Start again from the top of the stair.', 640, 228, {
    font: `22px ${UI_FONT}`, color: '#d9c7a4', align: 'center', baseline: 'middle',
  });
  const lines = [
    `Rooms cleared  ${run.stats.rooms}`,
    `Foes felled  ${run.stats.foesFelled}`,
    `Cards played  ${run.stats.cardsPlayed}`,
    `Turns taken  ${run.stats.turns}`,
    `Cards in deck  ${run.deck.length}`,
    `Relics  ${run.relics.length ? run.relics.map((id) => RELIC_BY_ID[id].name).join(', ') : 'none'}`,
  ];
  drawPanel(ctx, 420, 270, 440, 230);
  lines.forEach((line, i) => {
    drawText(ctx, line, 450, 300 + i * 32, { font: `18px ${UI_FONT}`, color: '#f3e6cc', baseline: 'middle' });
  });
  drawButton(ctx, 'again', 'New descent', 500, 560, 280, 60, () => onStartRun(game), { primary: true });
  drawText(ctx, `Seed ${run.seed}`, 640, 652, { font: `13px ${UI_FONT}`, color: '#8a7b63', align: 'center', baseline: 'middle' });
}
