// The map of rooms: the Warden at the top, the first floor at the bottom. Open rooms are lit and clickable,
// rooms already cleared are marked, and the path you took is drawn in gold.
const MAP_ROW_Y0 = 612;
const MAP_ROW_STEP = 122;
const MAP_COL_X0 = 470;
const MAP_COL_STEP = 210;
const MAP_NODE_R = 38;

function mapRoomPosition(room) {
  return { x: MAP_COL_X0 + room.col * MAP_COL_STEP, y: MAP_ROW_Y0 - room.floor * MAP_ROW_STEP };
}

function drawMapScreen(ctx, game) {
  const { run } = game;
  drawBackdrop(ctx, game.clock);
  drawPanel(ctx, 12, 8, 1256, 46);
  drawText(ctx, 'THE OSSUARY STAIR', 28, 37, { font: `bold 20px ${DISPLAY_FONT}`, color: '#f0cf8a' });
  drawText(ctx, `${floorLabel(run)}`, 300, 37, { font: `15px ${UI_FONT}`, color: '#d9c7a4' });
  drawText(ctx, 'Pick a lit room to enter it. The Warden waits at the top.', 1256, 37, {
    font: `14px ${UI_FONT}`, color: '#d9c7a4', align: 'right',
  });

  drawRunPanel(ctx, run);

  const open = openRooms(run).map((room) => room.id);
  const cleared = new Set(run.cleared);

  // Connections first, so the nodes sit on top of them.
  for (const row of run.map.rows) {
    for (const room of row) {
      const a = mapRoomPosition(room);
      for (const nextId of room.next) {
        const b = mapRoomPosition(run.map.byId[nextId]);
        const onPath = cleared.has(room.id) && cleared.has(nextId);
        const lit = open.includes(nextId) && (room.id === run.current || (!run.current && room.floor === 0));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - MAP_NODE_R * 0.4);
        ctx.lineTo(b.x, b.y + MAP_NODE_R * 0.4);
        ctx.lineWidth = onPath || lit ? 4 : 2;
        ctx.strokeStyle = onPath ? '#f0cf8a' : lit ? 'rgba(255, 226, 122, 0.7)' : 'rgba(200, 180, 150, 0.22)';
        ctx.stroke();
      }
    }
  }

  for (const row of run.map.rows) {
    for (const room of row) drawRoomNode(ctx, game, room, open, cleared);
  }

  for (let floor = 0; floor <= MAP_FLOORS; floor++) {
    const y = MAP_ROW_Y0 - floor * MAP_ROW_STEP;
    drawText(ctx, floor === MAP_FLOORS ? 'Warden' : `Floor ${floor + 1}`, 410, y, {
      font: `bold 14px ${UI_FONT}`, color: '#bfae8d', align: 'right', baseline: 'middle',
    });
  }
}

function drawRoomNode(ctx, game, room, open, cleared) {
  const { run } = game;
  const { x, y } = mapRoomPosition(room);
  const isOpen = open.includes(room.id);
  const isCleared = cleared.has(room.id);
  const isCurrent = run.current === room.id;
  const colour = {
    combat: '#7d5a86', elite: '#b8862e', rest: '#4f8a6a', reward: '#3f6e9c', boss: '#b5472f',
  }[room.kind];

  ctx.save();
  if (!isOpen && !isCleared && !isCurrent) ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.arc(x, y, MAP_NODE_R, 0, Math.PI * 2);
  ctx.fillStyle = isCleared ? '#2a2230' : colour;
  ctx.fill();
  ctx.lineWidth = isOpen ? 4 : 2.5;
  ctx.strokeStyle = isOpen ? '#ffe27a' : isCurrent ? '#f0cf8a' : 'rgba(240,207,138,0.6)';
  ctx.stroke();
  const glyph = { combat: 'sword', elite: 'crown', rest: 'candle', reward: 'chest', boss: 'crown' }[room.kind];
  drawGlyph(ctx, glyph, x, y, 34, isCleared ? '#6e6070' : '#fff6e0');
  ctx.restore();

  drawText(ctx, ROOM_LABELS[room.kind], x, y + MAP_NODE_R + 16, {
    font: `bold 14px ${UI_FONT}`, color: isOpen ? '#ffe27a' : '#cdbb98', align: 'center', baseline: 'middle',
  });
  if (room.kind === 'combat') {
    const foeNames = room.foes.map((id) => ENEMY_LIBRARY[id].name).join(' + ');
    drawText(ctx, foeNames, x, y + MAP_NODE_R + 34, { font: `12px ${UI_FONT}`, color: '#a99a80', align: 'center', baseline: 'middle' });
  } else if (room.kind === 'elite') {
    drawText(ctx, ENEMY_LIBRARY[ELITE_FOE].name, x, y + MAP_NODE_R + 34, { font: `12px ${UI_FONT}`, color: '#a99a80', align: 'center', baseline: 'middle' });
  }
  if (isCleared) drawText(ctx, 'cleared', x, y - MAP_NODE_R - 10, { font: `italic 12px ${UI_FONT}`, color: '#8a7b63', align: 'center', baseline: 'middle' });

  if (isOpen) addRegion(`room-${room.id}`, x - MAP_NODE_R - 8, y - MAP_NODE_R - 8, (MAP_NODE_R + 8) * 2, (MAP_NODE_R + 8) * 2, () => onRoomClick(game, room.id));
}

// The left panel: the run's HP, deck, relics and the seed it was built from.
function drawRunPanel(ctx, run) {
  drawPanel(ctx, 24, 72, 300, 560);
  drawText(ctx, 'Your run', 42, 100, { font: `bold 20px ${DISPLAY_FONT}`, color: '#f5e6c8' });
  drawBar(ctx, 42, 116, 264, 22, run.hp / run.maxHp, '#b8402f', `HP ${run.hp} / ${run.maxHp}`);
  drawText(ctx, `Deck  ${run.deck.length} cards`, 42, 160, { font: `15px ${UI_FONT}`, color: '#eadbbd', baseline: 'middle' });
  drawText(ctx, `Rooms cleared  ${run.stats.rooms}`, 42, 184, { font: `15px ${UI_FONT}`, color: '#eadbbd', baseline: 'middle' });
  drawText(ctx, 'Relics', 42, 222, { font: `bold 15px ${UI_FONT}`, color: '#f0cf8a', baseline: 'middle' });
  if (run.relics.length === 0) {
    drawText(ctx, 'None yet. Elites drop relics.', 42, 246, { font: `13px ${UI_FONT}`, color: '#a99a80', baseline: 'middle' });
  } else {
    run.relics.forEach((id, i) => {
      drawText(ctx, RELIC_BY_ID[id].name, 42, 246 + i * 24, { font: `14px ${UI_FONT}`, color: '#f5e6c8', baseline: 'middle' });
    });
  }
  drawText(ctx, 'Legend', 42, 420, { font: `bold 15px ${UI_FONT}`, color: '#f0cf8a', baseline: 'middle' });
  const legend = [['sword', 'Skirmish: foes in a fight'], ['crown', 'Elite: a tough foe, a relic'], ['candle', 'Candle: rest, heal 30%'], ['chest', 'Cache: three cards to choose']];
  legend.forEach(([glyph, text], i) => {
    drawGlyph(ctx, glyph, 54, 452 + i * 30, 22, '#f5e6c8');
    drawText(ctx, text, 74, 452 + i * 30, { font: `13px ${UI_FONT}`, color: '#eadbbd', baseline: 'middle' });
  });
  drawText(ctx, `Seed ${run.seed}`, 42, 600, { font: `12px ${UI_FONT}`, color: '#8a7b63', baseline: 'middle' });
}
