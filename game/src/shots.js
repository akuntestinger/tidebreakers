// Screenshot staging: deterministic real game states for ?shot=1..4 (no fake overlays).

import { addLog, startMap, unitAt } from './state.js';
import { previewAbility } from './abilities.js';
import { HUSK_TYPES, createUnit } from './units.js';

function findUnit(state, name) {
  return state.units.find((unit) => unit.name === name);
}

function place(state, name, x, y, hp, status = {}) {
  const unit = findUnit(state, name);
  unit.x = x;
  unit.y = y;
  unit.renderX = x;
  unit.renderY = y;
  if (hp !== undefined) unit.hp = hp;
  Object.assign(unit.status, status);
  return unit;
}

function setOrder(state, names, currentName) {
  const used = new Set();
  const order = [];
  for (const name of names) {
    const unit = state.units.find((u) => u.name === name && u.alive && !used.has(u.id));
    if (unit) {
      used.add(unit.id);
      order.push(unit.id);
    }
  }
  for (const unit of state.units) {
    if (unit.alive && !used.has(unit.id)) order.push(unit.id);
  }
  state.order = order;
  const current = findUnit(state, currentName);
  state.orderIndex = order.indexOf(current.id);
  state.selectedId = current.id;
  state.cursor = { x: current.x, y: current.y };
  return current;
}

function finishStaging(state, logLines) {
  state.phase = 'play';
  state.started = true;
  state.banner = '';
  state.bannerUntil = 0;
  state.log = [];
  for (const line of logLines) addLog(state, line);
}

export function stageShot1Cover(state) {
  startMap(state, 0);
  state.round = 3;
  state.stats = { combos: 1, shots: 6, hits: 5, kills: 1, roundsTotal: 2 };
  place(state, 'Mara', 3, 4, 14);
  const ivo = place(state, 'Ivo', 4, 6, 10);
  place(state, 'Sela', 2, 3, 9);
  place(state, 'Pip', 3, 5, 11);
  place(state, 'Wren', 5, 3, 8);
  const husks = state.units.filter((u) => u.team === 'husk');
  const [bruteA, skitterA, spitterTarget, skitterB, spitterB, bruteB] = husks;
  Object.assign(bruteA, { x: 8, y: 3, hp: 9 });
  bruteA.status.soaked = 2;
  Object.assign(skitterA, { x: 9, y: 2, hp: 7 });
  Object.assign(spitterTarget, { x: 5, y: 5, hp: 6 });
  Object.assign(skitterB, { x: 9, y: 5, hp: 5 });
  Object.assign(bruteB, { x: 8, y: 4, hp: 12 });
  spitterB.alive = false;
  spitterB.hp = 0;
  for (const unit of state.units) { unit.renderX = unit.x; unit.renderY = unit.y; }
  state.oilTiles.add('6,4');
  state.oilTiles.add('6,5');
  setOrder(state, ['Wren', 'Skitter', 'Pip', 'Husk Brute', 'Ivo', 'Spitter', 'Mara', 'Skitter', 'Sela', 'Husk Brute'], 'Ivo');
  state.abilityMode = 'attack';
  state.hover = { x: 5, y: 5 };
  state.cursor = { x: 5, y: 5 };
  state.preview = previewAbility(state, ivo, 'attack', 5, 5);
  finishStaging(state, [
    'Sela soaks the Brute — Pip, shock it next!',
    'Wren marks nothing yet. The tide is rising…',
    'YOUR MOVE — Ivo, high ground vs reef cover.',
  ]);
  return state;
}

export function stageShot2Combo(state) {
  startMap(state, 1);
  state.round = 4;
  state.stats = { combos: 3, shots: 11, hits: 9, kills: 7, roundsTotal: 3 };
  place(state, 'Mara', 3, 3, 13);
  place(state, 'Ivo', 2, 2, 9);
  place(state, 'Sela', 2, 4, 10);
  const pip = place(state, 'Pip', 4, 3, 11);
  place(state, 'Wren', 3, 5, 9);
  const husks = state.units.filter((u) => u.team === 'husk');
  const [bruteA, skitterA, spitterA, skitterB, spitterB, bruteB, spitterC] = husks;
  Object.assign(bruteA, { x: 6, y: 3, hp: 9 });
  bruteA.status.soaked = 2;
  Object.assign(skitterB, { x: 7, y: 4, hp: 7 });
  skitterB.status.soaked = 2;
  Object.assign(spitterC, { x: 7, y: 2, hp: 8 });
  spitterC.status.soaked = 2;
  Object.assign(bruteB, { x: 9, y: 5, hp: 10 });
  bruteB.status.marked = 2;
  Object.assign(skitterA, { x: 9, y: 2, hp: 7 });
  Object.assign(spitterA, { x: 8, y: 6, hp: 6 });
  spitterB.alive = false;
  spitterB.hp = 0;
  for (const unit of state.units) { unit.renderX = unit.x; unit.renderY = unit.y; }
  state.oilTiles.delete('5,5');
  state.oilTiles.delete('6,5');
  state.fireTiles.set('5,5', 2);
  state.fireTiles.set('6,5', 2);
  setOrder(state, ['Sela', 'Skitter', 'Wren', 'Husk Brute', 'Pip', 'Spitter', 'Mara', 'Ivo', 'Husk Brute', 'Spitter'], 'Pip');
  state.abilityMode = 'shock';
  state.hover = { x: 6, y: 3 };
  state.cursor = { x: 6, y: 3 };
  state.preview = previewAbility(state, pip, 'shock', 6, 3);
  finishStaging(state, [
    'Ivo ignites the oil channel — OIL + FIRE!',
    'Sela soaks 3 Husks in the shallows.',
    'Pip: Shock Bomb ready. Wet Husks conduct!',
  ]);
  return state;
}

export function stageShot3Boss(state) {
  startMap(state, 2);
  state.round = 5;
  state.stats = { combos: 5, shots: 17, hits: 13, kills: 13, roundsTotal: 4 };
  const mara = place(state, 'Mara', 6, 5, 12);
  place(state, 'Ivo', 3, 3, 7);
  const sela = place(state, 'Sela', 6, 4, 8);
  place(state, 'Pip', 4, 5, 9);
  place(state, 'Wren', 6, 2, 6);
  mara.guarding = sela.id;
  const captain = place(state, 'Drowned Captain', 8, 2, 15);
  const others = state.units.filter((u) => u.team === 'husk' && u.kind !== 'captain');
  const spots = [
    [7, 3, 10], [9, 4, 7], [8, 1, 8], [7, 5, 5], [9, 6, 6],
  ];
  others.forEach((unit, i) => {
    const [x, y, hp] = spots[i];
    Object.assign(unit, { x, y, hp });
  });
  for (const unit of state.units) { unit.renderX = unit.x; unit.renderY = unit.y; }
  setOrder(state, ['Wren', 'Skitter', 'Pip', 'Drowned Captain', 'Mara', 'Husk Brute', 'Sela', 'Spitter', 'Ivo', 'Skitter'], 'Drowned Captain');
  state.selectedId = captain.id;
  state.hover = { x: 8, y: 2 };
  state.cursor = { x: 8, y: 2 };
  state.preview = null;
  finishStaging(state, [
    'Mara guards Sela — hits on her hit Mara instead.',
    'The Captain raises his harpoon…',
    'HUSKS ACT — hold the Beacon Steps!',
  ]);
  state.banner = '⚠ HUSKS ACT';
  state.bannerUntil = state.time + 999;
  return state;
}

export function stageShot4Victory(state) {
  startMap(state, 2);
  state.round = 4;
  state.stats = { combos: 7, shots: 24, hits: 18, kills: 20, roundsTotal: 17 };
  place(state, 'Mara', 1, 5, 9);
  place(state, 'Ivo', 1, 2, 7);
  place(state, 'Sela', 0, 4, 8);
  place(state, 'Pip', 2, 6, 10);
  place(state, 'Wren', 2, 1, 6);
  for (const unit of state.units) {
    if (unit.team === 'husk') {
      unit.alive = false;
      unit.hp = 0;
    }
    unit.renderX = unit.x;
    unit.renderY = unit.y;
  }
  setOrder(state, ['Wren', 'Pip', 'Mara', 'Sela', 'Ivo'], 'Mara');
  state.hover = null;
  state.preview = null;
  finishStaging(state, [
    'Pip\'s Shock chained through 3 SOAKED Husks!',
    'The Drowned Captain sinks beneath the causeway.',
    'The beacon flares back to life!',
  ]);
  state.phase = 'victory';
  state.campaignComplete = true;
  return state;
}

export const SHOT_STAGERS = {
  1: stageShot1Cover,
  2: stageShot2Combo,
  3: stageShot3Boss,
  4: stageShot4Victory,
};

export function stageShot(state, shotNumber) {
  const stager = SHOT_STAGERS[shotNumber];
  if (stager) stager(state);
  return state;
}

export function spawnSummonedSkitters(state, captain) {
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
  let spawned = 0;
  for (const [dx, dy] of spots) {
    if (spawned >= 1) break;
    const x = captain.x + dx;
    const y = captain.y + dy;
    if (x < 0 || y < 0 || x > 10 || y > 7) continue;
    if (unitAt(state, x, y)) continue;
    if (state.terrain[y][x] === 'deep') continue;
    const skitter = createUnit(HUSK_TYPES.skitter, x, y);
    state.units.push(skitter);
    state.order.push(skitter.id);
    spawned += 1;
  }
  return spawned;
}
