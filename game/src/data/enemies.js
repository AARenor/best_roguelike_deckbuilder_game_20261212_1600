// The foes of Tallowmere. Each one has a cycle of moves; its intent (the move shown above it) is the
// next move in the cycle. Moves: attack (damage to you), guard (block for itself), hex (you draw one
// card fewer next turn). The boss and the elite are the same kind of foe with more HP and longer cycles.
const ENEMY_LIBRARY = {
  'bell-moth': {
    name: 'Bell Moth', hp: 13, tint: '#9fb4c9', shape: 'moth',
    cycle: [{ op: 'hex', amount: 1 }, { op: 'attack', amount: 5 }, { op: 'attack', amount: 4 }],
  },
  'mould-lantern': {
    name: 'Mould Lantern', hp: 16, tint: '#7fa86a', shape: 'lantern',
    cycle: [{ op: 'attack', amount: 5 }, { op: 'guard', amount: 5 }, { op: 'attack', amount: 8 }],
  },
  'ash-hound': {
    name: 'Ash Hound', hp: 19, tint: '#b5664a', shape: 'hound',
    cycle: [{ op: 'attack', amount: 7 }, { op: 'attack', amount: 4 }, { op: 'guard', amount: 6 }],
  },
  'gilded-reliquary': {
    name: 'Gilded Reliquary', hp: 31, tint: '#d1a94e', shape: 'reliquary', elite: true,
    cycle: [{ op: 'attack', amount: 6 }, { op: 'guard', amount: 10 }, { op: 'attack', amount: 12 }, { op: 'hex', amount: 1 }],
  },
  'wick-warden': {
    name: 'The Wick Warden', hp: 62, tint: '#e0883a', shape: 'warden', boss: true,
    cycle: [
      { op: 'attack', amount: 8 }, { op: 'hex', amount: 1 }, { op: 'attack', amount: 13 },
      { op: 'guard', amount: 14 }, { op: 'attack', amount: 16 },
    ],
  },
};

// Which foes a room can hold.
const FLOOR_FOES = ['bell-moth', 'mould-lantern', 'ash-hound'];
const ELITE_FOE = 'gilded-reliquary';
const BOSS_FOE = 'wick-warden';

let nextFoeUid = 1;

// A live foe in one fight: its HP, the block and statuses it carries, and where it is in its cycle.
function spawnFoe(typeId) {
  const def = ENEMY_LIBRARY[typeId];
  return {
    uid: nextFoeUid++,
    typeId,
    name: def.name,
    tint: def.tint,
    shape: def.shape,
    elite: !!def.elite,
    boss: !!def.boss,
    hp: def.hp,
    maxHp: def.hp,
    block: 0,
    weak: 0,
    vulnerable: 0,
    cycle: def.cycle,
    cursor: 0,
  };
}

// The move a foe will make next turn.
function foeIntent(foe) {
  return foe.cycle[foe.cursor % foe.cycle.length];
}

// The damage a foe's attack will really deal, after its own Weak.
function foeAttackValue(foe, move) {
  if (move.op !== 'attack') return 0;
  return foe.weak > 0 ? Math.floor(move.amount * 0.75) : move.amount;
}
