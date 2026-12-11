import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRID_COLS,
  GRID_ROWS,
  TOTAL_STAGES,
  applyGravityAndRefill,
  createEmptyIceGrid,
  createFullMask,
  createInitialGrid,
  createStageIceGrid,
  findConnectedCluster,
  getStageConfig,
  getStageMask,
  isCellActive,
  isGreenStar,
  isRegularColor,
  isStageComplete,
  resolveMegaGreenDuckBlast,
  resolvePowerUpChain,
  resolveRegularTapBlast,
} from './engine';
import { loadSavedStats, persistSavedStats } from './storage';
import type { Grid, TileKind } from './types';

function makeGrid(layout: (TileKind | null)[][]): Grid {
  let id = 1;
  return layout.map((row) =>
    row.map((kind) =>
      kind ? { id: id++, kind, fallRows: 0, isNew: false } : null
    )
  );
}

function makeSolidLayout(kind: TileKind = 'blue'): TileKind[][] {
  return Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => kind)
  );
}

test('createInitialGrid spawns 1 Green Star near top on all stages 1-10', () => {
  for (let s = 1; s <= TOTAL_STAGES; s++) {
    const mask = getStageMask(s);
    const { grid } = createInitialGrid(1, () => 0.45, undefined, mask, s);
    let starCount = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (grid[r][c]?.kind === 'green_star') starCount++;
      }
    }
    assert.equal(starCount, 1);
  }
});

test('Green Star cannot be tapped directly and drops to bottom-most active cell to collect', () => {
  const layout = makeSolidLayout('purple');
  // Put Green Star at row 6, col 3 above two matching blue tiles at (7,3) and (8,3)
  layout[6][3] = 'green_star';
  layout[7][3] = 'blue';
  layout[8][3] = 'blue';

  const ice = createEmptyIceGrid();
  const grid = makeGrid(layout);

  // Tapping Green Star directly is rejected
  assert.equal(findConnectedCluster(grid, 6, 3, ice).length, 0);
  assert.equal(resolveRegularTapBlast(grid, ice, 6, 3, 400), null);

  // Pop the 2 blue tiles beneath it -> Green Star falls to row 8 (bottom) and is auto-collected!
  const res = resolveRegularTapBlast(grid, ice, 7, 3, 500, 0, () => 0.1);
  assert.ok(res !== null);
  assert.equal(res.greenStarsCollected, 1);
  assert.equal(res.collectedStarCells.length, 1);
  assert.notEqual(res.nextGrid[8][3]?.kind, 'green_star');
});

test('Green Star is collected when hit by Red Lobster or Yellow Duck explosion', () => {
  const layout = makeSolidLayout('green');
  layout[2][3] = 'green_star';
  layout[2][4] = 'lobster';

  const ice = createEmptyIceGrid();
  const grid = makeGrid(layout);
  const res = resolvePowerUpChain(grid, ice, 2, 4, 600, () => 0.2);
  assert.ok(res !== null);
  assert.equal(res.greenStarsCollected, 1);
  assert.ok(!res.nextGrid.flat().some((t) => t && isGreenStar(t.kind)));
});

test('Mega Green Duck Ultimate Booster clears all tiles & Reinforced Ice on any stage and spawns next Green Star when requested', () => {
  const mask1 = getStageMask(1);
  const { grid: grid1, nextTileId: nextId1 } = createInitialGrid(
    1,
    () => 0.45,
    undefined,
    mask1,
    1
  );
  const res1 = resolveMegaGreenDuckBlast(
    grid1,
    createEmptyIceGrid(),
    nextId1,
    () => 0.2,
    mask1,
    true
  );
  assert.equal(res1.affectedCells.length, 63);
  const freshStars = res1.nextGrid
    .flat()
    .filter((t) => t && isGreenStar(t.kind));
  assert.equal(freshStars.length, 1);

  const mask6 = getStageMask(6); // Donut with 54 active cells
  const cfg6 = getStageConfig(6);
  const ice6 = createStageIceGrid(6, cfg6.goals.ice, mask6);
  const { grid, nextTileId } = createInitialGrid(
    1,
    () => 0.45,
    ice6,
    mask6,
    6
  );

  const res = resolveMegaGreenDuckBlast(grid, ice6, nextTileId, () => 0.1, mask6);
  assert.equal(res.affectedCells.length, 54);
  assert.equal(res.collected.ice, cfg6.goals.ice);
  assert.equal(
    res.collected.green +
      res.collected.blue +
      res.collected.purple +
      res.greenStarsCollected,
    54
  );
  // Every ice cell is now 0
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      assert.equal(res.nextIceGrid[r][c], 0);
    }
  }
});

test('createInitialGrid builds 7x9 grid with only 3 regular colors (green, blue, purple)', () => {
  const { grid } = createInitialGrid(1, () => 0.45);
  assert.equal(grid.length, GRID_ROWS);
  assert.equal(grid[0].length, GRID_COLS);
  assert.equal(GRID_ROWS, 9);
  assert.equal(GRID_COLS, 7);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const tile = grid[r][c];
      assert.ok(tile !== null);
      assert.ok(isRegularColor(tile.kind));
    }
  }
});

test('5-6 regular match spawns Red Lobster Bomb and keeps adjacent ice intact with clink list', () => {
  const layout = makeSolidLayout('blue');
  // 5 connected green tiles at row 0 cols 0..4
  for (let c = 0; c <= 4; c++) layout[0][c] = 'green';
  // Frozen tile right below (0, 2)
  const ice = createEmptyIceGrid();
  ice[1][2] = 1;

  const grid = makeGrid(layout);
  const res = resolveRegularTapBlast(grid, ice, 0, 2, 500, 0, () => 0.1);
  assert.ok(res !== null);
  assert.equal(res.blastedCells.length, 5);
  assert.equal(res.spawnedPowerUp?.kind, 'lobster');
  assert.equal(res.nextGrid[0][2]?.kind, 'lobster');
  assert.equal(res.nextIceGrid[1][2], 1);
  assert.equal(res.adjacentIceCells.length, 1);
  assert.deepEqual(res.adjacentIceCells[0], { row: 1, col: 2 });
});

test('7+ regular match spawns Yellow Duck Blaster and clears intersecting row + column when tapped', () => {
  const layout = makeSolidLayout('purple');
  // 7 connected green tiles at row 3 cols 0..6, and ice at (8,3)
  for (let c = 0; c < GRID_COLS; c++) layout[3][c] = 'green';
  const ice = createEmptyIceGrid();
  ice[8][3] = 1;

  const grid = makeGrid(layout);
  const spawnRes = resolveRegularTapBlast(grid, ice, 3, 3, 600, 0, () => 0.2);
  assert.ok(spawnRes !== null);
  assert.equal(spawnRes.blastedCells.length, 7);
  assert.equal(spawnRes.spawnedPowerUp?.kind, 'duck');
  assert.equal(spawnRes.nextGrid[3][3]?.kind, 'duck');

  const beamRes = resolvePowerUpChain(
    spawnRes.nextGrid,
    spawnRes.nextIceGrid,
    3,
    3,
    spawnRes.nextTileId,
    () => 0.5
  );
  assert.ok(beamRes !== null);
  assert.equal(beamRes.fusionType, 'none');
  assert.equal(beamRes.waves[0]?.triggerType, 'duck');
  assert.equal(beamRes.waves[0]?.affectedCells.length, 15);
  assert.equal(beamRes.nextIceGrid[8][3], 0);
  assert.equal(beamRes.collected.ice, 1);
});

test('Direct tap or cluster on frozen ice cell is blocked by reinforced ice', () => {
  const layout = makeSolidLayout('green');
  const ice = createEmptyIceGrid();
  ice[4][3] = 1;
  const grid = makeGrid(layout);

  assert.equal(findConnectedCluster(grid, 4, 3, ice).length, 0);
  assert.equal(resolveRegularTapBlast(grid, ice, 4, 3, 200), null);
});

test('Adjacent Power-Up Fusion: Lobster+Lobster = 5x5 mega blast', () => {
  const layout = makeSolidLayout('blue');
  layout[4][3] = 'lobster';
  layout[4][4] = 'lobster';
  const ice = createEmptyIceGrid();
  ice[2][1] = 1;

  const grid = makeGrid(layout);
  const res = resolvePowerUpChain(grid, ice, 4, 3, 700, () => 0.2);
  assert.ok(res !== null);
  assert.equal(res.fusionType, 'fusion_lobster');
  assert.equal(res.waves[0]?.affectedCells.length, 25);
  assert.equal(res.nextIceGrid[2][1], 0);
});

test('Adjacent Power-Up Fusion: Lobster+Duck = 3 rows + 3 columns cross blast', () => {
  const layout = makeSolidLayout('green');
  layout[4][3] = 'lobster';
  layout[4][4] = 'duck';
  const ice = createEmptyIceGrid();
  ice[3][0] = 1;
  ice[0][2] = 1;
  ice[8][4] = 1;

  const grid = makeGrid(layout);
  const res = resolvePowerUpChain(grid, ice, 4, 3, 800, () => 0.4);
  assert.ok(res !== null);
  assert.equal(res.fusionType, 'fusion_cross');
  assert.equal(res.waves[0]?.affectedCells.length, 39);
  assert.equal(res.nextIceGrid[3][0], 0);
  assert.equal(res.nextIceGrid[0][2], 0);
  assert.equal(res.nextIceGrid[8][4], 0);
});

test('Adjacent Yellow Ducks do not trigger full-board blast and instead fire normal cross-beam waves', () => {
  const layout = makeSolidLayout('purple');
  layout[4][3] = 'duck';
  layout[5][3] = 'duck';
  const ice = createEmptyIceGrid();
  ice[0][0] = 1; // outside both crosses (row 4, row 5, col 3)
  ice[4][0] = 1; // inside first duck's row
  ice[5][6] = 1; // inside second duck's row

  const grid = makeGrid(layout);
  const res = resolvePowerUpChain(grid, ice, 4, 3, 900, () => 0.3);
  assert.ok(res !== null);
  assert.equal(res.fusionType, 'none');
  assert.equal(res.waves.length, 2);
  assert.equal(res.waves[0]?.triggerType, 'duck');
  assert.equal(res.waves[1]?.triggerType, 'duck');
  assert.equal(res.nextIceGrid[0][0], 1);
  assert.equal(res.nextIceGrid[4][0], 0);
  assert.equal(res.nextIceGrid[5][6], 0);
  assert.equal(res.collected.ice, 2);
});

test('All 10 stage masks match required shapes and gravity flows cleanly through active segments', () => {
  assert.equal(TOTAL_STAGES, 10);

  for (const s of [1, 2]) {
    const m = getStageMask(s);
    const active = m.flat().filter(Boolean).length;
    assert.equal(active, 63);
  }

  const donut = getStageMask(6);
  for (let r = 3; r <= 5; r++) {
    for (let c = 2; c <= 4; c++) {
      assert.equal(isCellActive(donut, r, c), false);
    }
  }

  const split = getStageMask(8);
  assert.equal(isCellActive(split, 0, 3), true);
  assert.equal(isCellActive(split, 8, 3), true);
  for (let r = 1; r <= 7; r++) {
    assert.equal(isCellActive(split, r, 3), false);
  }

  const mask6 = getStageMask(6);
  const { grid: initDonut } = createInitialGrid(1, () => 0.1, undefined, mask6);
  const topTileId = initDonut[2][3]!.id;
  initDonut[6][3] = null;
  initDonut[7][3] = null;
  initDonut[8][3] = null;

  const { grid: fallen } = applyGravityAndRefill(
    initDonut,
    1000,
    () => 0.5,
    undefined,
    mask6
  );

  assert.equal(fallen[8][3]?.id, topTileId);
  assert.equal(fallen[3][3], null);
  assert.equal(fallen[4][3], null);
  assert.equal(fallen[5][3], null);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (isCellActive(mask6, r, c)) {
        assert.ok(fallen[r][c] !== null);
      } else {
        assert.equal(fallen[r][c], null);
      }
    }
  }
});

test('10-Stage progression configs place valid ice only on active cells and increase targets', () => {
  const s1 = getStageConfig(1);
  const s2 = getStageConfig(2);
  const s10 = getStageConfig(10);

  assert.equal(s1.goals.ice, 0);
  assert.ok(s2.goals.ice > 0);
  assert.ok(s10.goals.ice > getStageConfig(5).goals.ice);
  assert.ok(s10.goals.green > s1.goals.green);

  for (let s = 1; s <= TOTAL_STAGES; s++) {
    const cfg = getStageConfig(s);
    const ice = createStageIceGrid(s, cfg.goals.ice, cfg.mask);
    let placedIce = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (ice[r][c] > 0) {
          assert.equal(isCellActive(cfg.mask, r, c), true);
          placedIce++;
        }
      }
    }
    assert.equal(placedIce, cfg.goals.ice);
  }

  assert.equal(
    isStageComplete({ green: 18, blue: 18, purple: 16, ice: 0 }, s1.goals),
    true
  );
});

test('createFullMask returns 9 rows x 7 cols all active', () => {
  const full = createFullMask();
  assert.equal(full.length, 9);
  assert.equal(full[0].length, 7);
  assert.equal(full.flat().every(Boolean), true);
});

test('loadSavedStats clears legacy localStorage keys and always resets stage/stars to Stage 1', () => {
  const store = new Map<string, string>([
    [
      'ducktap_save_v2',
      JSON.stringify({
        bestScore: 9999,
        unlockedStage: 7,
        highestClearedStage: 6,
        greenStarsCollected: 4,
        megaDuckUsed: true,
      }),
    ],
  ]);

  const fakeStorage = {
    get length() {
      return store.size;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
    removeItem(k: string) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window: unknown }).window = { localStorage: fakeStorage };
  try {
    const loaded = loadSavedStats();
    assert.equal(store.has('ducktap_save_v2'), false);
    assert.equal(loaded.unlockedStage, 1);
    assert.equal(loaded.highestClearedStage, 0);
    assert.equal(loaded.greenStarsCollected, 0);
    assert.equal(loaded.megaDuckUsed, false);

    persistSavedStats({
      ...loaded,
      bestScore: 2500,
      unlockedStage: 6,
      highestClearedStage: 5,
      greenStarsCollected: 4,
      megaDuckUsed: true,
    });

    // Fresh session load still starts at Stage 1 with 0 stars, while bestScore stays
    const reloaded = loadSavedStats();
    assert.equal(reloaded.unlockedStage, 1);
    assert.equal(reloaded.highestClearedStage, 0);
    assert.equal(reloaded.greenStarsCollected, 0);
    assert.equal(reloaded.megaDuckUsed, false);
    assert.equal(reloaded.bestScore, 2500);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = prevWindow;
    }
  }
});
