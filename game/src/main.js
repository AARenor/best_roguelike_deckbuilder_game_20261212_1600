// Rimeward's entry point: the screen state machine (title, road, fight, card reward, relic,
// rest candle, forge, end of run), mouse and keyboard input, the bridge from the rules' events to
// the feedback effects, and the frame loop. The rules live in core/, the drawing in render/.
// ?shot=combat|map|reward|end&seed=N stages a fixed scene for the maker's screenshots.

import { CARD_DEFS } from './data/cards.js';
import { createRun, enterRoom, encounterFor, rewardCards, rewardRelics, heal, addCard, upgradeCard } from './core/run.js';
import { createCombat, playCard, endPlayerTurn, enemyStep, aliveEnemies } from './core/combat.js';
import { createFx, floatText, banner, burst, shake, updateFx, drawFx } from './render/fx.js';
import { drawBackdrop, drawTitle, drawCardReward, drawRelicReward, drawRest, drawForge, drawEnd } from './render/screens.js';
import { drawCombat, combatTarget, enemySlots } from './render/combatView.js';
import { drawMap, mapTarget } from './render/mapView.js';
import { stageShot } from './shots.js';

const WIDTH = 1280;
const HEIGHT = 720;
const ENEMY_STEP_SECONDS = 0.6;
const FIGHT_END_SECONDS = 1.1;
const PLAYER_POINT = { x: 146, y: 412 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = params.get('seed') || 'rimeward';

const state = {
  screen: 'title',
  seed: newSeed(),
  length: 'short',
  run: null,
  combat: null,
  room: null,
  fx: createFx(),
  t: 0,
  mouse: { x: -1, y: -1 },
  buttons: [],
  hover: null,
  hoverFoe: -1,
  selected: null,
  enemyTimer: 0,
  fightEndTimer: -1,
  rewardOptions: [],
  relicOptions: [],
  pendingRelic: false,
  won: false,
};
window.rimeward = { state };

/** A short seed for a new run, shown on the title and at the end. */
function newSeed() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function startRun(length) {
  state.length = length;
  state.run = createRun(state.seed, length);
  state.seed = newSeed();
  state.combat = null;
  state.selected = null;
  state.screen = 'map';
}

/** Enters a room the player picked on the road and starts what it holds. */
function onRoom(roomId) {
  const room = enterRoom(state.run, roomId);
  state.room = room;
  if (room.type === 'rest') {
    state.screen = 'rest';
  } else if (room.type === 'treasure') {
    state.relicOptions = rewardRelics(state.run, 2);
    state.screen = 'relic';
  } else {
    startFight(encounterFor(state.run, room));
  }
}

function startFight(enemyIds) {
  state.combat = createCombat(state.run, enemyIds);
  state.screen = 'combat';
  state.selected = null;
  state.hoverFoe = -1;
  state.enemyTimer = 0;
  state.fightEndTimer = -1;
}

/** Called when the fight ends: a win pays a card (and a relic from elites), a loss ends the run. */
function fightEnded() {
  const combat = state.combat;
  const run = state.run;
  if (combat.result === 'lost') {
    run.finished = 'lost';
    state.won = false;
    state.screen = 'end';
    return;
  }
  if (run.relics.includes('hearth-coal')) heal(run, 4);
  if (state.room.type === 'boss') {
    run.finished = 'won';
    state.won = true;
    state.screen = 'end';
    return;
  }
  state.rewardOptions = rewardCards(run, 3);
  state.pendingRelic = state.room.type === 'elite';
  state.screen = 'reward';
}

/** After a card reward: an elite then pays a relic; everything else returns to the road. */
function afterReward() {
  if (state.pendingRelic) {
    state.relicOptions = rewardRelics(state.run, 2);
    state.pendingRelic = false;
    state.screen = 'relic';
  } else {
    state.screen = 'map';
  }
}

function enemyPoint(index) {
  const slot = enemySlots(state.combat).find((s) => s.index === index);
  return slot ? { x: slot.x, y: slot.y - slot.size * 0.1, size: slot.size } : { x: 650, y: 230, size: 120 };
}

/** Turns the rules' events into floating numbers, sparks, banners and shake. */
function drainEvents() {
  const combat = state.combat;
  const fx = state.fx;
  for (const ev of combat.events) {
    if (ev.type === 'hit') {
      if (ev.who === 'enemy') {
        const enemy = combat.enemies[ev.index];
        if (enemy) enemy.flash = 1;
        const p = enemyPoint(ev.index);
        if (ev.amount > 0) {
          floatText(fx, p.x, p.y, `-${ev.amount}`, '#ffb3a8', 40);
          burst(fx, p.x, p.y, ev.thorn ? '#ffd166' : '#ff8a3d', 16);
          if (ev.amount >= 12) banner(fx, 'HEAVY BLOW!', '#ffd166', 1.1);
        }
        if (ev.blocked > 0) floatText(fx, p.x + 40, p.y - 40, `Blocked ${ev.blocked}`, '#8fc8ff', 20);
      } else {
        if (ev.amount > 0) {
          floatText(fx, PLAYER_POINT.x, PLAYER_POINT.y, `-${ev.amount}`, '#ff8f80', 40);
          shake(fx, ev.amount >= 8 ? 14 : 7);
        }
        if (ev.blocked > 0) floatText(fx, PLAYER_POINT.x + 50, PLAYER_POINT.y - 40, `Blocked ${ev.blocked}`, '#8fc8ff', 20);
      }
    } else if (ev.type === 'die') {
      const p = enemyPoint(ev.index);
      burst(fx, p.x, p.y, '#ffffff', 24);
      banner(fx, ev.boss ? 'THE BOSS FALLS' : 'DOWN', '#ffd166', 1.2);
    } else if (ev.type === 'gain') {
      if (ev.who === 'player') {
        const p = PLAYER_POINT;
        const words = { block: `+${ev.n} Block`, energy: `+${ev.n} energy`, heal: `+${ev.n} HP`, strength: `+${ev.n} Strength`, power: 'Power set' };
        const colors = { block: '#8fc8ff', energy: '#ffd166', heal: '#6fd69a', strength: '#ff8a3d', power: '#c9b6ff' };
        floatText(fx, p.x + 70, p.y - 40, words[ev.what], colors[ev.what], 22);
      } else {
        const p = enemyPoint(ev.index);
        floatText(fx, p.x, p.y, `+${ev.n} ${ev.what === 'block' ? 'Shield' : 'Strength'}`, '#8fc8ff', 22);
      }
    } else if (ev.type === 'status') {
      const p = ev.who === 'player' ? PLAYER_POINT : enemyPoint(ev.index);
      const label = `${ev.status.charAt(0).toUpperCase()}${ev.status.slice(1)} ${ev.n}`;
      floatText(fx, p.x, p.y - 30, label, '#c9b6ff', 22);
    } else if (ev.type === 'burn') {
      const p = ev.who === 'player' ? PLAYER_POINT : enemyPoint(ev.index);
      floatText(fx, p.x, p.y, `Burn -${ev.amount}`, '#ff8a3d', 26);
    } else if (ev.type === 'draw') {
      floatText(fx, 650, 430, `+${ev.n} card${ev.n > 1 ? 's' : ''}`, '#7fd8ff', 22);
    } else if (ev.type === 'refuse') {
      floatText(fx, 650, 430, 'Not enough energy', '#ff8f80', 22);
    } else if (ev.type === 'turn') {
      if (!ev.first) banner(fx, `TURN ${ev.n}`, '#7fd8ff', 1.0);
    } else if (ev.type === 'saved') {
      banner(fx, 'SECOND BREATH!', '#ffd166', 1.8);
    } else if (ev.type === 'win') {
      banner(fx, 'CLEARED', '#6fd69a', 1.4);
    } else if (ev.type === 'lose') {
      banner(fx, 'YOU FALL', '#e8574c', 1.8);
    }
  }
  combat.events.length = 0;
}

function playHandCard(index, targetIndex) {
  const combat = state.combat;
  const result = playCard(combat, index, targetIndex);
  state.selected = null;
  if (result.ok) {
    const target = targetIndex >= 0 ? enemyPoint(targetIndex) : null;
    if (target) burst(state.fx, target.x, target.y, '#7fd8ff', 10);
  }
}

/** A click or a number key on a card in the hand. */
function pickCard(index) {
  const combat = state.combat;
  const card = combat.hand[index];
  if (!card || combat.phase !== 'player') return;
  const def = CARD_DEFS[card.id];
  if (def.target !== 'enemy') {
    playHandCard(index, -1);
    return;
  }
  const alive = aliveEnemies(combat);
  if (alive.length === 1) {
    playHandCard(index, alive[0].index);
    return;
  }
  combat.selected = state.selected === index ? null : index;
  state.selected = combat.selected;
  if (state.hoverFoe < 0 && alive.length) state.hoverFoe = alive[0].index;
}

function endTurn() {
  const combat = state.combat;
  if (!combat || combat.phase !== 'player') return;
  state.selected = null;
  endPlayerTurn(combat);
  state.enemyTimer = 0.25;
}

function onClick(x, y) {
  if (state.screen === 'combat') {
    const combat = state.combat;
    const target = combatTarget(combat, x, y);
    if (!target) return;
    if (target.type === 'end') endTurn();
    else if (target.type === 'card') pickCard(target.index);
    else if (target.type === 'enemy' && combat.selected !== null) playHandCard(combat.selected, target.index);
    return;
  }
  if (state.screen === 'map') {
    const id = mapTarget(state.run, x, y);
    if (id) onRoom(id);
    return;
  }
  const hit = state.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) act(hit);
}

/** A button on a screen between fights. */
function act(button) {
  const run = state.run;
  switch (state.screen) {
    case 'title':
      if (button.id === 'short' || button.id === 'full') startRun(button.id);
      break;
    case 'reward':
      if (button.id.startsWith('card-')) {
        addCard(run, button.cardId);
        afterReward();
      } else if (button.id === 'skip') afterReward();
      break;
    case 'relic':
      if (button.id.startsWith('relic-')) {
        run.relics.push(button.relicId);
        state.screen = 'map';
      }
      break;
    case 'rest':
      if (button.id === 'rest') {
        heal(run, restAmount(run));
        state.screen = 'map';
      } else if (button.id === 'forge') state.screen = 'forge';
      break;
    case 'forge':
      if (button.id === 'back') state.screen = 'rest';
      else if (button.id.startsWith('up-')) {
        upgradeCard(run, button.uid);
        state.screen = 'map';
      }
      break;
    case 'end':
      if (button.id === 'new') startRun(state.length);
      else if (button.id === 'title') state.screen = 'title';
      break;
    default:
  }
}

function restAmount(run) {
  return Math.floor(run.maxHp * 0.3);
}

function onKey(key) {
  const combat = state.combat;
  if (state.screen === 'combat' && combat) {
    if (/^[1-9]$/.test(key)) {
      pickCard(Number(key) - 1);
    } else if (key === 'Tab') {
      const alive = aliveEnemies(combat);
      if (alive.length) {
        const at = alive.findIndex((e) => e.index === state.hoverFoe);
        state.hoverFoe = alive[(at + 1) % alive.length].index;
      }
    } else if (key === 'Enter') {
      if (state.selected !== null) {
        const alive = aliveEnemies(combat);
        const target = state.hoverFoe >= 0 && alive.some((e) => e.index === state.hoverFoe) ? state.hoverFoe : alive[0]?.index;
        if (target !== undefined) playHandCard(state.selected, target);
      }
    } else if (key === 'Escape') {
      state.selected = null;
      combat.selected = null;
    } else if (key === 'e' || key === 'E' || key === ' ') {
      endTurn();
    }
    return;
  }
  const first = { title: { '1': 'short', '2': 'full' }, reward: null, relic: null };
  if (state.screen === 'title' && first.title[key]) startRun(first.title[key]);
  else if (state.screen === 'reward' && /^[1-3]$/.test(key) && state.rewardOptions[Number(key) - 1]) {
    addCard(state.run, state.rewardOptions[Number(key) - 1]);
    afterReward();
  } else if (state.screen === 'relic' && /^[1-2]$/.test(key) && state.relicOptions[Number(key) - 1]) {
    state.run.relics.push(state.relicOptions[Number(key) - 1]);
    state.screen = 'map';
  } else if (state.screen === 'rest' && key === 'r') {
    heal(state.run, restAmount(state.run));
    state.screen = 'map';
  } else if (state.screen === 'end' && key === 'n') startRun(state.length);
}

/** Once per frame: advance the enemies one step at a time, and move on when the fight ends. */
function update(dt) {
  state.t += dt;
  updateFx(state.fx, dt);
  if (state.screen !== 'combat' || !state.combat) return;
  const combat = state.combat;
  for (const enemy of combat.enemies) enemy.flash = Math.max(0, (enemy.flash ?? 0) - dt * 4);
  drainEvents();
  if (combat.phase === 'enemy') {
    state.enemyTimer -= dt;
    if (state.enemyTimer <= 0) {
      enemyStep(combat);
      state.enemyTimer = ENEMY_STEP_SECONDS;
      drainEvents();
    }
  }
  if (combat.phase === 'won' || combat.phase === 'lost') {
    if (state.fightEndTimer < 0) state.fightEndTimer = FIGHT_END_SECONDS;
    state.fightEndTimer -= dt;
    if (state.fightEndTimer <= 0) fightEnded();
  }
}

function hover() {
  const { x, y } = state.mouse;
  state.hover = null;
  if (state.screen === 'combat') {
    const combat = state.combat;
    const target = combat ? combatTarget(combat, x, y) : null;
    const handIndex = target && target.type === 'card' ? target.index : -1;
    const endTurnHot = target && target.type === 'end';
    const foe = target && target.type === 'enemy' ? target.index : state.hoverFoe;
    state.hoverFoe = foe;
    state.hoverCombat = { handIndex, endTurn: endTurnHot };
    return;
  }
  if (state.screen === 'map') {
    state.hover = mapTarget(state.run, x, y);
    return;
  }
  const hit = state.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  state.hover = hit ? hit.id : null;
}

function draw() {
  const fx = state.fx;
  ctx.save();
  if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  const t = state.t;
  switch (state.screen) {
    case 'title':
      state.buttons = drawTitle(ctx, { t, hover: state.hover, seed: state.seed });
      break;
    case 'map':
      drawBackdrop(ctx, t);
      drawMap(ctx, { run: state.run, t, hover: state.hover });
      break;
    case 'combat':
      drawBackdrop(ctx, t);
      drawCombat(ctx, { combat: state.combat, run: state.run, t, hover: state.hoverCombat, hoverFoe: state.hoverFoe });
      break;
    case 'reward':
      state.buttons = drawCardReward(ctx, { t, hover: state.hover, options: state.rewardOptions, heading: 'The room is clear' });
      break;
    case 'relic':
      state.buttons = drawRelicReward(ctx, { t, hover: state.hover, options: state.relicOptions });
      break;
    case 'rest':
      state.buttons = drawRest(ctx, { t, hover: state.hover, run: state.run, healAmount: restAmount(state.run) });
      break;
    case 'forge':
      state.buttons = drawForge(ctx, { t, hover: state.hover, run: state.run });
      break;
    case 'end':
      state.buttons = drawEnd(ctx, { t, hover: state.hover, run: state.run, won: state.won });
      break;
    default:
  }
  drawFx(ctx, fx);
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (state.last ?? now)) / 1000);
  state.last = now;
  update(dt);
  hover();
  draw();
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  state.mouse = { x: ((event.clientX - rect.left) * WIDTH) / rect.width, y: ((event.clientY - rect.top) * HEIGHT) / rect.height };
});
canvas.addEventListener('mouseleave', () => {
  state.mouse = { x: -1, y: -1 };
});
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  onClick(((event.clientX - rect.left) * WIDTH) / rect.width, ((event.clientY - rect.top) * HEIGHT) / rect.height);
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') event.preventDefault();
  onKey(event.key);
});

if (shotName) {
  const scene = stageShot(shotName, shotSeed);
  state.screen = scene.screen;
  state.run = scene.run;
  state.combat = scene.combat ?? null;
  state.rewardOptions = scene.options ?? [];
  state.won = !!scene.won;
  state.room = scene.run?.map.byId[scene.run.current] ?? null;
  state.hoverCombat = { handIndex: -1, endTurn: false };
  state.seed = shotSeed;
  state.t = 2;
  if (state.combat) {
    state.combat.selected = null;
    drainEvents();
    updateFx(state.fx, 0.35);
  }
  draw();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

