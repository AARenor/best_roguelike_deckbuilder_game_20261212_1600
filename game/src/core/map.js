// Builds the branching road of rooms. Rows run upward from the first fight to the boss. Each row
// has two to four rooms in five columns; every room links forward to one or two rooms in the next
// row, and every room in the next row has at least one way in, so the boss is always reachable.

const COLUMNS = 5;

/** Chooses the room type of a row. Early rows are fights; later rows can hold elites, rests and treasure. */
function roomType(rng, row, lastNormalRow) {
  if (row === 0) return 'fight';
  if (row === lastNormalRow) return rng.next() < 0.5 ? 'rest' : 'fight';
  const roll = rng.next();
  if (row >= 2 && roll < 0.18) return 'elite';
  if (roll < 0.36) return 'rest';
  if (roll < 0.46) return 'treasure';
  return 'fight';
}

/** Makes a map with `normalRows` rows of rooms followed by one boss room. */
export function buildMap(rng, normalRows) {
  const rows = [];
  for (let r = 0; r < normalRows; r += 1) {
    const slots = [];
    for (let c = 0; c < COLUMNS; c += 1) slots.push(c);
    const count = r === 0 ? 3 : rng.int(2, 4);
    const chosen = rng.shuffle(slots).slice(0, count).sort((a, b) => a - b);
    rows.push(chosen.map((col) => ({
      id: `${r}-${col}`,
      row: r,
      col,
      type: roomType(rng, r, normalRows - 1),
      next: [],
    })));
  }
  const bossRow = normalRows;
  const boss = { id: `${bossRow}-2`, row: bossRow, col: 2, type: 'boss', next: [] };
  rows.push([boss]);

  for (let r = 0; r < normalRows; r += 1) {
    const here = rows[r];
    const there = rows[r + 1];
    for (const node of here) {
      if (r === normalRows - 1) {
        node.next.push(boss.id);
        continue;
      }
      const near = there.filter((t) => Math.abs(t.col - node.col) <= 1);
      const options = near.length ? near : [nearest(there, node.col)];
      node.next.push(rng.pick(options).id);
      if (options.length > 1 && rng.next() < 0.4) {
        const extra = rng.pick(options.filter((t) => !node.next.includes(t.id)) || options);
        if (extra && !node.next.includes(extra.id)) node.next.push(extra.id);
      }
    }
    for (const target of there) {
      const linked = here.some((n) => n.next.includes(target.id));
      if (!linked) nearest(here, target.col).next.push(target.id);
    }
  }
  const byId = {};
  for (const row of rows) for (const node of row) byId[node.id] = node;
  return { rows, byId, bossId: boss.id, normalRows, startIds: rows[0].map((n) => n.id) };
}

function nearest(list, col) {
  return list.reduce((best, n) => (Math.abs(n.col - col) < Math.abs(best.col - col) ? n : best));
}
