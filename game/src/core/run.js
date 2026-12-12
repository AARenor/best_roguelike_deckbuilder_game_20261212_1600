// One run: the map, the player's HP, deck and relics, and which rooms are cleared. A run ends when
// the player's HP reaches 0 or the Wick Warden falls.
const RUN_START_HP = 72;
const REST_HEAL_SHARE = 0.3;

function createRun(seed) {
  const rng = makeRandom(seed);
  return {
    seed,
    rng,
    map: generateMap(rng),
    current: null,
    cleared: [],
    hp: RUN_START_HP,
    maxHp: RUN_START_HP,
    deck: STARTER_DECK_IDS.map(makeCardInstance),
    relics: [],
    stats: { rooms: 0, turns: 0, cardsPlayed: 0, damageDealt: 0, foesFelled: 0 },
    outcome: null,
  };
}

// The rooms the player may enter next.
function openRooms(run) {
  if (!run.current) return run.map.rows[0];
  const here = run.map.byId[run.current];
  return here.next.map((id) => run.map.byId[id]).filter((room) => !run.cleared.includes(room.id));
}

// Where the player stands on the map: the room they are in, the floor number shown on screen.
function floorLabel(run) {
  if (!run.current) return 'Before floor 1';
  const room = run.map.byId[run.current];
  return room.kind === 'boss' ? 'The Warden' : `Floor ${room.floor + 1} of ${MAP_FLOORS}`;
}

// Mark a room as entered and cleared once the player has won it or rested in it.
function clearRoom(run, roomId) {
  run.current = roomId;
  run.cleared.push(roomId);
  run.stats.rooms += 1;
}

// Resting heals a share of the maximum HP.
function restAt(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * REST_HEAL_SHARE));
}

// Three distinct cards to choose from after a room is won.
function cardChoices(run) {
  const pool = CARD_LIBRARY.filter((card) => card.id !== 'hollow-step');
  return run.rng.shuffle(pool.slice()).slice(0, 3).map((card) => card.id);
}

// Two relics the run does not hold yet, for an elite's reward.
function relicChoices(run) {
  const pool = RELIC_LIBRARY.filter((relic) => !run.relics.includes(relic.id));
  return run.rng.shuffle(pool.slice()).slice(0, 2).map((relic) => relic.id);
}
