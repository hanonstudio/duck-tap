import { MASCOT_ASSETS, MASCOT_FALLBACKS, TILE_CATALOG } from './catalog';

export interface PreloadAssetEntry {
  primary: string;
  fallbacks: readonly string[];
}

export const REQUIRED_PRELOAD_PATHS = [
  './green.png',
  './blue.png',
  './purple.png',
  './lobster.png',
  './duck.png',
  './star_green.png',
  './duck_green.png',
  './duck_start.png',
  './duck_win.png',
  './duck_lose.png',
] as const;

export function getPreloadEntries(): PreloadAssetEntry[] {
  const entries: PreloadAssetEntry[] = [
    {
      primary: TILE_CATALOG.green.defaultImage,
      fallbacks: TILE_CATALOG.green.fallbackImages ?? [],
    },
    {
      primary: TILE_CATALOG.blue.defaultImage,
      fallbacks: TILE_CATALOG.blue.fallbackImages ?? [],
    },
    {
      primary: TILE_CATALOG.purple.defaultImage,
      fallbacks: TILE_CATALOG.purple.fallbackImages ?? [],
    },
    {
      primary: TILE_CATALOG.lobster.defaultImage,
      fallbacks: TILE_CATALOG.lobster.fallbackImages ?? [],
    },
    {
      primary: TILE_CATALOG.duck.defaultImage,
      fallbacks: TILE_CATALOG.duck.fallbackImages ?? [],
    },
    {
      primary: MASCOT_ASSETS.greenStar,
      fallbacks: MASCOT_FALLBACKS.greenStar,
    },
    {
      primary: MASCOT_ASSETS.megaGreenDuck,
      fallbacks: MASCOT_FALLBACKS.megaGreenDuck,
    },
    {
      primary: MASCOT_ASSETS.startDuck,
      fallbacks: MASCOT_FALLBACKS.startDuck,
    },
    {
      primary: MASCOT_ASSETS.winDuck,
      fallbacks: MASCOT_FALLBACKS.winDuck,
    },
    {
      primary: MASCOT_ASSETS.loseDuck,
      fallbacks: MASCOT_FALLBACKS.loseDuck,
    },
  ];

  const frozenIds = ['green', 'blue', 'purple'] as const;
  for (const id of frozenIds) {
    const item = TILE_CATALOG[id];
    if (item.frozenImage) {
      entries.push({
        primary: item.frozenImage,
        fallbacks: item.frozenFallbackImages ?? [],
      });
    }
  }

  return entries;
}

const resolvedSrcCache = new Map<string, string>();
const decodedImageCache = new Map<string, HTMLImageElement>();

export function getCachedResolvedSrc(primary: string): string | undefined {
  return resolvedSrcCache.get(primary);
}

export function getDecodedImageCount(): number {
  return decodedImageCache.size;
}

export function clearPreloadCachesForTesting(): void {
  resolvedSrcCache.clear();
  decodedImageCache.clear();
}

export interface ImageLike {
  src: string;
  decoding: string;
  referrerPolicy: string;
  decode: () => Promise<void>;
  onload: ((ev?: Event) => void) | null;
  onerror: ((ev?: Event | string) => void) | null;
}

export type ImageFactory = () => ImageLike;

function defaultImageFactory(): ImageLike {
  return new Image() as unknown as ImageLike;
}

export async function decodeImageCandidate(
  url: string,
  createImage: ImageFactory = defaultImageFactory
): Promise<ImageLike> {
  const img = createImage();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });

  if (typeof img.decode === 'function') {
    await img.decode();
  }

  return img;
}

export async function preloadAssetEntry(
  entry: PreloadAssetEntry,
  createImage: ImageFactory = defaultImageFactory
): Promise<string | null> {
  const existing = resolvedSrcCache.get(entry.primary);
  if (existing && decodedImageCache.has(existing)) {
    return existing;
  }

  const candidates = [entry.primary, ...entry.fallbacks];
  for (const candidate of candidates) {
    try {
      const img = await decodeImageCandidate(candidate, createImage);
      resolvedSrcCache.set(entry.primary, candidate);
      decodedImageCache.set(candidate, img as unknown as HTMLImageElement);
      return candidate;
    } catch {
      // Try next fallback candidate
    }
  }

  return null;
}

let activePreloadPromise: Promise<void> | null = null;

export function preloadAllGameArt(
  createImage: ImageFactory = defaultImageFactory
): Promise<void> {
  if (activePreloadPromise) {
    return activePreloadPromise;
  }

  const entries = getPreloadEntries();
  const batchPromise = Promise.allSettled(
    entries.map((entry) => preloadAssetEntry(entry, createImage))
  ).then(() => undefined);

  // Guard against hung network requests so Start never stays locked indefinitely
  const timeoutPromise = new Promise<void>((resolve) => {
    if (typeof window !== 'undefined') {
      window.setTimeout(resolve, 6000);
    }
  });

  activePreloadPromise = Promise.race([batchPromise, timeoutPromise]);
  return activePreloadPromise;
}
