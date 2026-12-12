// The rules of one fight: draw and discard piles, energy, playing a card, the foes' moves, and the end
// of the fight. This file draws nothing; the screens read the state it leaves and the events it records.
const COMBAT_HAND_SIZE = 5;
const COMBAT_MAX_ENERGY = 3;
const WEAK_DAMAGE_SHARE = 0.75;
const VULNERABLE_DAMAGE_SHARE = 1.5;

// Start a fight against the given foes. The deck is shuffled into a fresh draw pile.
function createFight(run, foeIds) {
  const fight = {
    turn: 0,
    phase: 'player',
    energy: 0,
    drawPile: run.rng.shuffle(run.deck.slice()),
    discardPile: [],
    hand: [],
    foes: foeIds.map(spawnFoe),
    you: { block: 0, ward: 0, ember: 0, hexed: 0 },
    result: null,
    events: [],
  };
  fight.you.block = relicTotal(run.relics, 'startBlock');
  beginPlayerTurn(fight, run);
  return fight;
}

// Each player turn: block lapses, the ward gives block, energy refills, the hand is drawn and the
// foes show their next moves.
function beginPlayerTurn(fight, run) {
  fight.turn += 1;
  fight.phase = 'player';
  run.stats.turns += 1;
  if (fight.turn > 1) fight.you.block = 0;
  fight.you.block += fight.you.ward;
  fight.energy = COMBAT_MAX_ENERGY + (fight.turn === 1 ? relicTotal(run.relics, 'firstTurnEnergy') : 0);
  const hexed = fight.you.hexed > 0 ? 1 : 0;
  fight.you.hexed = 0;
  drawCards(fight, run, COMBAT_HAND_SIZE + relicTotal(run.relics, 'extraDraw') - hexed);
}

// The attack bonus the player's cards get: the Ember Tithe powers plus the Brass Thimble relic.
function attackBonusOf(fight, run) {
  return fight.you.ember + relicTotal(run.relics, 'attackBonus');
}

// Draw up to n cards from the draw pile; when it runs dry, the discard pile is shuffled into it.
function drawCards(fight, run, n) {
  for (let i = 0; i < n; i++) {
    if (fight.drawPile.length === 0) {
      if (fight.discardPile.length === 0) return;
      fight.drawPile = run.rng.shuffle(fight.discardPile.splice(0));
    }
    fight.hand.push(fight.drawPile.pop());
  }
}

function canPlay(fight, card) {
  return fight.phase === 'player' && !fight.result && card.cost <= fight.energy;
}

// Play the card at hand index on the foe at foe index (when the card needs one).
// Returns { ok, reason } so the screen can say why a play did not happen.
function playCard(fight, run, handIndex, foeIndex) {
  const card = fight.hand[handIndex];
  if (!card) return { ok: false, reason: 'no such card' };
  if (fight.phase !== 'player' || fight.result) return { ok: false, reason: 'not your turn' };
  if (card.cost > fight.energy) return { ok: false, reason: 'not enough energy' };
  const foe = cardNeedsFoe(card) ? fight.foes[foeIndex] : null;
  if (cardNeedsFoe(card) && (!foe || foe.hp <= 0)) return { ok: false, reason: 'choose a foe' };

  fight.energy -= card.cost;
  fight.hand.splice(handIndex, 1);
  fight.discardPile.push(card);
  run.stats.cardsPlayed += 1;
  for (const effect of card.effects) resolveEffect(fight, run, effect, foe, foeIndex);
  checkEnd(fight, run);
  return { ok: true };
}

function resolveEffect(fight, run, effect, foe, foeIndex) {
  switch (effect.op) {
    case 'damage': {
      const base = effect.amount + attackBonusOf(fight, run);
      const amount = foe.vulnerable > 0 ? Math.floor(base * VULNERABLE_DAMAGE_SHARE) : base;
      const dealt = hitFoe(foe, amount);
      run.stats.damageDealt += dealt;
      fight.events.push({ kind: 'damage', foe: foeIndex, amount: dealt, blocked: amount - dealt });
      break;
    }
    case 'weak':
      foe.weak += effect.amount;
      fight.events.push({ kind: 'status', foe: foeIndex, text: `Weak ${effect.amount}`, color: '#c9b37a' });
      break;
    case 'vulnerable':
      foe.vulnerable += effect.amount;
      fight.events.push({ kind: 'status', foe: foeIndex, text: `Vulnerable ${effect.amount}`, color: '#e48a6a' });
      break;
    case 'block':
      fight.you.block += effect.amount;
      fight.events.push({ kind: 'block', amount: effect.amount });
      break;
    case 'draw':
      drawCards(fight, run, effect.amount);
      break;
    case 'energy':
      fight.energy += effect.amount;
      break;
    case 'heal':
      run.hp = Math.min(run.maxHp, run.hp + effect.amount);
      fight.events.push({ kind: 'heal', amount: effect.amount });
      break;
    case 'ward':
      fight.you.ward += effect.amount;
      break;
    case 'ember':
      fight.you.ember += effect.amount;
      break;
    default:
      break;
  }
}

// Damage to a foe: its block takes the blow first, and the rest comes off its HP. Returns the HP lost.
function hitFoe(foe, amount) {
  const absorbed = Math.min(foe.block, amount);
  foe.block -= absorbed;
  const through = amount - absorbed;
  foe.hp = Math.max(0, foe.hp - through);
  return through;
}

// End the player's turn: the hand is discarded, each living foe makes its move in turn, then the
// next player turn begins unless the fight is over.
function endPlayerTurn(fight, run) {
  if (fight.phase !== 'player' || fight.result) return;
  fight.phase = 'foes';
  fight.discardPile.push(...fight.hand.splice(0));
  for (let i = 0; i < fight.foes.length; i++) {
    const foe = fight.foes[i];
    if (foe.hp <= 0) continue;
    foeAct(fight, run, foe, i);
    if (fight.result) return;
  }
  beginPlayerTurn(fight, run);
  checkEnd(fight, run);
}

// One foe's move. Its block lapses at the start of its move, and its Weak and Vulnerable wear off after it.
function foeAct(fight, run, foe, index) {
  foe.block = 0;
  const move = foeIntent(foe);
  if (move.op === 'attack') {
    const damage = foeAttackValue(foe, move);
    const absorbed = Math.min(fight.you.block, damage);
    fight.you.block -= absorbed;
    const taken = damage - absorbed;
    run.hp = Math.max(0, run.hp - taken);
    fight.events.push({ kind: 'attack', foe: index, amount: taken, blocked: absorbed });
  } else if (move.op === 'guard') {
    foe.block += move.amount;
    fight.events.push({ kind: 'guard', foe: index, amount: move.amount });
  } else if (move.op === 'hex') {
    fight.you.hexed += move.amount;
    fight.events.push({ kind: 'hex', foe: index });
  }
  foe.cursor += 1;
  foe.weak = Math.max(0, foe.weak - 1);
  foe.vulnerable = Math.max(0, foe.vulnerable - 1);
  checkEnd(fight, run);
}

// The fight ends when the player's HP is gone (lost) or every foe has fallen (won).
function checkEnd(fight, run) {
  if (fight.result) return;
  if (run.hp <= 0) {
    fight.result = 'lost';
  } else if (fight.foes.every((foe) => foe.hp <= 0)) {
    fight.result = 'won';
    run.stats.foesFelled += fight.foes.length;
    const healing = relicTotal(run.relics, 'healOnWin');
    if (healing > 0) run.hp = Math.min(run.maxHp, run.hp + healing);
  }
}

// The number a foe's attack will show as its intent, after its own Weak.
function intentNumber(foe) {
  const move = foeIntent(foe);
  return move.op === 'attack' ? foeAttackValue(foe, move) : move.amount;
}
