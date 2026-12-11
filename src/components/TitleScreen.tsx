import { ArrowLeft, Check, Lock, Volume2, VolumeX } from 'lucide-react';
import { MASCOT_ASSETS } from '../game/catalog';
import { TOTAL_STAGES } from '../game/engine';

interface TitleScreenProps {
  selectedStage: number;
  unlockedStage: number;
  highestClearedStage: number;
  muted: boolean;
  onSelectStage: (stage: number) => void;
  onToggleMute: () => void;
  onStartGame: () => void;
  onOpenBestScore: () => void;
}

export function TitleScreen({
  selectedStage,
  unlockedStage,
  highestClearedStage,
  muted,
  onSelectStage,
  onToggleMute,
  onStartGame,
  onOpenBestScore,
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

      {/* Main cream card with centered Start Duck coin, 10-stage progress selector, and Start / Best score */}
      <div className="flex flex-1 flex-col items-center justify-between rounded-3xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-5 py-5 shadow-[0_4px_0_#1A1A1A]">
        <div className="flex flex-1 items-center justify-center py-2">
          <div className="relative h-40 w-40 overflow-hidden rounded-full bg-white shadow-[0_10px_24px_rgba(26,26,26,0.16)] sm:h-48 sm:w-48">
            <img
              src={MASCOT_ASSETS.startDuck}
              alt="Duck Tap Mascot"
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.06] rounded-full object-cover"
            />
          </div>
        </div>

        {/* 10-Stage Unlocked Progress Map */}
        <div className="mb-4 w-full max-w-[300px]">
          <div className="mb-1.5 flex items-center justify-between px-0.5 font-display text-xs font-bold text-[#555555]">
            <span>Stages</span>
            <span data-testid="unlocked-progress">
              {unlockedStage} / {TOTAL_STAGES} Unlocked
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

        <div className="grid w-full max-w-[300px] grid-cols-2 gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStartGame}
            className="flex min-h-[48px] cursor-pointer items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-4 font-display text-lg font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:bg-[#FEF3C7] active:translate-y-[1px] whitespace-nowrap"
          >
            Start
          </button>

          <button
            type="button"
            onClick={onOpenBestScore}
            className="flex min-h-[48px] cursor-pointer items-center justify-center rounded-2xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] px-3 font-display text-base font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:bg-[#FEF3C7] active:translate-y-[1px] whitespace-nowrap"
          >
            Best score
          </button>
        </div>
      </div>
    </div>
  );
}
