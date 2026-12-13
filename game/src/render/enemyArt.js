// Draws each enemy as a silhouette made of shapes: a snow orb, a hooded bell wraith, a frost hound,
// a hermit under its shell, an eel, a mantis, a stone golem, a warden with a shield, a serpent, a
// colossus of stacked boulders and the Glacier Regent with its crown of ice. Every shape is code.

const TAU = Math.PI * 2;

/** Draws enemy `def` centred on (x, y) at `size` pixels tall. `t` is seconds, for a gentle sway; `flash` is 0..1 when hit. */
export function drawEnemy(ctx, def, x, y, size, t, flash = 0) {
  const s = size / 2;
  const sway = Math.sin(t * 2.2) * s * 0.03;
  ctx.save();
  ctx.translate(x, y + sway);
  ctx.fillStyle = def.hue;
  ctx.strokeStyle = 'rgba(8,12,20,0.85)';
  ctx.lineWidth = 3;
  const body = (fn) => {
    fn();
    ctx.fill();
    ctx.stroke();
  };
  switch (def.shape) {
    case 'orb':
      body(() => {
        ctx.beginPath();
        for (let i = 0; i < 12; i += 1) {
          const a = (TAU * i) / 12 + t * 0.6;
          const r = i % 2 ? s * 0.62 : s * 0.9;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
      });
      eyes(ctx, 0, -s * 0.1, s * 0.12);
      break;
    case 'hood':
      body(() => {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.8, -s * 0.2, s * 0.7, s * 0.9);
        ctx.lineTo(-s * 0.7, s * 0.9);
        ctx.quadraticCurveTo(-s * 0.8, -s * 0.2, 0, -s);
        ctx.closePath();
      });
      ctx.beginPath();
      ctx.fillStyle = '#ffd166';
      ctx.arc(0, s * 0.1, s * 0.22, 0, TAU);
      ctx.fill();
      break;
    case 'wolf':
      body(() => {
        ctx.beginPath();
        ctx.ellipse(0, s * 0.15, s * 0.9, s * 0.45, 0, 0, TAU);
      });
      body(() => {
        ctx.beginPath();
        ctx.moveTo(s * 0.55, -s * 0.2);
        ctx.lineTo(s * 1.05, -s * 0.55);
        ctx.lineTo(s * 0.85, s * 0.05);
        ctx.closePath();
      });
      eyes(ctx, s * 0.6, -s * 0.2, s * 0.07);
      break;
    case 'hermit':
      body(() => {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, s * 0.9);
        ctx.lineTo(-s * 0.75, s * 0.9);
        ctx.closePath();
      });
      ctx.beginPath();
      ctx.fillStyle = '#7aa7d6';
      ctx.arc(0, -s * 0.55, s * 0.32, 0, TAU);
      ctx.fill();
      ctx.stroke();
      break;
    case 'eel':
      ctx.lineWidth = s * 0.28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 24; i += 1) {
        const p = i / 24;
        const px = -s + p * 2 * s;
        const py = Math.sin(p * Math.PI * 2 + t * 3) * s * 0.35;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.fillStyle = '#e9f6ff';
      ctx.beginPath();
      ctx.arc(s * 0.95, Math.sin(Math.PI * 2 + t * 3) * s * 0.35, s * 0.2, 0, TAU);
      ctx.fill();
      break;
    case 'mantis':
      body(() => {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.35, -s * 0.1);
        ctx.lineTo(s * 0.2, s * 0.9);
        ctx.lineTo(-s * 0.2, s * 0.9);
        ctx.lineTo(-s * 0.35, -s * 0.1);
        ctx.closePath();
      });
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.2);
      ctx.lineTo(-s * 1.05, -s * 0.7);
      ctx.lineTo(-s * 0.9, s * 0.25);
      ctx.lineTo(-s * 0.3, s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 0.2);
      ctx.lineTo(s * 1.05, -s * 0.7);
      ctx.lineTo(s * 0.9, s * 0.25);
      ctx.lineTo(s * 0.3, s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      eyes(ctx, 0, -s * 0.45, s * 0.1);
      break;
    case 'golem':
      for (const [dx, dy, w, h] of [[-0.5, -0.6, 0.9, 0.6], [0.5, -0.6, 0.9, 0.6], [-0.55, 0.15, 0.95, 0.75], [0.55, 0.15, 0.95, 0.75]]) {
        body(() => {
          ctx.beginPath();
          ctx.roundRect(dx * s - (w * s) / 2, dy * s - (h * s) / 2, w * s, h * s, s * 0.14);
        });
      }
      eyes(ctx, 0, -s * 0.5, s * 0.1);
      break;
    case 'warden':
      body(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 0.45, -s * 0.9);
        ctx.lineTo(s * 0.45, -s * 0.9);
        ctx.lineTo(s * 0.55, s * 0.95);
        ctx.lineTo(-s * 0.55, s * 0.95);
        ctx.closePath();
      });
      body(() => {
        ctx.beginPath();
        ctx.ellipse(-s * 0.75, s * 0.05, s * 0.36, s * 0.62, 0, 0, TAU);
      });
      ctx.beginPath();
      ctx.fillStyle = '#ffffff';
      ctx.arc(0, -s * 0.5, s * 0.24, 0, TAU);
      ctx.fill();
      break;
    case 'serpent':
      ctx.lineWidth = s * 0.34;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 30; i += 1) {
        const p = i / 30;
        const px = -s * 0.9 + p * s * 1.8;
        const py = Math.sin(p * Math.PI * 3 + t * 2) * s * 0.5 * (1 - p * 0.4);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s * 0.95, Math.sin(Math.PI * 3 + t * 2) * s * 0.5 * 0.6, s * 0.28, 0, TAU);
      ctx.fill();
      ctx.stroke();
      break;
    case 'colossus':
      for (const [dx, dy, r] of [[0, 0.55, 0.85], [-0.35, -0.2, 0.55], [0.4, -0.25, 0.5], [0, -0.75, 0.42]]) {
        body(() => {
          ctx.beginPath();
          ctx.arc(dx * s, dy * s, r * s, 0, TAU);
        });
      }
      eyes(ctx, 0, -0.75 * s, s * 0.09);
      break;
    case 'regent':
      body(() => {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.95);
        ctx.lineTo(s * 0.55, s * 0.1);
        ctx.lineTo(s * 0.3, s * 0.95);
        ctx.lineTo(-s * 0.3, s * 0.95);
        ctx.lineTo(-s * 0.55, s * 0.1);
        ctx.closePath();
      });
      ctx.beginPath();
      ctx.fillStyle = '#ffffff';
      ctx.arc(0, -s * 0.05, s * 0.2, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 5; i += 1) {
        const cx = -s * 0.6 + i * s * 0.3;
        ctx.moveTo(cx - s * 0.12, -s * 0.8);
        ctx.lineTo(cx, -s * 1.15);
        ctx.lineTo(cx + s * 0.12, -s * 0.8);
      }
      ctx.fill();
      break;
    default:
      body(() => {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.8, 0, TAU);
      });
  }
  if (flash > 0) {
    ctx.globalAlpha = Math.min(1, flash) * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.95, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function eyes(ctx, x, y, r) {
  ctx.fillStyle = '#101820';
  ctx.beginPath();
  ctx.arc(x - r * 2, y, r, 0, TAU);
  ctx.arc(x + r * 2, y, r, 0, TAU);
  ctx.fill();
}
