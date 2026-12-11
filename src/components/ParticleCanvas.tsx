import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import type { CellCoord } from '../game/types';
import { GRID_COLS, GRID_ROWS } from '../game/engine';

export interface ParticleCanvasHandle {
  emitBlast: (cells: CellCoord[], accentHex: string, ringHex: string) => void;
  emitLobsterExplosion: (origin: CellCoord, affectedCells: CellCoord[]) => void;
  emitFusionExplosion: (origin: CellCoord, affectedCells: CellCoord[]) => void;
  emitDuckCrossBeam: (origin: CellCoord) => void;
  emitFusionCrossBeam: (origin: CellCoord) => void;
  emitFullBoardClear: (origin: CellCoord, affectedCells: CellCoord[]) => void;
  emitGreenStarCollect: (cells: CellCoord[]) => void;
  emitMegaGreenDuckBlast: (affectedCells: CellCoord[]) => void;
  emitIceShatter: (cells: CellCoord[]) => void;
  emitIceClink: (cells: CellCoord[]) => void;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vr: number;
  isStar: boolean;
}

interface PooledRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface PooledCrossBeam {
  active: boolean;
  cx: number;
  cy: number;
  thickness: number;
  life: number;
  maxLife: number;
}

const PARTICLE_POOL_SIZE = 280;
const RING_POOL_SIZE = 32;
const BEAM_POOL_SIZE = 8;

export const ParticleCanvas = forwardRef<ParticleCanvasHandle>(
  function ParticleCanvas(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sizeRef = useRef({ width: 0, height: 0 });
    const rafRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number>(0);

    const particlesRef = useRef<PooledParticle[]>(
      Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        life: 0,
        maxLife: 0.4,
        color: '#ffffff',
        rotation: 0,
        vr: 0,
        isStar: false,
      }))
    );
    const particleCursorRef = useRef(0);

    const ringsRef = useRef<PooledRing[]>(
      Array.from({ length: RING_POOL_SIZE }, () => ({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 40,
        life: 0,
        maxLife: 0.32,
        color: '#ffffff',
        lineWidth: 4,
      }))
    );
    const ringCursorRef = useRef(0);

    const beamsRef = useRef<PooledCrossBeam[]>(
      Array.from({ length: BEAM_POOL_SIZE }, () => ({
        active: false,
        cx: 0,
        cy: 0,
        thickness: 24,
        life: 0,
        maxLife: 0.38,
      }))
    );
    const beamCursorRef = useRef(0);

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      color: string,
      isStar = false
    ) => {
      const p = particlesRef.current[particleCursorRef.current];
      particleCursorRef.current =
        (particleCursorRef.current + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.life = 0;
      p.maxLife = maxLife;
      p.color = color;
      p.rotation = Math.random() * Math.PI * 2;
      p.vr = (Math.random() - 0.5) * 12;
      p.isStar = isStar;
    };

    const spawnRing = (
      x: number,
      y: number,
      radius: number,
      maxRadius: number,
      maxLife: number,
      color: string,
      lineWidth = 4
    ) => {
      const ring = ringsRef.current[ringCursorRef.current];
      ringCursorRef.current = (ringCursorRef.current + 1) % RING_POOL_SIZE;
      ring.active = true;
      ring.x = x;
      ring.y = y;
      ring.radius = radius;
      ring.maxRadius = maxRadius;
      ring.life = 0;
      ring.maxLife = maxLife;
      ring.color = color;
      ring.lineWidth = lineWidth;
    };

    const startLoop = () => {
      if (rafRef.current !== null) return;
      lastTimeRef.current = performance.now();

      const step = (now: number) => {
        const rawDt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;
        const dt = Math.min(rawDt, 0.05);

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        const { width, height } = sizeRef.current;
        if (!canvas || !ctx || width === 0 || height === 0) {
          rafRef.current = null;
          return;
        }

        ctx.clearRect(0, 0, width, height);

        let anyActive = false;

        // Render Yellow Duck cross-beams & lightning arcs
        const beams = beamsRef.current;
        for (let i = 0; i < beams.length; i++) {
          const b = beams[i];
          if (!b.active) continue;
          b.life += dt;
          if (b.life >= b.maxLife) {
            b.active = false;
            continue;
          }
          anyActive = true;
          const progress = b.life / b.maxLife;
          const alpha = 1 - Math.pow(progress, 1.6);
          const halfThick = (b.thickness * (1 - progress * 0.65)) / 2;

          ctx.save();
          // Outer golden beam
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(0, b.cy - halfThick, width, halfThick * 2);
          ctx.fillRect(b.cx - halfThick, 0, halfThick * 2, height);

          // Inner hot white core
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#FEF9C3';
          ctx.fillRect(0, b.cy - halfThick * 0.42, width, halfThick * 0.84);
          ctx.fillRect(b.cx - halfThick * 0.42, 0, halfThick * 0.84, height);

          // Jagged lightning bolts along horizontal & vertical axes
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          const steps = 12;
          ctx.moveTo(0, b.cy);
          for (let s = 1; s < steps; s++) {
            const lx = (width * s) / steps;
            const ly = b.cy + (Math.random() - 0.5) * halfThick * 1.4;
            ctx.lineTo(lx, ly);
          }
          ctx.lineTo(width, b.cy);
          ctx.moveTo(b.cx, 0);
          for (let s = 1; s < steps; s++) {
            const ly = (height * s) / steps;
            const lx = b.cx + (Math.random() - 0.5) * halfThick * 1.4;
            ctx.lineTo(lx, ly);
          }
          ctx.lineTo(b.cx, height);
          ctx.stroke();
          ctx.restore();
        }

        // Render shockwave rings
        const rings = ringsRef.current;
        for (let i = 0; i < rings.length; i++) {
          const r = rings[i];
          if (!r.active) continue;
          r.life += dt;
          if (r.life >= r.maxLife) {
            r.active = false;
            continue;
          }
          anyActive = true;
          const progress = r.life / r.maxLife;
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const currentRadius = r.radius + (r.maxRadius - r.radius) * easeOut;
          ctx.save();
          ctx.globalAlpha = (1 - progress) * 0.85;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = Math.max(1.5, r.lineWidth * (1 - progress));
          ctx.beginPath();
          ctx.arc(r.x, r.y, currentRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Render particles
        const particles = particlesRef.current;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          anyActive = true;
          p.vy += 460 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rotation += p.vr * dt;

          const progress = p.life / p.maxLife;
          const alpha = 1 - progress * progress;
          const s = p.size * (1 - progress * 0.4);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.isStar) {
            ctx.beginPath();
            for (let pt = 0; pt < 5; pt++) {
              const a1 = (pt * Math.PI * 2) / 5 - Math.PI / 2;
              const a2 = a1 + Math.PI / 5;
              const rOuter = s;
              const rInner = s * 0.44;
              if (pt === 0) ctx.moveTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
              else ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
              ctx.lineTo(Math.cos(a2) * rInner, Math.sin(a2) * rInner);
            }
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.roundRect(-s / 2, -s / 2, s, s, 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (anyActive) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const updateSize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { width: rect.width, height: rect.height };
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(canvas);

      return () => {
        observer.disconnect();
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    useImperativeHandle(ref, () => ({
      emitBlast(cells, accentHex, ringHex) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const particlesPerCell = Math.max(
          4,
          Math.min(10, Math.floor(48 / Math.max(1, cells.length)))
        );

        for (const cell of cells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.2, cellW * 0.95, 0.34, ringHex, 4);

          for (let k = 0; k < particlesPerCell; k++) {
            const angle =
              (Math.PI * 2 * k) / particlesPerCell + (Math.random() - 0.5) * 0.5;
            const speed = 90 + Math.random() * 170;
            spawnParticle(
              cx + (Math.random() - 0.5) * cellW * 0.35,
              cy + (Math.random() - 0.5) * cellH * 0.35,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 65,
              5 + Math.random() * 5,
              0.32 + Math.random() * 0.18,
              k % 3 === 0 ? '#FFFFFF' : k % 2 === 0 ? ringHex : accentHex
            );
          }
        }

        startLoop();
      },

      emitLobsterExplosion(origin, affectedCells) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const ox = (origin.col + 0.5) * cellW;
        const oy = (origin.row + 0.5) * cellH;

        // Expanding red fiery shockwave rings
        spawnRing(ox, oy, cellW * 0.25, cellW * 2.3, 0.45, '#EF4444', 7);
        spawnRing(ox, oy, cellW * 0.15, cellW * 1.7, 0.34, '#F97316', 5);
        spawnRing(ox, oy, cellW * 0.1, cellW * 1.15, 0.24, '#FEF08A', 4);

        // Fiery red & orange ember particles across the 3x3 blast
        const embers = ['#EF4444', '#DC2626', '#F97316', '#FBBF24', '#FFFFFF'];
        for (let k = 0; k < 44; k++) {
          const angle = (Math.PI * 2 * k) / 44 + (Math.random() - 0.5) * 0.3;
          const speed = 130 + Math.random() * 240;
          spawnParticle(
            ox + (Math.random() - 0.5) * cellW * 0.5,
            oy + (Math.random() - 0.5) * cellH * 0.5,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 75,
            6 + Math.random() * 7,
            0.38 + Math.random() * 0.22,
            embers[k % embers.length]!
          );
        }

        for (const cell of affectedCells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.15, cellW * 0.8, 0.28, '#FCA5A5', 3);
        }

        startLoop();
      },

      emitFusionExplosion(origin, affectedCells) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const ox = (origin.col + 0.5) * cellW;
        const oy = (origin.row + 0.5) * cellH;

        spawnRing(ox, oy, cellW * 0.35, cellW * 3.4, 0.55, '#EF4444', 9);
        spawnRing(ox, oy, cellW * 0.25, cellW * 2.7, 0.44, '#FACC15', 7);
        spawnRing(ox, oy, cellW * 0.15, cellW * 1.9, 0.32, '#FFFFFF', 5);

        const fusionColors = ['#EF4444', '#FACC15', '#F97316', '#FFFFFF'];
        for (let k = 0; k < 64; k++) {
          const angle = (Math.PI * 2 * k) / 64 + (Math.random() - 0.5) * 0.3;
          const speed = 150 + Math.random() * 280;
          spawnParticle(
            ox + (Math.random() - 0.5) * cellW * 0.8,
            oy + (Math.random() - 0.5) * cellH * 0.8,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 80,
            6 + Math.random() * 8,
            0.44 + Math.random() * 0.24,
            fusionColors[k % fusionColors.length]!,
            k % 3 === 0
          );
        }

        for (const cell of affectedCells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.15, cellW * 0.85, 0.3, '#FDE047', 3);
        }

        startLoop();
      },

      emitDuckCrossBeam(origin) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const ox = (origin.col + 0.5) * cellW;
        const oy = (origin.row + 0.5) * cellH;

        const beam = beamsRef.current[beamCursorRef.current];
        beamCursorRef.current = (beamCursorRef.current + 1) % BEAM_POOL_SIZE;
        beam.active = true;
        beam.cx = ox;
        beam.cy = oy;
        beam.thickness = cellW * 0.72;
        beam.life = 0;
        beam.maxLife = 0.38;

        spawnRing(ox, oy, cellW * 0.2, cellW * 1.6, 0.35, '#FACC15', 5);

        // Golden star particles along row & column
        const goldPalette = ['#FACC15', '#FDE047', '#F59E0B', '#FFFFFF'];
        for (let c = 0; c < GRID_COLS; c++) {
          const px = (c + 0.5) * cellW;
          for (let n = 0; n < 3; n++) {
            spawnParticle(
              px,
              oy + (Math.random() - 0.5) * cellH * 0.3,
              (Math.random() - 0.5) * 90,
              (Math.random() - 0.5) * 140 - 40,
              6 + Math.random() * 5,
              0.36 + Math.random() * 0.18,
              goldPalette[(c + n) % goldPalette.length]!,
              true
            );
          }
        }
        for (let r = 0; r < GRID_ROWS; r++) {
          const py = (r + 0.5) * cellH;
          for (let n = 0; n < 3; n++) {
            spawnParticle(
              ox + (Math.random() - 0.5) * cellW * 0.3,
              py,
              (Math.random() - 0.5) * 140,
              (Math.random() - 0.5) * 90 - 40,
              6 + Math.random() * 5,
              0.36 + Math.random() * 0.18,
              goldPalette[(r + n) % goldPalette.length]!,
              true
            );
          }
        }

        startLoop();
      },

      emitFusionCrossBeam(origin) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;

        for (let offset = -1; offset <= 1; offset++) {
          const r = origin.row + offset;
          const c = origin.col + offset;
          if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) continue;
          const beam = beamsRef.current[beamCursorRef.current];
          beamCursorRef.current = (beamCursorRef.current + 1) % BEAM_POOL_SIZE;
          beam.active = true;
          beam.cx = (c + 0.5) * cellW;
          beam.cy = (r + 0.5) * cellH;
          beam.thickness = cellW * (offset === 0 ? 0.92 : 0.64);
          beam.life = 0;
          beam.maxLife = 0.44;
        }

        const ox = (origin.col + 0.5) * cellW;
        const oy = (origin.row + 0.5) * cellH;
        spawnRing(ox, oy, cellW * 0.3, cellW * 2.8, 0.48, '#FACC15', 7);
        spawnRing(ox, oy, cellW * 0.2, cellW * 2.1, 0.38, '#EF4444', 5);

        const palette = ['#FACC15', '#EF4444', '#F97316', '#FFFFFF'];
        for (let k = 0; k < 56; k++) {
          const angle = (Math.PI * 2 * k) / 56;
          const speed = 130 + Math.random() * 240;
          spawnParticle(
            ox,
            oy,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 60,
            6 + Math.random() * 6,
            0.42 + Math.random() * 0.2,
            palette[k % palette.length]!,
            k % 2 === 0
          );
        }

        startLoop();
      },

      emitFullBoardClear(origin, affectedCells) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const ox = (origin.col + 0.5) * cellW;
        const oy = (origin.row + 0.5) * cellH;

        for (let b = 0; b < 3; b++) {
          const beam = beamsRef.current[beamCursorRef.current];
          beamCursorRef.current = (beamCursorRef.current + 1) % BEAM_POOL_SIZE;
          beam.active = true;
          beam.cx = ((b + 1) / 4) * width;
          beam.cy = ((b + 1) / 4) * height;
          beam.thickness = cellW * 1.15;
          beam.life = 0;
          beam.maxLife = 0.5;
        }

        spawnRing(ox, oy, cellW * 0.4, Math.max(width, height) * 0.85, 0.56, '#FACC15', 10);
        spawnRing(ox, oy, cellW * 0.25, Math.max(width, height) * 0.65, 0.44, '#FFFFFF', 7);

        const goldPalette = ['#FACC15', '#FDE047', '#F59E0B', '#FFFFFF'];
        for (let i = 0; i < affectedCells.length; i++) {
          const cell = affectedCells[i]!;
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          if (i % 2 === 0) {
            spawnRing(cx, cy, cellW * 0.12, cellW * 0.78, 0.3, '#FDE047', 2.5);
          }
          for (let k = 0; k < 2; k++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 70 + Math.random() * 170;
            spawnParticle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 50,
              6 + Math.random() * 6,
              0.44 + Math.random() * 0.2,
              goldPalette[(i + k) % goldPalette.length]!,
              true
            );
          }
        }

        startLoop();
      },

      emitGreenStarCollect(cells) {
        if (
          cells.length === 0 ||
          (typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;
        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const starColors = ['#22C55E', '#4ADE80', '#86EFAC', '#FFFFFF'];

        for (const cell of cells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.2, cellW * 1.4, 0.36, '#22C55E', 4.5);
          for (let k = 0; k < 14; k++) {
            const angle = (Math.PI * 2 * k) / 14;
            const speed = 80 + Math.random() * 140;
            spawnParticle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 75,
              5.5 + Math.random() * 4.5,
              0.42 + Math.random() * 0.16,
              starColors[k % starColors.length]!,
              true
            );
          }
        }
        startLoop();
      },

      emitMegaGreenDuckBlast(affectedCells) {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cellW = width / GRID_COLS;
        const ox = width * 0.5;
        const oy = height * 0.5;

        spawnRing(ox, oy, cellW * 0.45, Math.max(width, height) * 0.98, 0.62, '#16A34A', 12);
        spawnRing(ox, oy, cellW * 0.3, Math.max(width, height) * 0.78, 0.5, '#4ADE80', 9);
        spawnRing(ox, oy, cellW * 0.18, Math.max(width, height) * 0.58, 0.38, '#FFFFFF', 6);

        const emeraldPalette = ['#16A34A', '#22C55E', '#4ADE80', '#FACC15', '#FFFFFF'];
        for (let i = 0; i < affectedCells.length; i++) {
          const cell = affectedCells[i]!;
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * (height / GRID_ROWS);
          if (i % 2 === 0) {
            spawnRing(cx, cy, cellW * 0.15, cellW * 0.9, 0.32, '#4ADE80', 3);
          }
          for (let k = 0; k < 2; k++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 85 + Math.random() * 190;
            spawnParticle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 65,
              6 + Math.random() * 6,
              0.48 + Math.random() * 0.22,
              emeraldPalette[(i + k) % emeraldPalette.length]!,
              true
            );
          }
        }
        startLoop();
      },

      emitIceShatter(cells) {
        if (
          cells.length === 0 ||
          (typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;
        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const iceColors = ['#BAE6FD', '#E0F2FE', '#38BDF8', '#FFFFFF'];

        for (const cell of cells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.2, cellW * 0.85, 0.28, '#7DD3FC', 3);
          for (let k = 0; k < 6; k++) {
            const angle = (Math.PI * 2 * k) / 6 + Math.random() * 0.4;
            const speed = 70 + Math.random() * 110;
            spawnParticle(
              cx,
              cy,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 60,
              5 + Math.random() * 4,
              0.34,
              iceColors[k % iceColors.length]!
            );
          }
        }
        startLoop();
      },

      emitIceClink(cells) {
        if (
          cells.length === 0 ||
          (typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        ) {
          return;
        }
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;
        const cellW = width / GRID_COLS;
        const cellH = height / GRID_ROWS;
        const sparkColors = ['#E2E8F0', '#FFFFFF', '#BAE6FD'];

        for (const cell of cells) {
          const cx = (cell.col + 0.5) * cellW;
          const cy = (cell.row + 0.5) * cellH;
          spawnRing(cx, cy, cellW * 0.34, cellW * 0.54, 0.2, '#E0F2FE', 2.5);
          for (let k = 0; k < 4; k++) {
            const angle = (Math.PI * 2 * k) / 4 + Math.PI / 4;
            const speed = 45 + Math.random() * 55;
            spawnParticle(
              cx + Math.cos(angle) * cellW * 0.22,
              cy + Math.sin(angle) * cellH * 0.22,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed - 35,
              3.5 + Math.random() * 2,
              0.22,
              sparkColors[k % sparkColors.length]!,
              true
            );
          }
        }
        startLoop();
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />
    );
  }
);
