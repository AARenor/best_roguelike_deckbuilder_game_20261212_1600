// The relics: small permanent rules a run keeps once it wins them from an elite foe.
// Each relic has one hook the combat rules read: startBlock, firstTurnEnergy, extraDraw, attackBonus, healOnWin.
const RELIC_LIBRARY = [
  { id: 'cracked-bell', name: 'Cracked Bell', hook: 'startBlock', amount: 4,
    text: 'Start each fight with 4 block.' },
  { id: 'spare-wick', name: 'Spare Wick', hook: 'firstTurnEnergy', amount: 1,
    text: 'Gain 1 extra energy on the first turn of each fight.' },
  { id: 'hollow-ring', name: 'Hollow Ring', hook: 'extraDraw', amount: 1,
    text: 'Draw 1 extra card each turn.' },
  { id: 'brass-thimble', name: 'Brass Thimble', hook: 'attackBonus', amount: 1,
    text: 'Your attacks deal 1 more damage.' },
  { id: 'iron-censer', name: 'Iron Censer', hook: 'healOnWin', amount: 4,
    text: 'Heal 4 HP after each room you win.' },
];

const RELIC_BY_ID = Object.fromEntries(RELIC_LIBRARY.map((relic) => [relic.id, relic]));

// The sum of one hook's amounts across the relics a run holds.
function relicTotal(relicIds, hook) {
  let total = 0;
  for (const id of relicIds) {
    const relic = RELIC_BY_ID[id];
    if (relic && relic.hook === hook) total += relic.amount;
  }
  return total;
}
