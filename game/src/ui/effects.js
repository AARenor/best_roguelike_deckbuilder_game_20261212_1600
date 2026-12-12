// Feedback on screen: floating numbers that rise and fade, a flash on a hit foe, and a short screen shake.
const effectState = {
  floats: [],
  flashes: {},
  shake: 0,
};

// A number or word that rises from a point and fades. Colour is its meaning: red for damage, green for healing.
function spawnFloat(text, x, y, color, size = 26) {
  effectState.floats.push({ text, x, y, color, size, life: 1.1, age: 0 });
}

// Mark a foe as just hit, so its sprite flashes for a moment.
function flashFoe(uid) {
  effectState.flashes[uid] = 0.25;
}

function jolt(amount) {
  effectState.shake = Math.max(effectState.shake, amount);
}

// Advance every effect by dt seconds.
function updateEffects(dt) {
  for (const float of effectState.floats) float.age += dt;
  effectState.floats = effectState.floats.filter((float) => float.age < float.life);
  for (const uid of Object.keys(effectState.flashes)) {
    effectState.flashes[uid] -= dt;
    if (effectState.flashes[uid] <= 0) delete effectState.flashes[uid];
  }
  effectState.shake = Math.max(0, effectState.shake - dt * 30);
}

// Draw the floating texts on top of the screen.
function drawFloats(ctx) {
  for (const float of effectState.floats) {
    const t = float.age / float.life;
    const rise = t * 60;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    drawText(ctx, float.text, float.x, float.y - rise, {
      font: `bold ${float.size}px ${UI_FONT}`,
      color: float.color,
      align: 'center',
      baseline: 'middle',
    });
    ctx.restore();
  }
}
