// TIDEBREAKERS boot + game loop: turns, enemy activations, campaign flow, rendering.

import { GRID_COLS, GRID_ROWS, VIEW_HEIGHT, VIEW_WIDTH, manhattan } from './config.js';
import {
  addLog, createGameState, currentUnit, livingCrew, livingHusks, nextActivation,
  showBanner, startMap, unitAt, unitById,
} from './state.js';
import { abilityRange, checkCaptainSummon } from './abilities.js';
import { attackRangeTiles, findPath, reachableTiles, threatZone } from './pathfinding.js';
import { startOfTurnEffects } from './combat.js';
import { runEnemyActivation } from './ai.js';
import { drawBoard } from './render-board.js';
import {
  drawEndOverlay, drawFooter, drawHelpOverlay, drawInitiativeRibbon,
  drawObjectiveBanner, drawThreatTooltip, drawTurnBanner, drawUnitPanel,
} from './render-ui.js';
import { drawEffects, spawnParticles, updateAnimations } from './animation.js';
import { attachInput, refreshPreview } from './input.js';
import { spawnSummonedSkitters, stageShot } from './shots.js';
import * as sfx from './audio.js';

const state = createGameState();
let activationKey = '';
let enemyScheduledKey = '';
let autoEndAt = 0;

export function schedule(delaySeconds, fn) {
  state.sequence.push({ at: state.time + delaySeconds, fn });
}

export function checkMapEnd() {
  if (state.phase !== 'play') return true;
  if (livingHusks(state).length === 0) {
    if (state.mapIndex >= 2) {
      state.phase = 'victory';
      state.campaignComplete = true;
      addLog(state, 'The beacon flares back to life — VICTORY!');
      sfx.playVictory();
      for (let i = 0; i < 5; i++) {
        spawnParticles(state, 2 + i * 2, 2 + (i % 3), '#ffd23d', 22);
      }
    } else {
      state.phase = 'mapclear';
      addLog(state, `${state.mapDef.name} cleared!`);
      sfx.playVictory();
    }
    return true;
  }
  if (livingCrew(state).length === 0) {
    state.phase = 'defeat';
    addLog(state, 'Every crew member is down…');
    sfx.playDefeat();
    return true;
  }
  return false;
}

export function endActivation() {
  if (state.phase !== 'play') return;
  if (checkMapEnd()) return;
  const unit = nextActivation(state);
  activationKey = '';
  enemyScheduledKey = '';
  autoEndAt = 0;
  if (unit) {
    showBanner(state, unit.team === 'crew' ? `YOUR MOVE — ${unit.name.toUpperCase()}` : '⚠ HUSKS ACT');
  }
}

export function advanceCampaign() {
  const carry = {};
  for (const unit of state.units.filter((u) => u.team === 'crew')) {
    carry[unit.kind] = unit.maxHp; // full heal (and revive) between maps
  }
  startMap(state, Math.min(2, state.mapIndex + 1), carry);
  activationKey = '';
  enemyScheduledKey = '';
}

export function startCampaign() {
  state.stats = { combos: 0, shots: 0, hits: 0, kills: 0, roundsTotal: 0 };
  state.campaignComplete = false;
  state.started = true;
  startMap(state, 0);
  activationKey = '';
  enemyScheduledKey = '';
}

function restartMap() {
  const carry = {};
  for (const unit of state.units.filter((u) => u.team === 'crew')) {
    carry[unit.kind] = unit.maxHp;
  }
  startMap(state, state.mapIndex, carry);
  activationKey = '';
  enemyScheduledKey = '';
}

function afterAction() {
  if (checkCaptainSummon(state)) {
    const captain = livingHusks(state).find((u) => u.kind === 'captain');
    const spawned = spawnSummonedSkitters(state, captain);
    if (spawned > 0) {
      addLog(state, `The Captain calls ${spawned} Skitter${spawned > 1 ? 's' : ''} from the deep!`);
      showBanner(state, '⚠ THE CAPTAIN SUMMONS A SKITTER');
      sfx.playSplash();
    }
  }
  if (checkMapEnd()) return;
  const current = currentUnit(state);
  if (current && current.team === 'crew' && current.hasActed && current.hasMoved) {
    autoEndAt = state.time + 0.65;
  }
  refreshPreview(state);
}

const hooks = {
  endActivation,
  restartMap,
  afterAction,
  toggleMute() {
    state.muted = !state.muted;
    sfx.setMuted(state.muted);
  },
  overlayAction(id) {
    if (id === 'start' || id === 'again') startCampaign();
    else if (id === 'nextmap') advanceCampaign();
  },
};

function perimeterTiles(tiles) {
  const set = new Set(tiles.map((t) => `${t.x},${t.y}`));
  return tiles.filter((tile) => [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .some(([dx, dy]) => !set.has(`${tile.x + dx},${tile.y + dy}`)));
}

export function computeUi() {
  const current = currentUnit(state);
  const selected = unitById(state, state.selectedId) || current;
  const ui = {
    currentId: current ? current.id : null,
    moveTiles: null, rangeTiles: null, abilityTiles: null,
    threatTiles: null, threatUnit: null, path: null,
  };
  if (!selected || state.phase === 'title') return ui;
  const hovered = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  if (hovered && hovered.team === 'husk') ui.threatUnit = hovered;
  else if (selected.team === 'husk') ui.threatUnit = selected;
  if (ui.threatUnit) ui.threatTiles = threatZone(state, ui.threatUnit);
  const isCurrentCrew = current && selected.id === current.id && selected.team === 'crew';
  if (isCurrentCrew && state.phase === 'play') {
    if (!selected.hasMoved) {
      ui.moveTiles = reachableTiles(state, selected).tiles
        .filter((tile) => !(tile.x === selected.x && tile.y === selected.y));
      if (state.hover && ui.moveTiles.some((t) => t.x === state.hover.x && t.y === state.hover.y)) {
        ui.path = findPath(state, selected, state.hover.x, state.hover.y);
      }
    }
    if (!selected.hasActed) {
      if (state.abilityMode === 'attack') {
        const all = attackRangeTiles(state, selected);
        const enemyTiles = all.filter((tile) => {
          const occupant = unitAt(state, tile.x, tile.y);
          return occupant && occupant.team === 'husk';
        });
        ui.rangeTiles = [...perimeterTiles(all), ...enemyTiles];
      } else {
        const { rangeMin, rangeMax } = abilityRange(state, selected, state.abilityMode);
        const all = [];
        for (let y = 0; y < GRID_ROWS; y++) {
          for (let x = 0; x < GRID_COLS; x++) {
            const d = manhattan(selected.x, selected.y, x, y);
            if (d >= rangeMin && d <= rangeMax) all.push({ x, y });
          }
        }
        ui.rangeTiles = perimeterTiles(all);
      }
    }
  } else if (selected.team === 'crew' && state.phase === 'play') {
    ui.rangeTiles = perimeterTiles(attackRangeTiles(state, selected));
  }
  if (state.preview?.chainIds) {
    ui.abilityTiles = state.preview.chainIds
      .map((id) => unitById(state, id))
      .filter(Boolean)
      .map((unit) => ({ x: unit.x, y: unit.y }));
  } else if (state.hover && (state.abilityMode === 'soak' || state.abilityMode === 'oilflask')
      && isCurrentCrew && !selected.hasActed) {
    ui.abilityTiles = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: state.hover.x + dx, y: state.hover.y + dy }))
      .filter((tile) => tile.x >= 0 && tile.y >= 0 && tile.x < GRID_COLS && tile.y < GRID_ROWS);
  }
  return ui;
}

function beginActivationIfNeeded() {
  if (state.phase !== 'play') return;
  const unit = currentUnit(state);
  if (!unit) {
    endActivation();
    return;
  }
  const key = `${state.mapIndex}:${state.round}:${state.orderIndex}:${unit.id}`;
  if (key === activationKey) return;
  activationKey = key;
  startOfTurnEffects(state, unit);
  if (!unit.alive) {
    schedule(0.5, endActivation);
    return;
  }
  if (checkMapEnd()) return;
  if (unit.team === 'husk' && enemyScheduledKey !== key) {
    enemyScheduledKey = key;
    const duration = runEnemyActivation(state, unit, schedule);
    schedule(duration, () => {
      afterAction();
      endActivation();
    });
  }
}

export function gameLoop(ctx, nowMs) {
  const dt = Math.min(0.05, Math.max(0, (nowMs - (gameLoop.lastMs || nowMs)) / 1000));
  gameLoop.lastMs = nowMs;
  updateAnimations(state, dt);
  const due = state.sequence.filter((entry) => entry.at <= state.time);
  state.sequence = state.sequence.filter((entry) => entry.at > state.time);
  for (const entry of due) entry.fn();
  beginActivationIfNeeded();
  if (autoEndAt && state.time >= autoEndAt) {
    autoEndAt = 0;
    endActivation();
  }
  render(ctx);
  requestAnimationFrame((next) => gameLoop(ctx, next));
}

export function render(ctx) {
  const ui = computeUi();
  ctx.save();
  ctx.fillStyle = '#0a2e3e';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const seaGrad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  seaGrad.addColorStop(0, '#0e4a5e');
  seaGrad.addColorStop(1, '#07222e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawObjectiveBanner(ctx, state);
  drawInitiativeRibbon(ctx, state);
  drawBoard(ctx, state, ui);
  drawUnitPanel(ctx, state, ui);
  drawFooter(ctx, state, ui);
  drawThreatTooltip(ctx, state, ui);
  drawTurnBanner(ctx, state);
  drawEffects(ctx, state);
  drawEndOverlay(ctx, state);
  drawHelpOverlay(ctx, state);
  ctx.restore();
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get('shot'));
  if (shot >= 1 && shot <= 4) {
    stageShot(state, shot);
    activationKey = `${state.mapIndex}:${state.round}:${state.orderIndex}:${currentUnit(state)?.id}`;
    enemyScheduledKey = activationKey;
  } else {
    startMap(state, 0);
    state.phase = 'title';
    state.banner = '';
    state.bannerUntil = 0;
  }
  attachInput(canvas, state, hooks);
  requestAnimationFrame((now) => gameLoop(ctx, now));
  return state;
}

if (typeof document !== 'undefined') {
  boot();
}
