// The three hand-authored causeway maps: terrain string-art, crew spawns, husk spawns.

import { TERRAIN_FROM_CHAR } from './config.js';

export const MAP_1_BROKEN_SPAN = {
  name: 'The Broken Span',
  subtitle: 'Map 1 of 3 — hold the causeway',
  rows: [
    'DD..R..~~.D',
    'D...H..R..D',
    '..R...~~.R.',
    '.H..~~...H.',
    '..R..~~.R..',
    '.H...R...H.',
    'D...H..~~.D',
    'DD..R...~~D',
  ],
  crewSpawns: [[1, 3], [1, 2], [0, 4], [1, 5], [2, 4]],
  huskSpawns: [
    { kind: 'brute', x: 8, y: 3 },
    { kind: 'skitter', x: 9, y: 2 },
    { kind: 'spitter', x: 8, y: 1 },
    { kind: 'skitter', x: 9, y: 5 },
    { kind: 'spitter', x: 8, y: 6 },
    { kind: 'brute', x: 9, y: 4 },
  ],
};

export const MAP_2_OIL_REEF = {
  name: 'Oil Slick Reef',
  subtitle: 'Map 2 of 3 — mind the slicks',
  rows: [
    'DD.H..O..HD',
    'D..R.OO.R.D',
    '..H..OO..H.',
    '.R..O~~O.R.',
    '.H..O~~O.H.',
    '..R.OO...R.',
    'D..H.OO.H.D',
    'DD..R..O..D',
  ],
  crewSpawns: [[1, 3], [1, 2], [0, 4], [1, 5], [2, 4]],
  huskSpawns: [
    { kind: 'brute', x: 8, y: 3 },
    { kind: 'skitter', x: 9, y: 2 },
    { kind: 'spitter', x: 8, y: 1 },
    { kind: 'skitter', x: 7, y: 4 },
    { kind: 'spitter', x: 8, y: 6 },
    { kind: 'brute', x: 9, y: 5 },
    { kind: 'spitter', x: 7, y: 2 },
  ],
};

export const MAP_3_BEACON_STEPS = {
  name: 'The Beacon Steps',
  subtitle: 'Map 3 of 3 — relight the beacon',
  rows: [
    'DD..HHH..BD',
    'D..RHHH.R.D',
    '..H.HHH.H..',
    '.R..~~...R.',
    '.H..~~.R.H.',
    '..R....H...',
    'D...H..R..D',
    'DD..R...~~D',
  ],
  crewSpawns: [[1, 3], [1, 2], [0, 4], [1, 5], [2, 4]],
  huskSpawns: [
    { kind: 'captain', x: 8, y: 2 },
    { kind: 'brute', x: 7, y: 3 },
    { kind: 'skitter', x: 9, y: 4 },
    { kind: 'spitter', x: 8, y: 1 },
    { kind: 'skitter', x: 7, y: 5 },
    { kind: 'spitter', x: 9, y: 6 },
  ],
};

export const CAMPAIGN_MAPS = [MAP_1_BROKEN_SPAN, MAP_2_OIL_REEF, MAP_3_BEACON_STEPS];

export function parseMap(mapDef) {
  return mapDef.rows.map((row) => [...row].map((ch) => TERRAIN_FROM_CHAR[ch] || 'causeway'));
}
