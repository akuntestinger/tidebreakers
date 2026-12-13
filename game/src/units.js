// Unit rosters: the five lighthouse crew and the four kinds of drowned Husks.

export const CREW_ROSTER = [
  {
    kind: 'warden', name: 'Mara', role: 'Anchor Warden', team: 'crew',
    hp: 18, move: 3, rangeMin: 1, rangeMax: 1, damage: 5, speed: 4,
    color: '#2b50aa', accent: '#ffd23d', abilities: ['attack', 'shove', 'guard'],
    blurb: 'Huge shield, heavier anchor. Shoves Husks into the sea.',
  },
  {
    kind: 'arbalist', name: 'Ivo', role: 'Lantern Arbalist', team: 'crew',
    hp: 10, move: 3, rangeMin: 2, rangeMax: 4, damage: 4, speed: 6,
    color: '#e08a1e', accent: '#ffe9a8', abilities: ['attack', 'ignite', 'overwatch'],
    blurb: 'Long crossbow, longer memory. His bolts light oil on fire.',
  },
  {
    kind: 'tidecaller', name: 'Sela', role: 'Tidecaller', team: 'crew',
    hp: 10, move: 3, rangeMin: 1, rangeMax: 3, damage: 4, speed: 5,
    color: '#1e9e7a', accent: '#b8f1dd', abilities: ['attack', 'soak', 'pull'],
    blurb: 'Commands the tide. Soaks Husks so Pip can shock them.',
  },
  {
    kind: 'sapper', name: 'Pip', role: 'Spark Sapper', team: 'crew',
    hp: 11, move: 4, rangeMin: 1, rangeMax: 3, damage: 3, speed: 7,
    color: '#e4572e', accent: '#ffd23d', abilities: ['attack', 'oilflask', 'shock'],
    blurb: 'Lobbed bombs ignore cover. Carries oil and lightning.',
  },
  {
    kind: 'scout', name: 'Wren', role: 'Gull Scout', team: 'crew',
    hp: 10, move: 5, rangeMin: 1, rangeMax: 1, damage: 3, speed: 9,
    color: '#eef4f8', accent: '#57b6e3', abilities: ['attack', 'mark', 'dive'],
    blurb: 'Flies over deep water. Marks targets for the whole crew.',
    flies: true,
  },
];

export const HUSK_TYPES = {
  brute: {
    kind: 'brute', name: 'Husk Brute', role: 'Crab-claw hulk', team: 'husk',
    hp: 12, move: 3, rangeMin: 1, rangeMax: 1, damage: 5, speed: 3,
    color: '#a63d2f', accent: '#e8b4a0', abilities: ['attack', 'slam'],
    blurb: 'Slow, armoured, and very fond of shoving people.',
  },
  skitter: {
    kind: 'skitter', name: 'Skitter', role: 'Many-legged hunter', team: 'husk',
    hp: 7, move: 5, rangeMin: 1, rangeMax: 1, damage: 3, speed: 8,
    color: '#d8d2c0', accent: '#6e6250', abilities: ['attack'],
    blurb: 'Fast. Hunts whoever is already bleeding.',
  },
  spitter: {
    kind: 'spitter', name: 'Spitter', role: 'Acid sac', team: 'husk',
    hp: 8, move: 3, rangeMin: 2, rangeMax: 3, damage: 3, speed: 5,
    color: '#7da63d', accent: '#d8f0a8', abilities: ['attack'],
    blurb: 'Lobs acid from reef cover and keeps its distance.',
  },
  captain: {
    kind: 'captain', name: 'Drowned Captain', role: 'Boss of the causeway', team: 'husk',
    hp: 18, move: 3, rangeMin: 1, rangeMax: 3, damage: 4, speed: 6,
    color: '#4b2e83', accent: '#ffd23d', abilities: ['attack', 'drag'],
    blurb: 'Harpoon drags crew into shallows. Summons a Skitter.',
  },
};

let nextUnitId = 1;

export function createUnit(template, x, y) {
  return {
    id: nextUnitId++,
    kind: template.kind,
    name: template.name,
    role: template.role,
    team: template.team,
    x, y,
    renderX: x, renderY: y,
    hp: template.hp,
    maxHp: template.hp,
    move: template.move,
    rangeMin: template.rangeMin,
    rangeMax: template.rangeMax,
    damage: template.damage,
    speed: template.speed,
    color: template.color,
    accent: template.accent,
    abilities: [...template.abilities],
    blurb: template.blurb,
    flies: Boolean(template.flies),
    alive: true,
    status: { soaked: 0, burning: 0, marked: 0, acid: 0 },
    hasMoved: false,
    hasActed: false,
    movedTiles: 0,
    guarding: null,
    overwatch: false,
    summoned: false,
    flash: 0,
    bobSeed: (nextUnitId * 37) % 100 / 100,
  };
}

export function unitStatsLine(unit) {
  const range = unit.rangeMin === unit.rangeMax
    ? `RNG ${unit.rangeMax}` : `RNG ${unit.rangeMin}–${unit.rangeMax}`;
  return `HP ${unit.hp}/${unit.maxHp} · MV ${unit.move} · ${range} · DMG ${unit.damage}`;
}
