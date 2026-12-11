import {
  ArrowLeft,
  Check,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MASCOT_ASSETS, MASCOT_FALLBACKS } from '../game/catalog';
import { TOTAL_STAGES } from '../game/engine';
import { MAX_GREEN_STARS } from '../game/storage';
import { SmartImg } from './SmartImg';

interface TitleScreenProps {
  selectedStage: number;
  unlockedStage: number;
  highestClearedStage: number;
  greenStarsCollected: number;
  muted: boolean;
  artReady: boolean;
  onSelectStage: (stage: number) => void;
  onToggleMute: () => void;
  onStartGame: () => void;
  onOpenBestScore: () => void;
  onResetRun: () => void;
}

export function TitleScreen({
  selectedStage,
  unlockedStage,
  highestClearedStage,
  greenStarsCollected,
  muted,
  artReady,
  onSelectStage,
  onToggleMute,
  onStartGame,
  onOpenBestScore,
  onResetRun,
}: TitleScreenProps) {
  const handleCycleBackStage = () => {
    const next = selectedStage > 1 ? selectedStage - 1 : unlockedStage;
    onSelectStage(next);
  };

  const handleCycleForwardStage = () => {
    const next = selectedStage < unlockedStage ? selectedStage + 1 : 1;
    onSelectStage(next);
  };

  return (
    <div className="flex flex-1 flex-col gap-2.5">
      {/* Top header bar: cream rounded 'Duck Tap' + small 'stage X' badge */}
      <div className="flex items-stretch gap-2.5">
        <div className="flex flex-1 items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-4 py-2.5 shadow-[0_3px_0_#1A1A1A]">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A] sm:text-4xl">
            Duck Tap
          </h1>
        </div>

        <button
          type="button"
          onClick={handleCycleForwardStage}
          title="Tap to switch unlocked stage"
          aria-label={`Selected stage ${selectedStage} of ${TOTAL_STAGES}, tap to switch`}
          className="flex min-w-[88px] cursor-pointer items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-3 py-2 font-display text-base font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform active:translate-y-[1px] whitespace-nowrap"
        >
          stage {selectedStage}
        </button>
      </div>

      {/* Thin cream utility row: Back arrow on left, Sound toggle on right */}
      <div className="flex items-center justify-between px-0.5">
        <button
          type="button"
          aria-label="Previous unlocked stage"
          onClick={handleCycleBackStage}
          className="flex h-10 w-11 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
          onClick={onToggleMute}
          className="flex h-10 w-11 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A] transition-transform active:scale-95"
        >
          {muted ? (
            <VolumeX className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Main cream card with centered Start Duck coin, 10-stage progress selector, and Start / Best score / Reset */}
      <div className="flex flex-1 flex-col items-center justify-between rounded-3xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-5 py-4 shadow-[0_4px_0_#1A1A1A]">
        <div className="flex flex-1 items-center justify-center py-1.5">
          <div className="relative h-36 w-36 overflow-hidden rounded-full bg-white shadow-[0_10px_24px_rgba(26,26,26,0.16)] sm:h-44 sm:w-44">
            <SmartImg
              src={MASCOT_ASSETS.startDuck}
              fallbacks={MASCOT_FALLBACKS.startDuck}
              alt="Duck Tap Mascot"
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.06] rounded-full object-cover"
            />
          </div>
        </div>

        {/* 10-Stage Unlocked Progress Map */}
        <div className="mb-3.5 w-full max-w-[300px]">
          <div className="mb-1.5 flex items-center justify-between px-0.5 font-display text-xs font-bold text-[#555555]">
            <span>Stages</span>
            <span data-testid="unlocked-progress" className="tabular-nums">
              {unlockedStage} / {TOTAL_STAGES} Unlocked · ★ {greenStarsCollected}/
              {MAX_GREEN_STARS}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: TOTAL_STAGES }, (_, idx) => {
              const stageNum = idx + 1;
              const isUnlocked = stageNum <= unlockedStage;
              const isCleared = stageNum <= highestClearedStage;
              const isSelected = stageNum === selectedStage;
              return (
                <button
                  key={stageNum}
                  type="button"
                  disabled={!isUnlocked}
                  data-testid={`title-stage-${stageNum}`}
                  aria-label={
                    isUnlocked
                      ? `Stage ${stageNum}${isCleared ? ', cleared' : ''}`
                      : `Stage ${stageNum}, locked`
                  }
                  onClick={() => onSelectStage(stageNum)}
                  className={`relative flex h-9 cursor-pointer items-center justify-center rounded-xl border-[2px] font-display text-sm font-bold transition-transform active:scale-95 disabled:cursor-not-allowed ${
                    isSelected
                      ? 'border-[#1A1A1A] bg-[#F4C430] text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A]'
                      : isCleared
                        ? 'border-[#1A1A1A] bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                        : isUnlocked
                          ? 'border-[#1A1A1A] bg-white text-[#1A1A1A] hover:bg-[#FEF3C7]'
                          : 'border-[#1A1A1A]/25 bg-[#F5EFE0] text-[#1A1A1A]/40'
                  }`}
                >
                  {isUnlocked ? (
                    <span className="flex items-center gap-0.5 tabular-nums">
                      {stageNum}
                      {isCleared && !isSelected && (
                        <Check
                          className="h-3 w-3 stroke-[3]"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex w-full max-w-[300px] flex-col gap-2.5">
          <button
            type="button"
            disabled={!artReady}
            aria-busy={!artReady}
            data-start="true"
            data-testid="start-game-btn"
            onClick={onStartGame}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#F4C430] px-4 font-display text-lg font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:brightness-105 active:translate-y-[1px] disabled:cursor-wait disabled:opacity-75 whitespace-nowrap"
          >
            {artReady ? (
              'Start'
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-[#1A1A1A] border-t-transparent"
                />
                <span>Loading art...</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenBestScore}
              className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-3 font-display text-base font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:bg-[#FEF3C7] active:translate-y-[1px] whitespace-nowrap"
            >
              Best score
            </button>

            <button
              type="button"
              data-testid="reset-run-btn"
              aria-label="Reset run to Stage 1, 0 stars, and 0 score"
              onClick={onResetRun}
              className="flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-3.5 font-display text-sm font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:bg-[#FEE2E2] active:translate-y-[1px] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
