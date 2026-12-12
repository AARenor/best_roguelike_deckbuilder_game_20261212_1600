// The game loop and the screen state: title, map, fight, reward, rest and the run's end. This file wires
// the rules (core/), the drawing (render/) and the feedback (ui/) to the page's canvas, the mouse and the keys.
const LOGICAL_W = 1280;
const LOGICAL_H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const pageParams = new URLSearchParams(location.search);
const pageSeed = Number.parseInt(pageParams.get('seed'), 10);
const shotScreen = pageParams.get('shot');
let seedOverride = Number.isInteger(pageSeed) ? pageSeed : null;

const game = {
  screen: 'title',
  run: null,
  fight: null,
  roomId: null,
  selected: null,
  target: 0,
  reward: null,
  clock: 0,
  resolveAt: null,
};

let view = { scale: 1, ox: 0, oy: 0, css: 1, cssOx: 0, cssOy: 0 };

// Fit the logical 1280 by 720 screen into the window, keeping its proportions.
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const s = Math.min(w / LOGICAL_W, h / LOGICAL_H);
  const cssOx = (w - LOGICAL_W * s) / 2;
  const cssOy = (h - LOGICAL_H * s) / 2;
  view = { scale: s * dpr, ox: cssOx * dpr, oy: cssOy * dpr, css: s, cssOx, cssOy };
}

// Convert a page point to the logical screen.
function toLogical(clientX, clientY) {
  return {
    x: (clientX - view.cssOx) / view.css,
    y: (clientY - view.cssOy) / view.css,
  };
}

// ---- starting, entering rooms, finishing fights ----

function onStartRun() {
  const seed = seedOverride ?? seedForRun(null);
  seedOverride = null;
  game.run = createRun(seed);
  game.fight = null;
  game.reward = null;
  game.screen = 'map';
  announce(`A new descent with seed ${seed}. Pick a lit room on the map.`);
}

function onRoomClick(_game, roomId) {
  const run = game.run;
  const room = run.map.byId[roomId];
  if (!openRooms(run).some((open) => open.id === roomId)) return;
  game.roomId = roomId;
  clearRoom(run, roomId);
  if (room.kind === 'rest') {
    game.screen = 'rest';
    announce('A candle in the dark. Rest to heal.');
    return;
  }
  if (room.kind === 'reward') {
    game.reward = { kind: 'cards', offer: cardChoices(run) };
    game.screen = 'reward';
    announce('A cache. Choose a card or skip.');
    return;
  }
  startFight(room);
}

function startFight(room) {
  game.fight = createFight(game.run, room.foes);
  game.screen = 'fight';
  game.selected = null;
  game.target = firstLiveFoe(game.fight);
  announce(`Fight: ${game.fight.foes.map((foe) => foe.name).join(' and ')}.`);
  processEvents();
}

function firstLiveFoe(fight) {
  const index = fight.foes.findIndex((foe) => foe.hp > 0);
  return index === -1 ? 0 : index;
}

function liveFoeIndexes(fight) {
  return fight.foes.map((foe, i) => (foe.hp > 0 ? i : -1)).filter((i) => i >= 0);
}

// After a fight: the boss ends the run, an elite gives a relic, any other room gives three cards.
function finishFight() {
  const run = game.run;
  const room = run.map.byId[game.roomId];
  game.resolveAt = null;
  if (game.fight.result === 'lost') {
    run.outcome = 'lost';
    game.screen = 'end';
    announce('Your lantern goes out. The run has ended.');
    return;
  }
  if (room.kind === 'boss') {
    run.outcome = 'won';
    game.screen = 'end';
    announce('The Wick Warden falls. The run is complete.');
    return;
  }
  if (room.kind === 'elite') {
    game.reward = { kind: 'relic', offer: relicChoices(run) };
  } else {
    game.reward = { kind: 'cards', offer: cardChoices(run) };
  }
  game.screen = 'reward';
  announce('The room is cleared. Choose a reward.');
}

function onRewardPick(_game, id) {
  if (game.reward.kind === 'relic') {
    game.run.relics.push(id);
  } else {
    game.run.deck.push(makeCardInstance(id));
  }
  game.reward = null;
  game.screen = 'map';
}

function onRewardSkip() {
  game.reward = null;
  game.screen = 'map';
}

function onRest() {
  restAt(game.run);
  game.screen = 'map';
}

// ---- the fight: cards, foes and the turn ----

function onCardClick(_game, index) {
  const fight = game.fight;
  const card = fight.hand[index];
  if (!card) return;
  if (!canPlay(fight, card)) {
    spawnFloat(fight.phase !== 'player' ? 'Wait for your turn' : 'Not enough energy', 640, 430, '#f0cf8a', 22);
    return;
  }
  if (!cardNeedsFoe(card)) {
    playAndShow(index, null);
    return;
  }
  const alive = liveFoeIndexes(fight);
  if (alive.length === 1) {
    playAndShow(index, alive[0]);
    return;
  }
  if (game.selected === index) {
    game.selected = null;
    return;
  }
  game.selected = index;
  if (!alive.includes(game.target)) game.target = alive[0];
}

function onFoeClick(_game, foeIndex) {
  if (game.selected === null) return;
  if (game.fight.foes[foeIndex].hp <= 0) return;
  game.target = foeIndex;
  playAndShow(game.selected, foeIndex);
}

function playAndShow(handIndex, foeIndex) {
  const result = playCard(game.fight, game.run, handIndex, foeIndex);
  game.selected = null;
  if (!result.ok) spawnFloat(result.reason, 640, 430, '#f0cf8a', 22);
  processEvents();
  if (game.fight.result) game.resolveAt = game.clock + 1.1;
}

function onEndTurn() {
  if (game.fight.phase !== 'player' || game.fight.result) return;
  game.selected = null;
  endPlayerTurn(game.fight, game.run);
  game.target = firstLiveFoe(game.fight);
  processEvents();
  if (game.fight.result) game.resolveAt = game.clock + 1.1;
}

// Move the cursor in the fight's target list, for the keyboard.
function cycleTarget(step) {
  const alive = liveFoeIndexes(game.fight);
  if (alive.length === 0) return;
  const at = alive.indexOf(game.target);
  game.target = alive[(at + step + alive.length) % alive.length];
}

// Turn the fight's recorded events into floating numbers, flashes and a shake, one after another.
function processEvents() {
  const fight = game.fight;
  if (!fight) return;
  const foes = fight.foes.length;
  const foeX = (i) => 640 + (i - (foes - 1) / 2) * 280;
  fight.events.forEach((event) => {
    const at = { x: 0, y: 0 };
    if (event.foe !== undefined) {
      at.x = foeX(event.foe);
      at.y = 250;
    } else {
      at.x = 160;
      at.y = 430;
    }
    if (event.kind === 'damage') {
      flashFoe(fight.foes[event.foe].uid);
      spawnFloat(event.amount > 0 ? `-${event.amount}` : 'Blocked', at.x, at.y, event.amount > 0 ? '#ff7b64' : '#9ccfff', 30);
      if (event.blocked > 0 && event.amount > 0) spawnFloat(`${event.blocked} blocked`, at.x, at.y + 30, '#9ccfff', 16);
      jolt(4);
    } else if (event.kind === 'status') {
      spawnFloat(event.text, at.x, at.y - 40, event.color, 18);
    } else if (event.kind === 'block') {
      spawnFloat(`+${event.amount} block`, 160, 400, '#9ccfff', 20);
    } else if (event.kind === 'attack') {
      spawnFloat(event.amount > 0 ? `-${event.amount}` : 'Blocked', 160, 430, event.amount > 0 ? '#ff7b64' : '#9ccfff', 32);
      if (event.blocked > 0) spawnFloat(`${event.blocked} blocked`, 160, 462, '#9ccfff', 16);
      jolt(event.amount > 0 ? 7 : 2);
    } else if (event.kind === 'guard') {
      spawnFloat(`+${event.amount} block`, at.x, at.y - 70, '#9ccfff', 20);
    } else if (event.kind === 'hex') {
      spawnFloat('Hex', at.x, at.y - 70, '#c9a6ff', 22);
    } else if (event.kind === 'heal') {
      spawnFloat(`+${event.amount} HP`, 160, 400, '#8fe39a', 22);
    }
  });
  fight.events = [];
}

// ---- the loop ----

function update(dt) {
  game.clock += dt;
  updateEffects(dt);
  if (game.resolveAt !== null && game.clock >= game.resolveAt) finishFight();
}

function draw() {
  resetRegions();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05040a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  if (effectState.shake > 0) {
    ctx.translate((Math.random() - 0.5) * effectState.shake, (Math.random() - 0.5) * effectState.shake);
  }
  switch (game.screen) {
    case 'title':
      drawTitleScreen(ctx, game);
      break;
    case 'map':
      drawMapScreen(ctx, game);
      break;
    case 'fight':
      drawCombatScreen(ctx, game);
      break;
    case 'reward':
      drawRewardScreen(ctx, game);
      break;
    case 'rest':
      drawRestScreen(ctx, game);
      break;
    case 'end':
      drawEndScreen(ctx, game, game.run.outcome === 'won');
      break;
    default:
      break;
  }
  drawFloats(ctx);
}

function announce(text) {
  statusLine.textContent = text;
}

// Keyboard: 1 to 5 play cards, Tab or the arrows pick a foe, Enter or Space plays a selected card, E ends the turn.
function onKey(event) {
  if (event.key === 'Enter' || event.key === ' ') {
    if (game.screen === 'title') onStartRun();
    else if (game.screen === 'fight' && game.selected !== null) onFoeClick(game, game.target);
    else if (game.screen === 'rest') onRest();
    else if (game.screen === 'end') onStartRun();
    else if (game.screen === 'reward') onRewardSkip();
    event.preventDefault();
    return;
  }
  if (game.screen !== 'fight') return;
  if (/^[1-5]$/.test(event.key)) {
    onCardClick(game, Number(event.key) - 1);
  } else if (event.key === 'e' || event.key === 'E') {
    onEndTurn();
  } else if (event.key === 'Tab' || event.key === 'ArrowRight') {
    cycleTarget(1);
    event.preventDefault();
  } else if (event.key === 'ArrowLeft') {
    cycleTarget(-1);
  } else if (event.key === 'Escape') {
    game.selected = null;
  }
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event.clientX, event.clientY);
  const region = regionAt(p.x, p.y);
  regionState.hoverId = region ? region.id : null;
  canvas.style.cursor = region ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event.clientX, event.clientY);
  const region = regionAt(p.x, p.y);
  if (region) region.action();
});

window.addEventListener('keydown', onKey);
window.addEventListener('resize', resize);

// The screenshot pages: ?shot=title, map, combat, reward, win or lose set up the named screen from a fixed seed.
function setUpShot(name) {
  seedOverride = null;
  if (name === 'title') {
    game.screen = 'title';
    return;
  }
  game.run = createRun(7);
  if (name === 'map') {
    game.screen = 'map';
    return;
  }
  if (name === 'combat') {
    const first = openRooms(game.run)[0];
    clearRoom(game.run, first.id);
    game.roomId = first.id;
    game.fight = createFight(game.run, ['bell-moth', 'mould-lantern']);
    game.screen = 'fight';
    const attackIndex = game.fight.hand.findIndex((card) => cardNeedsFoe(card));
    game.selected = attackIndex;
    game.target = firstLiveFoe(game.fight);
    return;
  }
  if (name === 'reward') {
    game.reward = { kind: 'cards', offer: ['ember-jab', 'tallow-guard', 'warding-chant'] };
    game.screen = 'reward';
    return;
  }
  if (name === 'win' || name === 'lose') {
    game.run.outcome = name === 'win' ? 'won' : 'lost';
    game.screen = 'end';
  }
}

function start() {
  resize();
  if (shotScreen) setUpShot(shotScreen);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  announce('Tallowmere Descent. Press Enter or click Light the stair to begin.');
}

start();
