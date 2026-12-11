import type { PowerUpId } from './types';

function createSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    return new AudioCtx();
  } catch {
    return null;
  }
}

let sharedAudioCtx: AudioContext | null = createSharedAudioContext();

export function getSharedAudioContext(): AudioContext | null {
  if (!sharedAudioCtx) {
    sharedAudioCtx = createSharedAudioContext();
  }
  return sharedAudioCtx;
}

export class SoundEngine {
  private muted = false;
  private silentUnlocked = false;
  private customCtxFactory: (() => AudioContext | null) | null = null;

  public setContextForTesting(ctx: AudioContext | null): void {
    sharedAudioCtx = ctx;
    this.silentUnlocked = false;
    this.customCtxFactory = ctx ? () => ctx : null;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private resolveAudioContext(): AudioContext | null {
    if (this.customCtxFactory) {
      return this.customCtxFactory();
    }
    return getSharedAudioContext();
  }

  public unlock(): void {
    const ctx = this.resolveAudioContext();
    if (!ctx) return;

    try {
      const state = ctx.state as string;
      const needsResume = state === 'suspended' || state === 'interrupted';
      if (needsResume) {
        void ctx.resume().catch(() => {});
      }

      if (!this.silentUnlocked || needsResume) {
        const frameCount = Math.max(
          1,
          Math.round((ctx.sampleRate || 44100) * 0.001)
        );
        const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate || 44100);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        if (!needsResume) {
          this.silentUnlocked = true;
        }
      }
    } catch {
      // Ignore audio unlock errors in restricted environments
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || (typeof window === 'undefined' && !this.customCtxFactory)) {
      return null;
    }
    try {
      const ctx = this.resolveAudioContext();
      if (!ctx) return null;
      const state = ctx.state as string;
      if (state === 'suspended' || state === 'interrupted') {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  public playBlast(clusterSize: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'triangle';
    const baseFreq = Math.min(620, 240 + clusterSize * 28) * jitter;
    popOsc.frequency.setValueAtTime(baseFreq * 1.4, now);
    popOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.09);
    popGain.gain.setValueAtTime(0.16, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.11);

    const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const notesCount = clusterSize >= 6 ? 3 : clusterSize >= 4 ? 2 : 1;
    const rootIndex = Math.min(
      scaleNotes.length - 1,
      Math.max(0, clusterSize - 2)
    );

    for (let i = 0; i < notesCount; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.045;
      const freq =
        scaleNotes[Math.min(scaleNotes.length - 1, rootIndex + i)] * jitter;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.1, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    }
  }

  public playPowerUpSpawn(kind: PowerUpId): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      kind === 'duck'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      osc.type = kind === 'duck' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  public playLobsterBoom(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(145, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.36);
    subGain.gain.setValueAtTime(0.35, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.4);

    const punchOsc = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punchOsc.type = 'sawtooth';
    punchOsc.frequency.setValueAtTime(210, now);
    punchOsc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    punchGain.gain.setValueAtTime(0.16, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    punchOsc.connect(punchGain);
    punchGain.connect(ctx.destination);
    punchOsc.start(now);
    punchOsc.stop(now + 0.22);

    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.26);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  public playDuckBeam(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Electric golden lightning synth sweep
    const sweepOsc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(320, now);
    sweepOsc.frequency.exponentialRampToValueAtTime(1480, now + 0.16);
    sweepOsc.frequency.exponentialRampToValueAtTime(440, now + 0.34);
    sweepGain.gain.setValueAtTime(0.18, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sweepOsc.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    sweepOsc.start(now);
    sweepOsc.stop(now + 0.38);

    // Sparkling triad accent
    [783.99, 1046.5, 1318.51].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.03;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  public playFusionBoom(isBoardClear = false): void {
    this.playLobsterBoom();
    if (isBoardClear) {
      this.playDuckBeam();
    }
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isBoardClear) {
      const megaSweep = ctx.createOscillator();
      const megaGain = ctx.createGain();
      megaSweep.type = 'sawtooth';
      megaSweep.frequency.setValueAtTime(180, now);
      megaSweep.frequency.exponentialRampToValueAtTime(1760, now + 0.22);
      megaSweep.frequency.exponentialRampToValueAtTime(220, now + 0.5);
      megaGain.gain.setValueAtTime(0.16, now);
      megaGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      megaSweep.connect(megaGain);
      megaGain.connect(ctx.destination);
      megaSweep.start(now);
      megaSweep.stop(now + 0.54);
    }

    const shimmer = isBoardClear
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
      : [523.25, 783.99, 1046.5, 1318.51];
    shimmer.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.032;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(isBoardClear ? 0.15 : 0.13, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (isBoardClear ? 0.46 : 0.34));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + (isBoardClear ? 0.48 : 0.36));
    });
  }

  public playIceCrack(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1567.98, 2093.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.025;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.1);
    });
  }

  public playIceClink(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const partials = [
      { freq: 1620, peak: 0.12, dur: 0.11, type: 'triangle' as OscillatorType },
      { freq: 2490, peak: 0.09, dur: 0.14, type: 'sine' as OscillatorType },
      { freq: 3740, peak: 0.06, dur: 0.09, type: 'sine' as OscillatorType },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq, now);
      osc.frequency.exponentialRampToValueAtTime(p.freq * 0.96, now + p.dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(p.peak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.dur + 0.01);
    });
  }

  public playInvalidTap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playStageClear(isChampion = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isChampion
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.08;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  public playGreenStarCollect(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880.0, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  public playMegaGreenDuck(): void {
    this.playFusionBoom(true);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.035;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  }

  public playGameOver(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }
}

export const soundEngine = new SoundEngine();

let globalUnlockInstalled = false;

export function installGlobalAudioUnlock(): () => void {
  if (typeof window === 'undefined' || globalUnlockInstalled) {
    return () => {};
  }
  globalUnlockInstalled = true;
  const handleUserGesture = () => {
    soundEngine.unlock();
  };
  window.addEventListener('touchstart', handleUserGesture, {
    passive: true,
    capture: true,
  });
  window.addEventListener('click', handleUserGesture, {
    passive: true,
    capture: true,
  });
  return () => {
    window.removeEventListener('touchstart', handleUserGesture, true);
    window.removeEventListener('click', handleUserGesture, true);
    globalUnlockInstalled = false;
  };
}

installGlobalAudioUnlock();

