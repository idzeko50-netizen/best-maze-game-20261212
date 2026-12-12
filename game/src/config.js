// Lanterndeep tuning: stage layout, the three labyrinths, and the palette.
// One place for every number the rest of the game reads.

export const STAGE = { width: 1280, height: 800 };
export const HUD_HEIGHT = 64;
export const MAP_PANEL = { x: 896, y: 64, width: 384, height: 736 };
export const MAZE_VIEW = { x: 0, y: 64, width: 896, height: 736 };

export const LEVELS = [
  {
    name: 'The Hedge Court',
    cols: 15, rows: 11, braid: 0.10, shiftingHedges: 0,
    oilDrain: 1.1, flasks: 2, chalk: 10,
    blurb: 'Learn the dark. Three brass keys unseal the gate.',
  },
  {
    name: 'The Braided Galleries',
    cols: 19, rows: 13, braid: 0.34, shiftingHedges: 0,
    oilDrain: 1.15, flasks: 3, chalk: 12,
    blurb: 'Loops everywhere — chalk your turns or walk them twice.',
  },
  {
    name: 'The Shifting Deep',
    cols: 23, rows: 15, braid: 0.26, shiftingHedges: 7,
    oilDrain: 1.25, flasks: 4, chalk: 14,
    blurb: 'Hedges breathe shut and open again. Time your crossings.',
  },
];

export const PLAYER = {
  radius: 0.19,          // in cell units (0.38 tiles — corridors are 1 tile wide)
  speed: 3.35,           // cells per second
  lightCells: 4.6,       // lantern radius at full oil
  lightCellsLow: 2.1,    // lantern radius as the oil dies
  compassOilPerSecond: 2.4,
  flaskOil: 18,
};

export const PALETTE = {
  night: '#0a1410',
  ink: '#10201a',
  hedgeDark: '#17382a',
  hedge: '#1f4d36',
  hedgeLit: '#2e6b4a',
  stoneFloor: '#c9b489',
  stoneFloorDim: '#8f7d5c',
  stoneLine: '#a58f63',
  parchment: '#e8d7ae',
  parchmentEdge: '#c8ab72',
  brass: '#e0a93e',
  brassBright: '#ffd97a',
  exitGlow: '#5fe8c0',
  exitDeep: '#0d5c46',
  chalk: '#f4efe2',
  cloak: '#7a2e35',
  cloakDark: '#571f26',
  text: '#f0e6cc',
  textDim: '#b7a97f',
  danger: '#e0644a',
};
