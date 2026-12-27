import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { PlayerRole } from '../game/types';

interface TitleScreenProps {
  role: PlayerRole;
  bestApproval: number;
  hasSavedProgress: boolean;
  onSelectRole: (role: PlayerRole) => void;
  onStart: () => void;
  onNewGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  role,
  bestApproval,
  hasSavedProgress,
  onSelectRole,
  onStart,
  onNewGame,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Subtle scrim on left/bottom for legible typography over live sunlit 3D courtyard */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(110deg, rgba(7,13,24,0.86) 0%, rgba(7,13,24,0.52) 42%, rgba(7,13,24,0.12) 100%)',
        }}
      />

      {/* Top empty spacer / quiet Android install button */}
      <div className="relative z-10 flex items-center justify-end pointer-events-none">
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#d4af5f]/45 bg-[#0d1728]/90 px-4 py-2 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#e9c97e]" />
            Установить на Android
          </button>
        )}
        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIosGuide(true)}
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#d4af5f]/40 bg-[#0d1728]/90 px-4 py-2 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#e9c97e]" />
            Установить на экран
          </button>
        )}
      </div>

      {/* Main Left-Aligned Title Lockup & Bespoke Presidential SVG Emblem */}
      <div className="relative z-10 max-w-xl my-auto">
        <div className="mb-5 flex items-center gap-4">
          <svg
            viewBox="0 0 88 88"
            className="h-16 w-16 md:h-20 md:w-20 shrink-0"
            aria-hidden="true"
          >
            <circle
              cx="44"
              cy="44"
              r="40"
              fill="#0b1320"
              stroke="#d4af5f"
              strokeWidth="2.5"
            />
            <circle
              cx="44"
              cy="44"
              r="34"
              fill="none"
              stroke="#d4af5f"
              strokeWidth="1"
              opacity="0.5"
            />
            <path
              d="M44 16 L64 25 V45 C64 59 55 68 44 74 C33 68 24 59 24 45 V25 Z"
              fill="#112038"
              stroke="#e9c97e"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M44 29 L47.6 39.2 L58.4 39.5 L49.8 46.1 L52.8 56.6 L44 50.4 L35.2 56.6 L38.2 46.1 L29.6 39.5 L40.4 39.2 Z"
              fill="#e9c97e"
            />
          </svg>
          <div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#f8f3e8] leading-none">
              Президент №1
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#e9c97e] tracking-wide">
              3D симулятор от первого лица · Рекорд рейтинга {Math.round(bestApproval)}%
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#d9d4c9] leading-relaxed max-w-md mb-5">
          {role === 'fsb_chief'
            ? 'Возглавьте Главное управление ФСБ: собственное здание с отделами, проверки объектов, задержания с предъявлением удостоверения и Борт №1.'
            : 'Личная охрана, бронированный кортеж с водителем или езда самому, самолёт Борт №1 со стюардами, панорамные города мира и здание ФСБ.'}
        </p>

        {/* Role Selector */}
        <div
          className="pointer-events-auto mb-5 inline-flex rounded-lg border border-[#d4af5f]/40 bg-[#0b1320]/90 p-1"
          role="group"
          aria-label="Выбор роли"
        >
          <button
            type="button"
            data-role="president"
            onClick={() => onSelectRole('president')}
            className={`min-h-[40px] rounded-md px-4 py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              role === 'president'
                ? 'bg-[#d4af5f] text-[#0b1320]'
                : 'text-[#d9d4c9] hover:text-[#f8f3e8]'
            }`}
          >
            Президент
          </button>
          <button
            type="button"
            data-role="fsb_chief"
            onClick={() => onSelectRole('fsb_chief')}
            className={`min-h-[40px] rounded-md px-4 py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              role === 'fsb_chief'
                ? 'bg-[#d4af5f] text-[#0b1320]'
                : 'text-[#d9d4c9] hover:text-[#f8f3e8]'
            }`}
          >
            Начальник ФСБ
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-h-[48px] rounded-lg bg-[#d4af5f] px-7 py-3 text-sm font-bold text-[#0b1320] shadow-lg hover:bg-[#e9c97e] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            {hasSavedProgress ? 'Продолжить срок' : 'Начать игру'}
          </button>
          {hasSavedProgress && (
            <button
              type="button"
              onClick={onNewGame}
              className="min-h-[48px] rounded-lg border border-[#d4af5f]/45 bg-[#0d1728]/90 px-5 py-3 text-sm font-semibold text-[#f4efe4] hover:bg-[#1a2942] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Новый срок
            </button>
          )}
        </div>
      </div>

      {/* Flat borderless inline control hint */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7c2b7]">
        <span>WASD / Джойстик Движение · E Взаимодействие · V Виски · B Удостоверение · Tab Планшет</span>
        <span className="hidden sm:inline">1–4 Приказы · F Машина · Esc Пауза</span>
      </div>

      {showIosGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#d4af5f]/40 bg-[#0d1728] p-6 text-[#f4efe4]">
            <h2 className="font-display text-xl font-bold text-[#e9c97e]">
              Установка на экран
            </h2>
            <p className="mt-3 text-sm text-[#d9d4c9] leading-relaxed">
              1. Нажмите кнопку «Поделиться» в браузере.
              <br />
              2. Выберите «На экран Домой» — игра откроется на весь экран как приложение.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#d4af5f] py-2.5 text-sm font-bold text-[#0b1320] cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
