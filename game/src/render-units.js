// Procedural vector silhouettes: every class readable by outline alone, no image assets.

import { COLORS, STATUS_INFO, TILE_SIZE, tileCenterX, tileCenterY } from './config.js';

function shape(ctx, fill, points) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function blob(ctx, fill, x, y, rx, ry) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, stroke, width, points) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
}

export function drawWarden(ctx, unit, s) {
  blob(ctx, '#22304a', 0, 16 * s, 17 * s, 6 * s);
  shape(ctx, unit.color, [[-19, -14], [3, -14], [3, 16], [-8, 22], [-19, 16]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, unit.accent, [[-16, -11], [0, -11], [0, 13], [-8, 18], [-16, 13]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, unit.color, [[-13, -8], [-3, -8], [-3, 11], [-8, 15], [-13, 11]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#e8b48c', 9 * s, -13 * s, 8 * s, 8 * s);
  shape(ctx, '#33415e', [[2, -19], [17, -19], [15, -12], [4, -12]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#3a4a6b', [[4, -6], [15, -6], [17, 15], [6, 18]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#c8ccd4', 4 * s, [[16, -16], [22, 8]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#c8ccd4', 4 * s, [[13, 4], [22, 8], [24, -1]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#c8ccd4', 4 * s, [[22, 8], [17, 14]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.accent, -8 * s, 1 * s, 4 * s, 5 * s);
}

export function drawArbalist(ctx, unit, s, time) {
  blob(ctx, '#22304a', 0, 19 * s, 13 * s, 5 * s);
  shape(ctx, unit.color, [[-6, -8], [7, -8], [10, 19], [-9, 19]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#e8b48c', 0, -15 * s, 7.5 * s, 7.5 * s);
  shape(ctx, '#8a5a1e', [[-9, -18], [9, -18], [5, -23], [-5, -23]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#6e4a22', 5 * s, [[-20, -4], [20, -4]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#6e4a22', 5 * s, [[0, -10], [0, 8]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#e8e2d0', 2 * s, [[-20, -4], [0, 3], [20, -4]].map(([x, y]) => [x * s, y * s]));
  const glow = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.save();
  ctx.globalAlpha = 0.35 * glow;
  blob(ctx, '#ffd23d', 17 * s, 12 * s, 12 * s, 12 * s);
  ctx.restore();
  shape(ctx, '#4a3a20', [[12, 5], [22, 5], [22, 19], [12, 19]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#ffe9a8', 17 * s, 12 * s, 4.5 * s, 5.5 * s);
}

export function drawTidecaller(ctx, unit, s) {
  blob(ctx, '#17352c', 0, 19 * s, 16 * s, 5 * s);
  shape(ctx, unit.color, [[0, -22], [16, 19], [-16, 19]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#14604a', [[0, -22], [8, 19], [-4, 19]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#c98d64', 0, -11 * s, 6.5 * s, 6.5 * s);
  shape(ctx, '#0f4a38', [[-8, -13], [0, -23], [8, -13], [5, -9], [-5, -9]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#d8c98a', 3.5 * s, [[15, -20], [15, 17]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#d8c98a', 3 * s, [[9, -20], [9, -11], [15, -8], [21, -11], [21, -20]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.accent, -6 * s, 6 * s, 4 * s, 6 * s);
}

export function drawSapper(ctx, unit, s) {
  blob(ctx, '#3a2418', 0, 18 * s, 15 * s, 5 * s);
  blob(ctx, '#333', -11 * s, -8 * s, 13 * s, 13 * s);
  blob(ctx, '#555', -15 * s, -13 * s, 5 * s, 5 * s);
  limb(ctx, '#c8a86a', 3 * s, [[-11, -21], [-7, -27], [-2, -25]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#ffd23d', -1 * s, -25 * s, 3.5 * s, 3.5 * s);
  blob(ctx, unit.color, 4 * s, 4 * s, 14 * s, 15 * s);
  blob(ctx, '#e8b48c', 6 * s, -13 * s, 8 * s, 8 * s);
  shape(ctx, '#7a3a1e', [[-3, -17], [15, -17], [13, -21], [0, -22]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.accent, 16 * s, 6 * s, 6 * s, 6 * s);
  limb(ctx, '#8a5a2e', 4 * s, [[-2, 16], [-4, 21]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#8a5a2e', 4 * s, [[10, 16], [12, 21]].map(([x, y]) => [x * s, y * s]));
}

export function drawScout(ctx, unit, s, time) {
  const flap = Math.sin(time * 6) * 4;
  shape(ctx, '#bcd9ea', [[-4, -6], [-26, -20 - flap], [-20, 2], [-6, 4]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#d6ecf7', [[6, -6], [26, -18 - flap], [20, 4], [7, 4]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.color, 0, 4 * s, 9 * s, 14 * s);
  blob(ctx, '#e8b48c', 0, -13 * s, 7 * s, 7 * s);
  shape(ctx, unit.accent, [[-7, -16], [7, -16], [4, -21], [-4, -21]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, unit.accent, [[-5, -4], [6, -4], [4, 8], [-4, 8]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#c8ccd4', 3.5 * s, [[13, -22], [13, 16]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#eef4f8', [[9, -22], [17, -22], [13, -30]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#e08a1e', 3 * s, [[-3, 17], [-3, 22]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#e08a1e', 3 * s, [[4, 17], [4, 22]].map(([x, y]) => [x * s, y * s]));
}

export function drawBrute(ctx, unit, s) {
  blob(ctx, '#33201c', 0, 18 * s, 19 * s, 6 * s);
  blob(ctx, unit.color, 0, 2 * s, 17 * s, 16 * s);
  shape(ctx, '#7c2d20', [[-14, -8], [14, -8], [10, 6], [-10, 6]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#5e4632', 0, -13 * s, 8 * s, 7 * s);
  blob(ctx, '#ffd23d', -3 * s, -14 * s, 1.8 * s, 1.8 * s);
  blob(ctx, '#ffd23d', 3 * s, -14 * s, 1.8 * s, 1.8 * s);
  blob(ctx, '#c85a3d', -21 * s, -2 * s, 10 * s, 8 * s);
  shape(ctx, '#e8b4a0', [[-30, -12], [-18, -6], [-29, -1]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#c85a3d', 21 * s, -2 * s, 10 * s, 8 * s);
  shape(ctx, '#e8b4a0', [[30, -12], [18, -6], [29, -1]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#7c2d20', 6 * s, [[-9, 15], [-11, 21]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#7c2d20', 6 * s, [[9, 15], [11, 21]].map(([x, y]) => [x * s, y * s]));
}

export function drawSkitter(ctx, unit, s, time) {
  const wiggle = Math.sin(time * 10 + unit.bobSeed * 9) * 2;
  for (let i = 0; i < 3; i++) {
    const y = (-2 + i * 7) * s;
    limb(ctx, '#8a7d63', 3.5 * s, [[-8 * s, y], [-20 * s, y + (wiggle - 4) * s], [-24 * s, y + 9 * s]]);
    limb(ctx, '#8a7d63', 3.5 * s, [[8 * s, y], [20 * s, y - (wiggle + 4) * s], [24 * s, y + 9 * s]]);
  }
  blob(ctx, unit.color, 0, 4 * s, 13 * s, 11 * s);
  blob(ctx, '#b8ad92', 0, -8 * s, 8 * s, 7 * s);
  blob(ctx, '#33261a', -3.5 * s, -9 * s, 2 * s, 2.4 * s);
  blob(ctx, '#33261a', 3.5 * s, -9 * s, 2 * s, 2.4 * s);
  shape(ctx, '#6e6250', [[-7, -2], [-2, -2], [-5, 5]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#6e6250', [[7, -2], [2, -2], [5, 5]].map(([x, y]) => [x * s, y * s]));
}

export function drawSpitter(ctx, unit, s) {
  blob(ctx, '#2c331c', 0, 18 * s, 15 * s, 5 * s);
  blob(ctx, unit.color, -4 * s, 2 * s, 15 * s, 16 * s);
  blob(ctx, '#a6c85e', -10 * s, -6 * s, 8 * s, 8 * s);
  blob(ctx, '#c8e88a', -13 * s, -10 * s, 3.5 * s, 3.5 * s);
  blob(ctx, '#5e7d2e', 8 * s, -11 * s, 7.5 * s, 7 * s);
  blob(ctx, '#ffd23d', 6 * s, -12 * s, 1.8 * s, 1.8 * s);
  limb(ctx, '#5e7d2e', 7 * s, [[13, -8], [23, -13]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#a6e34d', 24 * s, -14 * s, 4 * s, 4 * s);
  limb(ctx, '#5e7d2e', 5 * s, [[-8, 15], [-10, 21]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, '#5e7d2e', 5 * s, [[6, 15], [8, 21]].map(([x, y]) => [x * s, y * s]));
}

export function drawCaptain(ctx, unit, s) {
  blob(ctx, '#241a38', 0, 19 * s, 16 * s, 5 * s);
  shape(ctx, unit.color, [[-11, -7], [11, -7], [15, 19], [-15, 19]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#37245e', [[-11, -7], [0, -7], [0, 19], [-15, 19]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, '#9db8a8', 0, -13 * s, 8 * s, 8 * s);
  blob(ctx, '#7ce7ff', -3 * s, -14 * s, 1.9 * s, 1.9 * s);
  blob(ctx, '#7ce7ff', 3 * s, -14 * s, 1.9 * s, 1.9 * s);
  shape(ctx, '#2a1c4a', [[-17, -17], [17, -17], [10, -25], [-10, -25]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, unit.accent, [[-17, -17], [17, -17], [16, -14], [-16, -14]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.accent, 0, -21 * s, 3.5 * s, 3.5 * s);
  limb(ctx, '#c8ccd4', 4 * s, [[17, -24], [17, 15]].map(([x, y]) => [x * s, y * s]));
  shape(ctx, '#eef4f8', [[13, -24], [21, -24], [17, -32]].map(([x, y]) => [x * s, y * s]));
  limb(ctx, unit.accent, 3 * s, [[-6, -4], [6, -4]].map(([x, y]) => [x * s, y * s]));
  blob(ctx, unit.accent, 0, 3 * s, 3 * s, 3 * s);
}

const DRAWERS = {
  warden: drawWarden,
  arbalist: drawArbalist,
  tidecaller: drawTidecaller,
  sapper: drawSapper,
  scout: drawScout,
  brute: drawBrute,
  skitter: drawSkitter,
  spitter: drawSpitter,
  captain: drawCaptain,
};

export function drawUnitShape(ctx, unit, cx, cy, scale, time) {
  ctx.save();
  ctx.translate(cx, cy);
  const drawer = DRAWERS[unit.kind] || drawBrute;
  drawer(ctx, unit, scale, time);
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash * 2.2);
    blob(ctx, '#ffffff', 0, 0, 20 * scale, 22 * scale);
  }
  ctx.restore();
}

export function drawUnitOnBoard(ctx, state, unit, options = {}) {
  const cx = BOARD_LEFT(unit) + TILE_SIZE / 2;
  const top = boardTop(unit);
  const bob = Math.sin(state.time * 2.4 + unit.bobSeed * 12) * 1.6;
  const cy = top + 33 + bob;
  ctx.save();
  ctx.strokeStyle = unit.team === 'crew' ? COLORS.crewRing : COLORS.huskRing;
  ctx.lineWidth = options.current ? 4.5 : 3;
  ctx.beginPath();
  ctx.ellipse(cx, top + 56, 25, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (options.selected) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(cx, top + 56, 30, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  drawUnitShape(ctx, unit, cx, cy, 1, state.time);
  drawStatusIcons(ctx, unit, cx, top + 9);
  drawHealthBar(ctx, unit, cx - 24, top + 60, 48);
  ctx.save();
  ctx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(8,18,26,0.92)';
  const label = unit.team === 'crew' ? unit.name : shortHuskName(unit);
  ctx.strokeText(label, cx, top + 72.5);
  ctx.fillStyle = unit.team === 'crew' ? '#ffffff' : '#ffd9d2';
  ctx.fillText(label, cx, top + 72.5);
  ctx.restore();
}

function BOARD_LEFT(unit) {
  return tileCenterX(unit.renderX) - TILE_SIZE / 2;
}

function boardTop(unit) {
  return tileCenterY(unit.renderY) - TILE_SIZE / 2;
}

export function shortHuskName(unit) {
  return { brute: 'Brute', skitter: 'Skitter', spitter: 'Spitter', captain: 'CAPTAIN' }[unit.kind] || unit.name;
}

export function drawHealthBar(ctx, unit, x, y, width) {
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(8,18,26,0.85)';
  ctx.fillRect(x - 1, y - 1, width + 2, 8);
  ctx.fillStyle = frac > 0.5 ? '#57e389' : frac > 0.25 ? '#ffb703' : '#ff5a4e';
  ctx.fillRect(x, y, width * frac, 6);
  ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${unit.hp}`, x + width / 2, y + 5.5);
  ctx.restore();
}

export function drawStatusIcons(ctx, unit, cx, y) {
  const active = Object.entries(unit.status).filter(([, turns]) => turns > 0);
  if (unit.guarding) active.push(['guard', 1]);
  if (unit.overwatch) active.push(['overwatch', 1]);
  active.forEach(([status], i) => {
    const x = cx + (i - (active.length - 1) / 2) * 21;
    ctx.save();
    ctx.fillStyle = 'rgba(8,18,26,0.88)';
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = STATUS_INFO[status]?.color || '#ffd23d';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icon = status === 'guard' ? '✦' : status === 'overwatch' ? '👁' : STATUS_INFO[status].icon;
    ctx.fillText(icon, x, y + 0.5);
    ctx.restore();
  });
}
