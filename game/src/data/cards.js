// The card library: every card a Tallowmere run can draw, and the starting deck.
// A card definition: id, name, cost (energy), kind ('attack' | 'skill' | 'power'), glyph (the icon drawn on
// the card), text (what the card says on screen) and effects, a list of { op, amount }.
// Ops aimed at a foe: damage, weak, vulnerable. Ops on the player: block, draw, energy, heal, ward, ember.
const CARD_LIBRARY = [
  { id: 'ember-jab', name: 'Ember Jab', cost: 1, kind: 'attack', glyph: 'spark',
    text: 'Deal 6 damage.', effects: [{ op: 'damage', amount: 6 }] },
  { id: 'wick-slash', name: 'Wick Slash', cost: 2, kind: 'attack', glyph: 'slash',
    text: 'Deal 11 damage.', effects: [{ op: 'damage', amount: 11 }] },
  { id: 'bell-toll', name: 'Bell Toll', cost: 1, kind: 'attack', glyph: 'bell',
    text: 'Deal 4 damage. Apply 2 Weak.', effects: [{ op: 'damage', amount: 4 }, { op: 'weak', amount: 2 }] },
  { id: 'smoke-kiss', name: 'Smoke Kiss', cost: 1, kind: 'attack', glyph: 'flame',
    text: 'Deal 5 damage. Draw 1 card.', effects: [{ op: 'damage', amount: 5 }, { op: 'draw', amount: 1 }] },
  { id: 'cracked-hymn', name: 'Cracked Hymn', cost: 2, kind: 'attack', glyph: 'bell',
    text: 'Deal 9 damage. Draw 1 card.', effects: [{ op: 'damage', amount: 9 }, { op: 'draw', amount: 1 }] },
  { id: 'grave-thresh', name: 'Grave Thresh', cost: 2, kind: 'attack', glyph: 'skull',
    text: 'Deal 8 damage. Apply 1 Vulnerable.', effects: [{ op: 'damage', amount: 8 }, { op: 'vulnerable', amount: 1 }] },
  { id: 'tallow-guard', name: 'Tallow Guard', cost: 1, kind: 'skill', glyph: 'shield',
    text: 'Gain 5 block.', effects: [{ op: 'block', amount: 5 }] },
  { id: 'soot-veil', name: 'Soot Veil', cost: 2, kind: 'skill', glyph: 'shield',
    text: 'Gain 11 block.', effects: [{ op: 'block', amount: 11 }] },
  { id: 'warding-chant', name: 'Warding Chant', cost: 1, kind: 'skill', glyph: 'eye',
    text: 'Gain 3 block. Draw 1 card.', effects: [{ op: 'block', amount: 3 }, { op: 'draw', amount: 1 }] },
  { id: 'hollow-step', name: 'Hollow Step', cost: 0, kind: 'skill', glyph: 'eye',
    text: 'Draw 1 card.', effects: [{ op: 'draw', amount: 1 }] },
  { id: 'lamp-oil', name: 'Lamp Oil', cost: 0, kind: 'skill', glyph: 'flame',
    text: 'Gain 1 energy.', effects: [{ op: 'energy', amount: 1 }] },
  { id: 'vulture-wax', name: 'Vulture Wax', cost: 1, kind: 'skill', glyph: 'skull',
    text: 'Apply 2 Vulnerable.', effects: [{ op: 'vulnerable', amount: 2 }] },
  { id: 'mourner-salve', name: 'Mourner Salve', cost: 1, kind: 'skill', glyph: 'heart',
    text: 'Heal 6 HP.', effects: [{ op: 'heal', amount: 6 }] },
  { id: 'candle-ward', name: 'Candle Ward', cost: 1, kind: 'power', glyph: 'eye',
    text: 'Gain 2 block at the start of each turn.', effects: [{ op: 'ward', amount: 2 }] },
  { id: 'ember-tithe', name: 'Ember Tithe', cost: 1, kind: 'power', glyph: 'flame',
    text: 'Your attacks deal 2 more damage.', effects: [{ op: 'ember', amount: 2 }] },
];

// The deck a new run starts with: ten cards, as a list of card ids.
const STARTER_DECK_IDS = [
  'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab',
  'tallow-guard', 'tallow-guard', 'tallow-guard', 'tallow-guard',
  'wick-slash', 'hollow-step',
];

const CARD_BY_ID = Object.fromEntries(CARD_LIBRARY.map((card) => [card.id, card]));

// Ops that need a chosen foe.
const FOE_OPS = new Set(['damage', 'weak', 'vulnerable']);

let nextCardUid = 1;

// A fresh copy of a card for one run's deck or pile: the same definition with its own uid.
function makeCardInstance(id) {
  const def = CARD_BY_ID[id];
  return {
    ...def,
    uid: nextCardUid++,
    effects: def.effects.map((effect) => ({ ...effect })),
  };
}

function cardNeedsFoe(card) {
  return card.effects.some((effect) => FOE_OPS.has(effect.op));
}
