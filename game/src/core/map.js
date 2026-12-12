// The map of Tallowmere: a short stair of rooms. Each floor is a row of three rooms, and each room
// leads to the room straight above it and sometimes to a neighbour. The last row is the Warden's room.
const MAP_FLOORS = 4;
const MAP_COLUMNS = 3;

const ROOM_LABELS = {
  combat: 'Skirmish',
  elite: 'Elite',
  rest: 'Candle',
  reward: 'Cache',
  boss: 'Warden',
};

// What kind of room a floor can hold: its weights are the choices the map picks from.
const FLOOR_ROOM_CHOICES = [
  ['combat'],
  ['combat', 'combat', 'rest', 'reward'],
  ['combat', 'elite', 'reward', 'combat'],
  ['rest', 'elite', 'combat'],
];

// Build a map from a seeded random source. Returns the rows (top row last) and an index by room id.
function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    const row = [];
    for (let col = 0; col < MAP_COLUMNS; col++) {
      const kind = rng.pick(FLOOR_ROOM_CHOICES[floor]);
      row.push({ id: `f${floor}c${col}`, floor, col, kind, next: [], foes: foesFor(kind, floor, rng) });
    }
    rows.push(row);
  }
  rows.push([{ id: 'boss', floor: MAP_FLOORS, col: 1, kind: 'boss', next: [], foes: [BOSS_FOE] }]);

  for (let floor = 0; floor < MAP_FLOORS; floor++) {
    for (const room of rows[floor]) {
      if (floor === MAP_FLOORS - 1) {
        room.next = ['boss'];
        continue;
      }
      const above = rows[floor + 1];
      room.next.push(above[room.col].id);
      const side = rng.next() < 0.5 ? room.col - 1 : room.col + 1;
      if (side >= 0 && side < MAP_COLUMNS && rng.next() < 0.6) room.next.push(above[side].id);
    }
  }

  const byId = {};
  for (const row of rows) for (const room of row) byId[room.id] = room;
  return { rows, byId };
}

// The foes a room of this kind holds. Early rooms hold one foe; later skirmishes may hold two.
function foesFor(kind, floor, rng) {
  if (kind === 'elite') return [ELITE_FOE];
  if (kind !== 'combat') return [];
  if (floor >= 1 && rng.next() < 0.5) return [rng.pick(FLOOR_FOES), rng.pick(FLOOR_FOES)];
  return [rng.pick(FLOOR_FOES)];
}
