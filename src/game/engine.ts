import { REGULAR_COLOR_IDS } from './catalog';
import type {
  BlastWave,
  BoardMask,
  CellCoord,
  Grid,
  IceGrid,
  MegaGreenDuckResult,
  PowerUpChainResult,
  PowerUpId,
  RegularBlastResult,
  RegularColorId,
  StageConfig,
  StageGoals,
  StageProgress,
  Tile,
  TileKind,
} from './types';

export const GRID_ROWS = 9;
export const GRID_COLS = 7;
export const TOTAL_STAGES = 10;

const ORTHOGONAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function isRegularColor(kind: TileKind): kind is RegularColorId {
  return kind === 'green' || kind === 'blue' || kind === 'purple';
}

export function isPowerUp(kind: TileKind): kind is PowerUpId {
  return kind === 'lobster' || kind === 'duck';
}

export function isGreenStar(kind: TileKind): kind is 'green_star' {
  return kind === 'green_star';
}

export function createFullMask(): BoardMask {
  return Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => true)
  );
}

/**
 * 10 distinct 7x9 (7 cols x 9 rows) playable platform masks.
 * true = active cell, false = cutout void showing the golden #F4C430 background.
 */
export function getStageMask(stage: number): BoardMask {
  const s = Math.max(1, Math.min(TOTAL_STAGES, Math.floor(stage)));
  const mask = createFullMask();

  if (s <= 2) {
    return mask;
  }

  if (s === 3) {
    // Stage 3 (Hourglass): Pinched middle rows on left and right edges
    for (const r of [2, 6]) {
      mask[r][0] = false;
      mask[r][6] = false;
    }
    for (const r of [3, 4, 5]) {
      mask[r][0] = false;
      mask[r][1] = false;
      mask[r][5] = false;
      mask[r][6] = false;
    }
    return mask;
  }

  if (s === 4) {
    // Stage 4 (Diamond): Tapered corners at top and bottom, wide in middle
    for (const r of [0, 8]) {
      mask[r][0] = false;
      mask[r][1] = false;
      mask[r][5] = false;
      mask[r][6] = false;
    }
    for (const r of [1, 7]) {
      mask[r][0] = false;
      mask[r][6] = false;
    }
    return mask;
  }

  if (s === 5) {
    // Stage 5 (Twin Pillars): Cutout notches on left/right middle sides with center bridge
    for (const r of [3, 4, 5]) {
      mask[r][0] = false;
      mask[r][1] = false;
      mask[r][5] = false;
      mask[r][6] = false;
    }
    return mask;
  }

  if (s === 6) {
    // Stage 6 (Donut / Center Hole): 3x3 cutout void in the middle of the board
    for (let r = 3; r <= 5; r++) {
      for (let c = 2; c <= 4; c++) {
        mask[r][c] = false;
      }
    }
    return mask;
  }

  if (s === 7) {
    // Stage 7 (Cross / Plus Sign): All four 2x2 corners cut out
    for (const r of [0, 1, 7, 8]) {
      for (const c of [0, 1, 5, 6]) {
        mask[r][c] = false;
      }
    }
    return mask;
  }

  if (s === 8) {
    // Stage 8 (Split Islands): Vertical cutout gap down middle column except top & bottom bridges
    for (let r = 1; r <= 7; r++) {
      mask[r][3] = false;
    }
    return mask;
  }

  if (s === 9) {
    // Stage 9 (Zig-Zag Canyon): Alternating left and right side cutouts creating a winding path
    for (const r of [1, 2, 7, 8]) {
      mask[r][0] = false;
      mask[r][1] = false;
    }
    for (const r of [4, 5]) {
      mask[r][5] = false;
      mask[r][6] = false;
    }
    return mask;
  }

  // Stage 10 (The Crown / Final Boss): Castle/crown silhouette with center jewel void & tapered base
  for (const r of [0, 1]) {
    mask[r][1] = false;
    mask[r][5] = false;
  }
  mask[4][3] = false;
  for (const r of [7, 8]) {
    mask[r][0] = false;
    mask[r][6] = false;
  }
  return mask;
}

export function isCellActive(
  mask: BoardMask | undefined,
  row: number,
  col: number
): boolean {
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
    return false;
  }
  return mask ? mask[row]?.[col] !== false : true;
}

export function isCellFrozen(
  iceGrid: IceGrid | undefined,
  row: number,
  col: number
): boolean {
  return (iceGrid?.[row]?.[col] ?? 0) > 0;
}

export function getBottomActiveRow(
  mask: BoardMask | undefined,
  col: number
): number {
  for (let row = GRID_ROWS - 1; row >= 0; row--) {
    if (isCellActive(mask, row, col)) {
      return row;
    }
  }
  return -1;
}

export function randomRegularColor(
  rng: () => number = Math.random
): RegularColorId {
  const idx = Math.floor(rng() * REGULAR_COLOR_IDS.length);
  return REGULAR_COLOR_IDS[
    Math.max(0, Math.min(REGULAR_COLOR_IDS.length - 1, idx))
  ]!;
}

export function createEmptyIceGrid(): IceGrid {
  return Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => 0)
  );
}

const STAGE_ICE_CANDIDATES: Record<number, CellCoord[]> = {
  8: [
    { row: 3, col: 1 },
    { row: 4, col: 1 },
    { row: 5, col: 1 },
    { row: 3, col: 5 },
    { row: 4, col: 5 },
    { row: 5, col: 5 },
    { row: 4, col: 2 },
    { row: 4, col: 4 },
    { row: 2, col: 1 },
    { row: 2, col: 5 },
    { row: 6, col: 1 },
    { row: 6, col: 5 },
  ],
  10: [
    { row: 3, col: 2 },
    { row: 3, col: 3 },
    { row: 3, col: 4 },
    { row: 4, col: 2 },
    { row: 4, col: 4 },
    { row: 5, col: 2 },
    { row: 5, col: 3 },
    { row: 5, col: 4 },
    { row: 4, col: 1 },
    { row: 4, col: 5 },
    { row: 2, col: 3 },
    { row: 6, col: 3 },
    { row: 2, col: 2 },
    { row: 2, col: 4 },
    { row: 6, col: 2 },
    { row: 6, col: 4 },
  ],
};

const DEFAULT_ICE_CANDIDATES: CellCoord[] = [
  { row: 4, col: 3 },
  { row: 3, col: 3 },
  { row: 5, col: 3 },
  { row: 4, col: 2 },
  { row: 4, col: 4 },
  { row: 3, col: 2 },
  { row: 5, col: 4 },
  { row: 3, col: 4 },
  { row: 5, col: 2 },
  { row: 2, col: 3 },
  { row: 6, col: 3 },
  { row: 4, col: 1 },
  { row: 4, col: 5 },
  { row: 2, col: 2 },
  { row: 6, col: 4 },
  { row: 2, col: 4 },
  { row: 6, col: 2 },
];

export function createStageIceGrid(
  stage: number,
  iceGoal: number,
  mask?: BoardMask
): IceGrid {
  const ice = createEmptyIceGrid();
  if (iceGoal <= 0) return ice;

  const activeMask = mask ?? getStageMask(stage);
  const specific = STAGE_ICE_CANDIDATES[stage] ?? [];
  const combined = [...specific, ...DEFAULT_ICE_CANDIDATES];
  const seen = new Set<string>();
  const validCoords: CellCoord[] = [];

  for (const c of combined) {
    const key = `${c.row},${c.col}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (isCellActive(activeMask, c.row, c.col)) {
      validCoords.push(c);
    }
  }

  const count = Math.min(iceGoal, validCoords.length);
  for (let i = 0; i < count; i++) {
    const coord = validCoords[i]!;
    ice[coord.row][coord.col] = 1;
  }

  return ice;
}

function placeTopGreenStar(
  grid: Grid,
  startTileId: number,
  iceGrid?: IceGrid,
  mask?: BoardMask
): number {
  let nextId = startTileId;
  const starSpots: CellCoord[] = [
    { row: 0, col: 3 },
    { row: 0, col: 2 },
    { row: 0, col: 4 },
    { row: 1, col: 3 },
    { row: 0, col: 1 },
    { row: 0, col: 5 },
    { row: 1, col: 2 },
    { row: 1, col: 4 },
  ];
  for (const spot of starSpots) {
    if (
      isCellActive(mask, spot.row, spot.col) &&
      !isCellFrozen(iceGrid, spot.row, spot.col)
    ) {
      grid[spot.row][spot.col] = {
        id: nextId++,
        kind: 'green_star',
        fallRows: GRID_ROWS - spot.row + 1,
        isNew: true,
      };
      break;
    }
  }
  return nextId;
}

export function createInitialGrid(
  startTileId = 1,
  rng: () => number = Math.random,
  iceGrid?: IceGrid,
  mask?: BoardMask,
  stage?: number
): { grid: Grid; nextTileId: number } {
  let nextId = startTileId;
  const grid: Grid = Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLS }, (__, col) => {
      if (!isCellActive(mask, row, col)) {
        return null;
      }
      const tile: Tile = {
        id: nextId++,
        kind: randomRegularColor(rng),
        fallRows: GRID_ROWS - row + 1,
        isNew: true,
      };
      return tile;
    })
  );

  // Every stage (1..10) spawns 1 Green Star near the top center of the board
  if (stage !== undefined && stage >= 1 && stage <= TOTAL_STAGES) {
    nextId = placeTopGreenStar(grid, nextId, iceGrid, mask);
  }

  if (!hasValidMoves(grid, iceGrid, mask)) {
    const guaranteed = ensureAtLeastOneValidMove(grid, rng, iceGrid, mask);
    return { grid: guaranteed, nextTileId: nextId };
  }

  return { grid, nextTileId: nextId };
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function cloneIceGrid(iceGrid: IceGrid): IceGrid {
  return iceGrid.map((row) => [...row]);
}

/**
 * Iterative orthogonal flood-fill (BFS) for unfrozen active regular color tiles.
 * Green Stars, power-ups, frozen tiles, and cutout cells never join clusters.
 */
export function findConnectedCluster(
  grid: Grid,
  startRow: number,
  startCol: number,
  iceGrid?: IceGrid,
  mask?: BoardMask
): CellCoord[] {
  if (!isCellActive(mask, startRow, startCol)) {
    return [];
  }
  if (isCellFrozen(iceGrid, startRow, startCol)) {
    return [];
  }

  const origin = grid[startRow]?.[startCol];
  if (!origin || !isRegularColor(origin.kind)) {
    return [];
  }

  const targetKind = origin.kind;
  const visited = new Set<string>();
  const queue: CellCoord[] = [{ row: startRow, col: startCol }];
  const cluster: CellCoord[] = [];
  visited.add(`${startRow},${startCol}`);

  while (queue.length > 0) {
    const current = queue.shift()!;
    cluster.push(current);

    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      const nr = current.row + dr;
      const nc = current.col + dc;
      if (!isCellActive(mask, nr, nc)) continue;
      if (isCellFrozen(iceGrid, nr, nc)) continue;

      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;

      const neighbor = grid[nr]?.[nc];
      if (neighbor && neighbor.kind === targetKind) {
        visited.add(key);
        queue.push({ row: nr, col: nc });
      }
    }
  }

  return cluster;
}

export function hasValidMoves(
  grid: Grid,
  iceGrid?: IceGrid,
  mask?: BoardMask
): boolean {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!isCellActive(mask, r, c)) continue;
      const cell = grid[r]?.[c];
      if (!cell) continue;
      if (isPowerUp(cell.kind)) return true;
      if (isGreenStar(cell.kind)) continue;
      if (isCellFrozen(iceGrid, r, c)) continue;
      if (
        isCellActive(mask, r + 1, c) &&
        !isCellFrozen(iceGrid, r + 1, c) &&
        grid[r + 1]?.[c]?.kind === cell.kind
      ) {
        return true;
      }
      if (
        isCellActive(mask, r, c + 1) &&
        !isCellFrozen(iceGrid, r, c + 1) &&
        grid[r]?.[c + 1]?.kind === cell.kind
      ) {
        return true;
      }
    }
  }
  return false;
}

export function calculateBlastPoints(
  clusterSize: number,
  streakCount = 0
): { points: number; multiplier: number } {
  if (clusterSize < 2) {
    return { points: 0, multiplier: 1 };
  }
  const base = clusterSize * 18 + Math.pow(clusterSize - 2, 2) * 22;
  const multiplier = 1 + Math.min(4, Math.floor(streakCount / 2)) * 0.25;
  return {
    points: Math.round(base * multiplier),
    multiplier,
  };
}

/**
 * Applies smooth column-wise gravity across active vertical column segments.
 */
export function applyGravityAndRefill(
  gridWithHoles: Grid,
  startTileId: number,
  rng: () => number = Math.random,
  iceGrid?: IceGrid,
  mask?: BoardMask
): { grid: Grid; nextTileId: number } {
  let nextId = startTileId;
  const result: Grid = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => null)
  );

  for (let col = 0; col < GRID_COLS; col++) {
    const unfrozenActiveRows: number[] = [];
    const survivingUnfrozen: { tile: Tile; originalRow: number }[] = [];

    for (let row = GRID_ROWS - 1; row >= 0; row--) {
      if (!isCellActive(mask, row, col)) {
        result[row][col] = null;
        continue;
      }

      const cell = gridWithHoles[row]?.[col];
      if (isCellFrozen(iceGrid, row, col)) {
        if (cell) {
          result[row][col] = {
            ...cell,
            fallRows: 0,
            isNew: false,
          };
        } else {
          result[row][col] = {
            id: nextId++,
            kind: randomRegularColor(rng),
            fallRows: 0,
            isNew: false,
          };
        }
        continue;
      }

      unfrozenActiveRows.push(row);
      if (cell) {
        survivingUnfrozen.push({ tile: cell, originalRow: row });
      }
    }

    let slotIdx = 0;
    for (const item of survivingUnfrozen) {
      const targetRow = unfrozenActiveRows[slotIdx++]!;
      const fallRows =
        item.originalRow < targetRow ? targetRow - item.originalRow : 0;
      result[targetRow][col] = {
        ...item.tile,
        fallRows,
        isNew: false,
      };
    }

    for (let i = slotIdx; i < unfrozenActiveRows.length; i++) {
      const targetRow = unfrozenActiveRows[i]!;
      result[targetRow][col] = {
        id: nextId++,
        kind: randomRegularColor(rng),
        fallRows: targetRow + 1.4,
        isNew: true,
      };
    }
  }

  return { grid: result, nextTileId: nextId };
}

/**
 * Checks if any Green Star reached the bottom-most playable cell of its column.
 * Collects those stars, removes them, and lets tiles above settle into the vacated bottom cell.
 */
export function collectBottomGreenStars(
  grid: Grid,
  startTileId: number,
  rng: () => number = Math.random,
  iceGrid?: IceGrid,
  mask?: BoardMask
): {
  grid: Grid;
  nextTileId: number;
  collectedCount: number;
  collectedStarCells: CellCoord[];
} {
  let currentGrid = grid;
  let nextId = startTileId;
  let totalCollected = 0;
  const collectedStarCells: CellCoord[] = [];

  while (true) {
    const foundBottomStars: CellCoord[] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      const bottomRow = getBottomActiveRow(mask, col);
      if (bottomRow < 0) continue;
      const cell = currentGrid[bottomRow]?.[col];
      if (cell && isGreenStar(cell.kind)) {
        foundBottomStars.push({ row: bottomRow, col });
      }
    }

    if (foundBottomStars.length === 0) break;

    const holed = cloneGrid(currentGrid);
    for (const pos of foundBottomStars) {
      holed[pos.row][pos.col] = null;
      collectedStarCells.push(pos);
      totalCollected += 1;
    }

    const refilled = applyGravityAndRefill(
      holed,
      nextId,
      rng,
      iceGrid,
      mask
    );
    currentGrid = refilled.grid;
    nextId = refilled.nextTileId;
  }

  return {
    grid: currentGrid,
    nextTileId: nextId,
    collectedCount: totalCollected,
    collectedStarCells,
  };
}

export function ensureAtLeastOneValidMove(
  grid: Grid,
  rng: () => number = Math.random,
  iceGrid?: IceGrid,
  mask?: BoardMask
): Grid {
  const next = cloneGrid(grid);
  if (hasValidMoves(next, iceGrid, mask)) {
    return next;
  }

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!isCellActive(mask, r, c) || isCellFrozen(iceGrid, r, c)) continue;
      const source = next[r]?.[c];
      if (!source || !isRegularColor(source.kind)) continue;

      if (isCellActive(mask, r, c + 1) && !isCellFrozen(iceGrid, r, c + 1)) {
        const right = next[r]?.[c + 1];
        if (right && isRegularColor(right.kind)) {
          right.kind = source.kind;
          return next;
        }
      }
      if (isCellActive(mask, r + 1, c) && !isCellFrozen(iceGrid, r + 1, c)) {
        const down = next[r + 1]?.[c];
        if (down && isRegularColor(down.kind)) {
          down.kind = source.kind;
          return next;
        }
      }
    }
  }

  return next;
}

export function shuffleGrid(
  grid: Grid,
  rng: () => number = Math.random,
  iceGrid?: IceGrid,
  mask?: BoardMask
): Grid {
  const unfrozenCoords: CellCoord[] = [];
  const unfrozenTiles: Tile[] = [];
  const next = cloneGrid(grid);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!isCellActive(mask, r, c)) {
        next[r][c] = null;
        continue;
      }
      const cell = grid[r]?.[c];
      if (isCellFrozen(iceGrid, r, c) || (cell && isGreenStar(cell.kind))) {
        if (next[r][c]) {
          next[r][c]!.fallRows = 0;
          next[r][c]!.isNew = false;
        }
        continue;
      }
      if (cell) {
        unfrozenCoords.push({ row: r, col: c });
        unfrozenTiles.push({ ...cell, fallRows: 0, isNew: false });
      }
    }
  }

  for (let i = unfrozenTiles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [unfrozenTiles[i], unfrozenTiles[j]] = [unfrozenTiles[j], unfrozenTiles[i]];
  }

  unfrozenCoords.forEach((coord, idx) => {
    next[coord.row][coord.col] = unfrozenTiles[idx] ?? null;
  });

  return ensureAtLeastOneValidMove(next, rng, iceGrid, mask);
}

/**
 * Resolves tapping a regular connected cluster (Green, Blue, or Purple).
 */
export function resolveRegularTapBlast(
  grid: Grid,
  iceGrid: IceGrid,
  row: number,
  col: number,
  startTileId: number,
  streakCount = 0,
  rng: () => number = Math.random,
  mask?: BoardMask
): RegularBlastResult | null {
  if (!isCellActive(mask, row, col) || isCellFrozen(iceGrid, row, col)) {
    return null;
  }

  const cluster = findConnectedCluster(grid, row, col, iceGrid, mask);
  if (cluster.length < 2) {
    return null;
  }

  const origin = grid[row]?.[col];
  if (!origin || !isRegularColor(origin.kind)) {
    return null;
  }

  const blastedColor = origin.kind;
  const holedGrid = cloneGrid(grid);
  const nextIceGrid = cloneIceGrid(iceGrid);
  const collected: StageProgress = {
    green: 0,
    blue: 0,
    purple: 0,
    ice: 0,
  };

  const seenAdjacentIce = new Set<string>();
  const adjacentIceCells: CellCoord[] = [];

  for (const cell of cluster) {
    holedGrid[cell.row][cell.col] = null;
    collected[blastedColor] += 1;

    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      const nr = cell.row + dr;
      const nc = cell.col + dc;
      if (!isCellActive(mask, nr, nc)) continue;
      if (isCellFrozen(nextIceGrid, nr, nc)) {
        const key = `${nr},${nc}`;
        if (!seenAdjacentIce.has(key)) {
          seenAdjacentIce.add(key);
          adjacentIceCells.push({ row: nr, col: nc });
        }
      }
    }
  }

  let nextId = startTileId;
  let spawnedPowerUp: { kind: PowerUpId; coord: CellCoord } | null = null;
  if (cluster.length >= 7) {
    holedGrid[row][col] = {
      id: nextId++,
      kind: 'duck',
      fallRows: 0,
      isNew: false,
    };
    spawnedPowerUp = { kind: 'duck', coord: { row, col } };
  } else if (cluster.length >= 5) {
    holedGrid[row][col] = {
      id: nextId++,
      kind: 'lobster',
      fallRows: 0,
      isNew: false,
    };
    spawnedPowerUp = { kind: 'lobster', coord: { row, col } };
  }

  const refilled = applyGravityAndRefill(
    holedGrid,
    nextId,
    rng,
    nextIceGrid,
    mask
  );

  const starPass = collectBottomGreenStars(
    refilled.grid,
    refilled.nextTileId,
    rng,
    nextIceGrid,
    mask
  );

  let finalGrid = starPass.grid;
  let didShuffle = false;
  if (!hasValidMoves(finalGrid, nextIceGrid, mask)) {
    finalGrid = shuffleGrid(finalGrid, rng, nextIceGrid, mask);
    didShuffle = true;
  }

  const { points, multiplier } = calculateBlastPoints(
    cluster.length,
    streakCount
  );

  return {
    nextGrid: finalGrid,
    nextIceGrid,
    nextTileId: starPass.nextTileId,
    blastedCells: cluster,
    adjacentIceCells,
    blastedColor,
    spawnedPowerUp,
    collected,
    greenStarsCollected: starPass.collectedCount,
    collectedStarCells: starPass.collectedStarCells,
    pointsEarned: points + starPass.collectedCount * 150,
    comboMultiplier: multiplier,
    didShuffle,
  };
}

function getAreaCells(
  origin: CellCoord,
  radius: number,
  mask?: BoardMask
): CellCoord[] {
  const cells: CellCoord[] = [];
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const nr = origin.row + dr;
      const nc = origin.col + dc;
      if (isCellActive(mask, nr, nc)) {
        cells.push({ row: nr, col: nc });
      }
    }
  }
  return cells;
}

function getCrossCells(
  origin: CellCoord,
  bandRadius: number,
  mask?: BoardMask
): CellCoord[] {
  const cells: CellCoord[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!isCellActive(mask, r, c)) continue;
      if (
        Math.abs(r - origin.row) <= bandRadius ||
        Math.abs(c - origin.col) <= bandRadius
      ) {
        cells.push({ row: r, col: c });
      }
    }
  }
  return cells;
}

function getAllActiveCells(mask?: BoardMask): CellCoord[] {
  const cells: CellCoord[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (isCellActive(mask, r, c)) {
        cells.push({ row: r, col: c });
      }
    }
  }
  return cells;
}

function findAdjacentPowerUps(
  grid: Grid,
  startRow: number,
  startCol: number,
  mask?: BoardMask
): { coord: CellCoord; kind: PowerUpId }[] {
  const visited = new Set<string>([`${startRow},${startCol}`]);
  const startTile = grid[startRow]?.[startCol];
  if (!startTile || !isPowerUp(startTile.kind)) return [];

  const queue: { coord: CellCoord; kind: PowerUpId }[] = [
    { coord: { row: startRow, col: startCol }, kind: startTile.kind },
  ];
  const group: { coord: CellCoord; kind: PowerUpId }[] = [];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    group.push(cur);
    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      const nr = cur.coord.row + dr;
      const nc = cur.coord.col + dc;
      if (!isCellActive(mask, nr, nc)) continue;
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      const neighbor = grid[nr]?.[nc];
      if (neighbor && isPowerUp(neighbor.kind)) {
        visited.add(key);
        queue.push({ coord: { row: nr, col: nc }, kind: neighbor.kind });
      }
    }
  }

  return group;
}

/**
 * Detonates a tapped power-up (Red Lobster Bomb or Yellow Duck Blaster)
 * and collects any Green Stars caught in the explosion or dropped to the bottom.
 */
export function resolvePowerUpChain(
  grid: Grid,
  iceGrid: IceGrid,
  startRow: number,
  startCol: number,
  startTileId: number,
  rng: () => number = Math.random,
  mask?: BoardMask
): PowerUpChainResult | null {
  if (!isCellActive(mask, startRow, startCol)) {
    return null;
  }
  const startTile = grid[startRow]?.[startCol];
  if (!startTile || !isPowerUp(startTile.kind)) {
    return null;
  }

  const holedGrid = cloneGrid(grid);
  const nextIceGrid = cloneIceGrid(iceGrid);
  const triggeredIds = new Set<number>();

  const adjacentCluster = findAdjacentPowerUps(grid, startRow, startCol, mask);
  let fusionType: PowerUpChainResult['fusionType'] = 'none';

  const queue: { triggerType: BlastWave['triggerType']; coord: CellCoord }[] =
    [];

  if (adjacentCluster.length > 1) {
    const lobsterCount = adjacentCluster.filter(
      (x) => x.kind === 'lobster'
    ).length;
    const duckCount = adjacentCluster.filter((x) => x.kind === 'duck').length;

    if (duckCount >= 1 && lobsterCount >= 1) {
      fusionType = 'fusion_cross';
    } else if (duckCount === 0 && lobsterCount >= 2) {
      fusionType = 'fusion_lobster';
    }
  }

  if (fusionType !== 'none') {
    for (const item of adjacentCluster) {
      const t = holedGrid[item.coord.row]?.[item.coord.col];
      if (t) triggeredIds.add(t.id);
      holedGrid[item.coord.row][item.coord.col] = null;
    }

    queue.push({
      triggerType: fusionType,
      coord: { row: startRow, col: startCol },
    });
  } else {
    triggeredIds.add(startTile.id);
    queue.push({
      triggerType: startTile.kind,
      coord: { row: startRow, col: startCol },
    });
  }

  const waves: BlastWave[] = [];
  const collected: StageProgress = {
    green: 0,
    blue: 0,
    purple: 0,
    ice: 0,
  };
  let destroyedCount = fusionType !== 'none' ? adjacentCluster.length : 0;
  let blastedStarsCount = 0;
  const collectedStarCells: CellCoord[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    let affected: CellCoord[];

    if (current.triggerType === 'fusion_cross') {
      affected = getCrossCells(current.coord, 1, mask);
    } else if (current.triggerType === 'fusion_lobster') {
      affected = getAreaCells(current.coord, 2, mask);
    } else if (current.triggerType === 'duck') {
      affected = getCrossCells(current.coord, 0, mask);
    } else {
      affected = getAreaCells(current.coord, 1, mask);
    }

    waves.push({
      triggerType: current.triggerType,
      origin: current.coord,
      affectedCells: affected,
    });

    holedGrid[current.coord.row][current.coord.col] = null;

    for (const cell of affected) {
      if (nextIceGrid[cell.row]?.[cell.col] > 0) {
        nextIceGrid[cell.row][cell.col] = 0;
        collected.ice += 1;
      }

      const target = holedGrid[cell.row]?.[cell.col];
      if (!target) continue;

      if (isGreenStar(target.kind)) {
        blastedStarsCount += 1;
        collectedStarCells.push(cell);
        holedGrid[cell.row][cell.col] = null;
        destroyedCount += 1;
      } else if (isPowerUp(target.kind)) {
        if (!triggeredIds.has(target.id)) {
          triggeredIds.add(target.id);
          queue.push({ triggerType: target.kind, coord: cell });
        }
        holedGrid[cell.row][cell.col] = null;
        destroyedCount += 1;
      } else {
        collected[target.kind] += 1;
        holedGrid[cell.row][cell.col] = null;
        destroyedCount += 1;
      }
    }
  }

  const refilled = applyGravityAndRefill(
    holedGrid,
    startTileId,
    rng,
    nextIceGrid,
    mask
  );

  const starPass = collectBottomGreenStars(
    refilled.grid,
    refilled.nextTileId,
    rng,
    nextIceGrid,
    mask
  );

  let finalGrid = starPass.grid;
  let didShuffle = false;
  if (!hasValidMoves(finalGrid, nextIceGrid, mask)) {
    finalGrid = shuffleGrid(finalGrid, rng, nextIceGrid, mask);
    didShuffle = true;
  }

  const fusionBonus =
    fusionType === 'fusion_cross'
      ? 380
      : fusionType === 'fusion_lobster'
        ? 260
        : 0;

  const totalStarsCollected = blastedStarsCount + starPass.collectedCount;
  const allStarCells = [...collectedStarCells, ...starPass.collectedStarCells];

  const pointsEarned =
    destroyedCount * 28 +
    collected.ice * 65 +
    totalStarsCollected * 150 +
    fusionBonus +
    (waves.length > 1 ? waves.length * 140 : 0);

  return {
    waves,
    fusionType,
    nextGrid: finalGrid,
    nextIceGrid,
    nextTileId: starPass.nextTileId,
    collected,
    greenStarsCollected: totalStarsCollected,
    collectedStarCells: allStarCells,
    pointsEarned,
    didShuffle,
  };
}

/**
 * Triggers the Mega Green Duck Ultimate Booster (available on any stage once 4★ are collected):
 * - Destroys EVERY tile and EVERY Reinforced Ice block across the active board.
 * - Counts all destroyed target tiles and shattered ice toward stage goals.
 * - Does not deduct a move (handled by caller).
 * - When spawnNextGreenStar is true, drops 1 fresh Green Star at the top so the next cycle starts right away.
 */
export function resolveMegaGreenDuckBlast(
  grid: Grid,
  iceGrid: IceGrid,
  startTileId: number,
  rng: () => number = Math.random,
  mask?: BoardMask,
  spawnNextGreenStar = false
): MegaGreenDuckResult {
  const affectedCells = getAllActiveCells(mask);
  const holedGrid = cloneGrid(grid);
  const nextIceGrid = cloneIceGrid(iceGrid);
  const collected: StageProgress = {
    green: 0,
    blue: 0,
    purple: 0,
    ice: 0,
  };

  let destroyedCount = 0;
  let greenStarsCollected = 0;

  for (const cell of affectedCells) {
    if (nextIceGrid[cell.row]?.[cell.col] > 0) {
      nextIceGrid[cell.row][cell.col] = 0;
      collected.ice += 1;
    }

    const tile = holedGrid[cell.row]?.[cell.col];
    if (!tile) continue;

    if (isRegularColor(tile.kind)) {
      collected[tile.kind] += 1;
    } else if (isGreenStar(tile.kind)) {
      greenStarsCollected += 1;
    }
    holedGrid[cell.row][cell.col] = null;
    destroyedCount += 1;
  }

  const refilled = applyGravityAndRefill(
    holedGrid,
    startTileId,
    rng,
    nextIceGrid,
    mask
  );

  let finalGrid = refilled.grid;
  let nextId = refilled.nextTileId;
  if (spawnNextGreenStar) {
    nextId = placeTopGreenStar(finalGrid, nextId, nextIceGrid, mask);
  }

  let didShuffle = false;
  if (!hasValidMoves(finalGrid, nextIceGrid, mask)) {
    finalGrid = shuffleGrid(finalGrid, rng, nextIceGrid, mask);
    didShuffle = true;
  }

  const pointsEarned =
    destroyedCount * 35 +
    collected.ice * 75 +
    greenStarsCollected * 150 +
    800;

  return {
    affectedCells,
    nextGrid: finalGrid,
    nextIceGrid,
    nextTileId: nextId,
    collected,
    greenStarsCollected,
    pointsEarned,
    didShuffle,
  };
}

const STAGE_DEFINITIONS: ReadonlyArray<Omit<StageConfig, 'mask'>> = [
  {
    stage: 1,
    name: 'Sunny Yard',
    movesAllowed: 22,
    goals: { green: 18, blue: 18, purple: 16, ice: 0 },
    starThresholds: [350, 750, 1200, 1750],
  },
  {
    stage: 2,
    name: 'Frost Gate',
    movesAllowed: 23,
    goals: { green: 20, blue: 22, purple: 18, ice: 4 },
    starThresholds: [450, 950, 1550, 2200],
  },
  {
    stage: 3,
    name: 'Hourglass',
    movesAllowed: 23,
    goals: { green: 22, blue: 22, purple: 20, ice: 5 },
    starThresholds: [500, 1100, 1750, 2500],
  },
  {
    stage: 4,
    name: 'Diamond',
    movesAllowed: 24,
    goals: { green: 24, blue: 24, purple: 22, ice: 6 },
    starThresholds: [550, 1200, 1950, 2750],
  },
  {
    stage: 5,
    name: 'Twin Pillars',
    movesAllowed: 24,
    goals: { green: 26, blue: 26, purple: 24, ice: 7 },
    starThresholds: [600, 1300, 2100, 2950],
  },
  {
    stage: 6,
    name: 'Donut Ring',
    movesAllowed: 23,
    goals: { green: 28, blue: 28, purple: 26, ice: 8 },
    starThresholds: [650, 1450, 2300, 3200],
  },
  {
    stage: 7,
    name: 'Plus Arena',
    movesAllowed: 23,
    goals: { green: 30, blue: 30, purple: 28, ice: 9 },
    starThresholds: [700, 1550, 2500, 3450],
  },
  {
    stage: 8,
    name: 'Split Islands',
    movesAllowed: 22,
    goals: { green: 32, blue: 32, purple: 30, ice: 10 },
    starThresholds: [750, 1700, 2700, 3700],
  },
  {
    stage: 9,
    name: 'Zig-Zag Canyon',
    movesAllowed: 22,
    goals: { green: 35, blue: 35, purple: 32, ice: 11 },
    starThresholds: [850, 1850, 2950, 4050],
  },
  {
    stage: 10,
    name: 'The Crown',
    movesAllowed: 22,
    goals: { green: 38, blue: 38, purple: 36, ice: 14 },
    starThresholds: [950, 2100, 3300, 4500],
  },
];

export function getStageConfig(stage: number): StageConfig {
  const s = Math.max(1, Math.min(TOTAL_STAGES, Math.floor(stage)));
  const def = STAGE_DEFINITIONS[s - 1]!;
  return {
    ...def,
    goals: { ...def.goals },
    starThresholds: [...def.starThresholds] as [number, number, number, number],
    mask: getStageMask(s),
  };
}

export function isStageComplete(
  progress: StageProgress,
  goals: StageGoals
): boolean {
  return (
    progress.green >= goals.green &&
    progress.blue >= goals.blue &&
    progress.purple >= goals.purple &&
    progress.ice >= goals.ice
  );
}
