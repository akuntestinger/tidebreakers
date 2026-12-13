// Input: mouse clicks/hover with damage-preview confirmation, full keyboard control.

import { BOARD_X, BOARD_Y, GRID_COLS, GRID_ROWS, TILE_SIZE } from './config.js';
import { currentUnit, livingCrew, terrainAt, unitAt, unitById } from './state.js';
import { ABILITIES, canUseAbility, previewAbility, useAbility } from './abilities.js';
import { findPath } from './pathfinding.js';
import { moveUnitAlongPath } from './ai.js';
import { applyDamage, applyStatus } from './combat.js';
import { isFireTile } from './state.js';
import { overlayButton, panelButtons } from './render-ui.js';
import { playSelect } from './audio.js';

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE_SIZE);
  const y = Math.floor((py - BOARD_Y) / TILE_SIZE);
  if (x < 0 || y < 0 || x >= GRID_COLS || y >= GRID_ROWS) return null;
  return { x, y };
}

export function refreshPreview(state) {
  state.preview = null;
  const current = currentUnit(state);
  if (!current || current.team !== 'crew' || current.hasActed) return;
  if (state.selectedId !== current.id) return;
  const focus = state.hover || state.cursor;
  if (!focus) return;
  const check = canUseAbility(state, current, state.abilityMode, focus.x, focus.y);
  if (check.ok && ABILITIES[state.abilityMode].target !== 'self') {
    state.preview = previewAbility(state, current, state.abilityMode, focus.x, focus.y);
  }
}

export function selectUnit(state, unit) {
  if (!unit) return;
  state.selectedId = unit.id;
  state.cursor = { x: unit.x, y: unit.y };
  playSelect();
  refreshPreview(state);
}

export function setAbilityMode(state, abilityId, hooks) {
  const current = currentUnit(state);
  if (!current || current.team !== 'crew' || current.hasActed) return;
  if (!current.abilities.includes(abilityId)) return;
  state.selectedId = current.id;
  state.abilityMode = abilityId;
  if (ABILITIES[abilityId].target === 'self') {
    useAbility(state, current, abilityId, current.x, current.y);
    hooks.afterAction();
    return;
  }
  playSelect();
  refreshPreview(state);
}

export function tryMoveCurrent(state, x, y, hooks) {
  const current = currentUnit(state);
  if (!current || current.team !== 'crew' || current.hasMoved) return false;
  const path = findPath(state, current, x, y);
  if (!path || path.length <= 1) return false;
  moveUnitAlongPath(state, current, x, y);
  state.cursor = { x, y };
  if (isFireTile(state, x, y) && current.alive) {
    applyStatus(state, current, 'burning', 2);
    applyDamage(state, current, 2, 'fire');
  }
  hooks.afterAction();
  refreshPreview(state);
  return true;
}

export function tryUseAbilityAt(state, x, y, hooks) {
  const current = currentUnit(state);
  if (!current || current.team !== 'crew' || current.hasActed) return false;
  if (state.selectedId !== current.id) return false;
  const check = canUseAbility(state, current, state.abilityMode, x, y);
  if (!check.ok) return false;
  const preview = state.preview;
  const sameTarget = preview && preview.abilityId === state.abilityMode
    && ((preview.targetId && check.target && preview.targetId === check.target.id)
      || (!preview.targetId && state.hover && state.hover.x === x && state.hover.y === y));
  if (!sameTarget) {
    state.hover = { x, y };
    refreshPreview(state);
    return true;
  }
  useAbility(state, current, state.abilityMode, x, y);
  state.preview = null;
  hooks.afterAction();
  return true;
}

export function onTileClick(state, x, y, hooks) {
  if (state.phase !== 'play') return;
  const current = currentUnit(state);
  const clicked = unitAt(state, x, y);
  if (current && current.team === 'crew' && state.selectedId === current.id) {
    if (!current.hasActed && canUseAbility(state, current, state.abilityMode, x, y).ok
        && ABILITIES[state.abilityMode].target !== 'self'
        && !(clicked && clicked.id === current.id)) {
      if (tryUseAbilityAt(state, x, y, hooks)) return;
    }
    if (!current.hasMoved && !clicked && tryMoveCurrent(state, x, y, hooks)) return;
  }
  if (clicked) {
    selectUnit(state, clicked);
    return;
  }
  if (current) selectUnit(state, current);
}

export function onTileHover(state, x, y) {
  state.hover = { x, y };
  state.cursor = { x, y };
  refreshPreview(state);
}

export function handlePanelClick(state, px, py, hooks) {
  const overlay = overlayButton(state);
  if (overlay && px >= overlay.x && px <= overlay.x + overlay.w
      && py >= overlay.y && py <= overlay.y + overlay.h) {
    hooks.overlayAction(overlay.id);
    return true;
  }
  if (state.phase !== 'play') return false;
  for (const button of panelButtons(state)) {
    if (px < button.x || px > button.x + button.w || py < button.y || py > button.y + button.h) continue;
    if (button.abilityId) setAbilityMode(state, button.abilityId, hooks);
    else if (button.id === 'endturn') hooks.endActivation();
    else if (button.id === 'help') state.showHelp = !state.showHelp;
    else if (button.id === 'mute') hooks.toggleMute();
    return true;
  }
  return false;
}

export function onKeyDown(state, event, hooks) {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'h') { state.showHelp = !state.showHelp; return; }
  if (key === 'm') { hooks.toggleMute(); return; }
  if (state.showHelp) {
    if (key === 'escape') state.showHelp = false;
    return;
  }
  if (state.phase !== 'play') {
    if (key === 'enter' || key === ' ') {
      const overlay = overlayButton(state);
      if (overlay) hooks.overlayAction(overlay.id);
    }
    return;
  }
  const moves = {
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  };
  if (moves[key]) {
    const [dx, dy] = moves[key];
    state.cursor = {
      x: Math.max(0, Math.min(GRID_COLS - 1, state.cursor.x + dx)),
      y: Math.max(0, Math.min(GRID_ROWS - 1, state.cursor.y + dy)),
    };
    state.hover = { ...state.cursor };
    refreshPreview(state);
    return;
  }
  if (key === 'tab') {
    event.preventDefault();
    const crew = livingCrew(state);
    const index = crew.findIndex((u) => u.id === state.selectedId);
    selectUnit(state, crew[(index + 1) % crew.length]);
    return;
  }
  if (key === ' ') { hooks.endActivation(); return; }
  if (key === 'escape') {
    state.preview = null;
    state.abilityMode = 'attack';
    const current = currentUnit(state);
    if (current) selectUnit(state, current);
    return;
  }
  if (key === 'r') { hooks.restartMap(); return; }
  if (['1', '2', '3'].includes(key)) {
    const current = currentUnit(state);
    if (current && current.team === 'crew') {
      setAbilityMode(state, current.abilities[Number(key) - 1], hooks);
    }
    return;
  }
  if (key === 'enter') {
    onTileClick(state, state.cursor.x, state.cursor.y, hooks);
  }
}

export function attachInput(canvas, state, hooks) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    const tile = tileFromPixel(point.x, point.y);
    if (tile) onTileHover(state, tile.x, tile.y);
  });
  canvas.addEventListener('click', (event) => {
    const point = toCanvas(event);
    if (handlePanelClick(state, point.x, point.y, hooks)) return;
    const tile = tileFromPixel(point.x, point.y);
    if (tile) onTileClick(state, tile.x, tile.y, hooks);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    state.preview = null;
    state.abilityMode = 'attack';
    refreshPreview(state);
  });
  window.addEventListener('keydown', (event) => onKeyDown(state, event, hooks));
}

export function inspectedUnit(state) {
  return unitById(state, state.selectedId);
}

export function hoveredTerrainName(state) {
  return state.hover ? terrainAt(state, state.hover.x, state.hover.y) : null;
}
