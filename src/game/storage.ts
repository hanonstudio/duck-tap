const STORAGE_KEY = 'ducktap_save_v2';

export const MAX_GREEN_STARS = 4;

export interface SavedStats {
  bestScore: number;
  unlockedStage: number;
  highestClearedStage: number;
  biggestBlast: number;
  muted: boolean;
  greenStarsCollected: number;
  megaDuckUsed: boolean;
}

const DEFAULT_STATS: SavedStats = {
  bestScore: 0,
  unlockedStage: 1,
  highestClearedStage: 0,
  biggestBlast: 0,
  muted: false,
  greenStarsCollected: 0,
  megaDuckUsed: false,
};

export function loadSavedStats(): SavedStats {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STATS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      unlockedStage:
        typeof parsed.unlockedStage === 'number'
          ? Math.max(1, Math.min(10, Math.floor(parsed.unlockedStage)))
          : 1,
      highestClearedStage:
        typeof parsed.highestClearedStage === 'number'
          ? Math.max(0, Math.min(10, Math.floor(parsed.highestClearedStage)))
          : 0,
      biggestBlast:
        typeof parsed.biggestBlast === 'number' ? parsed.biggestBlast : 0,
      muted: Boolean(parsed.muted),
      greenStarsCollected:
        typeof parsed.greenStarsCollected === 'number'
          ? Math.max(
              0,
              Math.min(MAX_GREEN_STARS, Math.floor(parsed.greenStarsCollected))
            )
          : 0,
      megaDuckUsed: Boolean(parsed.megaDuckUsed),
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function persistSavedStats(stats: SavedStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
