// Feel: floating combat text, particles, projectiles, screen shake, movement tweens.

import { tileCenterX, tileCenterY } from './config.js';

export function floatingText(state, unit, text, color = '#ffffff', size = 20) {
  state.floaters.push({
    x: tileCenterX(unit.x),
    y: tileCenterY(unit.y) - 44 - state.floaters.length * 4,
    text, color, size, age: 0, life: 1.5,
  });
}

export function spawnParticles(state, tileX, tileY, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (state.time % 1);
    const speed = 40 + ((i * 53) % 90);
    state.particles.push({
      x: tileCenterX(tileX), y: tileCenterY(tileY),
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 50,
      color, age: 0, life: 0.55 + (i % 5) * 0.08, radius: 2 + (i % 3),
    });
  }
}

export function launchProjectile(state, fromUnit, toUnit, color = '#ffe9a8') {
  state.projectiles.push({
    x0: tileCenterX(fromUnit.x), y0: tileCenterY(fromUnit.y) - 18,
    x1: tileCenterX(toUnit.x), y1: tileCenterY(toUnit.y) - 18,
    color, age: 0, life: 0.32,
  });
}

export function screenShake(state, amount = 6) {
  state.shake = Math.max(state.shake, amount);
}

export function tweenMove(state, unit, path) {
  unit.movePath = path.map((step) => ({ x: step.x, y: step.y }));
  unit.moveProgress = 0;
  state.busyUntil = Math.max(state.busyUntil, state.time + path.length * 0.16);
}

export function updateAnimations(state, dt) {
  state.time += dt;
  for (const floater of state.floaters) {
    floater.age += dt;
    floater.y -= dt * 34;
  }
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const projectile of state.projectiles) projectile.age += dt;
  state.projectiles = state.projectiles.filter((p) => p.age < p.life);
  for (const line of state.chainLines) line.age += dt;
  state.chainLines = state.chainLines.filter((l) => l.age < l.life);
  state.shake = Math.max(0, state.shake - dt * 26);
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash -= dt;
    if (unit.movePath && unit.movePath.length > 0) {
      unit.moveProgress = (unit.moveProgress || 0) + dt / 0.16;
      while (unit.moveProgress >= 1 && unit.movePath.length > 0) {
        const step = unit.movePath.shift();
        unit.renderX = step.x;
        unit.renderY = step.y;
        unit.moveProgress -= 1;
      }
      const next = unit.movePath[0];
      if (next) {
        unit.renderX += (next.x - unit.renderX) * Math.min(1, unit.moveProgress);
        unit.renderY += (next.y - unit.renderY) * Math.min(1, unit.moveProgress);
      } else {
        unit.renderX = unit.x;
        unit.renderY = unit.y;
      }
    } else {
      unit.renderX = unit.x;
      unit.renderY = unit.y;
    }
  }
}

export function drawEffects(ctx, state) {
  for (const line of state.chainLines) {
    const alpha = 1 - line.age / line.life;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#7ce7ff';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(tileCenterX(line.x0), tileCenterY(line.y0) - 16);
    const midX = (tileCenterX(line.x0) + tileCenterX(line.x1)) / 2;
    const midY = (tileCenterY(line.y0) + tileCenterY(line.y1)) / 2 - 34;
    ctx.quadraticCurveTo(midX, midY, tileCenterX(line.x1), tileCenterY(line.y1) - 16);
    ctx.stroke();
    ctx.restore();
  }
  for (const projectile of state.projectiles) {
    const t = projectile.age / projectile.life;
    const x = projectile.x0 + (projectile.x1 - projectile.x0) * t;
    const y = projectile.y0 + (projectile.y1 - projectile.y0) * t - Math.sin(t * Math.PI) * 42;
    ctx.save();
    ctx.fillStyle = projectile.color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const floater of state.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (floater.life - floater.age) * 2);
    ctx.font = `800 ${floater.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 18, 26, 0.9)';
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.restore();
  }
}
