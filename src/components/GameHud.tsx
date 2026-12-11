import { Fragment, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Lock,
  Shuffle,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MASCOT_ASSETS,
  MASCOT_FALLBACKS,
  REGULAR_COLOR_IDS,
  TILE_CATALOG,
} from '../game/catalog';
import { TOTAL_STAGES } from '../game/engine';
import { MAX_GREEN_STARS } from '../game/storage';
import type {
  StageConfig,
  StageGoals,
  StageProgress,
} from '../game/types';
import { MegaGreenDuckFallback } from './ShapePip';
import { SmartImg } from './SmartImg';

interface GameplayTopHudProps {
  stageConfig: StageConfig;
  score: number;
  movesLeft: number;
  progress: StageProgress;
  muted: boolean;
  onBack: () => void;
  onToggleMute: () => void;
}

function MiniGoalChip({
  imgSrc,
  fallbacks,
  label,
  collected,
  target,
  isIce = false,
}: {
  imgSrc?: string;
  fallbacks?: readonly string[];
  label: string;
  collected: number;
  target: number;
  isIce?: boolean;
}) {
  const remaining = Math.max(0, target - collected);
  const done = remaining === 0;

  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${label}: ${remaining} remaining`}
    >
      {isIce ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#1A1A1A] bg-sky-100 text-sky-700">
          <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ) : (
        <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full border-[1.5px] border-[#1A1A1A] bg-white">
          <SmartImg
            src={imgSrc ?? ''}
            fallbacks={fallbacks}
            alt={label}
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.06] rounded-full object-cover"
          />
        </span>
      )}
      {done ? (
        <span className="flex items-center text-xs font-extrabold text-[#16A34A]">
          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
        </span>
      ) : (
        <span className="font-display text-sm font-bold text-[#1A1A1A] tabular-nums">
          {remaining}
        </span>
      )}
    </div>
  );
}

export function GameplayTopHud({
  stageConfig,
  score,
  movesLeft,
  progress,
  muted,
  onBack,
  onToggleMute,
}: GameplayTopHudProps) {
  const { stage, goals } = stageConfig;
  const activeGoalColors = REGULAR_COLOR_IDS.filter((id) => goals[id] > 0);

  return (
    <div className="flex w-full flex-col gap-2">
      {/* Centered floating 'stage X' pill overlapping Goal & Moves boxes */}
      <div className="relative flex flex-col items-center">
        <div
          data-testid="hud-stage-badge"
          className="relative z-10 -mb-3 rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-5 py-0.5 font-display text-sm font-bold text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A]"
        >
          stage {stage}
        </div>

        <div className="grid w-full grid-cols-[1.65fr_0.9fr] gap-2.5">
          {/* Left Box: Goal */}
          <div
            data-testid="hud-goal-box"
            className="relative flex flex-col justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-2.5 pt-4 pb-2 shadow-[0_3px_0_#1A1A1A]"
          >
            <span className="absolute -top-2.5 left-3 rounded-full border-[2px] border-[#1A1A1A] bg-[#FFFDF0] px-2.5 py-0 font-display text-[11px] font-bold leading-tight text-[#1A1A1A]">
              Goal
            </span>
            <div className="flex flex-wrap items-center justify-around gap-x-2 gap-y-1">
              {activeGoalColors.map((colorId) => {
                const item = TILE_CATALOG[colorId];
                return (
                  <MiniGoalChip
                    key={colorId}
                    imgSrc={item.defaultImage}
                    fallbacks={item.fallbackImages}
                    label={item.name}
                    collected={progress[colorId]}
                    target={goals[colorId]}
                  />
                );
              })}
              {goals.ice > 0 && (
                <MiniGoalChip
                  label="Reinforced Ice"
                  collected={progress.ice}
                  target={goals.ice}
                  isIce
                />
              )}
            </div>
          </div>

          {/* Right Box: Moves */}
          <div
            data-testid="hud-moves-box"
            className="relative flex items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-2 pt-3.5 pb-1.5 shadow-[0_3px_0_#1A1A1A]"
          >
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border-[2px] border-[#1A1A1A] bg-[#FFFDF0] px-2.5 py-0 font-display text-[11px] font-bold leading-tight text-[#1A1A1A]">
              Moves
            </span>
            <span
              data-testid="hud-moves"
              className={`font-display text-3xl font-bold leading-none tabular-nums sm:text-4xl ${
                movesLeft <= 5 ? 'text-[#DC2626]' : 'text-[#1A1A1A]'
              }`}
            >
              {movesLeft}
            </span>
          </div>
        </div>
      </div>

      {/* Clean utility bar: Back | Centered Score readout | Sound toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Back to Start Screen"
          onClick={onBack}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        <div
          data-testid="hud-score"
          aria-label={`Score ${Math.round(score).toLocaleString()}`}
          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-4 shadow-[0_2px_0_#1A1A1A]"
        >
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Score
          </span>
          <span className="font-display text-lg font-bold text-[#1A1A1A] tabular-nums">
            {Math.round(score).toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
          onClick={onToggleMute}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] transition-transform active:scale-95"
        >
          {muted ? (
            <VolumeX className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export function StarToDuckBar({
  greenStarsCollected,
  pendingStarSlots,
  poppingStarSlot,
  isLocked,
  onRegisterStarSlot,
  onTrigger,
}: {
  greenStarsCollected: number;
  pendingStarSlots: Set<number>;
  poppingStarSlot: number | null;
  isLocked: boolean;
  onRegisterStarSlot?: (index: number, el: HTMLDivElement | null) => void;
  onTrigger: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showLockedTip, setShowLockedTip] = useState(false);

  const hasEnoughStars = greenStarsCollected >= MAX_GREEN_STARS;
  const isReady = hasEnoughStars;

  const isSlotFilled = (slotIdx: number) =>
    slotIdx < greenStarsCollected && !pendingStarSlots.has(slotIdx);

  const tooltipText = 'Collect 4 ★ to unlock Mega Duck!';

  const handleClick = () => {
    if (isLocked) return;
    if (isReady) {
      onTrigger();
      return;
    }
    setShowLockedTip(true);
    window.setTimeout(() => setShowLockedTip(false), 1800);
  };

  return (
    <div
      data-testid="star-to-duck-bar"
      className="relative flex w-full items-center gap-2 rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] py-1.5 pl-3.5 pr-1.5 shadow-[0_3px_0_#1A1A1A]"
    >
      {/* Left pipeline: ★ — ★ — ★ — ★ → */}
      <div
        aria-label={`Green Stars collected: ${greenStarsCollected} of ${MAX_GREEN_STARS}`}
        className="flex flex-1 items-center"
      >
        {[0, 1, 2, 3].map((slotIdx) => {
          const filled = isSlotFilled(slotIdx);
          const nextFilled = slotIdx < 3 && isSlotFilled(slotIdx + 1);
          const isPopping = poppingStarSlot === slotIdx;

          return (
            <Fragment key={slotIdx}>
              <div
                ref={(el) => onRegisterStarSlot?.(slotIdx, el)}
                data-testid={`bottom-star-slot-${slotIdx}`}
                data-filled={filled ? 'true' : 'false'}
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center ${
                  isPopping ? 'animate-star-slot-pop' : ''
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={`h-6 w-6 transition-transform duration-200 ${
                    filled ? 'scale-110' : 'scale-100'
                  }`}
                >
                  <path
                    d="M12 2.5l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.06l-5.71 3 1.09-6.35-4.61-4.5 6.38-.93L12 2.5z"
                    fill={filled ? '#22C55E' : '#FFFDF0'}
                    stroke="#1A1A1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {slotIdx < 3 && (
                <div
                  aria-hidden="true"
                  className="mx-0.5 h-[3.5px] flex-1 overflow-hidden rounded-full bg-[#1A1A1A]/18"
                >
                  <div
                    className={`h-full rounded-full bg-[#22C55E] transition-all duration-300 ${
                      nextFilled ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </Fragment>
          );
        })}

        {/* Final connector line + arrow directly into Mega Duck token */}
        <div
          aria-hidden="true"
          className="ml-0.5 flex flex-1 items-center gap-0.5 pr-0.5"
        >
          <div className="h-[3.5px] flex-1 overflow-hidden rounded-full bg-[#1A1A1A]/18">
            <div
              className={`h-full rounded-full bg-[#22C55E] transition-all duration-300 ${
                isSlotFilled(3) ? 'w-full' : 'w-0'
              }`}
            />
          </div>
          <ArrowRight
            className={`h-4 w-4 shrink-0 stroke-[2.75] transition-colors duration-300 ${
              isSlotFilled(3) ? 'text-[#16A34A]' : 'text-[#1A1A1A]/45'
            }`}
          />
        </div>
      </div>

      {/* Right side: Circular Mega Duck Ultimate Booster token */}
      <div className="group relative shrink-0">
        {!isReady && (
          <div
            role="tooltip"
            className={`pointer-events-none absolute -top-10 right-0 z-30 rounded-full border-[2px] border-[#1A1A1A] bg-[#FFFDF0] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] transition-opacity whitespace-nowrap ${
              showLockedTip
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            }`}
          >
            {tooltipText}
          </div>
        )}

        <button
          type="button"
          data-testid="mega-green-duck-btn"
          data-ready={isReady ? 'true' : 'false'}
          data-used="false"
          aria-disabled={!isReady}
          title={isReady ? 'Mega Green Duck: Clear Entire Board!' : tooltipText}
          aria-label={
            isReady
              ? 'Activate Mega Green Duck Ultimate Booster (free move)'
              : 'Mega Green Duck locked: Collect 4 Green Stars to unlock'
          }
          onClick={handleClick}
          className={`relative flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-white transition-transform ${
            isReady
              ? 'animate-emerald-aura cursor-pointer hover:scale-105 active:scale-95'
              : 'cursor-not-allowed opacity-75'
          }`}
        >
          <span className="relative h-full w-full overflow-hidden rounded-full">
            {!imgFailed ? (
              <SmartImg
                src={MASCOT_ASSETS.megaGreenDuck}
                fallbacks={MASCOT_FALLBACKS.megaGreenDuck}
                alt="Mega Green Duck"
                referrerPolicy="no-referrer"
                onFinalError={() => setImgFailed(true)}
                className={`h-full w-full scale-[1.24] rounded-full object-cover ${
                  !isReady ? 'grayscale-[45%]' : ''
                }`}
              />
            ) : (
              <MegaGreenDuckFallback />
            )}

            {!isReady && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                <Lock
                  className="h-3.5 w-3.5 text-white drop-shadow"
                  aria-hidden="true"
                />
              </span>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

export function DesktopStageSidebar({
  stageConfig,
  score,
  bestScore,
  unlockedStage,
  highestClearedStage,
  greenStarsCollected,
  comboMultiplier,
  shufflesLeft,
  goals,
  progress,
  onSelectStage,
  onShuffle,
}: {
  stageConfig: StageConfig;
  score: number;
  bestScore: number;
  unlockedStage: number;
  highestClearedStage: number;
  greenStarsCollected: number;
  comboMultiplier: number;
  shufflesLeft: number;
  goals: StageGoals;
  progress: StageProgress;
  onSelectStage: (stage: number) => void;
  onShuffle: () => void;
}) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-3 rounded-3xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] p-4 shadow-[0_5px_0_#1A1A1A] lg:flex">
      <div className="flex items-center justify-between border-b-[2px] border-[#1A1A1A]/15 pb-3">
        <div>
          <span className="font-display text-xs font-bold uppercase tracking-wider text-[#555555]">
            {stageConfig.name}
          </span>
          <h2 className="font-display text-2xl font-bold text-[#1A1A1A]">
            Stage {stageConfig.stage}
          </h2>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Score
          </div>
          <div
            data-testid="desktop-hud-score"
            className="font-display text-2xl font-bold text-[#1A1A1A] tabular-nums"
          >
            {Math.round(score).toLocaleString()}
          </div>
        </div>
      </div>

      {/* 10-Stage selector showing unlocked & cleared progression */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#555555]">
          <span>Stages (1–{TOTAL_STAGES})</span>
          <span className="tabular-nums">Best {bestScore.toLocaleString()}</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: TOTAL_STAGES }, (_, idx) => {
            const s = idx + 1;
            const isUnlocked = s <= unlockedStage || s === stageConfig.stage;
            const isCleared = s <= highestClearedStage;
            const isActive = stageConfig.stage === s;
            return (
              <button
                key={s}
                type="button"
                disabled={!isUnlocked}
                aria-label={
                  isUnlocked ? `Play stage ${s}` : `Stage ${s} locked`
                }
                onClick={() => onSelectStage(s)}
                className={`flex min-h-[34px] cursor-pointer items-center justify-center rounded-xl border-[2px] font-display text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed ${
                  isActive
                    ? 'border-[#1A1A1A] bg-[#F4C430] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A]'
                    : isCleared
                      ? 'border-[#1A1A1A] bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                      : isUnlocked
                        ? 'border-[#1A1A1A] bg-white text-[#1A1A1A] hover:bg-[#FEF3C7]'
                        : 'border-[#1A1A1A]/25 bg-[#F5EFE0] text-[#1A1A1A]/35'
                }`}
              >
                {isUnlocked ? (
                  s
                ) : (
                  <Lock className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Goal Breakdown */}
      <div className="space-y-1.5 border-t-[2px] border-[#1A1A1A]/15 pt-3">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#555555]">
          <span>Stage Targets</span>
          {comboMultiplier > 1 && (
            <span className="text-[#16A34A]">
              Streak ×{comboMultiplier.toFixed(2).replace(/\.00$/, '')}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {REGULAR_COLOR_IDS.filter((id) => goals[id] > 0).map((id) => {
            const item = TILE_CATALOG[id];
            const rem = Math.max(0, goals[id] - progress[id]);
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-xl border-[2px] border-[#1A1A1A] bg-white px-2.5 py-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <SmartImg
                    src={item.defaultImage}
                    fallbacks={item.fallbackImages}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <span className="text-xs font-bold text-[#1A1A1A]">
                    {item.name.split(' ')[0]}
                  </span>
                </div>
                <span className="font-display text-xs font-bold tabular-nums">
                  {rem === 0 ? '✓' : rem}
                </span>
              </div>
            );
          })}
          {goals.ice > 0 && (
            <div className="flex items-center justify-between rounded-xl border-[2px] border-[#1A1A1A] bg-sky-50 px-2.5 py-1.5">
              <div className="flex items-center gap-1.5">
                <Snowflake
                  className="h-4 w-4 text-sky-600"
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-[#1A1A1A]">Ice</span>
              </div>
              <span className="font-display text-xs font-bold tabular-nums">
                {Math.max(0, goals.ice - progress.ice) === 0
                  ? '✓'
                  : Math.max(0, goals.ice - progress.ice)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Power-Ups, Fusions & Green Star Quest */}
      <div className="space-y-1.5 border-t-[2px] border-[#1A1A1A]/15 pt-3 text-xs font-semibold text-[#1A1A1A]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SmartImg
              src={TILE_CATALOG.lobster.defaultImage}
              fallbacks={TILE_CATALOG.lobster.fallbackImages}
              alt="Red Lobster Bomb"
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full border-[1.5px] border-[#1A1A1A] object-cover"
            />
            <span>5–6 Match</span>
          </div>
          <span className="text-[#DC2626]">3×3 Bomb</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SmartImg
              src={TILE_CATALOG.duck.defaultImage}
              fallbacks={TILE_CATALOG.duck.fallbackImages}
              alt="Yellow Duck Blaster"
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full border-[1.5px] border-[#1A1A1A] object-cover"
            />
            <span>7+ Match</span>
          </div>
          <span className="text-[#B45309]">Row + Col</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <span>Adj. Combos</span>
          </div>
          <span className="text-[#EA580C]">5×5 / 3×3</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-sky-600" aria-hidden="true" />
            <span>Reinforced Ice</span>
          </div>
          <span className="text-sky-700">Power-Up Only</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SmartImg
              src={MASCOT_ASSETS.greenStar}
              fallbacks={MASCOT_FALLBACKS.greenStar}
              alt="Green Star"
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full object-cover"
            />
            <span>Mega Duck Quest</span>
          </div>
          <span className="font-bold text-[#15803D]">
            {greenStarsCollected >= MAX_GREEN_STARS
              ? 'READY!'
              : `${greenStarsCollected}/${MAX_GREEN_STARS} ★`}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={shufflesLeft <= 0}
        onClick={onShuffle}
        className="mt-auto flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#F4C430] px-4 font-display text-sm font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:brightness-105 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
      >
        <Shuffle className="h-4 w-4" aria-hidden="true" />
        <span>Shuffle ({shufflesLeft})</span>
      </button>
    </aside>
  );
}
