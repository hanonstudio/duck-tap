import { ArrowRight, Crown, RotateCcw, Trophy } from 'lucide-react';
import { MASCOT_ASSETS, MASCOT_FALLBACKS } from '../game/catalog';
import { TOTAL_STAGES } from '../game/engine';
import type { OutcomeReason } from '../game/types';
import { SmartImg } from './SmartImg';

interface BoardOutcomeOverlayProps {
  outcome: OutcomeReason;
  score: number;
  onNextStage: () => void;
  onRetryStage: () => void;
  onPlayAgainFromStart: () => void;
}

/**
 * Screens 3, 4 & Champion Celebration: rendered inside the grid area
 * while keeping the Top HUD (stage X, Goal, Moves, utility bar) visible.
 */
export function BoardOutcomeOverlay({
  outcome,
  score,
  onNextStage,
  onRetryStage,
  onPlayAgainFromStart,
}: BoardOutcomeOverlayProps) {
  if (!outcome) return null;

  const isChampion = outcome === 'champion';
  const isWin = outcome === 'stage_clear' || isChampion;
  const mascotSrc = isWin ? MASCOT_ASSETS.winDuck : MASCOT_ASSETS.loseDuck;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-heading"
      data-testid="board-outcome-overlay"
      className="flex aspect-[7/9] w-full max-w-[min(calc(100vw-28px),calc((100dvh-250px)*0.7778))] items-center justify-center p-3"
    >
      <div
        className={`flex w-full max-w-[300px] flex-col items-center rounded-3xl border-[2.5px] border-[#1A1A1A] px-6 py-6 text-center shadow-[0_6px_0_#1A1A1A] ${
          isChampion ? 'bg-[#FEF9C3]' : 'bg-[#FFFDF0]'
        }`}
      >
        {isChampion && (
          <div className="mb-2 flex items-center gap-1.5 rounded-full border-[2px] border-[#1A1A1A] bg-[#F4C430] px-3 py-1 font-display text-xs font-bold text-[#1A1A1A] shadow-[0_2px_0_#1A1A1A]">
            <Crown className="h-4 w-4" aria-hidden="true" />
            <span>All {TOTAL_STAGES} Stages Cleared!</span>
          </div>
        )}

        <div className="mb-3.5 h-32 w-32 overflow-hidden rounded-full bg-white shadow-[0_8px_20px_rgba(26,26,26,0.16)] sm:h-36 sm:w-36">
          <SmartImg
            src={mascotSrc}
            fallbacks={
              isWin ? MASCOT_FALLBACKS.winDuck : MASCOT_FALLBACKS.loseDuck
            }
            alt={isWin ? 'Win Duck with Star Eyes' : 'Sad Lose Duck with X Eyes'}
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.12] rounded-full object-cover"
          />
        </div>

        <h2
          id="outcome-heading"
          className="font-display text-3xl font-bold text-[#1A1A1A]"
        >
          {isChampion ? 'Champion!' : isWin ? 'you won!' : 'you Lost'}
        </h2>

        <p className="mt-1.5 font-display text-xl font-bold text-[#1A1A1A] tabular-nums">
          score {Math.round(score).toLocaleString()}
        </p>

        {isChampion ? (
          <button
            type="button"
            data-start="true"
            aria-label="Play again from Stage 1"
            onClick={onPlayAgainFromStart}
            className="mt-5 flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border-[2.5px] border-[#1A1A1A] bg-[#F4C430] px-6 font-display text-base font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:brightness-105 active:translate-y-[1px] whitespace-nowrap"
          >
            <RotateCcw className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        ) : (
          <button
            type="button"
            data-start="true"
            aria-label={isWin ? 'Advance to next stage' : 'Retry stage'}
            onClick={isWin ? onNextStage : onRetryStage}
            className="mt-5 flex h-12 w-20 cursor-pointer items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:bg-[#FEF3C7] active:translate-y-[1px]"
          >
            {isWin ? (
              <ArrowRight className="h-6 w-6 stroke-[2.75]" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-6 w-6 stroke-[2.75]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

interface BestScoreModalProps {
  open: boolean;
  bestScore: number;
  unlockedStage: number;
  highestClearedStage: number;
  biggestBlast: number;
  onClose: () => void;
}

export function BestScoreModal({
  open,
  bestScore,
  unlockedStage,
  highestClearedStage,
  biggestBlast,
  onClose,
}: BestScoreModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="best-score-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-xs rounded-3xl border-[2.5px] border-[#1A1A1A] bg-[#FFFDF0] p-6 text-center shadow-[0_6px_0_#1A1A1A]">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-[#1A1A1A] bg-[#F4C430]">
          <Trophy className="h-6 w-6 text-[#1A1A1A]" aria-hidden="true" />
        </div>
        <h2
          id="best-score-heading"
          className="font-display text-2xl font-bold text-[#1A1A1A]"
        >
          Best Score
        </h2>
        <div className="mt-3 font-display text-4xl font-bold text-[#1A1A1A] tabular-nums">
          {Math.round(bestScore).toLocaleString()}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y-[2px] border-[#1A1A1A]/15 py-3 text-xs font-bold text-[#1A1A1A] tabular-nums">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#555555]">
              Unlocked
            </div>
            <div className="font-display text-base">
              {unlockedStage}/{TOTAL_STAGES}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#555555]">
              Cleared
            </div>
            <div className="font-display text-base">
              {highestClearedStage}/{TOTAL_STAGES}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#555555]">
              Max Blast
            </div>
            <div className="font-display text-base">{biggestBlast}×</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full cursor-pointer rounded-full border-[2.5px] border-[#1A1A1A] bg-[#F4C430] px-5 font-display text-base font-bold text-[#1A1A1A] shadow-[0_3px_0_#1A1A1A] transition-transform hover:brightness-105 active:translate-y-[1px]"
        >
          Close
        </button>
      </div>
    </div>
  );
}
