// Card definitions for Rimeward. A card's effects are a list of small operations the combat rules
// run in order: damage, block, draw, energy, status, strength, heal and power. A card's text is
// written from its effects, so the words on a card always match what it does.
// `up` holds the effects of the upgraded card; upgrading (at a rest stop) adds a "+" to the name.

export const CARD_DEFS = {
  'ice-lance': {
    name: 'Ice Lance', cost: 1, type: 'attack', target: 'enemy', icon: 'spear',
    effects: [{ op: 'damage', n: 6 }],
    up: [{ op: 'damage', n: 9 }],
  },
  'hail-volley': {
    name: 'Hail Volley', cost: 1, type: 'attack', target: 'all', icon: 'hail',
    effects: [{ op: 'damage', n: 4 }],
    up: [{ op: 'damage', n: 6 }],
  },
  rimebite: {
    name: 'Rimebite', cost: 2, type: 'attack', target: 'enemy', icon: 'fang',
    effects: [{ op: 'damage', n: 10 }],
    up: [{ op: 'damage', n: 13 }],
  },
  'twin-hook': {
    name: 'Twin Hook', cost: 1, type: 'attack', target: 'enemy', icon: 'hook',
    effects: [{ op: 'damage', n: 3 }, { op: 'damage', n: 3 }],
    up: [{ op: 'damage', n: 4 }, { op: 'damage', n: 4 }],
    text: 'Deal {n} damage twice.',
  },
  'cairn-cleave': {
    name: 'Cairn Cleave', cost: 2, type: 'attack', target: 'all', icon: 'axe',
    effects: [{ op: 'damage', n: 9 }],
    up: [{ op: 'damage', n: 12 }],
  },
  'ember-spite': {
    name: 'Ember Spite', cost: 1, type: 'attack', target: 'enemy', icon: 'flame',
    effects: [{ op: 'damage', n: 5 }, { op: 'status', target: 'enemy', status: 'burn', n: 3 }],
    up: [{ op: 'damage', n: 6 }, { op: 'status', target: 'enemy', status: 'burn', n: 5 }],
  },
  shatterstep: {
    name: 'Shatterstep', cost: 1, type: 'attack', target: 'enemy', icon: 'shard',
    effects: [{ op: 'damage', n: 4, pierce: true }],
    up: [{ op: 'damage', n: 6, pierce: true }],
    text: 'Deal {n} damage that ignores Block.',
  },
  'ward-bash': {
    name: 'Ward Bash', cost: 1, type: 'attack', target: 'enemy', icon: 'bash',
    effects: [{ op: 'damage', n: 0, fromBlock: true }],
    up: [{ op: 'damage', n: 3, fromBlock: true }],
    text: 'Deal damage equal to your Block.',
  },
  avalanche: {
    name: 'Avalanche', cost: 3, type: 'attack', target: 'all', icon: 'boulder',
    effects: [{ op: 'damage', n: 16 }],
    up: [{ op: 'damage', n: 22 }],
  },
  'last-ember': {
    name: 'Last Ember', cost: 0, type: 'attack', target: 'enemy', icon: 'spark', exhaust: true,
    effects: [{ op: 'damage', n: 12 }],
    up: [{ op: 'damage', n: 16 }],
    text: 'Deal {n} damage. Exhaust.',
  },
  'frost-ward': {
    name: 'Frost Ward', cost: 1, type: 'skill', target: 'self', icon: 'shield',
    effects: [{ op: 'block', n: 5 }],
    up: [{ op: 'block', n: 8 }],
  },
  'warm-hands': {
    name: 'Warm Hands', cost: 0, type: 'skill', target: 'self', icon: 'hand',
    effects: [{ op: 'draw', n: 1 }],
    up: [{ op: 'draw', n: 2 }],
  },
  'hot-broth': {
    name: 'Hot Broth', cost: 1, type: 'skill', target: 'self', icon: 'bowl',
    effects: [{ op: 'heal', n: 5 }],
    up: [{ op: 'heal', n: 7 }],
  },
  'ember-cache': {
    name: 'Ember Cache', cost: 0, type: 'skill', target: 'self', icon: 'coal',
    effects: [{ op: 'energy', n: 1 }],
    up: [{ op: 'energy', n: 2 }],
  },
  'chill-mark': {
    name: 'Chill Mark', cost: 1, type: 'skill', target: 'enemy', icon: 'rune',
    effects: [{ op: 'status', target: 'enemy', status: 'vulnerable', n: 2 }],
    up: [{ op: 'status', target: 'enemy', status: 'vulnerable', n: 3 }],
  },
  'numbing-frost': {
    name: 'Numbing Frost', cost: 1, type: 'skill', target: 'enemy', icon: 'snow',
    effects: [{ op: 'status', target: 'enemy', status: 'weak', n: 2 }],
    up: [{ op: 'status', target: 'enemy', status: 'weak', n: 3 }],
  },
  'iron-sleet': {
    name: 'Iron Sleet', cost: 2, type: 'skill', target: 'self', icon: 'wall',
    effects: [{ op: 'block', n: 9 }],
    up: [{ op: 'block', n: 12 }],
  },
  'stoke-furnace': {
    name: 'Stoke the Furnace', cost: 1, type: 'skill', target: 'self', icon: 'bellows',
    effects: [{ op: 'strength', n: 1 }],
    up: [{ op: 'strength', n: 2 }],
  },
  'sear-ritual': {
    name: 'Sear Ritual', cost: 1, type: 'skill', target: 'all', icon: 'brand',
    effects: [{ op: 'status', target: 'enemy', status: 'burn', n: 4 }],
    up: [{ op: 'status', target: 'enemy', status: 'burn', n: 6 }],
    text: 'Apply {n} Burn to every foe.',
  },
  'scout-pass': {
    name: 'Scout the Pass', cost: 1, type: 'skill', target: 'self', icon: 'eye',
    effects: [{ op: 'draw', n: 2 }],
    up: [{ op: 'draw', n: 3 }],
  },
  'glacier-heart': {
    name: 'Glacier Heart', cost: 2, type: 'power', target: 'self', icon: 'heart',
    effects: [{ op: 'power', id: 'glacier-heart', n: 2 }],
    up: [{ op: 'power', id: 'glacier-heart', n: 3 }],
    text: 'At the start of each turn, gain {n} Block.',
  },
  'frost-engine': {
    name: 'Frost Engine', cost: 2, type: 'power', target: 'self', icon: 'gear',
    effects: [{ op: 'power', id: 'frost-engine', n: 2 }],
    up: [{ op: 'power', id: 'frost-engine', n: 3 }],
    text: 'At the start of each turn, deal {n} damage to every foe.',
  },
};

/** The ten cards every run starts with. */
export const STARTER_DECK = [
  'ice-lance', 'ice-lance', 'ice-lance', 'ice-lance',
  'frost-ward', 'frost-ward', 'frost-ward', 'frost-ward',
  'warm-hands', 'warm-hands',
];

/** Cards a reward may offer: every card that is not a starter card. */
export const REWARD_POOL = Object.keys(CARD_DEFS);

/** The effects a card instance plays with: its upgraded list once it is upgraded. */
export function effectsOf(card) {
  const def = CARD_DEFS[card.id];
  return card.up && def.up ? def.up : def.effects;
}

/** The card's name, with a plus once it is upgraded. */
export function nameOf(card) {
  return CARD_DEFS[card.id].name + (card.up ? '+' : '');
}

/** The card's rules text, generated from its effects unless the definition gives its own text. */
export function textOf(card) {
  const def = CARD_DEFS[card.id];
  const effects = effectsOf(card);
  if (def.text) {
    const n = effects.find((e) => e.op === 'power' || e.op === 'status' || e.op === 'damage')?.n ?? 0;
    return def.text.replace('{n}', String(n));
  }
  const parts = [];
  for (const e of effects) {
    if (e.op === 'damage') parts.push(e.fromBlock ? `Deal damage equal to your Block${e.n ? ` +${e.n}` : ''}.` : `Deal ${e.n} damage${def.target === 'all' ? ' to every foe' : ''}.`);
    else if (e.op === 'block') parts.push(`Gain ${e.n} Block.`);
    else if (e.op === 'draw') parts.push(`Draw ${e.n}.`);
    else if (e.op === 'energy') parts.push(`Gain ${e.n} energy.`);
    else if (e.op === 'heal') parts.push(`Heal ${e.n}.`);
    else if (e.op === 'strength') parts.push(`Gain ${e.n} Strength.`);
    else if (e.op === 'status') parts.push(`Apply ${e.n} ${capital(e.status)}.`);
  }
  if (def.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

function capital(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** What a card face shows: name, cost, type label, art symbol and rules text. */
export function cardView(card) {
  const def = CARD_DEFS[card.id];
  const label = def.type === 'attack' ? 'ATTACK' : def.type === 'power' ? 'POWER' : 'SKILL';
  return {
    name: nameOf(card),
    cost: def.cost,
    type: def.type,
    typeLabel: label,
    icon: def.icon,
    text: textOf(card),
  };
}
