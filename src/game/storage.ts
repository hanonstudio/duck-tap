const RECORDS_STORAGE_KEY = 'ducktap_records_v3';

export const MAX_GREEN_STARS = 4;

export interface PersistedRecords {
  bestScore: number;
  biggestBlast: number;
  muted: boolean;
}

export interface SessionRunStats {
  unlockedStage: number;
  highestClearedStage: number;
  greenStarsCollected: number;
  megaDuckUsed: boolean;
}

export type SavedStats = PersistedRecords & SessionRunStats;

export const DEFAULT_RECORDS: PersistedRecords = {
  bestScore: 0,
  biggestBlast: 0,
  muted: false,
};

export const DEFAULT_SESSION_RUN: SessionRunStats = {
  unlockedStage: 1,
  highestClearedStage: 0,
  greenStarsCollected: 0,
  megaDuckUsed: false,
};

/**
 * Clears any legacy Duck Tap localStorage entries (such as old cached stage
 * unlocks or Green Star counts) so every fresh page load starts cleanly at
 * Stage 1 with 0/4 Green Stars and higher stages locked.
 */
export function clearLegacyDuckTapStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) keys.push(key);
    }
    const hasLegacyKey = keys.some((key) => key !== RECORDS_STORAGE_KEY);
    if (hasLegacyKey) {
      window.localStorage.clear();
    }
  } catch {
    // Ignore storage access errors gracefully
  }
}

export function loadSavedStats(): SavedStats {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_RECORDS, ...DEFAULT_SESSION_RUN };
  }
  clearLegacyDuckTapStorage();
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_RECORDS, ...DEFAULT_SESSION_RUN };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedRecords>;
    return {
      ...DEFAULT_SESSION_RUN,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      biggestBlast:
        typeof parsed.biggestBlast === 'number' ? parsed.biggestBlast : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_RECORDS, ...DEFAULT_SESSION_RUN };
  }
}

export function persistSavedStats(stats: SavedStats): void {
  if (typeof window === 'undefined') return;
  try {
    const records: PersistedRecords = {
      bestScore: stats.bestScore,
      biggestBlast: stats.biggestBlast,
      muted: stats.muted,
    };
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
