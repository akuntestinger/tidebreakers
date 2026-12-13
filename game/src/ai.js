// Husk AI: scores every reachable tile × target, then acts with visible telegraphing.

import { manhattan } from './config.js';
import { addLog, isFireTile, isOilTile, livingCrew, rngNext, terrainAt } from './state.js';
import { canAttackFrom, findPath, reachableTiles } from './pathfinding.js';
import { applyDamage, applyStatus, hitChanceBreakdown } from './combat.js';
import { checkOverwatch, useAbility } from './abilities.js';
import { tweenMove } from './animation.js';
import { playStep } from './audio.js';

export function scoreEnemyTile(state, unit, x, y) {
  let score = 0;
  const terrain = terrainAt(state, x, y);
  if (terrain === 'reef') score += 6;
  if (terrain === 'high') score += 5;
  if (terrain === 'shallows') score -= 9;
  if (isFireTile(state, x, y)) score -= 30;
  if (isOilTile(state, x, y)) score -= 7;
  const nearestCrew = Math.min(...livingCrew(state).map((c) => manhattan(x, y, c.x, c.y)), 99);
  if (unit.kind === 'spitter' || unit.kind === 'captain') {
    score += nearestCrew >= 2 && nearestCrew <= 3 ? 8 : -nearestCrew * 2;
  } else {
    score -= nearestCrew * 3;
  }
  return score;
}

export function chooseEnemyAction(state, unit) {
  const crew = livingCrew(state);
  if (crew.length === 0) return { type: 'wait' };
  const { tiles } = reachableTiles(state, unit);
  let best = null;
  for (const spot of tiles) {
    const tileScore = scoreEnemyTile(state, unit, spot.x, spot.y);
    for (const target of crew) {
      if (!canAttackFrom(state, unit, spot.x, spot.y, target)) continue;
      const ghost = { ...unit, x: spot.x, y: spot.y };
      const hit = hitChanceBreakdown(state, ghost, target).total / 100;
      let score = tileScore + unit.damage * hit * 4;
      if (unit.damage >= target.hp) score += 60;
      score += (target.maxHp - target.hp) * 0.8;
      if (unit.kind === 'skitter') score += (14 - target.hp) * 1.6;
      if (target.status.marked > 0) score -= 4;
      if (terrainAt(state, target.x, target.y) === 'shallows') score += 5;
      score += rngNext(state) * 3;
      const abilityId = unit.kind === 'brute' && manhattan(spot.x, spot.y, target.x, target.y) === 1
        ? 'slam'
        : unit.kind === 'captain' && manhattan(spot.x, spot.y, target.x, target.y) >= 2
          ? 'drag' : 'attack';
      if (!best || score > best.score) {
        best = { type: 'attack', moveTo: spot, targetId: target.id, abilityId, score };
      }
    }
    const advanceScore = tileScore - Math.min(...crew.map((c) => manhattan(spot.x, spot.y, c.x, c.y))) * 4
      + rngNext(state) * 2;
    if (!best || advanceScore > best.score) {
      best = { type: 'advance', moveTo: spot, score: advanceScore };
    }
  }
  return best || { type: 'wait' };
}

export function moveUnitAlongPath(state, unit, targetX, targetY) {
  const path = findPath(state, unit, targetX, targetY);
  if (!path || path.length <= 1) return false;
  unit.movedTiles = path.length - 1;
  unit.x = targetX;
  unit.y = targetY;
  unit.hasMoved = true;
  tweenMove(state, unit, path.slice(1));
  playStep();
  if (terrainAt(state, targetX, targetY) === 'shallows') {
    unit.status.soaked = Math.max(unit.status.soaked, 2);
    addLog(state, `${unit.name} wades into the shallows and is SOAKED.`);
  }
  if (isFireTile(state, targetX, targetY) && unit.alive) {
    applyStatus(state, unit, 'burning', 2);
    applyDamage(state, unit, 2, 'fire');
  }
  return true;
}

export function runEnemyActivation(state, unit, schedule) {
  const plan = chooseEnemyAction(state, unit);
  const steps = [];
  if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
    steps.push(() => {
      moveUnitAlongPath(state, unit, plan.moveTo.x, plan.moveTo.y);
      checkOverwatch(state, unit);
    });
  }
  if (plan.type === 'attack') {
    steps.push(() => {
      const target = state.units.find((u) => u.id === plan.targetId);
      if (unit.alive && target && target.alive) {
        useAbility(state, unit, plan.abilityId, target.x, target.y);
      }
    });
  } else if (plan.type === 'advance') {
    steps.push(() => addLog(state, `${unit.name} shambles closer through the surf.`));
  }
  if (schedule) {
    steps.forEach((step, i) => schedule(0.55 + i * 0.85, step));
    return 0.55 + steps.length * 0.85 + 0.35;
  }
  steps.forEach((step) => step());
  return 0;
}
