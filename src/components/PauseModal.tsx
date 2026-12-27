import React from 'react';
import type { GameStateSnapshot } from '../game/types';

interface PauseModalProps {
  snapshot: GameStateSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  snapshot,
  onResume,
  onRestart,
  onTitle,
}) => {
  const isEnd = snapshot.phase === 'gameover';
  const isVictory = snapshot.endReason === 'victory';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#d4af5f]/45 bg-[#0c1626] p-6 text-[#f4efe4] shadow-2xl">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f8f3e8]">
          {isEnd
            ? isVictory
              ? 'Триумфальное переизбрание'
              : 'Срок завершён досрочно'
            : 'Пауза'}
        </h2>
        <p className="mt-2 text-sm text-[#c7c2b7]">
          {isEnd
            ? isVictory
              ? 'Вы подписали ключевые международные договоры и удержали высокий рейтинг доверия.'
              : 'Уровень одобрения или безопасности достиг критической отметки. Попробуйте новую стратегию.'
            : 'Симуляция приостановлена. Прогресс автоматически сохраняется на устройстве.'}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Рейтинг</div>
            <div className="mt-1 font-mono-num text-xl font-bold">
              {Math.round(snapshot.stats.approval)}%
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Договоры</div>
            <div className="mt-1 font-mono-num text-xl font-bold">
              {snapshot.stats.treatiesSigned}/4
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Указы</div>
            <div className="mt-1 font-mono-num text-xl font-bold">
              {snapshot.stats.decreesSigned}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {!isEnd ? (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] w-full rounded-lg bg-[#d4af5f] py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
            >
              Продолжить
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="min-h-[46px] w-full rounded-lg bg-[#d4af5f] py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
            >
              Начать новый срок
            </button>
          )}
          {!isEnd && (
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] w-full rounded-lg border border-[#d4af5f]/35 bg-white/5 py-2.5 text-sm font-semibold text-[#f4efe4] hover:bg-white/10 cursor-pointer"
            >
              Начать сначала
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[44px] w-full rounded-lg border border-white/15 bg-transparent py-2.5 text-sm font-medium text-[#c7c2b7] hover:text-white cursor-pointer"
          >
            В главное меню
          </button>
        </div>
      </div>
    </div>
  );
};
