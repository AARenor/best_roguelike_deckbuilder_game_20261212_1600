// The rules of one fight: the draw, hand and discard piles, energy, playing a card, damage and Block,
// statuses (Weak and Vulnerable count down in turns, Burn ticks and fades), the enemies' fixed move
// patterns, and the win and loss checks. The fight never touches the screen; it records what
// happened in `events` for the view to animate, and the caller decides what a win or loss leads to.

import { CARD_DEFS, effectsOf } from '../data/cards.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { heal } from './run.js';

export const HAND_LIMIT = 10;
const OPENING_HAND = 5;

/** Starts a fight against the enemy ids in `enemyIds`, using the run's deck and relics. */
export function createCombat(run, enemyIds) {
  const enemies = enemyIds.map((id, index) => {
    const def = ENEMY_DEFS[id];
    return {
      index,
      id,
      name: def.name,
      hp: def.hp,
      maxHp: def.hp,
      block: 0,
      str: 0,
      statuses: { weak: 0, vulnerable: 0, burn: 0 },
      burnBonus: 0,
      step: 0,
      intent: def.moves[def.pattern[0]],
      dead: false,
      boss: !!def.boss,
    };
  });
  const relics = new Set(run.relics);
  const player = {
    block: relics.has('cairn-ring') ? 6 : 0,
    energy: 0,
    maxEnergy: relics.has('gilded-ledger') ? 4 : 3,
    str: relics.has('cracked-lantern') ? 1 : 0,
    statuses: { weak: 0, vulnerable: 0, burn: 0 },
    powers: [],
  };
  const combat = {
    run,
    enemies,
    player,
    draw: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaust: [],
    turn: 0,
    phase: 'player',
    queue: [],
    selected: null,
    firstAttackDone: false,
    events: [],
    result: null,
  };
  startPlayerTurn(combat, true);
  return combat;
}

/** Every enemy still standing, in its place order. */
export function aliveEnemies(combat) {
  return combat.enemies.filter((e) => !e.dead);
}

/** Playing a card: cost, targeting, effects in order, and the card's pile. Returns {ok, reason}. */
export function playCard(combat, handIndex, targetIndex) {
  if (combat.phase !== 'player') return { ok: false, reason: 'not your turn' };
  const card = combat.hand[handIndex];
  if (!card) return { ok: false, reason: 'no card' };
  const def = CARD_DEFS[card.id];
  if (def.cost > combat.player.energy) {
    combat.events.push({ type: 'refuse', what: 'energy' });
    return { ok: false, reason: 'energy' };
  }
  let target = null;
  if (def.target === 'enemy') {
    target = combat.enemies[targetIndex];
    if (!target || target.dead) return { ok: false, reason: 'target' };
  }
  combat.player.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  if (def.exhaust) combat.exhaust.push(card);
  else combat.discard.push(card);
  combat.run.stats.cardsPlayed += 1;
  combat.events.push({ type: 'play', card: card.id, uid: card.uid, target: target ? target.index : -1 });

  for (const effect of effectsOf(card)) {
    if (effect.op === 'damage') {
      const targets = def.target === 'all' ? aliveEnemies(combat) : [target];
      for (const t of targets) {
        if (t.dead) continue;
        const base = effect.fromBlock ? combat.player.block + effect.n : effect.n;
        hitEnemyAsPlayer(combat, t, base, !!effect.pierce);
        if (!combat.firstAttackDone && combat.run.relics.includes('sleet-charm')) {
          combat.firstAttackDone = true;
          applyStatus(combat, t, 'weak', 1, true);
        }
      }
    } else if (effect.op === 'block') {
      combat.player.block += effect.n;
      combat.events.push({ type: 'gain', who: 'player', what: 'block', n: effect.n });
    } else if (effect.op === 'draw') {
      drawCards(combat, effect.n);
    } else if (effect.op === 'energy') {
      combat.player.energy += effect.n;
      combat.events.push({ type: 'gain', who: 'player', what: 'energy', n: effect.n });
    } else if (effect.op === 'heal') {
      const gained = heal(combat.run, effect.n);
      combat.events.push({ type: 'gain', who: 'player', what: 'heal', n: gained });
    } else if (effect.op === 'strength') {
      combat.player.str += effect.n;
      combat.events.push({ type: 'gain', who: 'player', what: 'strength', n: effect.n });
    } else if (effect.op === 'status') {
      const list = effect.target === 'all' || def.target === 'all' ? aliveEnemies(combat) : [target];
      for (const t of list) applyStatus(combat, t, effect.status, effect.n, true);
    } else if (effect.op === 'power') {
      combat.player.powers.push({ id: effect.id, n: effect.n });
      combat.events.push({ type: 'gain', who: 'player', what: 'power', n: effect.n, id: effect.id });
    }
    if (combat.phase !== 'player') break;
  }
  checkEnd(combat);
  return { ok: true };
}

/** The player's attack hits an enemy: the player's Strength and Weak, the enemy's Vulnerable and Block. */
function hitEnemyAsPlayer(combat, enemy, base, pierce) {
  let dmg = base + combat.player.str;
  if (combat.player.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, Math.floor(dmg));
  const absorbed = pierce ? 0 : Math.min(enemy.block, dmg);
  enemy.block -= absorbed;
  const lost = Math.min(enemy.hp, dmg - absorbed);
  enemy.hp -= lost;
  combat.run.stats.damage += lost;
  combat.events.push({ type: 'hit', who: 'enemy', index: enemy.index, amount: lost, blocked: absorbed, pierce });
  if (enemy.hp <= 0 && !enemy.dead) killEnemy(combat, enemy);
}

/** An enemy's attack hits the player: its Strength and the player's Block; the player's Weak and Vulnerable; Second Breath and Thorn Wrap. */
function hitPlayerAsEnemy(combat, enemy, base) {
  const player = combat.player;
  let dmg = base + enemy.str;
  if (enemy.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (player.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, Math.floor(dmg));
  const absorbed = Math.min(player.block, dmg);
  player.block -= absorbed;
  let lost = dmg - absorbed;
  const run = combat.run;
  if (lost > 0 && run.hp - lost <= 0 && run.relics.includes('second-breath') && !run.secondBreathUsed) {
    run.secondBreathUsed = true;
    run.hp = 10;
    lost = 0;
    combat.events.push({ type: 'saved', who: 'player' });
  } else {
    run.hp -= lost;
    run.stats.damageTaken = (run.stats.damageTaken ?? 0) + lost;
  }
  combat.events.push({ type: 'hit', who: 'player', index: enemy.index, amount: lost, blocked: absorbed, pierce: false });
  if (dmg > 0 && run.relics.includes('thorn-wrap') && !enemy.dead) {
    enemy.hp -= 2;
    combat.events.push({ type: 'hit', who: 'enemy', index: enemy.index, amount: 2, blocked: 0, pierce: true, thorn: true });
    if (enemy.hp <= 0) killEnemy(combat, enemy);
  }
  if (run.hp <= 0) {
    run.hp = 0;
    combat.phase = 'lost';
    combat.result = 'lost';
    combat.events.push({ type: 'lose' });
  }
}

function killEnemy(combat, enemy) {
  combat.run.stats.kills += 1;
  enemy.dead = true;
  enemy.hp = 0;
  enemy.block = 0;
  combat.events.push({ type: 'die', index: enemy.index, boss: enemy.boss });
}

/** Applies a status to an enemy or to the player. Burn stacks are its damage per turn; the player's own Burn comes from enemies. */
export function applyStatus(combat, target, status, n, fromPlayer) {
  const isPlayer = target === combat.player;
  const lamp = fromPlayer && combat.run.relics.includes('ember-lamp');
  if (status === 'burn') {
    target.statuses.burn += n;
    if (lamp && !isPlayer) target.burnBonus = 2;
  } else {
    target.statuses[status] = (target.statuses[status] ?? 0) + n;
  }
  combat.events.push({ type: 'status', who: isPlayer ? 'player' : 'enemy', index: isPlayer ? -1 : target.index, status, n });
}

/** Draws n cards; the discard pile is shuffled back in when the draw pile runs out. */
export function drawCards(combat, n) {
  let drawn = 0;
  for (let i = 0; i < n; i += 1) {
    if (combat.hand.length >= HAND_LIMIT) break;
    if (combat.draw.length === 0) {
      if (combat.discard.length === 0) break;
      combat.draw = combat.run.rng.shuffle(combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.draw.pop());
    drawn += 1;
  }
  if (drawn) combat.events.push({ type: 'draw', n: drawn });
  return drawn;
}

/** Starts the player's turn: Block resets (Warm Stone keeps up to 3), powers act, energy refills, the hand is drawn. */
export function startPlayerTurn(combat, first = false) {
  const player = combat.player;
  combat.turn += 1;
  combat.run.stats.turns += 1;
  combat.phase = 'player';
  const keep = combat.run.relics.includes('warm-stone') ? 3 : 0;
  player.block = Math.min(player.block, keep);
  player.energy = player.maxEnergy;
  for (const power of player.powers) {
    if (power.id === 'glacier-heart') {
      player.block += power.n;
      combat.events.push({ type: 'gain', who: 'player', what: 'block', n: power.n });
    } else if (power.id === 'frost-engine') {
      for (const enemy of aliveEnemies(combat)) hitEnemyAsPlayer(combat, enemy, power.n, false);
    }
  }
  const extra = combat.run.relics.includes('bell-clapper') ? 1 : 0;
  drawCards(combat, OPENING_HAND + extra);
  combat.events.push({ type: 'turn', n: combat.turn, first });
  checkEnd(combat);
}

/** Ends the player's turn: the hand is discarded, the player's Weak and Vulnerable count down, Burn ticks, then the enemies act. */
export function endPlayerTurn(combat) {
  if (combat.phase !== 'player') return false;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  combat.selected = null;
  countDown(combat.player);
  tickBurn(combat, combat.player);
  if (combat.phase !== 'player') return true;
  combat.phase = 'enemy';
  combat.queue = aliveEnemies(combat).map((e) => e.index);
  return true;
}

function countDown(entity) {
  for (const key of ['weak', 'vulnerable']) {
    if (entity.statuses[key] > 0) entity.statuses[key] -= 1;
  }
}

/** Burn deals its stacks as damage (ignoring Block) and fades by one each turn. */
function tickBurn(combat, entity) {
  const stacks = entity.statuses.burn;
  if (stacks <= 0) return;
  const dmg = stacks + (entity.burnBonus ?? 0);
  if (entity === combat.player) {
    combat.run.hp -= dmg;
    combat.run.stats.damageTaken = (combat.run.stats.damageTaken ?? 0) + dmg;
    combat.events.push({ type: 'burn', who: 'player', index: -1, amount: dmg });
    if (combat.run.hp <= 0) {
      combat.run.hp = 0;
      combat.phase = 'lost';
      combat.result = 'lost';
      combat.events.push({ type: 'lose' });
    }
  } else {
    entity.hp -= dmg;
    combat.events.push({ type: 'burn', who: 'enemy', index: entity.index, amount: dmg });
    if (entity.hp <= 0 && !entity.dead) killEnemy(combat, entity);
  }
  entity.statuses.burn = stacks - 1;
}

/** Runs the next enemy in the queue: its Burn, its move, its countdowns, then its next intent. Returns false when the queue is empty. */
export function enemyStep(combat) {
  if (combat.phase !== 'enemy') return false;
  while (combat.queue.length) {
    const enemy = combat.enemies[combat.queue.shift()];
    if (enemy.dead) continue;
    enemy.block = 0;
    tickBurn(combat, enemy);
    if (combat.phase !== 'enemy') return true;
    if (enemy.dead) continue;
    actMove(combat, enemy, enemy.intent);
    if (combat.phase !== 'enemy') return true;
    countDown(enemy);
    advanceIntent(enemy);
    checkEnd(combat);
    return true;
  }
  if (combat.phase === 'enemy') startPlayerTurn(combat);
  return combat.phase !== 'lost' && combat.phase !== 'won';
}

function actMove(combat, enemy, move) {
  if (move.k === 'atk') {
    for (let i = 0; i < (move.times ?? 1); i += 1) {
      if (combat.phase !== 'enemy') break;
      hitPlayerAsEnemy(combat, enemy, move.n);
    }
    if (move.apply && combat.phase === 'enemy') applyStatus(combat, combat.player, move.apply.status, move.apply.n, false);
  } else if (move.k === 'blk') {
    enemy.block += move.n;
    combat.events.push({ type: 'gain', who: 'enemy', index: enemy.index, what: 'block', n: move.n });
  } else if (move.k === 'buff') {
    enemy.str += move.n;
    combat.events.push({ type: 'gain', who: 'enemy', index: enemy.index, what: 'strength', n: move.n });
  } else if (move.k === 'apply') {
    applyStatus(combat, combat.player, move.status, move.n, false);
  }
}

/** Moves an enemy to its next pattern slot, switching a boss to its second phase at half HP. */
export function advanceIntent(enemy) {
  const def = ENEMY_DEFS[enemy.id];
  const phase2 = def.phase2 && enemy.hp <= enemy.maxHp / 2;
  const source = phase2 ? def.phase2 : def;
  enemy.step = (enemy.step + 1) % source.pattern.length;
  enemy.intent = source.moves[source.pattern[enemy.step]];
}

/** The damage an enemy's next intent would deal to the player right now, after Strength, Weak, Vulnerable and Block. */
export function incomingFor(combat, enemy) {
  if (enemy.dead || enemy.intent.k !== 'atk') return 0;
  let dmg = enemy.intent.n + enemy.str;
  if (enemy.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (combat.player.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, Math.floor(dmg)) * (enemy.intent.times ?? 1);
}

/** Total damage the player would take this enemy turn, and how much Block would soak it. */
export function incomingTotal(combat) {
  return aliveEnemies(combat).reduce((sum, e) => sum + incomingFor(combat, e), 0);
}

/** Ends a fight the moment its last enemy falls. */
function checkEnd(combat) {
  if (combat.phase === 'lost' || combat.phase === 'won') return;
  if (combat.enemies.every((e) => e.dead)) {
    combat.phase = 'won';
    combat.result = 'won';
    combat.run.stats.fights += 1;
    combat.events.push({ type: 'win' });
  }
}

/** Plays a card from the hand as a selection (the view's first click) without spending anything. */
export function selectCard(combat, handIndex) {
  combat.selected = combat.hand[handIndex] ? handIndex : null;
  return combat.selected;
}
