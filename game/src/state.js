// Game state: campaign, initiative order, combat log, seeded randomness, tile lookups.

import { GRID_COLS, GRID_ROWS } from './config.js';
import { CAMPAIGN_MAPS, parseMap } from './maps.js';
import { CREW_ROSTER, HUSK_TYPES, createUnit } from './units.js';

export function createGameState(seed = 20261213) {
  return {
    seed,
    rngState: seed >>> 0,
    mapIndex: 0,
    mapDef: CAMPAIGN_MAPS[0],
    terrain: parseMap(CAMPAIGN_MAPS[0]),
    fireTiles: new Map(),
    oilTiles: new Set(),
    units: [],
    round: 1,
    order: [],
    orderIndex: 0,
    phase: 'play',
    selectedId: null,
    abilityMode: 'attack',
    hover: null,
    cursor: { x: 1, y: 3 },
    preview: null,
    log: [],
    banner: '',
    bannerUntil: 0,
    floaters: [],
    particles: [],
    projectiles: [],
    chainLines: [],
    shake: 0,
    time: 0,
    busyUntil: 0,
    sequence: [],
    stats: { combos: 0, shots: 0, hits: 0, kills: 0, roundsTotal: 0 },
    campaignComplete: false,
    muted: false,
    showHelp: false,
    started: false,
  };
}

export function rngNext(state) {
  state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
  let t = state.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function rngInt(state, low, high) {
  return low + Math.floor(rngNext(state) * (high - low + 1));
}

export function startMap(state, mapIndex, carryHp = null) {
  state.mapIndex = mapIndex;
  state.mapDef = CAMPAIGN_MAPS[mapIndex];
  state.terrain = parseMap(state.mapDef);
  state.fireTiles = new Map();
  state.oilTiles = new Set();
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      if (state.terrain[y][x] === 'oil') state.oilTiles.add(`${x},${y}`);
    }
  }
  state.units = [];
  CREW_ROSTER.forEach((template, i) => {
    const [x, y] = state.mapDef.crewSpawns[i];
    const unit = createUnit(template, x, y);
    if (carryHp && carryHp[template.kind] !== undefined) {
      unit.hp = Math.max(1, Math.min(unit.maxHp, carryHp[template.kind]));
    }
    state.units.push(unit);
  });
  for (const spawn of state.mapDef.huskSpawns) {
    state.units.push(createUnit(HUSK_TYPES[spawn.kind], spawn.x, spawn.y));
  }
  state.round = 1;
  state.phase = 'play';
  state.preview = null;
  state.abilityMode = 'attack';
  state.floaters = [];
  state.particles = [];
  state.projectiles = [];
  state.chainLines = [];
  state.sequence = [];
  rollInitiative(state);
  const first = currentUnit(state);
  state.selectedId = first ? first.id : null;
  state.cursor = first ? { x: first.x, y: first.y } : { x: 1, y: 3 };
  addLog(state, `${state.mapDef.name}: defeat all ${livingHusks(state).length} Husks!`);
  showBanner(state, state.mapDef.name.toUpperCase());
  return state;
}

export function rollInitiative(state) {
  const scored = livingUnits(state).map((unit) => ({
    id: unit.id,
    score: unit.speed * 10 + rngInt(state, 0, 9),
  }));
  scored.sort((a, b) => b.score - a.score);
  state.order = scored.map((entry) => entry.id);
  state.orderIndex = 0;
  for (const unit of state.units) {
    unit.hasMoved = false;
    unit.hasActed = false;
    unit.movedTiles = 0;
  }
}

export function currentUnit(state) {
  const id = state.order[state.orderIndex];
  return state.units.find((unit) => unit.id === id && unit.alive) || null;
}

export function nextActivation(state) {
  state.orderIndex += 1;
  while (state.orderIndex < state.order.length) {
    const unit = state.units.find((u) => u.id === state.order[state.orderIndex]);
    if (unit && unit.alive) break;
    state.orderIndex += 1;
  }
  if (state.orderIndex >= state.order.length) {
    state.round += 1;
    state.stats.roundsTotal += 1;
    for (const [key, turns] of [...state.fireTiles.entries()]) {
      if (turns - 1 <= 0) state.fireTiles.delete(key);
      else state.fireTiles.set(key, turns - 1);
    }
    rollInitiative(state);
    addLog(state, `— Round ${state.round}: initiative rolled again —`);
  }
  const unit = currentUnit(state);
  if (unit) {
    unit.hasMoved = false;
    unit.hasActed = false;
    unit.movedTiles = 0;
    unit.guarding = null;
    unit.overwatch = false;
    state.selectedId = unit.id;
    state.abilityMode = 'attack';
    state.preview = null;
    state.cursor = { x: unit.x, y: unit.y };
  }
  return unit;
}

export function livingUnits(state) {
  return state.units.filter((unit) => unit.alive);
}

export function livingCrew(state) {
  return livingUnits(state).filter((unit) => unit.team === 'crew');
}

export function livingHusks(state) {
  return livingUnits(state).filter((unit) => unit.team === 'husk');
}

export function unitById(state, id) {
  return state.units.find((unit) => unit.id === id) || null;
}

export function unitAt(state, x, y) {
  return livingUnits(state).find((unit) => unit.x === x && unit.y === y) || null;
}

export function terrainAt(state, x, y) {
  if (x < 0 || y < 0 || x >= GRID_COLS || y >= GRID_ROWS) return 'deep';
  return state.terrain[y][x];
}

export function isOilTile(state, x, y) {
  return state.oilTiles.has(`${x},${y}`);
}

export function isFireTile(state, x, y) {
  return state.fireTiles.has(`${x},${y}`);
}

export function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function showBanner(state, text) {
  state.banner = text;
  state.bannerUntil = state.time + 1.6;
}
