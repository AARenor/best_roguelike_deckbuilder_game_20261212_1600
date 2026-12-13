// The run: the player's HP, deck, relics and place on the road, and everything decided between
// fights (which room next, what a fight pays, what a rest does). A run is seeded, so the same seed
// gives the same road and the same rewards.

import { STARTER_DECK, REWARD_POOL, CARD_DEFS } from '../data/cards.js';
import { ENEMY_DEFS, ENCOUNTERS } from '../data/enemies.js';
import { RELIC_IDS, RELIC_DEFS } from '../data/relics.js';
import { createRng } from './rng.js';
import { buildMap } from './map.js';

/** Length of a run: the short pass is three rooms and a boss (about two minutes); the full pass is ten rooms and a boss. */
export const RUN_LENGTHS = {
  short: { label: 'Short Pass', rows: 2, blurb: '2 rooms and a boss. A quick run, about two minutes.' },
  full: { label: 'Full Pass', rows: 10, blurb: '10 rooms, elites, rests and the Glacier Regent.' },
};

const MAX_HP = 80;

/** Starts a run from a seed text and a length name ('short' or 'full'). */
export function createRun(seedText, length) {
  const rng = createRng(`${seedText}|${length}`);
  const config = RUN_LENGTHS[length] ?? RUN_LENGTHS.short;
  let uid = 0;
  const run = {
    seed: seedText,
    length,
    lengthLabel: config.label,
    rng,
    map: buildMap(rng, config.rows),
    hp: MAX_HP,
    maxHp: MAX_HP,
    deck: [],
    relics: [],
    current: null,
    cleared: [],
    secondBreathUsed: false,
    stats: { fights: 0, kills: 0, damage: 0, cardsPlayed: 0, turns: 0, upgrades: 0 },
    nextUid: () => {
      uid += 1;
      return uid;
    },
    finished: null,
  };
  for (const id of STARTER_DECK) addCard(run, id);
  return run;
}

/** Adds a fresh copy of a card to the deck and returns its instance. */
export function addCard(run, id) {
  const card = { uid: run.nextUid(), id, up: false };
  run.deck.push(card);
  return card;
}

/** Upgrades one card in the deck, if it has an upgrade and is not already upgraded. */
export function upgradeCard(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || card.up || !CARD_DEFS[card.id].up) return false;
  card.up = true;
  run.stats.upgrades += 1;
  return true;
}

/** Rooms the player may enter next. Before the first room, the first row; after that, the links of the room just entered. */
export function reachableRooms(run) {
  if (run.finished) return [];
  if (run.current === null) return run.map.startIds.map((id) => run.map.byId[id]);
  return run.map.byId[run.current].next.map((id) => run.map.byId[id]);
}

/** The enemy ids a room fields: fights draw from easy then hard groups, elites from the elite groups, the boss from its own. */
export function encounterFor(run, room) {
  const rng = run.rng;
  if (room.type === 'boss') return ENCOUNTERS.boss[run.length] ? [...ENCOUNTERS.boss[run.length]] : ['cairn-colossus'];
  if (room.type === 'elite') return [...rng.pick(ENCOUNTERS.elite)];
  const group = room.row < 2 ? ENCOUNTERS.easy : rng.next() < 0.5 ? ENCOUNTERS.easy : ENCOUNTERS.hard;
  return [...rng.pick(group)];
}

/** Three distinct card ids a reward offers, drawn from the reward pool. */
export function rewardCards(run, count = 3) {
  return run.rng.shuffle(REWARD_POOL).slice(0, count);
}

/** Relics the run does not own yet, drawn at random. */
export function rewardRelics(run, count = 2) {
  const owned = new Set(run.relics);
  return run.rng.shuffle(RELIC_IDS.filter((id) => !owned.has(id))).slice(0, count);
}

/** Heals the player, never above the maximum. Returns the HP actually gained. */
export function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

/** Marks a room as visited, moves the player into it and returns the room. */
export function enterRoom(run, roomId) {
  run.current = roomId;
  run.cleared.push(roomId);
  return run.map.byId[roomId];
}

/** The name of a room's type, for the road and the map. */
export function roomLabel(room) {
  const names = { fight: 'Skirmish', elite: 'Elite', rest: 'Rest Candle', treasure: 'Relic Cache', boss: 'Boss' };
  return names[room.type] ?? 'Room';
}

/** Name of an enemy definition, for panels and logs. */
export function enemyName(id) {
  return ENEMY_DEFS[id]?.name ?? id;
}

/** Name of a relic definition. */
export function relicName(id) {
  return RELIC_DEFS[id]?.name ?? id;
}
