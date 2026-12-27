import React, { useRef, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Car,
  Compass,
  Flame,
  Hand,
  Pause,
  Plane,
  Shield,
  Utensils,
  Volume2,
  VolumeX,
  Wine,
} from 'lucide-react';
import { getCityLocation, getFlightDestination, getVehicleSpec } from '../game/data';
import type { ActionAnimKind, GameStateSnapshot, GuardOrder, TabletTab } from '../game/types';

interface HudOverlayProps {
  snapshot: GameStateSnapshot;
  onOpenTablet: (tab: TabletTab) => void;
  onInteract: () => void;
  onGuardOrder: (order: GuardOrder) => void;
  onDrink: (kind: 'whiskey' | 'coffee') => void;
  onSmoke: () => void;
  onShowBadge: () => void;
  onEatMeal: () => void;
  onExitVehicle: () => void;
  onToggleSiren: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchBrake: (active: boolean) => void;
}

const ANIM_LABELS: Partial<Record<ActionAnimKind, string>> = {
  climb_stairs: 'Подъём по трапу…',
  descend_stairs: 'Спуск по трапу…',
  drink_whiskey: 'Виски со льдом…',
  drink_coffee: 'Эспрессо…',
  eat_meal: 'Обед на борту…',
  smoke_cig: 'Перекур…',
};

const GUARD_LABELS: Record<GuardOrder, string> = {
  follow: 'Рядом',
  hold: 'Стоп',
  perimeter: 'Периметр',
  alert: 'Тревога',
};

const FLIGHT_PHASE_LABELS = {
  parked: 'На стоянке',
  takeoff: 'Взлёт',
  cruise: 'Эшелон',
  landing: 'Посадка',
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  snapshot,
  onOpenTablet,
  onInteract,
  onGuardOrder,
  onDrink,
  onSmoke,
  onShowBadge,
  onEatMeal,
  onExitVehicle,
  onToggleSiren,
  onToggleMute,
  onPause,
  onTouchMove,
  onTouchBrake,
}) => {
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const [showGuards, setShowGuards] = useState(false);

  const cityLoc = getCityLocation(snapshot.currentCityLoc);
  const flightDest = getFlightDestination(snapshot.targetFlightDest);
  const currentFlight = getFlightDestination(snapshot.currentFlightDest);
  const vehicle = getVehicleSpec(snapshot.selectedVehicle);

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyOriginRef.current = { id: e.pointerId, cx, cy };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY, cx, cy);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || joyOriginRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    updateJoy(e.clientX, e.clientY, joyOriginRef.current.cx, joyOriginRef.current.cy);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || joyOriginRef.current.id !== e.pointerId) return;
    joyOriginRef.current = null;
    setJoyOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  const updateJoy = (px: number, py: number, cx: number, cy: number) => {
    const maxR = 36;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const ox = dx * scale;
    const oy = dy * scale;
    setJoyOffset({ x: ox, y: oy });
    onTouchMove(ox / maxR, -oy / maxR);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle center crosshair dot for first-person clarity */}
      {snapshot.controlMode === 'walk' && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        >
          <div className="h-1.5 w-1.5 rounded-full bg-[#f4efe4]/80 ring-1 ring-black/60" />
        </div>
      )}

      {/* TOP BAR: Compact Left Stats + Top-Right Utility Square Buttons */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Presidential Status Strip */}
        <div className="pointer-events-auto rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/88 px-2.5 py-1.5 sm:px-3 sm:py-2 text-[#f4efe4] shadow-md max-w-[66vw] sm:max-w-none">
          <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3.5 gap-y-0.5">
            <div className="flex items-baseline gap-1">
              <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#d4af5f]">Рейт.</span>
              <span className="font-mono-num text-sm sm:text-base font-bold text-[#f8f3e8]" data-testid="hud-approval">
                {Math.round(snapshot.stats.approval)}%
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#d4af5f]">Бюдж.</span>
              <span className="font-mono-num text-sm sm:text-base font-bold text-[#f8f3e8]" data-testid="hud-budget">
                {Math.round(snapshot.stats.budget)}
              </span>
            </div>
            <div className="hidden sm:flex items-baseline gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Охрана</span>
              <span className="font-mono-num text-sm font-semibold text-[#f4efe4]">
                {Math.round(snapshot.stats.security)}%
              </span>
            </div>
            <div className="hidden md:flex items-baseline gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Дипломатия</span>
              <span className="font-mono-num text-sm font-semibold text-[#f4efe4]">
                {Math.round(snapshot.stats.diplomacy)}%
              </span>
            </div>
            <div className="hidden sm:flex items-baseline gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[#d4af5f]">Силы</span>
              <span className="font-mono-num text-sm font-semibold text-[#f4efe4]">
                {Math.round(snapshot.stats.energy)}%
              </span>
            </div>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] sm:text-[11px] text-[#c7c2b7]">
            <span className="font-semibold text-[#f4efe4]" data-testid="hud-role">
              {snapshot.role === 'fsb_chief' ? 'Начальник ФСБ' : 'Президент'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#e9c97e]" data-testid="hud-location">
              {snapshot.activeInterior === 'shop'
                ? 'Магазин 24/7'
                : snapshot.activeInterior === 'alfa_bank'
                  ? 'Альфа-Банк'
                  : snapshot.activeInterior === 'tinkoff_bank'
                    ? 'Тинькофф Банк'
                    : snapshot.activeInterior === 'business_center'
                      ? 'Бизнес-центр (6 каб.)'
                      : snapshot.inFsbInterior
                        ? 'ГУ ФСБ · КПЗ'
                        : snapshot.inPanoramic
                          ? `Панорама · ${currentFlight.city}`
                          : snapshot.zone === 'plane'
                            ? `Борт №1 · ${snapshot.flightPhase === 'parked' ? currentFlight.city : `${FLIGHT_PHASE_LABELS[snapshot.flightPhase]} → ${flightDest.city}`}`
                            : snapshot.currentFlightDest !== 'home'
                              ? currentFlight.city
                              : cityLoc.shortName}
            </span>
            <span aria-hidden="true">·</span>
            <span>Д.{snapshot.stats.day}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">
              {snapshot.controlMode === 'drive_self'
                ? `За рулём · ${snapshot.carSpeedKmh} км/ч`
                : snapshot.controlMode === 'drive_chauffeured'
                  ? `С водителем · ${snapshot.carSpeedKmh} км/ч`
                  : snapshot.zone === 'plane' && snapshot.flightPhase !== 'parked'
                    ? `${snapshot.altitudeMeters} м · ${snapshot.airspeedKmh} км/ч`
                    : `ФСБ: ${snapshot.guardCount} чел.`}
            </span>
          </div>
        </div>

        {/* Top-Right Compact Action Utilities */}
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTablet('map');
            }}
            aria-label={snapshot.role === 'fsb_chief' ? 'Открыть планшет начальника ФСБ' : 'Открыть планшет президента'}
            className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d4af5f]/55 bg-[#d4af5f] px-3 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Briefcase className="h-4 w-4" />
            <span className="hidden sm:inline">Планшет</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={snapshot.muted ? 'Включить звук' : 'Выключить звук'}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/88 text-[#f4efe4] hover:bg-[#172844] transition-colors cursor-pointer"
          >
            {snapshot.muted ? <VolumeX className="h-4 w-4 text-[#d4af5f]" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Пауза"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/88 text-[#f4efe4] hover:bg-[#172844] transition-colors cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Transient Event Toast (top-center, never overlapping center playfield) */}
      {snapshot.toast && (
        <div className="pointer-events-none mx-auto -mt-auto mb-auto pt-2 max-w-md text-center">
          <div className="inline-block rounded-lg border border-[#d4af5f]/45 bg-[#0b1320]/92 px-4 py-2 text-xs sm:text-sm font-medium text-[#f8f3e8] shadow-lg">
            {snapshot.toast.text}
          </div>
        </div>
      )}

      {/* Driving Progress Strip when Chauffeured */}
      {snapshot.controlMode === 'drive_chauffeured' && snapshot.driverTarget && (
        <div className="pointer-events-auto mx-auto mb-2 w-full max-w-sm rounded-lg border border-[#d4af5f]/45 bg-[#0b1320]/92 px-4 py-2.5 text-center">
          <div className="text-xs text-[#e9c97e]">
            Водитель везёт вас: {getCityLocation(snapshot.driverTarget).name}
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#d4af5f] transition-all duration-150"
              style={{ width: `${Math.min(100, Math.round(snapshot.driverProgress * 100))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onToggleSiren}
              className="rounded border border-[#d4af5f]/35 bg-[#15233b] px-3 py-1 text-[11px] font-medium text-[#f4efe4] cursor-pointer"
            >
              {snapshot.sirenActive ? 'Мигалки: вкл' : 'Мигалки: выкл'}
            </button>
            <button
              type="button"
              onClick={onExitVehicle}
              className="rounded border border-white/20 bg-[#1f2937] px-3 py-1 text-[11px] font-medium text-[#f4efe4] cursor-pointer"
            >
              Выйти
            </button>
          </div>
        </div>
      )}

      {/* Flight Progress Strip inside Air Force One */}
      {snapshot.zone === 'plane' && snapshot.flightPhase !== 'parked' && (
        <div className="pointer-events-none mx-auto mb-2 w-full max-w-sm rounded-lg border border-[#5bb2ff]/45 bg-[#0b1320]/90 px-4 py-2 text-center">
          <div className="text-xs text-[#8bc9ff]">
            {FLIGHT_PHASE_LABELS[snapshot.flightPhase]} · Курс {flightDest.city} ·{' '}
            <span className="font-mono-num">{snapshot.altitudeMeters} м</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#5bb2ff]"
              style={{ width: `${Math.min(100, Math.round(snapshot.flightProgress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Subtle action animation label (stair climb / drink) */}
      {ANIM_LABELS[snapshot.actionAnim] && (
        <div className="pointer-events-none mx-auto mb-2">
          <div className="rounded-lg border border-[#e9c97e]/50 bg-[#0b1320]/88 px-4 py-1.5 text-xs font-semibold text-[#e9c97e]">
            {ANIM_LABELS[snapshot.actionAnim]}
          </div>
        </div>
      )}

      {/* Center-Bottom Context Interact Prompt */}
      {snapshot.nearPrompt && snapshot.controlMode === 'walk' && snapshot.actionAnim === 'none' && (
        <div className="pointer-events-auto mx-auto mb-2">
          <button
            type="button"
            onClick={onInteract}
            data-testid="interact-btn"
            className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#e9c97e] bg-[#0b1320]/94 px-5 py-2 text-sm font-semibold text-[#f8f3e8] shadow-xl hover:bg-[#1a2c4a] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Hand className="h-4 w-4 text-[#e9c97e]" />
            <span>{snapshot.nearPrompt}</span>
            <span className="hidden sm:inline font-mono-num text-xs text-[#e9c97e]">[E]</span>
          </button>
        </div>
      )}

      {/* BOTTOM CONTROLS: Left Virtual Joystick (mobile/touch friendly) + Right Quick Action Dock */}
      <div className="flex items-end justify-between gap-2">
        {/* Virtual Thumb Joystick */}
        <div
          className="pointer-events-auto relative h-24 w-24 sm:h-24 sm:w-24 rounded-full border border-[#d4af5f]/40 bg-[#0b1320]/65 flex items-center justify-center touch-none shrink-0"
          onPointerDown={handleJoyStart}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
          aria-label="Джойстик управления"
        >
          <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
          <div
            className="h-10 w-10 rounded-full bg-[#d4af5f] border-2 border-[#f8f3e8] shadow-md pointer-events-none"
            style={{
              transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)`,
            }}
          />
        </div>

        {/* Right Bottom Quick Action Dock (compact, non-occluding) */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {showGuards && (
            <div className="flex flex-wrap justify-end gap-1.5 rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/92 p-1.5">
              {(['follow', 'hold', 'perimeter', 'alert'] as GuardOrder[]).map((ord) => (
                <button
                  key={ord}
                  type="button"
                  onClick={() => onGuardOrder(ord)}
                  className={`min-h-[38px] rounded px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    snapshot.guardOrder === ord
                      ? 'bg-[#d4af5f] text-[#0b1320]'
                      : 'bg-white/5 text-[#f4efe4] hover:bg-white/15'
                  }`}
                >
                  {GUARD_LABELS[ord]}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {snapshot.controlMode === 'drive_self' && (
              <>
                <button
                  type="button"
                  onPointerDown={() => onTouchBrake(true)}
                  onPointerUp={() => onTouchBrake(false)}
                  onPointerCancel={() => onTouchBrake(false)}
                  className="flex h-11 items-center rounded-lg border border-[#e05252]/60 bg-[#4a1717]/92 px-3 text-xs font-bold text-[#f8f3e8] cursor-pointer whitespace-nowrap"
                >
                  Тормоз
                </button>
                <button
                  type="button"
                  onClick={onExitVehicle}
                  className="flex h-11 items-center gap-1 rounded-lg border border-[#d4af5f]/45 bg-[#0b1320]/92 px-3 text-xs font-semibold text-[#f8f3e8] cursor-pointer whitespace-nowrap"
                >
                  Выйти
                </button>
              </>
            )}

            {snapshot.controlMode === 'walk' && (
              <>
                {snapshot.zone === 'plane' && snapshot.planeFoodOnTable && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="eat-meal-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onEatMeal();
                    }}
                    aria-label="Поесть обед"
                    className="flex h-11 items-center gap-1.5 rounded-lg border border-[#e9c97e]/65 bg-[#2a2211]/92 px-2.5 sm:px-3 text-xs font-semibold text-[#f8f3e8] hover:bg-[#3d3117] cursor-pointer whitespace-nowrap"
                  >
                    <Utensils className="h-4 w-4 text-[#e9c97e]" />
                    <span className="hidden sm:inline">Обед</span>
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="show-badge-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onShowBadge();
                  }}
                  aria-label="Показать удостоверение ФСБ"
                  className="flex h-11 items-center gap-1.5 rounded-lg border border-[#c43a44]/65 bg-[#2b1014]/92 px-2.5 sm:px-3 text-xs font-semibold text-[#f8e6e8] hover:bg-[#41171e] cursor-pointer whitespace-nowrap"
                >
                  <BadgeCheck className="h-4 w-4 text-[#f0c766]" />
                  <span className="hidden sm:inline">Удост.</span>
                </button>
                {(snapshot.inventory.cigarettes ?? 0) > 0 && (snapshot.inventory.lighter ?? 0) > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="smoke-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSmoke();
                    }}
                    aria-label="Закурить сигарету"
                    className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d97736]/60 bg-[#2a190e]/92 px-2.5 sm:px-3 text-xs font-semibold text-[#f8e6d5] hover:bg-[#3f2515] cursor-pointer whitespace-nowrap"
                  >
                    <Flame className="h-4 w-4 text-[#f59e42]" />
                    <span className="hidden sm:inline">Курить</span>
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="drink-whiskey-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDrink('whiskey');
                  }}
                  aria-label="Выпить виски"
                  className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d4af5f]/40 bg-[#0b1320]/90 px-2.5 sm:px-3 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] cursor-pointer whitespace-nowrap"
                >
                  <Wine className="h-4 w-4 text-[#e5a54b]" />
                  <span className="hidden sm:inline">Виски</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowGuards((s) => !s)}
              className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/90 px-2.5 sm:px-3 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] cursor-pointer whitespace-nowrap"
            >
              <Shield className="h-4 w-4 text-[#e9c97e]" />
              <span className="hidden sm:inline">Охрана</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onOpenTablet(
                  snapshot.zone === 'plane' || snapshot.currentFlightDest !== 'home'
                    ? 'flight'
                    : 'garage',
                )
              }
              className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/90 px-2.5 sm:px-3 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] cursor-pointer whitespace-nowrap"
            >
              {snapshot.zone === 'plane' || snapshot.currentFlightDest !== 'home' ? (
                <>
                  <Plane className="h-4 w-4 text-[#8bc9ff]" />
                  <span>Рейс</span>
                </>
              ) : (
                <>
                  <Car className="h-4 w-4 text-[#e9c97e]" />
                  <span className="hidden sm:inline">{vehicle.name.split(' ')[0]}</span>
                  <span className="sm:hidden">Авто</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenTablet('map')}
              aria-label="Навигация и водитель"
              className="flex h-11 items-center gap-1.5 rounded-lg border border-[#d4af5f]/35 bg-[#0b1320]/90 px-2.5 sm:px-3 text-xs font-semibold text-[#f4efe4] hover:bg-[#172844] cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4 text-[#e9c97e]" />
              <span className="hidden sm:inline">Маршрут</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
