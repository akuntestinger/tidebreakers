// Combat math: hit-chance breakdowns, damage previews, resolution, statuses, death.

import { clampNumber, manhattan } from './config.js';
import { addLog, isFireTile, isOilTile, livingCrew, rngNext, terrainAt } from './state.js';
import { floatingText, spawnParticles } from './animation.js';

export function hitChanceBreakdown(state, attacker, target, options = {}) {
  const distance = manhattan(attacker.x, attacker.y, target.x, target.y);
  const ranged = distance > 1;
  const lines = [];
  if (!ranged && !options.forceRanged) {
    lines.push({ label: 'Melee always hits', value: 100 });
    return { total: 100, lines, ranged: false, distance };
  }
  let total = 90;
  lines.push({ label: '90 base', value: 90 });
  if (options.ignoresCover) {
    lines.push({ label: 'lobbed — ignores cover', value: 0 });
  } else if (terrainAt(state, target.x, target.y) === 'reef') {
    total -= 30;
    lines.push({ label: '−30 reef cover', value: -30 });
  }
  if (terrainAt(state, attacker.x, attacker.y) === 'high') {
    total += 10;
    lines.push({ label: '+10 high ground', value: 10 });
  }
  if (distance > 3) {
    const penalty = (distance - 3) * 10;
    total -= penalty;
    lines.push({ label: `−${penalty} long range`, value: -penalty });
  }
  if (target.status.marked > 0) {
    total += 20;
    lines.push({ label: '+20 MARKED', value: 20 });
  }
  total = clampNumber(total, 35, 100);
  return { total, lines, ranged: true, distance };
}

export function critChanceFor(target) {
  return target.status.marked > 0 ? 50 : 10;
}

export function previewAttack(state, attacker, target, options = {}) {
  const baseDamage = options.damage ?? attacker.damage;
  const breakdown = hitChanceBreakdown(state, attacker, target, options);
  const comboLines = [];
  if (options.abilityId === 'ignite' && isOilTile(state, target.x, target.y)) {
    comboLines.push('OIL + FIRE = BURNING 2/turn!');
  }
  if (options.abilityId === 'shock' && target.status.soaked > 0) {
    comboLines.push('SOAKED → SHOCK chains to wet Husks!');
  }
  if (target.status.marked > 0) comboLines.push('MARKED: 50% crit chance!');
  if (terrainAt(state, target.x, target.y) === 'shallows') {
    comboLines.push('Target is in the shallows — shove to drown!');
  }
  let counter = null;
  const distance = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (target.alive && distance >= target.rangeMin && distance <= target.rangeMax
      && target.team !== attacker.team && !options.noCounter) {
    counter = { damage: target.damage, name: target.name };
  }
  return {
    attackerId: attacker.id,
    targetId: target.id,
    abilityId: options.abilityId || 'attack',
    title: options.title || `${attacker.name} attacks ${target.name}`,
    damageLow: baseDamage,
    damageHigh: baseDamage + 1,
    hitChance: breakdown.total,
    breakdownLines: breakdown.lines,
    critChance: critChanceFor(target),
    comboLines,
    statusLine: options.statusLine || null,
    counter,
    killShot: baseDamage >= target.hp,
  };
}

export function applyDamage(state, target, amount, sourceLabel) {
  if (!target.alive || amount <= 0) return 0;
  let victim = target;
  if (target.team === 'crew') {
    const guard = livingCrew(state).find(
      (u) => u.guarding === target.id && u.id !== target.id
        && manhattan(u.x, u.y, target.x, target.y) <= 1,
    );
    if (guard) {
      victim = guard;
      addLog(state, `${guard.name} guards ${target.name} and takes the hit!`);
      floatingText(state, guard, 'GUARDED!', '#ffd23d');
    }
  }
  victim.hp -= amount;
  victim.flash = 0.35;
  floatingText(state, victim, `−${amount}`, victim.team === 'crew' ? '#ff8a7a' : '#ffe27a');
  spawnParticles(state, victim.x, victim.y, victim.team === 'crew' ? '#ff8a7a' : '#ffd23d', 10);
  if (victim.hp <= 0) killUnit(state, victim, sourceLabel);
  return amount;
}

export function killUnit(state, unit, sourceLabel) {
  unit.hp = 0;
  unit.alive = false;
  unit.status = { soaked: 0, burning: 0, marked: 0, acid: 0 };
  state.stats.kills += unit.team === 'husk' ? 1 : 0;
  floatingText(state, unit, unit.team === 'husk' ? 'SUNK!' : 'DOWN!', '#ffffff', 26);
  spawnParticles(state, unit.x, unit.y, unit.color, 26);
  addLog(state, sourceLabel ? `${unit.name} is defeated (${sourceLabel}).` : `${unit.name} is defeated.`);
}

export function applyStatus(state, target, status, turns) {
  if (!target.alive) return;
  target.status[status] = Math.max(target.status[status], turns);
  const labels = { soaked: 'SOAKED 💧', burning: 'BURNING 🔥', marked: 'MARKED ◎', acid: 'ACID ☣' };
  floatingText(state, target, labels[status], '#bfe8ff', 17);
}

export function resolveAttack(state, attacker, target, options = {}) {
  const preview = previewAttack(state, attacker, target, options);
  state.stats.shots += 1;
  const roll = Math.floor(rngNext(state) * 100) + 1;
  if (roll > preview.hitChance) {
    const coverLine = preview.breakdownLines.find((l) => l.label.includes('reef'));
    const reason = coverLine ? 'MISS — reef cover −30%' : `MISS — rolled ${roll} vs ${preview.hitChance}%`;
    floatingText(state, target, reason, '#cfd8dc', 18);
    addLog(state, `${attacker.name} missed ${target.name} (${roll} vs ${preview.hitChance}%).`);
    return { hit: false, preview };
  }
  state.stats.hits += 1;
  const crit = Math.floor(rngNext(state) * 100) + 1 <= preview.critChance;
  let damage = preview.damageLow + (rngNext(state) < 0.5 ? 0 : 1);
  if (options.bonusDamage) damage += options.bonusDamage;
  if (crit) {
    damage = Math.round(damage * 1.5);
    floatingText(state, target, 'CRIT!', '#ffd23d', 26);
    if (target.status.marked > 0) state.stats.combos += 1;
  }
  addLog(state, `${attacker.name} hits ${target.name} for ${damage}${crit ? ' (CRIT)' : ''}.`);
  applyDamage(state, target, damage, attacker.name);
  if (options.onHit) options.onHit(target);
  if (target.alive && preview.counter && !options.noCounter
      && manhattan(attacker.x, attacker.y, target.x, target.y) <= target.rangeMax
      && manhattan(attacker.x, attacker.y, target.x, target.y) >= target.rangeMin) {
    const counterDamage = Math.max(1, target.damage - 2);
    addLog(state, `${target.name} counterattacks ${attacker.name} for ${counterDamage}.`);
    floatingText(state, attacker, 'COUNTER!', '#ff8a7a', 16);
    applyDamage(state, attacker, counterDamage, target.name);
  }
  return { hit: true, crit, damage, preview };
}

export function startOfTurnEffects(state, unit) {
  if (!unit.alive) return;
  if (isFireTile(state, unit.x, unit.y)) {
    addLog(state, `${unit.name} stands in fire and burns for 2.`);
    applyDamage(state, unit, 2, 'fire');
  }
  if (unit.alive && unit.status.burning > 0) {
    unit.status.burning -= 1;
    addLog(state, `${unit.name} burns for 2.`);
    applyDamage(state, unit, 2, 'burning');
  }
  if (unit.alive && unit.status.acid > 0) {
    unit.status.acid -= 1;
    addLog(state, `Acid eats at ${unit.name} for 1.`);
    applyDamage(state, unit, 1, 'acid');
  }
  if (unit.status.soaked > 0) unit.status.soaked -= 1;
  if (unit.status.marked > 0) unit.status.marked -= 1;
}
