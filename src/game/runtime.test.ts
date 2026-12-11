import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUIRED_PRELOAD_PATHS,
  clearPreloadCachesForTesting,
  getCachedResolvedSrc,
  getDecodedImageCount,
  getPreloadEntries,
  preloadAssetEntry,
  type ImageLike,
} from './preload';
import { soundEngine } from './sound';

test('getPreloadEntries includes all 10 required PNG paths', () => {
  const entries = getPreloadEntries();
  const primaries = new Set(entries.map((e) => e.primary));
  for (const path of REQUIRED_PRELOAD_PATHS) {
    assert.equal(
      primaries.has(path),
      true,
      `Expected preload entries to include ${path}`
    );
  }
});

test('preloadAssetEntry decodes primary or fallback image and caches resolved URL', async () => {
  clearPreloadCachesForTesting();
  const decodedUrls: string[] = [];

  const mockFactory = (): ImageLike => {
    const img: ImageLike = {
      src: '',
      decoding: '',
      referrerPolicy: '',
      onload: null,
      onerror: null,
      decode: async () => {
        decodedUrls.push(img.src);
      },
    };
    Object.defineProperty(img, 'src', {
      get() {
        return this._src ?? '';
      },
      set(val: string) {
        this._src = val;
        queueMicrotask(() => {
          if (val === './duck_win.png') {
            img.onerror?.();
          } else {
            img.onload?.();
          }
        });
      },
    });
    return img;
  };

  const resolved = await preloadAssetEntry(
    {
      primary: './duck_win.png',
      fallbacks: ['./win.png', './public/assets/aistudio/win_20aeee20.png'],
    },
    mockFactory
  );

  assert.equal(resolved, './win.png');
  assert.equal(getCachedResolvedSrc('./duck_win.png'), './win.png');
  assert.equal(getDecodedImageCount(), 1);
  assert.deepEqual(decodedUrls, ['./win.png']);
});

test('soundEngine.unlock resumes suspended AudioContext and plays 1ms silent buffer', () => {
  let resumeCalls = 0;
  let createdBufferChannels = 0;
  let createdBufferFrames = 0;
  let createdBufferSampleRate = 0;
  let connectedDest: unknown = null;
  let startedAt: number | undefined;

  const mockDestination = { id: 'dest' };
  let mockState: AudioContextState = 'suspended';
  const mockCtx = {
    get state() {
      return mockState;
    },
    sampleRate: 48000,
    destination: mockDestination,
    resume: async () => {
      resumeCalls += 1;
      mockState = 'running';
    },
    createBuffer: (channels: number, frames: number, sampleRate: number) => {
      createdBufferChannels = channels;
      createdBufferFrames = frames;
      createdBufferSampleRate = sampleRate;
      return { channels, frames, sampleRate };
    },
    createBufferSource: () => ({
      buffer: null as unknown,
      connect: (dest: unknown) => {
        connectedDest = dest;
      },
      start: (when?: number) => {
        startedAt = when;
      },
    }),
  } as unknown as AudioContext;

  soundEngine.setContextForTesting(mockCtx);
  soundEngine.unlock();

  assert.equal(resumeCalls, 1);
  assert.equal(createdBufferChannels, 1);
  assert.equal(createdBufferSampleRate, 48000);
  assert.equal(createdBufferFrames, 48); // 1ms at 48kHz
  assert.equal(connectedDest, mockDestination);
  assert.equal(startedAt, 0);

  soundEngine.setContextForTesting(null);
});
