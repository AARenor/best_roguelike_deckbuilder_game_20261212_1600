// Draws the road: the map of rooms from the first fight up to the boss, with the path already
// taken in gold, the rooms you can reach next pulsing, and the room you stand in ringed. Also the
// hit test that turns a click on a reachable room into its id.

import { reachableRooms, roomLabel, relicName } from '../core/run.js';
import { COLORS, bar, panel, symbol, text } from './draw.js';

const TYPE_COLOR = {
  fight: '#c8473f',
  elite: '#9b5cf0',
  rest: '#ff9e3d',
  treasure: '#ffd166',
  boss: '#e9f3ff',
};

/** Screen position of a room: columns spread across the middle, rows climb from the bottom to the boss at the top. */
export function roomPosition(run, room) {
  const rows = run.map.normalRows;
  const spacing = Math.min(92, 500 / rows);
  const y = room.type === 'boss' ? 640 - rows * spacing : 640 - room.row * spacing;
  const x = 640 + (room.col - 2) * 180;
  return { x, y };
}

/** The reachable room under (mx, my), if any. */
export function mapTarget(run, mx, my) {
  for (const room of reachableRooms(run)) {
    const p = roomPosition(run, room);
    if (Math.hypot(mx - p.x, my - p.y) <= 30) return room.id;
  }
  return null;
}

/** The road screen. `view`: { run, t, hover }. */
export function drawMap(ctx, view) {
  const { run, t } = view;
  const reach = new Set(reachableRooms(run).map((r) => r.id));
  const taken = new Set(run.cleared);
  const current = run.current;

  panel(ctx, 20, 96, 230, 330, { r: 16 });
  text(ctx, 'The Road', 36, 124, { size: 20, bold: true, color: COLORS.gold });
  text(ctx, run.lengthLabel, 36, 146, { size: 14, color: COLORS.dim });
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 36, 180, { size: 16, bold: true });
  bar(ctx, 36, 188, 196, 14, run.hp / run.maxHp, '#e0573f');
  text(ctx, `Deck ${run.deck.length} cards`, 36, 226, { size: 15, color: COLORS.ink });
  text(ctx, `Relics ${run.relics.length}`, 36, 250, { size: 15, color: COLORS.ink });
  text(ctx, `Rooms cleared ${run.cleared.length}`, 36, 274, { size: 15, color: COLORS.ink });
  text(ctx, 'Glowing rooms are the', 36, 316, { size: 13, color: COLORS.dim });
  text(ctx, 'ones you can reach next.', 36, 334, { size: 13, color: COLORS.dim });
  text(ctx, 'Gold is the road you took.', 36, 358, { size: 13, color: COLORS.dim });

  panel(ctx, 1030, 96, 230, 330, { r: 16 });
  text(ctx, 'Rooms', 1046, 124, { size: 20, bold: true, color: COLORS.gold });
  const legend = [['fight', 'Skirmish'], ['elite', 'Elite (relic)'], ['rest', 'Rest candle'], ['treasure', 'Relic cache'], ['boss', 'Boss']];
  legend.forEach(([type, label], i) => {
    const y = 156 + i * 34;
    ctx.beginPath();
    ctx.fillStyle = TYPE_COLOR[type];
    ctx.arc(1056, y - 5, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, 1076, y, { size: 15, color: COLORS.ink });
  });
  text(ctx, 'Relics are passive: they', 1046, 336, { size: 13, color: COLORS.dim });
  text(ctx, 'stay with you all run.', 1046, 354, { size: 13, color: COLORS.dim });
  if (run.relics.length) {
    text(ctx, run.relics.slice(-2).map(relicName).join(', '), 1046, 396, { size: 12, color: COLORS.gold });
  }

  ctx.lineWidth = 4;
  for (const room of run.map.rows.flat()) {
    const from = roomPosition(run, room);
    for (const id of room.next) {
      const to = roomPosition(run, run.map.byId[id]);
      const onPath = taken.has(room.id) && taken.has(id);
      const live = reach.has(id) && (room.id === current || (current === null && room.row === 0));
      ctx.strokeStyle = onPath ? COLORS.gold : live ? 'rgba(127,216,255,0.8)' : 'rgba(160,196,230,0.22)';
      ctx.lineWidth = onPath ? 6 : live ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }

  for (const room of run.map.rows.flat()) {
    const p = roomPosition(run, room);
    const isReach = reach.has(room.id);
    const visited = taken.has(room.id);
    const color = TYPE_COLOR[room.type];
    if (isReach) {
      const pulse = 34 + Math.sin(t * 4) * 4;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(127,216,255,0.9)';
      ctx.lineWidth = 4;
      ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fillStyle = visited || room.id === current ? color : shadeAlpha(color, isReach ? 0.9 : 0.35);
    ctx.fill();
    ctx.lineWidth = room.id === current ? 4 : 2;
    ctx.strokeStyle = room.id === current ? COLORS.gold : '#0b1118';
    ctx.stroke();
    const icon = { fight: 'attack', elite: 'skull', rest: 'candle', treasure: 'chest', boss: 'crown' }[room.type];
    symbol(ctx, icon, p.x, p.y, 10, '#101820');
    if (run.map.normalRows <= 4) {
      text(ctx, roomLabel(room), p.x, p.y + 44, { size: 13, bold: true, color: isReach ? COLORS.ink : COLORS.dim, align: 'center' });
    }
    if (room.id === current) {
      text(ctx, 'you are here', p.x, p.y - 36, { size: 12, bold: true, color: COLORS.gold, align: 'center' });
    }
  }
  if (current === null) {
    text(ctx, 'Choose where to start', 640, 118, { size: 22, bold: true, color: COLORS.gold, align: 'center' });
  }
  text(ctx, 'Click a glowing room to enter it.', 640, 706, { size: 14, color: COLORS.dim, align: 'center' });
}

function shadeAlpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

