// Movement: Dijkstra reachability with terrain costs, path reconstruction, threat zones.

import { GRID_COLS, GRID_ROWS, TERRAIN, manhattan } from './config.js';
import { terrainAt, unitAt } from './state.js';

export function movementCost(state, unit, x, y) {
  const terrain = terrainAt(state, x, y);
  if (unit.flies) return 1;
  if (!TERRAIN[terrain].passable) return 99;
  return TERRAIN[terrain].moveCost;
}

export function reachableTiles(state, unit) {
  const key = (x, y) => `${x},${y}`;
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const parent = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    if (node.cost > dist.get(key(node.x, node.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx;
      const ny = node.y + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) continue;
      const step = movementCost(state, unit, nx, ny);
      if (step >= 99) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const total = node.cost + step;
      if (total > unit.move) continue;
      if (total < (dist.get(key(nx, ny)) ?? 99)) {
        dist.set(key(nx, ny), total);
        parent.set(key(nx, ny), key(node.x, node.y));
        queue.push({ x: nx, y: ny, cost: total });
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of dist.entries()) {
    const [x, y] = k.split(',').map(Number);
    tiles.push({ x, y, cost });
  }
  return { tiles, dist, parent };
}

export function findPath(state, unit, targetX, targetY) {
  const { dist, parent } = reachableTiles(state, unit);
  const key = (x, y) => `${x},${y}`;
  if (!dist.has(key(targetX, targetY))) return null;
  const path = [];
  let cursor = key(targetX, targetY);
  while (cursor) {
    const [x, y] = cursor.split(',').map(Number);
    path.unshift({ x, y });
    cursor = parent.get(cursor);
  }
  return path;
}

export function attackRangeTiles(state, unit, fromX = unit.x, fromY = unit.y) {
  const bonus = terrainAt(state, fromX, fromY) === 'high' && unit.rangeMax > 1 ? 1 : 0;
  const tiles = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const d = manhattan(fromX, fromY, x, y);
      if (d >= unit.rangeMin && d <= unit.rangeMax + bonus) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function threatZone(state, unit) {
  const seen = new Set();
  const tiles = [];
  const { tiles: reach } = reachableTiles(state, unit);
  for (const spot of reach) {
    for (const tile of attackRangeTiles(state, unit, spot.x, spot.y)) {
      const k = `${tile.x},${tile.y}`;
      if (!seen.has(k)) {
        seen.add(k);
        tiles.push(tile);
      }
    }
  }
  return tiles;
}

export function canAttackFrom(state, unit, fromX, fromY, target) {
  const bonus = terrainAt(state, fromX, fromY) === 'high' && unit.rangeMax > 1 ? 1 : 0;
  const d = manhattan(fromX, fromY, target.x, target.y);
  return d >= unit.rangeMin && d <= unit.rangeMax + bonus;
}
