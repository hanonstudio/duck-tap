export type RegularColorId = 'green' | 'blue' | 'purple';

export type PowerUpId = 'lobster' | 'duck';

export type SpecialItemId = 'green_star';

export type TileKind = RegularColorId | PowerUpId | SpecialItemId;

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type OutcomeReason = 'stage_clear' | 'champion' | 'out_of_moves' | null;

export interface Tile {
  id: number;
  kind: TileKind;
  fallRows: number;
  isNew: boolean;
}

export type Grid = (Tile | null)[][];

export type IceGrid = number[][]; // 0 = clear, 1 = reinforced ice

export type BoardMask = boolean[][]; // true = playable cell, false = cutout

export interface CellCoord {
  row: number;
  col: number;
}

export interface TileCatalogItem {
  id: TileKind;
  name: string;
  roleDescription: string;
  defaultImage: string;
  fallbackImages?: readonly string[];
  frozenImage?: string;
  frozenFallbackImages?: readonly string[];
  accentHex: string;
  ringHex: string;
  softBgHex: string;
  isPowerUp: boolean;
}

export interface StageGoals {
  green: number;
  blue: number;
  purple: number;
  ice: number;
}

export interface StageProgress {
  green: number;
  blue: number;
  purple: number;
  ice: number;
}

export interface StageConfig {
  stage: number;
  name: string;
  movesAllowed: number;
  goals: StageGoals;
  starThresholds: [number, number, number, number];
  mask: BoardMask;
}

export type BlastWaveTrigger =
  | 'lobster'
  | 'duck'
  | 'fusion_lobster'
  | 'fusion_cross';

export interface BlastWave {
  triggerType: BlastWaveTrigger;
  origin: CellCoord;
  affectedCells: CellCoord[];
}

export interface RegularBlastResult {
  nextGrid: Grid;
  nextIceGrid: IceGrid;
  nextTileId: number;
  blastedCells: CellCoord[];
  adjacentIceCells: CellCoord[];
  blastedColor: RegularColorId;
  spawnedPowerUp: { kind: PowerUpId; coord: CellCoord } | null;
  collected: StageProgress;
  greenStarsCollected: number;
  collectedStarCells: CellCoord[];
  pointsEarned: number;
  comboMultiplier: number;
  didShuffle: boolean;
}

export interface PowerUpChainResult {
  waves: BlastWave[];
  fusionType: 'none' | 'fusion_lobster' | 'fusion_cross';
  nextGrid: Grid;
  nextIceGrid: IceGrid;
  nextTileId: number;
  collected: StageProgress;
  greenStarsCollected: number;
  collectedStarCells: CellCoord[];
  pointsEarned: number;
  didShuffle: boolean;
}

export interface MegaGreenDuckResult {
  affectedCells: CellCoord[];
  nextGrid: Grid;
  nextIceGrid: IceGrid;
  nextTileId: number;
  collected: StageProgress;
  greenStarsCollected: number;
  pointsEarned: number;
  didShuffle: boolean;
}

export interface FloatingScore {
  id: number;
  row: number;
  col: number;
  points: number;
  label?: string;
  accentHex: string;
}
