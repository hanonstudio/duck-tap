import { useEffect, useMemo, useState, type ReactElement, type RefObject } from 'react';
import { ChevronDown, Snowflake } from 'lucide-react';
import type {
  BoardMask,
  CellCoord,
  FloatingScore,
  Grid,
  IceGrid,
  PowerUpId,
  Tile,
  TileCatalogItem,
  TileKind,
} from '../game/types';
import {
  GRID_COLS,
  GRID_ROWS,
  findConnectedCluster,
  getBottomActiveRow,
  isCellActive,
  isGreenStar,
  isPowerUp,
} from '../game/engine';
import { ParticleCanvas, type ParticleCanvasHandle } from './ParticleCanvas';
import { GreenStarCoinFallback, ShapePip } from './ShapePip';
import { SmartImg } from './SmartImg';

interface GameBoardProps {
  grid: Grid;
  iceGrid: IceGrid;
  mask: BoardMask;
  catalog: Record<TileKind, TileCatalogItem>;
  blastingKeys: Set<string>;
  nudgedKey: string | null;
  clinkedKeys: Set<string>;
  floatingScores: FloatingScore[];
  shakeCounter: number;
  isLocked: boolean;
  boardRef?: RefObject<HTMLDivElement | null>;
  particleRef: RefObject<ParticleCanvasHandle | null>;
  onTapTile: (row: number, col: number) => void;
}

interface PhotoTileButtonProps {
  tile: Tile;
  row: number;
  col: number;
  item: TileCatalogItem;
  imgSrc: string;
  fallbacks?: readonly string[];
  imgFailed: boolean;
  isIced: boolean;
  isBlasting: boolean;
  isNudged: boolean;
  isClinked: boolean;
  isHighlighted: boolean;
  isHoverOrigin: boolean;
  clusterSize: number;
  fusionLabel: string | null;
  onImageError: (src: string) => void;
  onTap: (row: number, col: number) => void;
  onHover: (coord: CellCoord | null) => void;
}

function PhotoTileButton({
  tile,
  row,
  col,
  item,
  imgSrc,
  fallbacks,
  imgFailed,
  isIced,
  isBlasting,
  isNudged,
  isClinked,
  isHighlighted,
  isHoverOrigin,
  clusterSize,
  fusionLabel,
  onImageError,
  onTap,
  onHover,
}: PhotoTileButtonProps) {
  const [spawnOffset, setSpawnOffset] = useState<number>(() =>
    tile.isNew ? tile.fallRows : 0
  );

  useEffect(() => {
    if (spawnOffset <= 0) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setSpawnOffset(0);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [spawnOffset]);

  const effectiveRow = row - spawnOffset;
  const dropDurationMs = Math.min(
    380,
    170 + Math.max(0, tile.fallRows) * 26
  );

  const scaleVal = isBlasting ? 0.12 : isHighlighted ? 1.05 : 1;
  const isLobster = tile.kind === 'lobster';
  const isDuckPower = tile.kind === 'duck';
  const isAnyPower = isLobster || isDuckPower;
  const isStar = isGreenStar(tile.kind);

  const hoverBadgeText = isAnyPower
    ? fusionLabel ?? (isDuckPower ? 'Row+Col' : '3×3 Bomb')
    : clusterSize >= 7
      ? `×${clusterSize} Duck`
      : clusterSize >= 5
        ? `×${clusterSize} Bomb`
        : `×${clusterSize}`;

  return (
    <button
      type="button"
      data-testid={`tile-${row}-${col}`}
      data-type={tile.kind}
      data-iced={isIced ? 'true' : 'false'}
      data-clinked={isClinked ? 'true' : 'false'}
      data-cluster-size={isAnyPower ? 99 : isStar ? 0 : clusterSize}
      aria-label={`Row ${row + 1} Column ${col + 1} ${item.name}${
        isIced ? ' frozen' : ''
      }, ${
        isStar
          ? item.roleDescription
          : isAnyPower
            ? fusionLabel ?? item.roleDescription
            : isIced
              ? 'reinforced ice, needs power-up'
              : clusterSize >= 2
                ? `group of ${clusterSize}`
                : 'single tile'
      }`}
      onClick={() => onTap(row, col)}
      onMouseEnter={() => onHover({ row, col })}
      onFocus={() => onHover({ row, col })}
      onBlur={() => onHover(null)}
      className="group absolute left-0 top-0 flex cursor-pointer items-center justify-center p-[2px] sm:p-[2.5px] focus-visible:z-20 focus-visible:outline-none"
      style={{
        width: `${100 / GRID_COLS}%`,
        height: `${100 / GRID_ROWS}%`,
        zIndex: isHighlighted
          ? 14
          : isClinked
            ? 12
            : isStar
              ? 11
              : isAnyPower
                ? 10
                : 5,
        opacity: isBlasting ? 0 : 1,
        transform: `translate3d(${col * 100}%, ${effectiveRow * 100}%, 0) scale(${scaleVal})`,
        transition:
          spawnOffset > 0
            ? 'none'
            : `transform ${isBlasting ? 120 : dropDurationMs}ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 120ms ease-out`,
        willChange: 'transform',
      }}
    >
      <div
        className={`relative aspect-square h-full max-w-full overflow-hidden rounded-full bg-white transition-all duration-150 ${
          isClinked
            ? 'animate-ice-clink'
            : isNudged
              ? 'animate-tile-nudge'
              : ''
        } ${
          isLobster
            ? 'animate-lobster-aura'
            : isDuckPower
              ? 'animate-duck-aura'
              : ''
        } ${
          isClinked
            ? 'ring-[2.5px] ring-[#1A1A1A] shadow-[0_0_14px_rgba(56,189,248,0.85)]'
            : isStar
              ? 'ring-2 ring-[#22C55E] shadow-[0_0_12px_rgba(34,197,94,0.75)]'
              : isHighlighted && !isAnyPower
                ? 'ring-[2.5px] ring-[#1A1A1A] shadow-[0_4px_10px_rgba(0,0,0,0.22)]'
                : isIced
                  ? 'ring-2 ring-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.55),0_2px_4px_rgba(0,0,0,0.2)] group-active:scale-95'
                  : !isAnyPower
                    ? 'shadow-[0_2px_4px_rgba(26,26,26,0.18)] group-active:scale-95'
                    : 'group-active:scale-95'
        }`}
      >
        {!imgFailed ? (
          <SmartImg
            src={imgSrc}
            fallbacks={fallbacks}
            alt={isIced ? `Frozen ${item.name}` : item.name}
            referrerPolicy="no-referrer"
            draggable={false}
            onFinalError={() => onImageError(imgSrc)}
            className={`h-full w-full rounded-full object-cover ${
              isStar ? 'scale-[1.1]' : 'scale-[1.06]'
            }`}
          />
        ) : isStar ? (
          <GreenStarCoinFallback />
        ) : (
          <div
            className="relative flex h-full w-full items-center justify-center rounded-full"
            style={{ backgroundColor: item.softBgHex }}
          >
            <ShapePip
              shape={isAnyPower ? 'star' : 'circle'}
              color={item.accentHex}
              className="h-5 w-5"
            />
            {isIced && (
              <Snowflake
                className="absolute right-1 top-1 h-3.5 w-3.5 text-sky-600"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {/* Glossy curved top specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[12%] top-[4%] h-[36%] rounded-full bg-gradient-to-b from-white/40 via-white/10 to-transparent"
        />

        {isHighlighted && isHoverOrigin && !isStar && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 rounded-full border border-[#1A1A1A] px-1.5 py-0.5 text-[9px] font-bold leading-none text-white whitespace-nowrap tabular-nums shadow ${
              isLobster
                ? 'bg-red-600'
                : isDuckPower
                  ? 'bg-amber-600'
                  : 'bg-[#1A1A1A]'
            }`}
          >
            {hoverBadgeText}
          </span>
        )}
      </div>
    </button>
  );
}

/**
 * Renders the seamless #FFFDF0 cream shaped board background and crisp #1A1A1A
 * perimeter outline around active playable cells, letting the golden #F4C430 background
 * show cleanly through any masked cutout voids across all 10 stages.
 */
function ShapedBoardOutline({ mask }: { mask: BoardMask }) {
  const cellW = 100;
  const cellH = 100;

  const rects: ReactElement[] = [];
  const edges: string[] = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!isCellActive(mask, r, c)) continue;

      const x = c * cellW;
      const y = r * cellH;
      rects.push(
        <rect
          key={`cell-${r}-${c}`}
          x={x - 0.8}
          y={y - 0.8}
          width={cellW + 1.6}
          height={cellH + 1.6}
          fill="#FFFDF0"
        />
      );

      if (!isCellActive(mask, r - 1, c)) {
        edges.push(`M${x},${y} L${x + cellW},${y}`);
      }
      if (!isCellActive(mask, r + 1, c)) {
        edges.push(`M${x},${y + cellH} L${x + cellW},${y + cellH}`);
      }
      if (!isCellActive(mask, r, c - 1)) {
        edges.push(`M${x},${y} L${x},${y + cellH}`);
      }
      if (!isCellActive(mask, r, c + 1)) {
        edges.push(`M${x + cellW},${y} L${x + cellW},${y + cellH}`);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${GRID_COLS * cellW} ${GRID_ROWS * cellH}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      <g>{rects}</g>
      <path
        d={edges.join(' ')}
        fill="none"
        stroke="#1A1A1A"
        strokeWidth="3"
        strokeLinecap="square"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function getAdjacentPowerUpTypes(
  grid: Grid,
  mask: BoardMask,
  row: number,
  col: number
): PowerUpId[] {
  const visited = new Set<string>([`${row},${col}`]);
  const origin = grid[row]?.[col];
  if (!origin || !isPowerUp(origin.kind)) return [];
  const queue: CellCoord[] = [{ row, col }];
  const kinds: PowerUpId[] = [];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const t = grid[cur.row]?.[cur.col];
    if (t && isPowerUp(t.kind)) {
      kinds.push(t.kind);
    }
    for (const [dr, dc] of dirs) {
      const nr = cur.row + dr;
      const nc = cur.col + dc;
      if (!isCellActive(mask, nr, nc)) continue;
      const k = `${nr},${nc}`;
      if (visited.has(k)) continue;
      const nb = grid[nr]?.[nc];
      if (nb && isPowerUp(nb.kind)) {
        visited.add(k);
        queue.push({ row: nr, col: nc });
      }
    }
  }

  return kinds;
}

export function GameBoard({
  grid,
  iceGrid,
  mask,
  catalog,
  blastingKeys,
  nudgedKey,
  clinkedKeys,
  floatingScores,
  shakeCounter,
  isLocked,
  boardRef,
  particleRef,
  onTapTile,
}: GameBoardProps) {
  const [hoveredCell, setHoveredCell] = useState<CellCoord | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (shakeCounter === 0) return;
    setIsShaking(true);
    const id = window.setTimeout(() => setIsShaking(false), 360);
    return () => window.clearTimeout(id);
  }, [shakeCounter]);

  const clusterSizeMap = useMemo(() => {
    const map = new Map<string, number>();
    const visited = new Set<string>();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const key = `${r},${c}`;
        const cell = grid[r]?.[c];
        if (
          !isCellActive(mask, r, c) ||
          visited.has(key) ||
          !cell ||
          isPowerUp(cell.kind) ||
          isGreenStar(cell.kind) ||
          (iceGrid[r]?.[c] ?? 0) > 0
        ) {
          continue;
        }
        const cluster = findConnectedCluster(grid, r, c, iceGrid, mask);
        for (const pt of cluster) {
          const ck = `${pt.row},${pt.col}`;
          visited.add(ck);
          map.set(ck, cluster.length);
        }
      }
    }
    return map;
  }, [grid, iceGrid, mask]);

  const hoveredBlastKeys = useMemo(() => {
    if (!hoveredCell || isLocked) return new Set<string>();
    if (!isCellActive(mask, hoveredCell.row, hoveredCell.col)) {
      return new Set<string>();
    }
    const tile = grid[hoveredCell.row]?.[hoveredCell.col];
    if (!tile) return new Set<string>();

    if (isPowerUp(tile.kind)) {
      const kinds = getAdjacentPowerUpTypes(
        grid,
        mask,
        hoveredCell.row,
        hoveredCell.col
      );
      const keys = new Set<string>();
      const lobsterCount = kinds.filter((k) => k === 'lobster').length;
      const duckCount = kinds.filter((k) => k === 'duck').length;

      if (kinds.length > 1) {
        if (duckCount >= 1 && lobsterCount >= 1) {
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
              if (
                isCellActive(mask, r, c) &&
                (Math.abs(r - hoveredCell.row) <= 1 ||
                  Math.abs(c - hoveredCell.col) <= 1)
              ) {
                keys.add(`${r},${c}`);
              }
            }
          }
          return keys;
        }
        if (duckCount === 0 && lobsterCount >= 2) {
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const nr = hoveredCell.row + dr;
              const nc = hoveredCell.col + dc;
              if (isCellActive(mask, nr, nc)) keys.add(`${nr},${nc}`);
            }
          }
          return keys;
        }
      }

      if (tile.kind === 'duck') {
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            if (
              isCellActive(mask, r, c) &&
              (r === hoveredCell.row || c === hoveredCell.col)
            ) {
              keys.add(`${r},${c}`);
            }
          }
        }
        return keys;
      }

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = hoveredCell.row + dr;
          const nc = hoveredCell.col + dc;
          if (isCellActive(mask, nr, nc)) keys.add(`${nr},${nc}`);
        }
      }
      return keys;
    }

    if ((iceGrid[hoveredCell.row]?.[hoveredCell.col] ?? 0) > 0) {
      return new Set<string>();
    }

    const cluster = findConnectedCluster(
      grid,
      hoveredCell.row,
      hoveredCell.col,
      iceGrid,
      mask
    );
    if (cluster.length < 2) return new Set<string>();
    return new Set(cluster.map((c) => `${c.row},${c.col}`));
  }, [grid, hoveredCell, iceGrid, isLocked, mask]);

  const tilesList = useMemo(() => {
    const list: {
      row: number;
      col: number;
      tile: NonNullable<Grid[number][number]>;
    }[] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!isCellActive(mask, r, c)) continue;
        const t = grid[r]?.[c];
        if (t) {
          list.push({ row: r, col: c, tile: t });
        }
      }
    }
    return list;
  }, [grid, mask]);

  const activeStarCols = useMemo(() => {
    const cols = new Set<number>();
    for (const item of tilesList) {
      if (isGreenStar(item.tile.kind)) {
        cols.add(item.col);
      }
    }
    return cols;
  }, [tilesList]);

  const bottomChevronCols = useMemo(() => {
    if (activeStarCols.size === 0) return [];
    const list: { col: number; bottomRow: number; isStarCol: boolean }[] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      const bottomRow = getBottomActiveRow(mask, col);
      if (bottomRow >= 0) {
        list.push({
          col,
          bottomRow,
          isStarCol: activeStarCols.has(col),
        });
      }
    }
    return list;
  }, [activeStarCols, mask]);

  const handleImageError = (src: string) => {
    setFailedImages((prev) => ({ ...prev, [src]: true }));
  };

  return (
    <div
      ref={boardRef}
      className={`relative mx-auto aspect-[7/9] w-full max-w-[min(calc(100vw-28px),calc((100dvh-250px)*0.7778))] select-none ${
        isShaking ? 'animate-board-shake' : ''
      }`}
      data-testid="game-board"
      onMouseLeave={() => setHoveredCell(null)}
    >
      {/* Cream shaped board interior + crisp black perimeter outline */}
      <ShapedBoardOutline mask={mask} />

      {/* Interactive glossy circular coin buttons */}
      <div className="relative h-full w-full overflow-hidden">
        {tilesList.map(({ row, col, tile }) => {
          const cellKey = `${row},${col}`;
          const item = catalog[tile.kind];
          const isIced = (iceGrid[row]?.[col] ?? 0) > 0;
          const imgSrc =
            isIced && item.frozenImage ? item.frozenImage : item.defaultImage;
          const fallbackImgs =
            isIced && item.frozenImage
              ? item.frozenFallbackImages
              : item.fallbackImages;

          let fusionLabel: string | null = null;
          if (isPowerUp(tile.kind)) {
            const adj = getAdjacentPowerUpTypes(grid, mask, row, col);
            if (adj.length > 1) {
              const lob = adj.filter((k) => k === 'lobster').length;
              const dck = adj.filter((k) => k === 'duck').length;
              if (dck >= 1 && lob >= 1) fusionLabel = '3×3 Cross';
              else if (dck === 0 && lob >= 2) fusionLabel = '5×5 Blast';
            }
          }

          return (
            <PhotoTileButton
              key={tile.id}
              tile={tile}
              row={row}
              col={col}
              item={item}
              imgSrc={imgSrc}
              fallbacks={fallbackImgs}
              imgFailed={Boolean(failedImages[imgSrc])}
              isIced={isIced}
              isBlasting={blastingKeys.has(cellKey)}
              isNudged={nudgedKey === cellKey}
              isClinked={clinkedKeys.has(cellKey)}
              isHighlighted={hoveredBlastKeys.has(cellKey)}
              isHoverOrigin={
                hoveredCell?.row === row && hoveredCell?.col === col
              }
              clusterSize={clusterSizeMap.get(cellKey) ?? 1}
              fusionLabel={fusionLabel}
              onImageError={handleImageError}
              onTap={onTapTile}
              onHover={setHoveredCell}
            />
          );
        })}
      </div>

      {/* Subtle downward chevrons along bottom playable column edges when a Green Star is active */}
      {bottomChevronCols.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          {bottomChevronCols.map(({ col, bottomRow, isStarCol }) => (
            <div
              key={col}
              data-testid="bottom-star-chevron"
              data-star-col={isStarCol ? 'true' : 'false'}
              className={`absolute flex items-center justify-center ${
                isStarCol
                  ? 'animate-chevron-bob text-[#16A34A] drop-shadow-[0_1px_1px_rgba(255,255,255,0.95)]'
                  : '-translate-x-1/2 -translate-y-[82%] text-[#15803D]/55'
              }`}
              style={{
                left: `${((col + 0.5) / GRID_COLS) * 100}%`,
                top: `${((bottomRow + 1) / GRID_ROWS) * 100}%`,
              }}
            >
              <ChevronDown
                className={
                  isStarCol ? 'h-4 w-4 stroke-[3.2]' : 'h-3.5 w-3.5 stroke-[2.75]'
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Pooled Canvas2D particles & lightning/explosions */}
      <ParticleCanvas ref={particleRef} />

      {/* Floating score popups */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      >
        {floatingScores.map((pop) => (
          <div
            key={pop.id}
            className="animate-score-pop absolute flex flex-col items-center whitespace-nowrap"
            style={{
              left: `${((pop.col + 0.5) / GRID_COLS) * 100}%`,
              top: `${((pop.row + 0.5) / GRID_ROWS) * 100}%`,
            }}
          >
            <span
              className="font-display text-lg font-bold tracking-tight text-white tabular-nums sm:text-xl"
              style={{
                textShadow:
                  '0 2px 0 #1A1A1A, -1px -1px 0 #1A1A1A, 1px -1px 0 #1A1A1A, -1px 1px 0 #1A1A1A, 1px 1px 0 #1A1A1A',
              }}
            >
              +{pop.points}
            </span>
            {pop.label && (
              <span
                className="font-display text-xs font-bold uppercase tracking-wider text-[#FACC15]"
                style={{
                  textShadow:
                    '0 1.5px 0 #1A1A1A, -1px -1px 0 #1A1A1A, 1px -1px 0 #1A1A1A',
                }}
              >
                {pop.label}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
