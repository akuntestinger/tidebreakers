// Board rendering: painterly terrain, move/range/threat overlays, path arrows, guard links.

import {
  BOARD_X, BOARD_Y, COLORS, GRID_COLS, GRID_ROWS, TILE_SIZE, tileCenterX, tileCenterY,
} from './config.js';
import { isFireTile, isOilTile, livingUnits, terrainAt, unitById } from './state.js';
import { drawUnitOnBoard } from './render-units.js';

function tileHash(x, y) {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}

export function drawTerrainTile(ctx, state, x, y) {
  const px = BOARD_X + x * TILE_SIZE;
  const py = BOARD_Y + y * TILE_SIZE;
  const terrain = terrainAt(state, x, y);
  const hash = tileHash(x, y);
  ctx.save();
  if (terrain === 'deep' || terrain === 'shallows') {
    const grad = ctx.createLinearGradient(px, py, px, py + TILE_SIZE);
    if (terrain === 'deep') {
      grad.addColorStop(0, '#0d4a5e');
      grad.addColorStop(1, '#082f42');
    } else {
      grad.addColorStop(0, '#46aec4');
      grad.addColorStop(1, '#2b7f9c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = 'rgba(191,232,226,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 20 + Math.sin(state.time * 1.8 + hash % 7 + i) * 2.5;
      ctx.beginPath();
      ctx.moveTo(px + 8 + (hash % 13), wy);
      ctx.quadraticCurveTo(px + 26, wy - 5, px + 42, wy);
      ctx.quadraticCurveTo(px + 56, wy + 4, px + 66, wy - 1);
      ctx.stroke();
    }
    if (terrain === 'shallows') {
      ctx.fillStyle = 'rgba(201,168,106,0.5)';
      ctx.beginPath();
      ctx.ellipse(px + 22 + (hash % 24), py + 52, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const base = terrain === 'high' || terrain === 'beacon' ? COLORS.highGround
      : terrain === 'reef' ? '#b39b6d' : COLORS.causeway;
    ctx.fillStyle = (x + y) % 2 === 0 ? base : shade(base, -9);
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = 'rgba(255,244,214,0.35)';
    for (let i = 0; i < 4; i++) {
      const sx = px + 8 + ((hash >> (i * 4)) % 56);
      const sy = py + 8 + ((hash >> (i * 5 + 2)) % 56);
      ctx.fillRect(sx, sy, 3, 3);
    }
    if (terrain === 'high' || terrain === 'beacon') {
      ctx.fillStyle = 'rgba(120,84,40,0.55)';
      ctx.fillRect(px, py + TILE_SIZE - 9, TILE_SIZE, 9);
      ctx.fillStyle = 'rgba(255,250,230,0.8)';
      ctx.fillRect(px, py, TILE_SIZE, 4);
      ctx.fillStyle = '#7a5a28';
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('▲', px + 4, py + 15);
    }
    if (terrain === 'reef') {
      drawReefRocks(ctx, px, py, hash);
      ctx.fillStyle = '#4a4234';
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('🛡', px + TILE_SIZE - 3, py + 15);
    }
  }
  if (terrain === 'beacon') drawBeacon(ctx, state, px, py);
  if (isOilTile(state, x, y)) drawOilSlick(ctx, state, px, py, hash);
  if (isFireTile(state, x, y)) drawFireTile(ctx, state, px, py, hash);
  ctx.strokeStyle = 'rgba(20,36,48,0.5)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(px + 0.7, py + 0.7, TILE_SIZE - 1.4, TILE_SIZE - 1.4);
  ctx.restore();
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawReefRocks(ctx, px, py, hash) {
  const rocks = [[14, 56, 15], [34, 62, 19], [56, 54, 13], [24, 44, 10]];
  for (const [rx, ry, size] of rocks) {
    ctx.fillStyle = '#7d7466';
    ctx.beginPath();
    ctx.moveTo(px + rx - size, py + ry);
    ctx.lineTo(px + rx - size * 0.3, py + ry - size);
    ctx.lineTo(px + rx + size * 0.5, py + ry - size * 0.7);
    ctx.lineTo(px + rx + size, py + ry);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a9080';
    ctx.beginPath();
    ctx.moveTo(px + rx - size * 0.3, py + ry - size);
    ctx.lineTo(px + rx + size * 0.5, py + ry - size * 0.7);
    ctx.lineTo(px + rx + size * 0.2, py + ry - size * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(191,232,226,0.7)';
  ctx.fillRect(px + 6 + (hash % 8), py + 64, 26, 3);
}

function drawBeacon(ctx, state, px, py) {
  const cx = px + TILE_SIZE / 2;
  const glow = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = 0.4 * glow;
  const grad = ctx.createRadialGradient(cx, py + 22, 4, cx, py + 22, 58);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(px - 20, py - 30, TILE_SIZE + 40, TILE_SIZE + 40);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5e4632';
  ctx.beginPath();
  ctx.moveTo(cx - 13, py + 66);
  ctx.lineTo(cx - 7, py + 30);
  ctx.lineTo(cx + 7, py + 30);
  ctx.lineTo(cx + 13, py + 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e2d0';
  ctx.fillRect(cx - 9, py + 44, 18, 7);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(cx - 10, py + 16, 20, 15);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, py + 23, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2438';
  ctx.beginPath();
  ctx.moveTo(cx - 13, py + 16);
  ctx.lineTo(cx, py + 5);
  ctx.lineTo(cx + 13, py + 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOilSlick(ctx, state, px, py, hash) {
  ctx.save();
  ctx.fillStyle = 'rgba(34,26,48,0.88)';
  ctx.beginPath();
  ctx.ellipse(px + 37, py + 40, 31, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(138,123,216,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(px + 30 + (hash % 9), py + 34, 16, 9, -0.4, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(87,182,227,0.6)';
  ctx.beginPath();
  ctx.ellipse(px + 44, py + 47, 13, 7, 0.3, 0, Math.PI * 1.3);
  ctx.stroke();
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛢', px + 3, py + 16);
  ctx.restore();
}

function drawFireTile(ctx, state, px, py, hash) {
  ctx.save();
  ctx.fillStyle = 'rgba(60,26,14,0.75)';
  ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
  for (let i = 0; i < 5; i++) {
    const fx = px + 13 + i * 12 + ((hash >> i) % 5);
    const flicker = Math.sin(state.time * 9 + i * 1.7 + (hash % 5)) * 5;
    const height = 30 + ((hash >> (i + 2)) % 14) + flicker;
    ctx.fillStyle = i % 2 === 0 ? '#e4572e' : '#ffb703';
    ctx.beginPath();
    ctx.moveTo(fx - 8, py + 66);
    ctx.quadraticCurveTo(fx - 3, py + 66 - height * 0.6, fx + flicker * 0.4, py + 66 - height);
    ctx.quadraticCurveTo(fx + 5, py + 66 - height * 0.55, fx + 8, py + 66);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCornerBrackets(ctx, x, y, color, inset = 3, arm = 15, width = 3.5) {
  const px = BOARD_X + x * TILE_SIZE + inset;
  const py = BOARD_Y + y * TILE_SIZE + inset;
  const size = TILE_SIZE - inset * 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  const corners = [
    [px, py, 1, 1], [px + size, py, -1, 1],
    [px, py + size, 1, -1], [px + size, py + size, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * arm, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * arm);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOverlays(ctx, state, ui) {
  if (ui.threatTiles && ui.threatTiles.length > 0) {
    const threatSet = new Set(ui.threatTiles.map((t) => `${t.x},${t.y}`));
    for (const tile of ui.threatTiles) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,110,40,0.15)';
      ctx.fillRect(BOARD_X + tile.x * TILE_SIZE + 2, BOARD_Y + tile.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.restore();
      const onEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .some(([dx, dy]) => !threatSet.has(`${tile.x + dx},${tile.y + dy}`));
      if (onEdge) drawCornerBrackets(ctx, tile.x, tile.y, 'rgba(255,138,61,0.9)', 6, 13, 3.5);
    }
  }
  if (ui.moveTiles) {
    for (const tile of ui.moveTiles) {
      const px = BOARD_X + tile.x * TILE_SIZE;
      const py = BOARD_Y + tile.y * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = COLORS.moveFill;
      ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeStyle = COLORS.moveEdge;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (ui.rangeTiles) {
    for (const tile of ui.rangeTiles) {
      drawCornerBrackets(ctx, tile.x, tile.y, COLORS.rangeEdge, 3, 15, 3.5);
    }
  }
  if (ui.abilityTiles) {
    for (const tile of ui.abilityTiles) {
      drawCornerBrackets(ctx, tile.x, tile.y, '#ffd23d', 6, 13, 3.5);
    }
  }
  if (ui.path && ui.path.length > 1) drawPathArrows(ctx, ui.path);
  if (state.hover) {
    drawCornerBrackets(ctx, state.hover.x, state.hover.y, '#ffffff', 1, 18, 3);
  }
  if (state.cursor && state.phase === 'play') {
    const px = BOARD_X + state.cursor.x * TILE_SIZE;
    const py = BOARD_Y + state.cursor.y * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
    ctx.restore();
  }
}

export function drawPathArrows(ctx, path) {
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  path.forEach((step, i) => {
    const x = tileCenterX(step.x);
    const y = tileCenterY(step.y);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  const last = path[path.length - 1];
  const prev = path[path.length - 2];
  const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
  const hx = tileCenterX(last.x);
  const hy = tileCenterY(last.y);
  ctx.beginPath();
  ctx.moveTo(hx + Math.cos(angle) * 13, hy + Math.sin(angle) * 13);
  ctx.lineTo(hx + Math.cos(angle + 2.5) * 13, hy + Math.sin(angle + 2.5) * 13);
  ctx.lineTo(hx + Math.cos(angle - 2.5) * 13, hy + Math.sin(angle - 2.5) * 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawGuardLinks(ctx, state) {
  for (const unit of livingUnits(state)) {
    if (!unit.guarding) continue;
    const ally = unitById(state, unit.guarding);
    if (!ally || !ally.alive) continue;
    ctx.save();
    ctx.strokeStyle = '#ffd23d';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(tileCenterX(unit.x), tileCenterY(unit.y) - 20);
    ctx.quadraticCurveTo(
      (tileCenterX(unit.x) + tileCenterX(ally.x)) / 2,
      Math.min(tileCenterY(unit.y), tileCenterY(ally.y)) - 52,
      tileCenterX(ally.x), tileCenterY(ally.y) - 20,
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText('✦ GUARD', (tileCenterX(unit.x) + tileCenterX(ally.x)) / 2 - 44,
      Math.min(tileCenterY(unit.y), tileCenterY(ally.y)) - 48);
    ctx.restore();
  }
}

export function drawChainPreview(ctx, state) {
  const ids = state.preview?.chainIds;
  if (!ids || ids.length < 2) return;
  const units = ids.map((id) => unitById(state, id)).filter(Boolean);
  ctx.save();
  ctx.strokeStyle = '#7ce7ff';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([9, 5]);
  for (let i = 1; i < units.length; i++) {
    ctx.beginPath();
    ctx.moveTo(tileCenterX(units[i - 1].x), tileCenterY(units[i - 1].y) - 18);
    ctx.quadraticCurveTo(
      (tileCenterX(units[i - 1].x) + tileCenterX(units[i].x)) / 2,
      Math.min(tileCenterY(units[i - 1].y), tileCenterY(units[i].y)) - 58,
      tileCenterX(units[i].x), tileCenterY(units[i].y) - 18,
    );
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const mid = units[0];
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8,18,26,0.9)';
  const label = `⚡ CHAIN ×${units.length}`;
  ctx.strokeText(label, tileCenterX(mid.x), tileCenterY(mid.y) - 62);
  ctx.fillStyle = '#7ce7ff';
  ctx.fillText(label, tileCenterX(mid.x), tileCenterY(mid.y) - 62);
  ctx.restore();
}

export function drawBoard(ctx, state, ui) {
  ctx.save();
  ctx.fillStyle = '#07222e';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, GRID_COLS * TILE_SIZE + 12, GRID_ROWS * TILE_SIZE + 12);
  ctx.restore();
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) drawTerrainTile(ctx, state, x, y);
  }
  drawOverlays(ctx, state, ui);
  drawGuardLinks(ctx, state);
  const sorted = [...livingUnits(state)].sort((a, b) => a.renderY - b.renderY);
  for (const unit of sorted) {
    drawUnitOnBoard(ctx, state, unit, {
      current: ui.currentId === unit.id,
      selected: state.selectedId === unit.id,
    });
  }
  drawChainPreview(ctx, state);
}
