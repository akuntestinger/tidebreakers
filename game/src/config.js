// TIDEBREAKERS — shared constants: board geometry, terrain rules, colours, status kinds.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const GRID_COLS = 11;
export const GRID_ROWS = 8;
export const TILE_SIZE = 74;
export const BOARD_X = 12;
export const BOARD_Y = 124;
export const PANEL_X = 840;
export const PANEL_WIDTH = 428;
export const RIBBON_Y = 58;
export const FOOTER_Y = 726;

export const COLORS = {
  seaDeep: '#0b3d4a',
  sea: '#10657a',
  seaFoam: '#bfe8e2',
  causeway: '#c9a86a',
  causewayDark: '#b08d4f',
  highGround: '#e0c184',
  reef: '#8d8577',
  shallows: '#3d9db5',
  oil: '#2c2438',
  fire: '#e4572e',
  panel: '#16222e',
  panelEdge: '#2c4256',
  ink: '#f4ead5',
  muted: '#9db4c4',
  amber: '#ffb703',
  crewRing: '#2ee6c8',
  huskRing: '#ff5a4e',
  moveFill: 'rgba(0, 110, 255, 0.55)',
  moveEdge: '#1e9bff',
  rangeEdge: '#ff4d4d',
  threatEdge: '#ff8a3d',
  good: '#57e389',
  bad: '#ff6b5e',
};

export const TERRAIN = {
  causeway: { name: 'Causeway', moveCost: 1, passable: true, blurb: 'Solid stone. No modifiers.' },
  high: { name: 'High Ground', moveCost: 1, passable: true, blurb: '+10% hit, +1 range for ranged attacks.' },
  reef: { name: 'Reef Cover', moveCost: 2, passable: true, blurb: 'Cover: ranged attacks against you −30% hit.' },
  shallows: { name: 'Shallows', moveCost: 2, passable: true, blurb: 'Slow. Ending here makes you SOAKED; pushed in = 3 drown damage.' },
  deep: { name: 'Deep Water', moveCost: 99, passable: false, blurb: 'Impassable. Only Wren can fly over it.' },
  oil: { name: 'Oil Slick', moveCost: 1, passable: true, blurb: 'Flammable. Fire here burns everything standing in it.' },
  beacon: { name: 'The Beacon', moveCost: 1, passable: true, blurb: 'Relight it by defeating every Husk.' },
};

export const TERRAIN_FROM_CHAR = {
  '.': 'causeway',
  H: 'high',
  R: 'reef',
  '~': 'shallows',
  D: 'deep',
  O: 'oil',
  B: 'beacon',
};

export const STATUS_INFO = {
  soaked: { label: 'SOAKED', icon: '💧', color: '#4dc3ff', blurb: 'Shock chains through soaked units for +2.' },
  burning: { label: 'BURNING', icon: '🔥', color: '#ff8a3d', blurb: 'Takes 2 damage at the start of its turn.' },
  marked: { label: 'MARKED', icon: '◎', color: '#ffd23d', blurb: 'Attackers get +20% hit and 50% crit chance.' },
  acid: { label: 'ACID', icon: '☣', color: '#a6e34d', blurb: 'Takes 1 damage at the start of its turn.' },
};

export const COMBO_HINTS = [
  '💧 SOAK → ⚡ SHOCK chains through wet Husks',
  '🛢 OIL → 🔥 IGNITE sets the slick burning',
  '🛡 SHOVE a Husk into shallows to drown it',
  '◎ MARK a Husk, then crit it for ×1.5',
];

export function tileCenterX(col) {
  return BOARD_X + col * TILE_SIZE + TILE_SIZE / 2;
}

export function tileCenterY(row) {
  return BOARD_Y + row * TILE_SIZE + TILE_SIZE / 2;
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function clampNumber(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
