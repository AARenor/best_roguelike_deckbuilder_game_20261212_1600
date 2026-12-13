// The four staged scenes behind ?shot=combat|map|reward|end (with &seed=...). Each one plays the
// real rules forward from a fixed seed, so the same seed always gives the same frame, and the game
// draws it exactly as it draws a live run. They exist so the maker can take the entry's screenshots
// from the game's own code.

import { addCard, createRun, enterRoom, rewardCards } from './core/run.js';
import { createCombat, playCard } from './core/combat.js';

/** Builds the state for a named scene: { screen, run, combat, options, won }. */
export function stageShot(name, seedText) {
  const seed = seedText || 'rimeward';
  if (name === 'map') {
    const run = createRun(seed, 'full');
    run.relics.push('cracked-lantern', 'bell-clapper');
    enterRoom(run, run.map.startIds[1]);
    return { screen: 'map', run };
  }
  if (name === 'reward') {
    const run = createRun(seed, 'full');
    run.relics.push('warm-stone');
    enterRoom(run, run.map.startIds[0]);
    return { screen: 'reward', run, options: rewardCards(run, 3) };
  }
  if (name === 'end') {
    const run = createRun(seed, 'full');
    run.relics.push('cracked-lantern', 'hearth-coal', 'thorn-wrap');
    run.cleared = [...run.map.startIds.slice(0, 2), run.map.rows[1][0].id, run.map.rows[2][0].id];
    run.current = run.map.rows[2][0].id;
    run.stats = { fights: 9, kills: 13, damage: 214, damageTaken: 61, cardsPlayed: 46, turns: 27, upgrades: 3 };
    return { screen: 'end', run, won: true };
  }
  // The cover: a fight with three foes, a hand of five different cards, two relics and a road in view.
  // The first seed (in order) whose opening hand shows at least four different cards is used.
  let scene = null;
  for (let k = 0; k < 60 && !scene; k += 1) {
    const run = createRun(k ? `${seed}-${k}` : seed, 'full');
    run.relics.push('cracked-lantern', 'warm-stone');
    for (const id of ['ember-spite', 'chill-mark', 'iron-sleet', 'hail-volley']) addCard(run, id);
    enterRoom(run, run.map.startIds[1]);
    const combat = createCombat(run, ['bell-wraith', 'rime-hermit', 'snowmote']);
    const frost = combat.hand.findIndex((c) => c.id === 'frost-ward');
    if (frost >= 0) playCard(combat, frost, -1);
    if (new Set(combat.hand.map((c) => c.id)).size >= 4) scene = { run, combat };
  }
  scene.combat.events.length = 0;
  return { screen: 'combat', run: scene.run, combat: scene.combat };
}
