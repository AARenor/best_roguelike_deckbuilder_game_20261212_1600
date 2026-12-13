// Enemy definitions and the encounters that field them. Every enemy acts on a fixed pattern of
// moves, cycled from the first, so the intent shown above it is the move it will really make and
// the player can plan two turns ahead. A move is one of:
//   { k: 'atk', n, times, apply }   attack the player n damage, `times` hits, then apply a status
//   { k: 'blk', n }                 gain n Block
//   { k: 'buff', n }                gain n Strength (added to its later attacks)
//   { k: 'apply', status, n }       apply a status to the player with no attack
// A boss with `phase2` switches to its second move list and pattern once its HP is at or below half.

export const ENEMY_DEFS = {
  snowmote: {
    name: 'Snowmote', hp: 14, shape: 'orb', hue: '#8fd6ff',
    moves: [{ k: 'atk', n: 5 }, { k: 'blk', n: 4 }],
    pattern: [0, 1],
  },
  'bell-wraith': {
    name: 'Bell Wraith', hp: 18, shape: 'hood', hue: '#c9b6ff',
    moves: [
      { k: 'atk', n: 6 },
      { k: 'apply', status: 'weak', n: 1 },
      { k: 'atk', n: 4, times: 2 },
    ],
    pattern: [0, 1, 2],
  },
  'frost-hound': {
    name: 'Frost Hound', hp: 20, shape: 'wolf', hue: '#9fe6e0',
    moves: [{ k: 'atk', n: 6 }, { k: 'atk', n: 4, times: 2 }],
    pattern: [0, 1, 0],
  },
  'rime-hermit': {
    name: 'Rime Hermit', hp: 22, shape: 'hermit', hue: '#e3f1ff',
    moves: [{ k: 'blk', n: 7 }, { k: 'atk', n: 5, apply: { status: 'weak', n: 1 } }],
    pattern: [0, 1, 1],
  },
  lamprey: {
    name: 'Ice Lamprey', hp: 16, shape: 'eel', hue: '#7fb8ff',
    moves: [{ k: 'atk', n: 3, times: 3 }, { k: 'atk', n: 2, apply: { status: 'vulnerable', n: 1 } }],
    pattern: [0, 0, 1],
  },
  'ash-mantis': {
    name: 'Ash Mantis', hp: 24, shape: 'mantis', hue: '#ffb36b',
    moves: [{ k: 'atk', n: 8 }, { k: 'apply', status: 'burn', n: 3 }],
    pattern: [1, 0, 0],
  },
  'cairn-golem': {
    name: 'Cairn Golem', hp: 34, shape: 'golem', hue: '#b7a58e',
    moves: [{ k: 'blk', n: 10 }, { k: 'atk', n: 12 }],
    pattern: [0, 1],
  },
  'frost-warden': {
    name: 'Frost Warden', hp: 38, shape: 'warden', hue: '#a9d8ff', elite: true,
    moves: [{ k: 'atk', n: 9 }, { k: 'buff', n: 1 }, { k: 'atk', n: 6, times: 2 }],
    pattern: [0, 1, 2],
  },
  'thaw-serpent': {
    name: 'Thaw Serpent', hp: 42, shape: 'serpent', hue: '#7ee8b0', elite: true,
    moves: [
      { k: 'atk', n: 7, apply: { status: 'weak', n: 1 } },
      { k: 'atk', n: 4, times: 3 },
      { k: 'blk', n: 8 },
    ],
    pattern: [0, 1, 2],
  },
  'cairn-colossus': {
    name: 'Cairn Colossus', hp: 64, shape: 'colossus', hue: '#d9c49a', boss: true,
    moves: [
      { k: 'blk', n: 12 },
      { k: 'atk', n: 14 },
      { k: 'atk', n: 9, times: 2, apply: { status: 'vulnerable', n: 1 } },
      { k: 'buff', n: 1 },
    ],
    pattern: [0, 1, 2, 3],
  },
  'glacier-regent': {
    name: 'Glacier Regent', hp: 110, shape: 'regent', hue: '#bfe9ff', boss: true,
    moves: [
      { k: 'atk', n: 12 },
      { k: 'blk', n: 8 },
      { k: 'buff', n: 1 },
      { k: 'atk', n: 8, times: 2, apply: { status: 'weak', n: 2 } },
    ],
    pattern: [0, 1, 2, 3],
    phase2: {
      moves: [
        { k: 'atk', n: 16, apply: { status: 'vulnerable', n: 2 } },
        { k: 'atk', n: 9, times: 2 },
        { k: 'buff', n: 2 },
        { k: 'blk', n: 14 },
      ],
      pattern: [0, 1, 2, 0, 3],
    },
  },
};

/** Groups of enemies met in a room. Early rooms draw from the easy groups, later ones from the rest. */
export const ENCOUNTERS = {
  easy: [['snowmote', 'snowmote'], ['bell-wraith'], ['lamprey', 'lamprey'], ['snowmote', 'rime-hermit']],
  hard: [['frost-hound'], ['ash-mantis'], ['cairn-golem'], ['frost-hound', 'bell-wraith'], ['rime-hermit', 'ash-mantis']],
  elite: [['frost-warden'], ['thaw-serpent']],
  boss: { short: ['cairn-colossus'], full: ['glacier-regent'] },
};
