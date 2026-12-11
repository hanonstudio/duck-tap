import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { TILE_CATALOG } from './game/catalog';
import {
  GRID_COLS,
  GRID_ROWS,
  TOTAL_STAGES,
  createInitialGrid,
  createStageIceGrid,
  findConnectedCluster,
  getStageConfig,
  isGreenStar,
  isPowerUp,
  isStageComplete,
  resolveMegaGreenDuckBlast,
  resolvePowerUpChain,
  resolveRegularTapBlast,
  shuffleGrid,
} from './game/engine';
import { preloadAllGameArt } from './game/preload';
import { installGlobalAudioUnlock, soundEngine } from './game/sound';
import {
  DEFAULT_SESSION_RUN,
  MAX_GREEN_STARS,
  loadSavedStats,
  persistSavedStats,
  type SavedStats,
} from './game/storage';
import type {
  CellCoord,
  FloatingScore,
  GamePhase,
  Grid,
  IceGrid,
  OutcomeReason,
  StageProgress,
} from './game/types';
import type { ParticleCanvasHandle } from './components/ParticleCanvas';
import { GameBoard } from './components/GameBoard';
import {
  DesktopStageSidebar,
  GameplayTopHud,
  StarToDuckBar,
} from './components/GameHud';
import { TitleScreen } from './components/TitleScreen';
import {
  BestScoreModal,
  BoardOutcomeOverlay,
} from './components/GameModals';

interface FlyingStarFlight {
  id: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  targetSlotIndex: number;
  active: boolean;
}

function getInitialUrlParams(): {
  autostart: boolean;
  stage: number;
  stars: number;
} {
  if (typeof window === 'undefined') {
    return { autostart: false, stage: 1, stars: 0 };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawStage = Number(params.get('stage') || '1');
  const stage =
    Number.isFinite(rawStage) && rawStage >= 1
      ? Math.min(TOTAL_STAGES, Math.floor(rawStage))
      : 1;
  const rawStars = Number(params.get('stars') || '0');
  const stars =
    Number.isFinite(rawStars) && rawStars >= 0
      ? Math.min(MAX_GREEN_STARS, Math.floor(rawStars))
      : 0;
  return { autostart, stage, stars };
}

const EMPTY_PROGRESS: StageProgress = {
  green: 0,
  blue: 0,
  purple: 0,
  ice: 0,
};

export default function App() {
  const initialParams = useMemo(() => getInitialUrlParams(), []);
  const initialStats = useMemo<SavedStats>(() => {
    const base = loadSavedStats();
    if (initialParams.stage > 1 || initialParams.stars > 0) {
      return {
        ...base,
        unlockedStage: Math.max(base.unlockedStage, initialParams.stage),
        highestClearedStage: Math.max(0, initialParams.stage - 1),
        greenStarsCollected: initialParams.stars,
      };
    }
    return base;
  }, [initialParams.stage, initialParams.stars]);

  const [savedStats, setSavedStats] = useState<SavedStats>(initialStats);
  const [bestScoreOpen, setBestScoreOpen] = useState(false);
  const [artReady, setArtReady] = useState(false);

  const [phase, setPhase] = useState<GamePhase>(() =>
    initialParams.autostart ? 'playing' : 'title'
  );
  const [outcome, setOutcome] = useState<OutcomeReason>(null);

  const [stage, setStage] = useState(initialParams.stage);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(
    () => getStageConfig(initialParams.stage).movesAllowed
  );
  const [progress, setProgress] = useState<StageProgress>({ ...EMPTY_PROGRESS });
  const [shufflesLeft, setShufflesLeft] = useState(2);
  const [streakCount, setStreakCount] = useState(0);
  const [comboMultiplier, setComboMultiplier] = useState(1);
  const [runBiggestBlast, setRunBiggestBlast] = useState(0);
  const [shakeCounter, setShakeCounter] = useState(0);

  const initialConfig = useMemo(
    () => getStageConfig(initialParams.stage),
    [initialParams.stage]
  );
  const initialStageIce = useMemo(
    () =>
      createStageIceGrid(
        initialParams.stage,
        initialConfig.goals.ice,
        initialConfig.mask
      ),
    [initialConfig, initialParams.stage]
  );
  const initialBoard = useMemo(
    () =>
      createInitialGrid(
        1,
        Math.random,
        initialStageIce,
        initialConfig.mask,
        initialParams.stage
      ),
    [initialConfig.mask, initialParams.stage, initialStageIce]
  );

  const [grid, setGrid] = useState<Grid>(initialBoard.grid);
  const [iceGrid, setIceGrid] = useState<IceGrid>(initialStageIce);
  const nextTileIdRef = useRef<number>(initialBoard.nextTileId);

  const [blastingKeys, setBlastingKeys] = useState<Set<string>>(() => new Set());
  const [nudgedKey, setNudgedKey] = useState<string | null>(null);
  const [clinkedKeys, setClinkedKeys] = useState<Set<string>>(() => new Set());
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [shuffleNotice, setShuffleNotice] = useState<string | null>(null);
  const [megaShockwaveActive, setMegaShockwaveActive] = useState(false);
  const [flyingStars, setFlyingStars] = useState<FlyingStarFlight[]>([]);
  const [pendingStarSlots, setPendingStarSlots] = useState<Set<number>>(
    () => new Set()
  );
  const [poppingStarSlot, setPoppingStarSlot] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const isLockedRef = useRef(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const starSlotRefs = useRef<(HTMLDivElement | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const floatingIdRef = useRef(1);
  const starFlightIdRef = useRef(1);
  const timeoutsRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    soundEngine.setMuted(savedStats.muted);
  }, [savedStats.muted]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const cleanupAudioUnlock = installGlobalAudioUnlock();
    let mounted = true;
    void preloadAllGameArt().then(() => {
      if (mounted) {
        setArtReady(true);
      }
    });
    return () => {
      mounted = false;
      cleanupAudioUnlock();
    };
  }, []);

  const updateAndPersistStats = useCallback(
    (updater: (prev: SavedStats) => SavedStats) => {
      setSavedStats((prev) => {
        const next = updater(prev);
        persistSavedStats(next);
        return next;
      });
    },
    []
  );

  const initStageRun = useCallback(
    (targetStage: number, carryTotalScore: number, enterPlaying = true) => {
      const clampedStage = Math.max(1, Math.min(TOTAL_STAGES, targetStage));
      clearTimers();
      isLockedRef.current = false;
      setIsLocked(false);
      setBlastingKeys(new Set());
      setNudgedKey(null);
      setClinkedKeys(new Set());
      setFloatingScores([]);
      setShuffleNotice(null);
      setMegaShockwaveActive(false);
      setFlyingStars([]);
      setPendingStarSlots(new Set());
      setPoppingStarSlot(null);
      setOutcome(null);

      const config = getStageConfig(clampedStage);
      const nextIce = createStageIceGrid(
        clampedStage,
        config.goals.ice,
        config.mask
      );
      const fresh = createInitialGrid(
        nextTileIdRef.current,
        Math.random,
        nextIce,
        config.mask,
        clampedStage
      );
      nextTileIdRef.current = fresh.nextTileId;

      setGrid(fresh.grid);
      setIceGrid(nextIce);
      setStage(clampedStage);
      setScore(carryTotalScore);
      setMovesLeft(config.movesAllowed);
      setProgress({ ...EMPTY_PROGRESS });
      setShufflesLeft(2);
      setStreakCount(0);
      setComboMultiplier(1);
      if (clampedStage === 1 || carryTotalScore === 0) {
        setRunBiggestBlast(0);
      }
      if (enterPlaying) {
        setPhase('playing');
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearTimers]
  );

  const handleRegisterStarSlot = useCallback(
    (index: number, el: HTMLDivElement | null) => {
      starSlotRefs.current[index] = el;
    },
    []
  );

  const launchFlyingGreenStars = useCallback(
    (
      cells: CellCoord[],
      prevStarCount: number,
      collectedCount: number
    ) => {
      if (collectedCount <= 0 || prevStarCount >= MAX_GREEN_STARS) return;
      const slotsToFill = Math.min(
        collectedCount,
        MAX_GREEN_STARS - prevStarCount
      );
      if (slotsToFill <= 0) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const boardRect = boardRef.current?.getBoundingClientRect();
      if (!boardRect || reducedMotion) return;

      const createdFlights: FlyingStarFlight[] = [];
      const newPendingSlots: number[] = [];

      for (let i = 0; i < slotsToFill; i++) {
        const slotIdx = prevStarCount + i;
        const slotRect = starSlotRefs.current[slotIdx]?.getBoundingClientRect();
        const cell = cells[i] ?? cells[0];
        if (!slotRect || !cell) continue;

        const startX =
          boardRect.left + ((cell.col + 0.5) / GRID_COLS) * boardRect.width;
        const startY =
          boardRect.top + ((cell.row + 0.5) / GRID_ROWS) * boardRect.height;
        const endX = slotRect.left + slotRect.width / 2;
        const endY = slotRect.top + slotRect.height / 2;

        createdFlights.push({
          id: starFlightIdRef.current++,
          startX,
          startY,
          dx: endX - startX,
          dy: endY - startY,
          targetSlotIndex: slotIdx,
          active: false,
        });
        newPendingSlots.push(slotIdx);
      }

      if (createdFlights.length === 0) return;

      setPendingStarSlots((prev) => {
        const next = new Set(prev);
        for (const s of newPendingSlots) next.add(s);
        return next;
      });
      setFlyingStars((prev) => [...prev, ...createdFlights]);

      const flightIds = new Set(createdFlights.map((f) => f.id));
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlyingStars((prev) =>
            prev.map((f) =>
              flightIds.has(f.id) ? { ...f, active: true } : f
            )
          );
        });
      });

      scheduleTimeout(() => {
        setFlyingStars((prev) => prev.filter((f) => !flightIds.has(f.id)));
        setPendingStarSlots((prev) => {
          const next = new Set(prev);
          for (const s of newPendingSlots) next.delete(s);
          return next;
        });
        const lastSlot = newPendingSlots[newPendingSlots.length - 1];
        if (lastSlot !== undefined) {
          setPoppingStarSlot(lastSlot);
          scheduleTimeout(() => {
            setPoppingStarSlot((cur) => (cur === lastSlot ? null : cur));
          }, 360);
        }
      }, 470);
    },
    [scheduleTimeout]
  );

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    if (!artReady) return;
    if (stage === 1 && savedStats.highestClearedStage >= TOTAL_STAGES) {
      updateAndPersistStats((prev) => ({
        ...prev,
        ...DEFAULT_SESSION_RUN,
      }));
    }
    initStageRun(stage, 0, true);
  }, [
    artReady,
    initStageRun,
    savedStats.highestClearedStage,
    stage,
    updateAndPersistStats,
  ]);

  const handleResetRun = useCallback(() => {
    updateAndPersistStats((prev) => ({
      ...prev,
      ...DEFAULT_SESSION_RUN,
    }));
    initStageRun(1, 0, false);
  }, [initStageRun, updateAndPersistStats]);

  const handleRetryStage = useCallback(() => {
    initStageRun(stage, 0, true);
  }, [initStageRun, stage]);

  const handleNextStage = useCallback(() => {
    const nextStage = Math.min(TOTAL_STAGES, stage + 1);
    initStageRun(nextStage, score, true);
  }, [initStageRun, score, stage]);

  const handlePlayAgainFromStart = useCallback(() => {
    updateAndPersistStats((prev) => ({
      ...prev,
      ...DEFAULT_SESSION_RUN,
    }));
    initStageRun(1, 0, true);
  }, [initStageRun, updateAndPersistStats]);

  const handleSelectStage = useCallback(
    (targetStage: number) => {
      initStageRun(
        targetStage,
        0,
        phase === 'playing' || phase === 'gameover'
      );
    },
    [initStageRun, phase]
  );

  const handleBackToTitle = useCallback(() => {
    clearTimers();
    isLockedRef.current = false;
    setIsLocked(false);
    setBlastingKeys(new Set());
    setOutcome(null);
    setPhase('title');
  }, [clearTimers]);

  const handleToggleMute = useCallback(() => {
    updateAndPersistStats((prev) => ({
      ...prev,
      muted: !prev.muted,
    }));
  }, [updateAndPersistStats]);

  const stageConfig = useMemo(() => getStageConfig(stage), [stage]);

  const handleShuffle = useCallback(() => {
    if (isLockedRef.current || phase !== 'playing') return;
    if (shufflesLeft <= 0) return;

    setGrid((prev) =>
      shuffleGrid(prev, Math.random, iceGrid, stageConfig.mask)
    );
    setShufflesLeft((prev) => Math.max(0, prev - 1));
    setShuffleNotice('Board shuffled');
    scheduleTimeout(() => setShuffleNotice(null), 1500);
  }, [iceGrid, phase, scheduleTimeout, shufflesLeft, stageConfig.mask]);

  const triggerIceClink = useCallback(
    (cells: CellCoord[], delayAudioMs = 0) => {
      if (cells.length === 0) return;
      const keys = cells.map((c) => `${c.row},${c.col}`);
      setClinkedKeys(new Set(keys));
      particleRef.current?.emitIceClink(cells);
      if (delayAudioMs > 0) {
        scheduleTimeout(() => {
          soundEngine.playIceClink();
        }, delayAudioMs);
      } else {
        soundEngine.playIceClink();
      }
      scheduleTimeout(() => {
        setClinkedKeys((prev) => {
          const next = new Set(prev);
          for (const k of keys) next.delete(k);
          return next;
        });
      }, 280);
    },
    [scheduleTimeout]
  );

  const addFloatingPopup = useCallback(
    (
      row: number,
      col: number,
      points: number,
      accentHex: string,
      label?: string
    ) => {
      const popId = floatingIdRef.current++;
      setFloatingScores((prev) => [
        ...prev,
        { id: popId, row, col, points, label, accentHex },
      ]);
      scheduleTimeout(() => {
        setFloatingScores((prev) => prev.filter((p) => p.id !== popId));
      }, 780);
    },
    [scheduleTimeout]
  );

  const finishTurnEvaluation = useCallback(
    (nextProgress: StageProgress, nextMovesLeft: number) => {
      const cfg = getStageConfig(stage);
      if (isStageComplete(nextProgress, cfg.goals)) {
        const isFinalChampion = stage >= TOTAL_STAGES;
        soundEngine.playStageClear(isFinalChampion);
        updateAndPersistStats((prev) => ({
          ...prev,
          highestClearedStage: Math.max(prev.highestClearedStage, stage),
          unlockedStage: Math.min(
            TOTAL_STAGES,
            Math.max(prev.unlockedStage, stage + 1)
          ),
        }));
        setOutcome(isFinalChampion ? 'champion' : 'stage_clear');
        setPhase('gameover');
      } else if (nextMovesLeft <= 0) {
        soundEngine.playGameOver();
        setOutcome('out_of_moves');
        setPhase('gameover');
      }
    },
    [stage, updateAndPersistStats]
  );

  const handleTapTile = useCallback(
    (row: number, col: number) => {
      if (phase !== 'playing' || isLockedRef.current) return;
      const tapped = grid[row]?.[col];
      if (!tapped) return;

      if (isGreenStar(tapped.kind)) {
        soundEngine.playInvalidTap();
        const key = `${row},${col}`;
        setNudgedKey(key);
        scheduleTimeout(() => {
          setNudgedKey((cur) => (cur === key ? null : cur));
        }, 230);
        return;
      }

      if (isPowerUp(tapped.kind)) {
        const chain = resolvePowerUpChain(
          grid,
          iceGrid,
          row,
          col,
          nextTileIdRef.current,
          Math.random,
          stageConfig.mask
        );
        if (!chain) return;

        isLockedRef.current = true;
        setIsLocked(true);

        const waveStepMs = 175;
        chain.waves.forEach((wave, idx) => {
          scheduleTimeout(() => {
            setBlastingKeys((prev) => {
              const next = new Set(prev);
              for (const cell of wave.affectedCells) {
                next.add(`${cell.row},${cell.col}`);
              }
              return next;
            });

            const brokenIceCells = wave.affectedCells.filter(
              (c) => (iceGrid[c.row]?.[c.col] ?? 0) > 0
            );
            if (brokenIceCells.length > 0) {
              particleRef.current?.emitIceShatter(brokenIceCells);
              soundEngine.playIceCrack();
            }

            if (wave.triggerType === 'fusion_cross') {
              particleRef.current?.emitFusionCrossBeam(wave.origin);
              soundEngine.playFusionBoom(true);
            } else if (wave.triggerType === 'fusion_lobster') {
              particleRef.current?.emitFusionExplosion(
                wave.origin,
                wave.affectedCells
              );
              soundEngine.playFusionBoom(false);
            } else if (wave.triggerType === 'duck') {
              particleRef.current?.emitDuckCrossBeam(wave.origin);
              soundEngine.playDuckBeam();
            } else {
              particleRef.current?.emitLobsterExplosion(
                wave.origin,
                wave.affectedCells
              );
              soundEngine.playLobsterBoom();
            }
            setShakeCounter((c) => c + 1);
          }, idx * waveStepMs);
        });

        const totalBlastWait = (chain.waves.length - 1) * waveStepMs + 170;
        const primaryItem = TILE_CATALOG[tapped.kind];
        const popupTitle =
          chain.fusionType === 'fusion_cross'
            ? '3×3 Cross!'
            : chain.fusionType === 'fusion_lobster'
              ? 'Fusion 5×5!'
              : chain.waves.length > 1
                ? `${chain.waves.length}× Chain!`
                : tapped.kind === 'duck'
                  ? 'Lightning Cross!'
                  : '3×3 Boom!';
        addFloatingPopup(
          row,
          col,
          chain.pointsEarned,
          primaryItem.accentHex,
          popupTitle
        );

        const newTotalScore = score + chain.pointsEarned;
        const newMovesLeft = Math.max(0, movesLeft - 1);
        const nextProgress: StageProgress = {
          green: progress.green + chain.collected.green,
          blue: progress.blue + chain.collected.blue,
          purple: progress.purple + chain.collected.purple,
          ice: progress.ice + chain.collected.ice,
        };

        scheduleTimeout(() => {
          nextTileIdRef.current = chain.nextTileId;
          setGrid(chain.nextGrid);
          setIceGrid(chain.nextIceGrid);
          setBlastingKeys(new Set());
          setScore(newTotalScore);
          setProgress(nextProgress);
          setMovesLeft(newMovesLeft);

          if (chain.greenStarsCollected > 0) {
            particleRef.current?.emitGreenStarCollect(chain.collectedStarCells);
            soundEngine.playGreenStarCollect();
            launchFlyingGreenStars(
              chain.collectedStarCells,
              savedStats.greenStarsCollected,
              chain.greenStarsCollected
            );
            const firstStar = chain.collectedStarCells[0];
            if (firstStar) {
              addFloatingPopup(
                firstStar.row,
                firstStar.col,
                chain.greenStarsCollected * 150,
                '#22C55E',
                '★ Green Star!'
              );
            }
          }

          if (chain.didShuffle) {
            setShuffleNotice('No pairs left — Shuffled!');
            scheduleTimeout(() => setShuffleNotice(null), 1800);
          }

          updateAndPersistStats((prev) => ({
            ...prev,
            bestScore: Math.max(prev.bestScore, newTotalScore),
            greenStarsCollected: Math.min(
              MAX_GREEN_STARS,
              prev.greenStarsCollected + chain.greenStarsCollected
            ),
          }));
        }, totalBlastWait);

        scheduleTimeout(() => {
          isLockedRef.current = false;
          setIsLocked(false);
          finishTurnEvaluation(nextProgress, newMovesLeft);
        }, totalBlastWait + 165);

        return;
      }

      if ((iceGrid[row]?.[col] ?? 0) > 0) {
        triggerIceClink([{ row, col }]);
        return;
      }

      const cluster = findConnectedCluster(
        grid,
        row,
        col,
        iceGrid,
        stageConfig.mask
      );
      if (cluster.length < 2) {
        soundEngine.playInvalidTap();
        const key = `${row},${col}`;
        setNudgedKey(key);
        scheduleTimeout(() => {
          setNudgedKey((cur) => (cur === key ? null : cur));
        }, 230);
        return;
      }

      const nextStreak = cluster.length >= 4 ? streakCount + 1 : 0;
      const blast = resolveRegularTapBlast(
        grid,
        iceGrid,
        row,
        col,
        nextTileIdRef.current,
        nextStreak,
        Math.random,
        stageConfig.mask
      );
      if (!blast) return;

      isLockedRef.current = true;
      setIsLocked(true);

      const item = TILE_CATALOG[blast.blastedColor];
      const keys = new Set(blast.blastedCells.map((c) => `${c.row},${c.col}`));
      setBlastingKeys(keys);

      particleRef.current?.emitBlast(
        blast.blastedCells,
        item.accentHex,
        item.ringHex
      );
      soundEngine.playBlast(blast.blastedCells.length);
      if (blast.adjacentIceCells.length > 0) {
        triggerIceClink(blast.adjacentIceCells, 35);
      }
      if (blast.spawnedPowerUp) {
        scheduleTimeout(() => {
          soundEngine.playPowerUpSpawn(blast.spawnedPowerUp!.kind);
        }, 90);
      }

      const popupLabel =
        blast.spawnedPowerUp?.kind === 'duck'
          ? 'Duck Blaster!'
          : blast.spawnedPowerUp?.kind === 'lobster'
            ? 'Lobster Bomb!'
            : blast.blastedCells.length >= 4
              ? `${blast.blastedCells.length}× Combo`
              : undefined;
      addFloatingPopup(row, col, blast.pointsEarned, item.accentHex, popupLabel);

      const newTotalScore = score + blast.pointsEarned;
      const newMovesLeft = Math.max(0, movesLeft - 1);
      const newRunBestBlast = Math.max(
        runBiggestBlast,
        blast.blastedCells.length
      );
      const nextProgress: StageProgress = {
        green: progress.green + blast.collected.green,
        blue: progress.blue + blast.collected.blue,
        purple: progress.purple + blast.collected.purple,
        ice: progress.ice + blast.collected.ice,
      };

      scheduleTimeout(() => {
        nextTileIdRef.current = blast.nextTileId;
        setGrid(blast.nextGrid);
        setIceGrid(blast.nextIceGrid);
        setBlastingKeys(new Set());
        setScore(newTotalScore);
        setProgress(nextProgress);
        setMovesLeft(newMovesLeft);
        setStreakCount(nextStreak);
        setComboMultiplier(blast.comboMultiplier);
        setRunBiggestBlast(newRunBestBlast);

        if (blast.greenStarsCollected > 0) {
          particleRef.current?.emitGreenStarCollect(blast.collectedStarCells);
          soundEngine.playGreenStarCollect();
          launchFlyingGreenStars(
            blast.collectedStarCells,
            savedStats.greenStarsCollected,
            blast.greenStarsCollected
          );
          const firstStar = blast.collectedStarCells[0];
          if (firstStar) {
            addFloatingPopup(
              firstStar.row,
              firstStar.col,
              blast.greenStarsCollected * 150,
              '#22C55E',
              '★ Green Star!'
            );
          }
        }

        if (blast.didShuffle) {
          setShuffleNotice('No pairs left — Shuffled!');
          scheduleTimeout(() => setShuffleNotice(null), 1800);
        }

        updateAndPersistStats((prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, newTotalScore),
          biggestBlast: Math.max(prev.biggestBlast, blast.blastedCells.length),
          greenStarsCollected: Math.min(
            MAX_GREEN_STARS,
            prev.greenStarsCollected + blast.greenStarsCollected
          ),
        }));
      }, 130);

      scheduleTimeout(() => {
        isLockedRef.current = false;
        setIsLocked(false);
        finishTurnEvaluation(nextProgress, newMovesLeft);
      }, 290);
    },
    [
      addFloatingPopup,
      finishTurnEvaluation,
      grid,
      iceGrid,
      launchFlyingGreenStars,
      movesLeft,
      phase,
      progress,
      runBiggestBlast,
      savedStats.greenStarsCollected,
      scheduleTimeout,
      score,
      stageConfig.mask,
      streakCount,
      triggerIceClink,
      updateAndPersistStats,
    ]
  );

  const handleTriggerMegaGreenDuck = useCallback(() => {
    if (
      phase !== 'playing' ||
      isLockedRef.current ||
      savedStats.greenStarsCollected < MAX_GREEN_STARS
    ) {
      return;
    }

    const result = resolveMegaGreenDuckBlast(
      grid,
      iceGrid,
      nextTileIdRef.current,
      Math.random,
      stageConfig.mask,
      true
    );

    isLockedRef.current = true;
    setIsLocked(true);
    setFlyingStars([]);
    setPendingStarSlots(new Set());
    setPoppingStarSlot(null);
    setMegaShockwaveActive(true);
    scheduleTimeout(() => setMegaShockwaveActive(false), 700);

    setBlastingKeys(
      new Set(result.affectedCells.map((c) => `${c.row},${c.col}`))
    );
    particleRef.current?.emitMegaGreenDuckBlast(result.affectedCells);

    const brokenIceCells = result.affectedCells.filter(
      (c) => (iceGrid[c.row]?.[c.col] ?? 0) > 0
    );
    if (brokenIceCells.length > 0) {
      particleRef.current?.emitIceShatter(brokenIceCells);
    }

    soundEngine.playMegaGreenDuck();
    setShakeCounter((c) => c + 1);
    addFloatingPopup(4, 3, result.pointsEarned, '#16A34A', 'MEGA GREEN DUCK!');

    const newTotalScore = score + result.pointsEarned;
    const nextProgress: StageProgress = {
      green: progress.green + result.collected.green,
      blue: progress.blue + result.collected.blue,
      purple: progress.purple + result.collected.purple,
      ice: progress.ice + result.collected.ice,
    };

    // Reset collected stars back to 0/4 so the player can collect 4 new stars for another Mega Green Duck
    updateAndPersistStats((prev) => ({
      ...prev,
      bestScore: Math.max(prev.bestScore, newTotalScore),
      greenStarsCollected: 0,
      megaDuckUsed: false,
    }));

    scheduleTimeout(() => {
      nextTileIdRef.current = result.nextTileId;
      setGrid(result.nextGrid);
      setIceGrid(result.nextIceGrid);
      setBlastingKeys(new Set());
      setScore(newTotalScore);
      setProgress(nextProgress);

      if (result.didShuffle) {
        setShuffleNotice('No pairs left — Shuffled!');
        scheduleTimeout(() => setShuffleNotice(null), 1800);
      }
    }, 260);

    scheduleTimeout(() => {
      isLockedRef.current = false;
      setIsLocked(false);
      finishTurnEvaluation(nextProgress, movesLeft);
    }, 450);
  }, [
    addFloatingPopup,
    finishTurnEvaluation,
    grid,
    iceGrid,
    movesLeft,
    phase,
    progress,
    savedStats.greenStarsCollected,
    scheduleTimeout,
    score,
    stageConfig.mask,
    updateAndPersistStats,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (bestScoreOpen) {
        if (e.key === 'Escape') {
          setBestScoreOpen(false);
        }
        return;
      }

      if (phase === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && artReady) {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRetryStage();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    bestScoreOpen,
    handleRetryStage,
    handleStartGame,
    handleToggleMute,
    phase,
  ]);

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden bg-[#F4C430] lg:bg-[#E7E1EE] lg:p-6">
      <div className="flex w-full max-w-4xl items-center justify-center gap-7">
        {/* Golden-yellow (#F4C430) mobile phone frame */}
        <main className="relative flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F4C430] px-3.5 pt-3 pb-3.5 lg:min-h-[760px] lg:rounded-[38px] lg:border-[3px] lg:border-[#1A1A1A] lg:px-4 lg:pt-4 lg:pb-4 lg:shadow-[0_12px_0_#1A1A1A]">
          {phase === 'title' ? (
            <TitleScreen
              selectedStage={stage}
              unlockedStage={savedStats.unlockedStage}
              highestClearedStage={savedStats.highestClearedStage}
              greenStarsCollected={savedStats.greenStarsCollected}
              muted={savedStats.muted}
              artReady={artReady}
              onSelectStage={(s) => handleSelectStage(s)}
              onToggleMute={handleToggleMute}
              onStartGame={handleStartGame}
              onOpenBestScore={() => setBestScoreOpen(true)}
              onResetRun={handleResetRun}
            />
          ) : (
            <div className="flex flex-1 flex-col gap-2">
              <GameplayTopHud
                stageConfig={stageConfig}
                score={score}
                movesLeft={movesLeft}
                progress={progress}
                muted={savedStats.muted}
                onBack={handleBackToTitle}
                onToggleMute={handleToggleMute}
              />

              <div className="relative flex flex-1 flex-col items-center justify-center">
                {phase === 'gameover' && outcome ? (
                  <BoardOutcomeOverlay
                    outcome={outcome}
                    score={score}
                    onNextStage={handleNextStage}
                    onRetryStage={handleRetryStage}
                    onPlayAgainFromStart={handlePlayAgainFromStart}
                  />
                ) : (
                  <GameBoard
                    grid={grid}
                    iceGrid={iceGrid}
                    mask={stageConfig.mask}
                    catalog={TILE_CATALOG}
                    blastingKeys={blastingKeys}
                    nudgedKey={nudgedKey}
                    clinkedKeys={clinkedKeys}
                    floatingScores={floatingScores}
                    shakeCounter={shakeCounter}
                    isLocked={isLocked || phase !== 'playing'}
                    boardRef={boardRef}
                    particleRef={particleRef}
                    onTapTile={handleTapTile}
                  />
                )}

                {shuffleNotice && (
                  <div
                    role="status"
                    className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-full border-[2px] border-[#1A1A1A] bg-[#FFFDF0] px-4 py-1 font-display text-xs font-bold text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A]"
                  >
                    {shuffleNotice}
                  </div>
                )}
              </div>

              {/* Unified Star-to-Duck Collection Bar + Legend/Shuffle */}
              {phase === 'playing' && (
                <div className="flex flex-col gap-1.5 pt-0.5">
                  <StarToDuckBar
                    greenStarsCollected={savedStats.greenStarsCollected}
                    pendingStarSlots={pendingStarSlots}
                    poppingStarSlot={poppingStarSlot}
                    isLocked={isLocked}
                    onRegisterStarSlot={handleRegisterStarSlot}
                    onTrigger={handleTriggerMegaGreenDuck}
                  />

                  <div className="flex items-center justify-between px-0.5">
                    <span className="font-display text-[11px] font-bold text-[#1A1A1A]/85">
                      5–6 = Bomb · 7+ = Duck
                    </span>

                    <button
                      type="button"
                      disabled={shufflesLeft <= 0}
                      onClick={handleShuffle}
                      className="flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full border-[2px] border-[#1A1A1A] bg-[#FFFDF0] px-3 font-display text-[11px] font-bold text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] active:scale-95 disabled:opacity-45 whitespace-nowrap lg:hidden"
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Shuffle ({shufflesLeft})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Desktop companion card for 10-stage progression & rules */}
        {phase !== 'title' && (
          <DesktopStageSidebar
            stageConfig={stageConfig}
            score={score}
            bestScore={savedStats.bestScore}
            unlockedStage={savedStats.unlockedStage}
            highestClearedStage={savedStats.highestClearedStage}
            greenStarsCollected={savedStats.greenStarsCollected}
            comboMultiplier={comboMultiplier}
            shufflesLeft={shufflesLeft}
            goals={stageConfig.goals}
            progress={progress}
            onSelectStage={handleSelectStage}
            onShuffle={handleShuffle}
          />
        )}
      </div>

      {/* Flying green star animation moving from collected bottom cell into bottom bar star slot */}
      {flyingStars.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          {flyingStars.map((flight) => (
            <div
              key={flight.id}
              data-testid="flying-green-star"
              className="absolute"
              style={{
                left: flight.startX,
                top: flight.startY,
                transform: flight.active
                  ? `translate3d(calc(-50% + ${flight.dx}px), calc(-50% + ${flight.dy}px), 0) scale(0.85) rotate(180deg)`
                  : 'translate3d(-50%, -50%, 0) scale(1.25) rotate(0deg)',
                transition:
                  'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-8 w-8 drop-shadow-[0_2px_6px_rgba(34,197,94,0.85)]"
              >
                <path
                  d="M12 2.5l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.06l-5.71 3 1.09-6.35-4.61-4.5 6.38-.93L12 2.5z"
                  fill="#22C55E"
                  stroke="#1A1A1A"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ))}
        </div>
      )}

      {megaShockwaveActive && (
        <div
          aria-hidden="true"
          data-testid="mega-emerald-shockwave"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          <div className="absolute inset-0 bg-[#22C55E]/25 transition-opacity" />
          <div className="animate-emerald-shockwave absolute left-1/2 top-1/2 h-56 w-56 rounded-full border-[14px] border-[#22C55E] bg-[radial-gradient(circle,rgba(74,222,128,0.65)_0%,rgba(22,163,74,0.22)_55%,transparent_75%)] shadow-[0_0_80px_rgba(34,197,94,0.9)]" />
        </div>
      )}

      <BestScoreModal
        open={bestScoreOpen}
        bestScore={savedStats.bestScore}
        unlockedStage={savedStats.unlockedStage}
        highestClearedStage={savedStats.highestClearedStage}
        biggestBlast={savedStats.biggestBlast}
        onClose={() => setBestScoreOpen(false)}
      />
    </div>
  );
}
