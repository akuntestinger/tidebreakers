// Abilities and combos: Soak→Shock, Oil→Ignite, Push→Drown, Mark→Crit, Guard, Overwatch.

import { GRID_COLS, GRID_ROWS, TERRAIN, manhattan } from './config.js';
import {
  addLog, isFireTile, isOilTile, livingHusks, livingUnits, terrainAt, unitAt,
} from './state.js';
import { applyDamage, applyStatus, previewAttack, resolveAttack } from './combat.js';
import { floatingText, launchProjectile, screenShake, spawnParticles } from './animation.js';
import * as sfx from './audio.js';

export const ABILITIES = {
  attack: { id: 'attack', name: 'Attack', icon: '⚔', target: 'enemy', blurb: 'Basic weapon attack.' },
  shove: { id: 'shove', name: 'Shove', icon: '🛡', target: 'enemy', rangeMin: 1, rangeMax: 1, blurb: 'Push 2 tiles. Into shallows = 3 drown damage!' },
  guard: { id: 'guard', name: 'Guard', icon: '✦', target: 'ally', rangeMin: 1, rangeMax: 1, blurb: 'Take hits meant for an adjacent ally.' },
  ignite: { id: 'ignite', name: 'Ignite Bolt', icon: '🔥', target: 'any', rangeMin: 2, rangeMax: 4, blurb: 'Sets oil ablaze; burns the target.' },
  overwatch: { id: 'overwatch', name: 'Overwatch', icon: '👁', target: 'self', blurb: 'Reaction shot at the first Husk that moves in range.' },
  soak: { id: 'soak', name: 'Soak', icon: '💧', target: 'tile', rangeMin: 0, rangeMax: 3, blurb: 'Cross of tide: SOAKED + 1 dmg. Sets up Shock.' },
  pull: { id: 'pull', name: 'Pull', icon: '🪝', target: 'enemy', rangeMin: 1, rangeMax: 3, blurb: 'Drag a Husk 2 tiles toward Sela.' },
  oilflask: { id: 'oilflask', name: 'Oil Flask', icon: '🛢', target: 'tile', rangeMin: 1, rangeMax: 3, blurb: 'Coat a cross of tiles in oil. Then ignite it.' },
  shock: { id: 'shock', name: 'Shock Bomb', icon: '⚡', target: 'enemy', rangeMin: 1, rangeMax: 3, blurb: 'Chains through SOAKED Husks, +2 damage each.' },
  mark: { id: 'mark', name: 'Mark', icon: '◎', target: 'enemy', rangeMin: 1, rangeMax: 4, blurb: 'Target: +20% to be hit, 50% crit chance.' },
  dive: { id: 'dive', name: 'Dive', icon: '🪽', target: 'enemy', rangeMin: 1, rangeMax: 1, blurb: '+2 damage if Wren moved 3+ tiles this turn.' },
  slam: { id: 'slam', name: 'Slam', icon: '🦀', target: 'enemy', rangeMin: 1, rangeMax: 1, blurb: 'Heavy claw hit that pushes 1 tile.' },
  drag: { id: 'drag', name: 'Harpoon Drag', icon: '⚓', target: 'enemy', rangeMin: 1, rangeMax: 3, blurb: 'Drags the target 2 tiles.' },
};

export function abilityRange(state, unit, abilityId) {
  const def = ABILITIES[abilityId];
  let rangeMin = def.rangeMin ?? unit.rangeMin;
  let rangeMax = def.rangeMax ?? unit.rangeMax;
  if (terrainAt(state, unit.x, unit.y) === 'high' && rangeMax > 1) rangeMax += 1;
  return { rangeMin, rangeMax };
}

export function canUseAbility(state, unit, abilityId, x, y) {
  const def = ABILITIES[abilityId];
  if (!def) return { ok: false, reason: 'Unknown ability' };
  if (def.target === 'self') return { ok: true, target: unit };
  const { rangeMin, rangeMax } = abilityRange(state, unit, abilityId);
  const distance = manhattan(unit.x, unit.y, x, y);
  if (distance < rangeMin) return { ok: false, reason: `Too close (min range ${rangeMin})` };
  if (distance > rangeMax) return { ok: false, reason: `Out of range (max ${rangeMax})` };
  const target = unitAt(state, x, y);
  if (def.target === 'enemy') {
    if (!target || target.team === unit.team) return { ok: false, reason: 'Pick an enemy' };
  }
  if (def.target === 'ally') {
    if (!target || target.team !== unit.team || target.id === unit.id) {
      return { ok: false, reason: 'Pick an adjacent ally' };
    }
  }
  if (def.target === 'any' && !target && !isOilTile(state, x, y)) {
    return { ok: false, reason: 'Pick a Husk or an oil slick' };
  }
  return { ok: true, target };
}

export function crossTiles(x, y) {
  return [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
    .filter(([cx, cy]) => cx >= 0 && cy >= 0 && cx < GRID_COLS && cy < GRID_ROWS)
    .map(([cx, cy]) => ({ x: cx, y: cy }));
}

export function shockChainTargets(state, primary) {
  const chain = [primary];
  if (primary.status.soaked <= 0) return chain;
  const seen = new Set([primary.id]);
  const queue = [primary];
  while (queue.length > 0) {
    const from = queue.shift();
    for (const other of livingUnits(state)) {
      if (other.team !== primary.team || seen.has(other.id)) continue;
      if (other.status.soaked <= 0) continue;
      if (manhattan(from.x, from.y, other.x, other.y) <= 2) {
        seen.add(other.id);
        chain.push(other);
        queue.push(other);
      }
    }
  }
  return chain;
}

export function previewAbility(state, unit, abilityId, x, y) {
  const check = canUseAbility(state, unit, abilityId, x, y);
  if (!check.ok) return null;
  const def = ABILITIES[abilityId];
  const target = check.target;
  if (abilityId === 'attack' || abilityId === 'slam' || abilityId === 'drag') {
    return previewAttack(state, unit, target, {
      abilityId, title: `${unit.name} → ${target.name}`,
      statusLine: unit.kind === 'spitter' ? 'Applies ACID (1/turn)' : null,
    });
  }
  if (abilityId === 'dive') {
    const bonus = unit.movedTiles >= 3 ? 2 : 0;
    const preview = previewAttack(state, unit, target, {
      abilityId, damage: unit.damage + bonus, title: `${unit.name} dives on ${target.name}`,
    });
    if (bonus) preview.comboLines.push('DIVE +2 damage (moved 3+ tiles)!');
    return preview;
  }
  if (abilityId === 'shock') {
    const chain = shockChainTargets(state, target);
    const soaked = target.status.soaked > 0;
    const preview = previewAttack(state, unit, target, {
      abilityId, damage: unit.damage + (soaked ? 2 : 0), ignoresCover: true,
      forceRanged: manhattan(unit.x, unit.y, x, y) > 1,
      title: `${unit.name} shocks ${target.name}`, noCounter: true,
    });
    preview.damageHigh = preview.damageLow;
    preview.hitChance = 100;
    preview.breakdownLines = [{ label: 'Lobbed bomb — always lands, ignores cover', value: 100 }];
    if (chain.length > 1) preview.comboLines.unshift(`⚡ SHOCK chains ×${chain.length} through SOAKED Husks!`);
    else if (soaked) preview.comboLines.unshift('⚡ SOAKED: +2 shock damage!');
    preview.chainIds = chain.map((u) => u.id);
    return preview;
  }
  if (abilityId === 'ignite') {
    if (target && target.team !== unit.team) {
      const preview = previewAttack(state, unit, target, {
        abilityId, damage: 3, title: `${unit.name} ignites ${target.name}`,
        statusLine: 'Applies BURNING (2/turn)', noCounter: true,
      });
      return preview;
    }
    return {
      attackerId: unit.id, targetId: null, abilityId,
      title: `${unit.name} ignites the oil slick`,
      damageLow: 2, damageHigh: 2, hitChance: 100,
      breakdownLines: [{ label: 'Oil always catches', value: 100 }],
      critChance: 0, comboLines: ['OIL + FIRE = BURNING 2/turn!'],
      statusLine: 'Every connected oil tile burns', counter: null,
    };
  }
  const simple = {
    shove: {
      title: `${unit.name} shoves ${target?.name ?? 'the tile'}`, damageLow: 2, damageHigh: 2,
      comboLines: ['Push 2 — into shallows = 3 drown damage!'],
    },
    pull: {
      title: `${unit.name} pulls ${target?.name ?? 'the tile'}`, damageLow: 1, damageHigh: 1,
      comboLines: ['Drag 2 toward Sela — into shallows or fire!'],
    },
    mark: {
      title: `${unit.name} marks ${target?.name ?? 'the tile'}`, damageLow: 0, damageHigh: 0,
      comboLines: ['◎ MARKED: +20% hit, 50% crit for everyone!'],
    },
    soak: {
      title: `${unit.name} soaks the tide-cross`, damageLow: 1, damageHigh: 1,
      comboLines: ['💧 SOAKED Husks conduct ⚡ SHOCK!'],
    },
    oilflask: {
      title: `${unit.name} throws an oil flask`, damageLow: 0, damageHigh: 0,
      comboLines: ['🛢 Then Ivo ignites it: OIL + FIRE!'],
    },
    guard: {
      title: `${unit.name} guards ${target?.name ?? 'the tile'}`, damageLow: 0, damageHigh: 0,
      comboLines: ['Hits on the ally are redirected to Mara.'],
    },
  }[abilityId];
  if (!simple) return null;
  return {
    attackerId: unit.id, targetId: target ? target.id : null, abilityId,
    hitChance: 100, breakdownLines: [{ label: 'Always lands', value: 100 }],
    critChance: 0, statusLine: def.blurb, counter: null, ...simple,
  };
}

export function displaceUnit(state, unit, dx, dy, steps, cause) {
  let moved = 0;
  let passedShallows = false;
  for (let i = 0; i < steps; i++) {
    const nx = unit.x + dx;
    const ny = unit.y + dy;
    if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) {
      floatingText(state, unit, 'SLAMMED!', '#ffd23d', 17);
      applyDamage(state, unit, 2, cause);
      break;
    }
    const terrain = terrainAt(state, nx, ny);
    const occupant = unitAt(state, nx, ny);
    if (occupant) {
      floatingText(state, unit, 'CRASH!', '#ffd23d', 17);
      applyDamage(state, unit, 2, cause);
      applyDamage(state, occupant, 1, cause);
      break;
    }
    if (!TERRAIN[terrain].passable && !unit.flies) {
      floatingText(state, unit, 'INTO THE DEEP!', '#7ce7ff', 17);
      applyDamage(state, unit, 3, 'drowning');
      if (unit.team === 'husk') state.stats.combos += 1;
      break;
    }
    unit.x = nx;
    unit.y = ny;
    moved += 1;
    if (terrain === 'shallows') passedShallows = true;
  }
  if (moved > 0 && unit.alive) {
    const terrain = terrainAt(state, unit.x, unit.y);
    if (terrain === 'shallows' || passedShallows) {
      applyStatus(state, unit, 'soaked', 2);
      floatingText(state, unit, 'DROWNING −3!', '#7ce7ff', 19);
      addLog(state, `${unit.name} is forced into the shallows and drowns for 3!`);
      if (unit.team === 'husk') state.stats.combos += 1;
      sfx.playSplash();
      applyDamage(state, unit, 3, 'drowning');
    }
    if (unit.alive && isFireTile(state, unit.x, unit.y)) {
      applyStatus(state, unit, 'burning', 2);
      addLog(state, `${unit.name} lands in fire and burns for 2!`);
      applyDamage(state, unit, 2, 'fire');
    }
  }
  return moved;
}

export function igniteOilAt(state, x, y, sourceName) {
  if (!isOilTile(state, x, y)) return 0;
  const seen = new Set();
  const queue = [{ x, y }];
  let lit = 0;
  while (queue.length > 0) {
    const tile = queue.shift();
    const key = `${tile.x},${tile.y}`;
    if (seen.has(key) || !state.oilTiles.has(key)) continue;
    seen.add(key);
    state.oilTiles.delete(key);
    state.fireTiles.set(key, 2);
    lit += 1;
    spawnParticles(state, tile.x, tile.y, '#ff8a3d', 8);
    const victim = unitAt(state, tile.x, tile.y);
    if (victim) {
      applyStatus(state, victim, 'burning', 2);
      addLog(state, `${victim.name} is caught in the burning oil for 2!`);
      applyDamage(state, victim, 2, 'burning oil');
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      queue.push({ x: tile.x + dx, y: tile.y + dy });
    }
  }
  if (lit > 0) {
    addLog(state, `${sourceName} ignites ${lit} oil tile${lit > 1 ? 's' : ''} — OIL + FIRE!`);
    state.stats.combos += 1;
    sfx.playIgnite();
  }
  return lit;
}

export function useAbility(state, unit, abilityId, x, y) {
  const check = canUseAbility(state, unit, abilityId, x, y);
  if (!check.ok) return { ok: false, reason: check.reason };
  const target = check.target;
  unit.hasActed = true;

  if (abilityId === 'attack' || abilityId === 'slam' || abilityId === 'drag' || abilityId === 'dive') {
    if (manhattan(unit.x, unit.y, target.x, target.y) > 1) launchProjectile(state, unit, target);
    sfx.playShot();
    const bonus = abilityId === 'dive' && unit.movedTiles >= 3 ? 2 : 0;
    const result = resolveAttack(state, unit, target, {
      abilityId, bonusDamage: bonus,
      onHit: (victim) => {
        if (unit.kind === 'spitter') applyStatus(state, victim, 'acid', 2);
      },
    });
    if (result.hit && target.alive && (abilityId === 'slam')) {
      screenShake(state, 7);
      displaceUnit(state, target, Math.sign(target.x - unit.x), Math.sign(target.y - unit.y), 1, 'slam');
    }
    if (result.hit && target.alive && abilityId === 'drag') {
      displaceUnit(state, target, Math.sign(unit.x - target.x), Math.sign(unit.y - target.y), 2, 'harpoon');
    }
    return { ok: true };
  }

  if (abilityId === 'shove') {
    sfx.playThud();
    screenShake(state, 5);
    addLog(state, `${unit.name} shoves ${target.name} toward the sea!`);
    applyDamage(state, target, 2, 'shove');
    if (target.alive) {
      displaceUnit(state, target, Math.sign(target.x - unit.x), Math.sign(target.y - unit.y), 2, 'shove');
    }
    return { ok: true };
  }

  if (abilityId === 'pull') {
    addLog(state, `${unit.name}'s tide-hook drags ${target.name} closer!`);
    applyDamage(state, target, 1, 'pull');
    if (target.alive) {
      displaceUnit(state, target, Math.sign(unit.x - target.x), Math.sign(unit.y - target.y), 2, 'pull');
    }
    sfx.playSplash();
    return { ok: true };
  }

  if (abilityId === 'guard') {
    unit.guarding = target.id;
    floatingText(state, target, 'GUARDED ✦', '#ffd23d', 18);
    addLog(state, `${unit.name} guards ${target.name}.`);
    sfx.playSelect();
    return { ok: true };
  }

  if (abilityId === 'overwatch') {
    unit.overwatch = true;
    floatingText(state, unit, 'OVERWATCH 👁', '#ffe9a8', 18);
    addLog(state, `${unit.name} watches the causeway, crossbow ready.`);
    sfx.playSelect();
    return { ok: true };
  }

  if (abilityId === 'soak') {
    sfx.playSplash();
    let soakedCount = 0;
    for (const tile of crossTiles(x, y)) {
      state.fireTiles.delete(`${tile.x},${tile.y}`);
      spawnParticles(state, tile.x, tile.y, '#4dc3ff', 7);
      const victim = unitAt(state, tile.x, tile.y);
      if (victim && victim.team !== unit.team) {
        applyStatus(state, victim, 'soaked', 2);
        applyDamage(state, victim, 1, 'soak');
        soakedCount += 1;
      }
    }
    addLog(state, soakedCount > 0
      ? `${unit.name} soaks ${soakedCount} Husk${soakedCount > 1 ? 's' : ''} — now SHOCK them!`
      : `${unit.name} calls a wave over empty stone.`);
    return { ok: true };
  }

  if (abilityId === 'oilflask') {
    let coated = 0;
    for (const tile of crossTiles(x, y)) {
      const terrain = terrainAt(state, tile.x, tile.y);
      if (TERRAIN[terrain].passable && !isFireTile(state, tile.x, tile.y)) {
        state.oilTiles.add(`${tile.x},${tile.y}`);
        coated += 1;
        spawnParticles(state, tile.x, tile.y, '#8a7bd8', 5);
      }
    }
    addLog(state, `${unit.name} coats ${coated} tiles in oil. Ignite it!`);
    sfx.playSplash();
    return { ok: true };
  }

  if (abilityId === 'shock') {
    const chain = shockChainTargets(state, target);
    sfx.playShock();
    launchProjectile(state, unit, target, '#7ce7ff');
    for (let i = 1; i < chain.length; i++) {
      state.chainLines.push({
        x0: chain[i - 1].x, y0: chain[i - 1].y,
        x1: chain[i].x, y1: chain[i].y, age: 0, life: 1.4,
      });
    }
    for (const victim of chain) {
      const damage = unit.damage + (victim.status.soaked > 0 ? 2 : 0);
      floatingText(state, victim, victim.status.soaked > 0 ? '⚡ CHAINED!' : '⚡ SHOCK!', '#7ce7ff', 18);
      applyDamage(state, victim, damage, 'shock');
    }
    if (chain.length > 1) {
      state.stats.combos += 1;
      addLog(state, `${unit.name}'s Shock chained through ${chain.length} SOAKED Husks!`);
    } else {
      addLog(state, `${unit.name} shocks ${target.name}.`);
    }
    return { ok: true };
  }

  if (abilityId === 'ignite') {
    sfx.playShot();
    if (target && target.team !== unit.team) {
      launchProjectile(state, unit, target, '#ff8a3d');
      resolveAttack(state, unit, target, {
        abilityId, damage: 3, noCounter: true,
        onHit: (victim) => applyStatus(state, victim, 'burning', 2),
      });
      igniteOilAt(state, target.x, target.y, unit.name);
    } else {
      igniteOilAt(state, x, y, unit.name);
    }
    return { ok: true };
  }

  if (abilityId === 'mark') {
    applyStatus(state, target, 'marked', 2);
    addLog(state, `${unit.name} marks ${target.name} — everyone crits it now!`);
    sfx.playSelect();
    return { ok: true };
  }

  return { ok: false, reason: 'Ability not implemented' };
}

export function checkOverwatch(state, mover) {
  for (const watcher of livingUnits(state)) {
    if (!watcher.overwatch || watcher.team === mover.team || !mover.alive) continue;
    const distance = manhattan(watcher.x, watcher.y, mover.x, mover.y);
    if (distance >= watcher.rangeMin && distance <= watcher.rangeMax) {
      watcher.overwatch = false;
      addLog(state, `${watcher.name}'s overwatch shot catches ${mover.name}!`);
      launchProjectile(state, watcher, mover);
      sfx.playShot();
      resolveAttack(state, watcher, mover, { abilityId: 'overwatch', noCounter: true });
    }
  }
}

export function checkCaptainSummon(state) {
  const captain = livingHusks(state).find((u) => u.kind === 'captain');
  if (!captain || captain.summoned || captain.hp > captain.maxHp / 2) return false;
  captain.summoned = true;
  return true;
}
