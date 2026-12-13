// Relics are passive charms a run keeps. The combat rules read a relic's id where it applies
// (combat start, turn start, an attack landing, a fight won, a lethal hit). `text` is shown on the
// relic panel and in the reward choice.

export const RELIC_DEFS = {
  'cracked-lantern': { name: 'Cracked Lantern', text: 'Start each fight with 1 Strength.' },
  'bell-clapper': { name: 'Bell Clapper', text: 'Draw 1 extra card each turn.' },
  'warm-stone': { name: 'Warm Stone', text: 'Up to 3 Block carries over from your last turn.' },
  'sleet-charm': { name: 'Sleet Charm', text: 'The first attack of each fight also applies 1 Weak.' },
  'hearth-coal': { name: 'Hearth Coal', text: 'Heal 4 HP after each fight you win.' },
  'second-breath': { name: 'Second Breath', text: 'Once per run, a lethal hit leaves you at 10 HP.' },
  'gilded-ledger': { name: 'Gilded Ledger', text: 'Gain 1 extra energy each turn.' },
  'cairn-ring': { name: 'Cairn Ring', text: 'Start each fight with 6 Block.' },
  'thorn-wrap': { name: 'Thorn Wrap', text: 'Any foe that hits you takes 2 damage.' },
  'ember-lamp': { name: 'Ember Lamp', text: 'Burn you apply deals 2 more damage each turn.' },
};

/** Every relic id, in a stable order, so a seeded draw is the same on every run. */
export const RELIC_IDS = Object.keys(RELIC_DEFS);
