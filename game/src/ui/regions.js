// Click regions: each screen registers the rectangles it draws as buttons, cards or foes. A click or a
// tap finds the topmost region under the pointer and runs its action. The list is rebuilt every frame.
const regionState = {
  regions: [],
  hoverId: null,
};

function resetRegions() {
  regionState.regions = [];
}

// Register a clickable rectangle. The action runs when it is clicked.
function addRegion(id, x, y, w, h, action) {
  regionState.regions.push({ id, x, y, w, h, action });
}

function regionAt(px, py) {
  for (let i = regionState.regions.length - 1; i >= 0; i--) {
    const r = regionState.regions[i];
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return r;
  }
  return null;
}

// Draw a labelled button and register it. Returns nothing; the region carries the action.
function drawButton(ctx, id, label, x, y, w, h, action, options = {}) {
  const { primary = false, disabled = false } = options;
  const hovered = regionState.hoverId === id && !disabled;
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? 'rgba(60,55,50,0.8)' : primary ? (hovered ? '#f5c15a' : '#d99a3a') : (hovered ? '#4a3c5c' : '#2c2438');
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = disabled ? '#5a544e' : '#f0cf8a';
  ctx.stroke();
  drawText(ctx, label, x + w / 2, y + h / 2 + 1, {
    font: `bold ${Math.round(h * 0.42)}px ${UI_FONT}`,
    color: primary && !disabled ? '#2a1a08' : '#fbf1dc',
    align: 'center',
    baseline: 'middle',
  });
  if (!disabled) addRegion(id, x, y, w, h, action);
}
