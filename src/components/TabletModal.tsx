import React, { useState } from 'react';
import {
  BadgeCheck,
  Car,
  Compass,
  Download,
  Eye,
  FileText,
  Plane,
  Shield,
  ShoppingBag,
  Smartphone,
  Utensils,
  X,
} from 'lucide-react';
import {
  CITY_LOCATIONS,
  DECREES,
  FLIGHT_DESTINATIONS,
  FSB_DEPARTMENTS,
  FSB_INSPECTIONS,
  SHOP_ITEMS,
  VEHICLES,
} from '../game/data';
import type {
  CityLocationId,
  FlightDestinationId,
  GameStateSnapshot,
  GuardOrder,
  PlayerRole,
  ShopItemId,
  TabletTab,
  VehicleId,
} from '../game/types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TabletModalProps {
  snapshot: GameStateSnapshot;
  initialTab?: TabletTab;
  onClose: () => void;
  onSelectRole: (role: PlayerRole) => void;
  onDrink: (kind: 'whiskey' | 'coffee') => void;
  onShowBadge: () => void;
  onEatMeal: () => void;
  onEnterFsb: () => void;
  onExitFsb: () => void;
  onEnterPanoramic: () => void;
  onExitPanoramic: () => void;
  onRunInspection: (id: string) => string;
  onTriggerDetention: () => void;
  onDetainTarget: (name: string, reason: string, location: string, method: 'personal' | 'dispatch') => void;
  onCallFsbSquad: () => void;
  onBuyItem: (id: ShopItemId) => void;
  onUseItem: (id: ShopItemId) => void;
  onSmoke: () => void;
  onEnterShop: () => void;
  onEnterBank: (bankId: 'alfa_bank' | 'tinkoff_bank') => void;
  onEnterBusiness: () => void;
  onDriveTo: (locId: CityLocationId) => void;
  onWalkTo: (locId: CityLocationId) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onEnterSelfDrive: () => void;
  onGuardOrder: (order: GuardOrder) => void;
  onGuardCount: (n: number) => void;
  onEscortCount: (n: number) => void;
  onToggleSiren: () => void;
  onSignDecree: (id: string) => void;
  onBoardPlane: () => void;
  onExitPlane: () => void;
  onStartFlight: (dest: FlightDestinationId) => void;
  onRequestLanding: () => void;
}

const TABS: { id: TabletTab; label: string; icon: React.ReactNode }[] = [
  { id: 'map', label: 'Карта и водитель', icon: <Compass className="h-4 w-4" /> },
  { id: 'fsb', label: 'ФСБ и КПЗ', icon: <BadgeCheck className="h-4 w-4" /> },
  { id: 'shop', label: 'Магазин / Вещи', icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'garage', label: 'Гараж и авто', icon: <Car className="h-4 w-4" /> },
  { id: 'guards', label: 'Охрана', icon: <Shield className="h-4 w-4" /> },
  { id: 'flight', label: 'Борт №1', icon: <Plane className="h-4 w-4" /> },
  { id: 'decrees', label: 'Указы', icon: <FileText className="h-4 w-4" /> },
  { id: 'apk', label: 'Android / APK', icon: <Smartphone className="h-4 w-4" /> },
];

export const TabletModal: React.FC<TabletModalProps> = ({
  snapshot,
  initialTab = 'map',
  onClose,
  onSelectRole,
  onDrink,
  onShowBadge,
  onEatMeal,
  onEnterFsb,
  onExitFsb,
  onEnterPanoramic,
  onExitPanoramic,
  onRunInspection,
  onTriggerDetention: _onTriggerDetention,
  onDetainTarget,
  onCallFsbSquad,
  onBuyItem,
  onUseItem,
  onSmoke,
  onEnterShop,
  onEnterBank,
  onEnterBusiness,
  onDriveTo,
  onWalkTo,
  onSelectVehicle,
  onEnterSelfDrive,
  onGuardOrder,
  onGuardCount,
  onEscortCount,
  onToggleSiren,
  onSignDecree,
  onBoardPlane,
  onExitPlane,
  onStartFlight,
  onRequestLanding,
}) => {
  const [tab, setTab] = useState<TabletTab>(initialTab);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={snapshot.role === 'fsb_chief' ? 'Планшет Начальника ФСБ' : 'Планшет Президента'}
        className="flex h-[90vh] max-h-[680px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#d4af5f]/45 bg-[#0c1626] text-[#f4efe4] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4af5f]/25 px-4 py-3 sm:px-6">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#f8f3e8]">
              {snapshot.role === 'fsb_chief' ? 'Планшет Начальника ФСБ' : 'Планшет Президента'}
            </h2>
            <p className="text-[11px] text-[#c7c2b7]">
              Рейтинг {Math.round(snapshot.stats.approval)}% · Бюджет {Math.round(snapshot.stats.budget)} млрд · Проверки {snapshot.inspectionsDone} · Задержания {snapshot.detentionsCount}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#d4af5f]/35 bg-[#08101c] p-0.5" role="group" aria-label="Смена роли">
              <button
                type="button"
                onClick={() => onSelectRole('president')}
                className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  snapshot.role === 'president'
                    ? 'bg-[#d4af5f] text-[#0b1320]'
                    : 'text-[#d9d4c9] hover:text-[#f8f3e8]'
                }`}
              >
                Президент
              </button>
              <button
                type="button"
                onClick={() => onSelectRole('fsb_chief')}
                className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  snapshot.role === 'fsb_chief'
                    ? 'bg-[#d4af5f] text-[#0b1320]'
                    : 'text-[#d9d4c9] hover:text-[#f8f3e8]'
                }`}
              >
                Начальник ФСБ
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть планшет"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#f4efe4] hover:bg-white/15 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable horizontal tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-[#08101c] px-3 py-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-[#d4af5f] text-[#0b1320]'
                  : 'text-[#d9d4c9] hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content body */}
        <div className="pres-scroll flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#f8f3e8]">
                    Водитель и перемещение по столице
                  </h3>
                  <p className="text-xs text-[#c7c2b7]">
                    Выберите любую точку города: водитель повезёт с кортежем и мигалками или перейдите сразу.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEnterSelfDrive}
                  className="min-h-[42px] rounded-lg border border-[#d4af5f]/60 bg-[#d4af5f]/15 px-4 py-2 text-xs font-bold text-[#e9c97e] hover:bg-[#d4af5f]/25 cursor-pointer whitespace-nowrap"
                >
                  Сесть за руль самому
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CITY_LOCATIONS.map((loc) => {
                  const isCurrent = snapshot.zone === 'city' && snapshot.currentCityLoc === loc.id;
                  return (
                    <div
                      key={loc.id}
                      className={`flex flex-col justify-between rounded-lg border p-4 ${
                        isCurrent
                          ? 'border-[#d4af5f] bg-[#16253d]'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-semibold text-[#f8f3e8]">{loc.name}</h4>
                          {isCurrent && (
                            <span className="text-[11px] font-medium text-[#e9c97e]">Вы здесь</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#c7c2b7] leading-relaxed">
                          {loc.description}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onDriveTo(loc.id)}
                          className="min-h-[40px] flex-1 rounded-lg bg-[#d4af5f] px-3 py-2 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer whitespace-nowrap"
                        >
                          С водителем и охраной
                        </button>
                        <button
                          type="button"
                          onClick={() => onWalkTo(loc.id)}
                          className="min-h-[40px] rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-[#f4efe4] hover:bg-white/12 cursor-pointer whitespace-nowrap"
                        >
                          Пешком
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'fsb' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#f8f3e8]">
                    Главное управление ФСБ России
                  </h3>
                  <p className="text-xs text-[#c7c2b7]">
                    Отделы, выездные проверки, задержания с показом удостоверения и личный вход в здание ГУ ФСБ.
                  </p>
                </div>
                <div className="font-mono-num text-xs text-[#e9c97e]">
                  Проверок: {snapshot.inspectionsDone} · Задержаний: {snapshot.detentionsCount}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {snapshot.inFsbInterior ? (
                  <button
                    type="button"
                    onClick={onExitFsb}
                    className="min-h-[42px] rounded-lg border border-white/25 bg-white/10 px-4 text-xs font-bold text-[#f8f3e8] hover:bg-white/20 cursor-pointer whitespace-nowrap"
                  >
                    Выйти из здания ГУ ФСБ
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onEnterFsb}
                    className="min-h-[42px] rounded-lg bg-[#d4af5f] px-4 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer whitespace-nowrap"
                  >
                    Войти в здание ГУ ФСБ
                  </button>
                )}
                <button
                  type="button"
                  onClick={onShowBadge}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#c43a44]/70 bg-[#3a1218] px-4 text-xs font-bold text-[#f8e6e8] hover:bg-[#521a22] cursor-pointer whitespace-nowrap"
                >
                  <BadgeCheck className="h-4 w-4 text-[#f0c766]" />
                  Показать удостоверение
                </button>
                <button
                  type="button"
                  onClick={() => onDetainTarget('А. Петров', 'Уклонение от проверки', 'Площадь ГУ ФСБ', 'personal')}
                  className="min-h-[42px] rounded-lg border border-[#d4af5f]/60 bg-[#2a2210] px-4 text-xs font-bold text-[#f4dfaa] hover:bg-[#3f3318] cursor-pointer whitespace-nowrap"
                >
                  Задержать лично с отделом
                </button>
                <button
                  type="button"
                  onClick={() => onDetainTarget('К. Орлов', 'Экономическое нарушение', 'Центр', 'dispatch')}
                  className="min-h-[42px] rounded-lg border border-[#5bb2ff]/55 bg-[#122b47] px-4 text-xs font-bold text-[#cbe6ff] hover:bg-[#193d64] cursor-pointer whitespace-nowrap"
                >
                  Отдел сам привезёт в КПЗ
                </button>
                <button
                  type="button"
                  onClick={onCallFsbSquad}
                  className="min-h-[42px] rounded-lg bg-[#1d4ed8] px-4 text-xs font-bold text-white hover:bg-[#2563eb] cursor-pointer whitespace-nowrap"
                >
                  Вызвать наряд ФСБ
                </button>
              </div>

              <div className="rounded-lg border border-[#c43a44]/40 bg-[#1e1215] p-3.5">
                <div className="text-xs font-bold text-[#f0c766] mb-2">
                  КПЗ ГУ ФСБ · В камерах: {snapshot.detainees.length}
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {snapshot.detainees.map((d) => (
                    <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-black/30 px-2.5 py-1.5 text-xs">
                      <div>
                        <strong className="text-[#f8f3e8]">{d.name}</strong>
                        <span className="text-[#c7c2b7]"> — {d.reason}</span>
                      </div>
                      <span className="text-[11px] text-[#e9c97e]">
                        {d.location} · {d.method === 'personal' ? 'Лично' : 'Отдел ФСБ'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {snapshot.lastInspectionReport && (
                <div className="rounded-lg border border-[#49b675]/45 bg-[#10261e] p-3 text-xs text-[#d6f5e3]">
                  <span className="font-bold text-[#6ee09a]">Последний рапорт: </span>
                  {snapshot.lastInspectionReport}
                </div>
              )}

              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#d4af5f]">
                  Действующие отделы
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {FSB_DEPARTMENTS.map((dept) => (
                    <div
                      key={dept.id}
                      className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5"
                    >
                      <h4 className="text-sm font-bold text-[#f8f3e8]">{dept.name}</h4>
                      <div className="mt-1 text-[11px] text-[#e9c97e]">
                        {dept.chief} · {dept.staffCount} сотр.
                      </div>
                      <p className="mt-1.5 text-xs text-[#c7c2b7] leading-snug">
                        {dept.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#d4af5f]">
                  Выездные проверки
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {FSB_INSPECTIONS.map((insp) => (
                    <div
                      key={insp.id}
                      className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3.5"
                    >
                      <div>
                        <h4 className="text-sm font-bold text-[#f8f3e8]">{insp.siteName}</h4>
                        <p className="mt-1 text-xs text-[#c7c2b7]">{insp.summary}</p>
                        <div className="mt-2 font-mono-num text-[11px] text-[#e9c97e]">
                          Охрана +{insp.securityDelta} · Бюджет{' '}
                          {insp.budgetDelta >= 0 ? `+${insp.budgetDelta}` : insp.budgetDelta} · Рейтинг +{insp.approvalDelta}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRunInspection(insp.id)}
                        className="mt-3 min-h-[38px] w-full rounded-lg bg-[#d4af5f] px-3 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
                      >
                        Провести проверку
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#f8f3e8]">
                    Магазин «24/7» и инвентарь
                  </h3>
                  <p className="text-xs text-[#c7c2b7]">
                    Покупайте сигареты, зажигалку, еду и аптечку. Чтобы закурить от первого лица (G), нужны сигареты и зажигалка.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={onSmoke} className="min-h-[40px] rounded-lg border border-[#d97736]/60 bg-[#2a190e] px-3 text-xs font-bold text-[#f5b47a] cursor-pointer">
                    Закурить (G)
                  </button>
                  <button type="button" onClick={onEnterShop} className="min-h-[40px] rounded-lg bg-[#2a8f4d] px-3 text-xs font-bold text-white cursor-pointer">
                    Войти в магазин
                  </button>
                  <button type="button" onClick={() => onEnterBank('alfa_bank')} className="min-h-[40px] rounded-lg bg-[#ef3124] px-3 text-xs font-bold text-white cursor-pointer">
                    Альфа-Банк
                  </button>
                  <button type="button" onClick={() => onEnterBank('tinkoff_bank')} className="min-h-[40px] rounded-lg bg-[#ffdd2d] px-3 text-xs font-bold text-[#1c1d21] cursor-pointer">
                    Тинькофф Банк
                  </button>
                  <button type="button" onClick={onEnterBusiness} className="min-h-[40px] rounded-lg border border-[#d4af5f]/50 bg-[#14233a] px-3 text-xs font-bold text-[#e9c97e] cursor-pointer">
                    Бизнес-центр
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SHOP_ITEMS.map((item) => {
                  const qty = snapshot.inventory[item.id] ?? 0;
                  return (
                    <div key={item.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#f8f3e8]">{item.name}</h4>
                          <span className="font-mono-num text-xs text-[#e9c97e]">{item.price} млрд</span>
                        </div>
                        <p className="mt-1 text-xs text-[#c7c2b7]">{item.description}</p>
                        <div className="mt-1.5 text-[11px] text-[#6ee09a]">{item.effectLabel} · В инвентаре: {qty}</div>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button type="button" onClick={() => onBuyItem(item.id)} className="min-h-[38px] flex-1 rounded-lg bg-[#d4af5f] text-xs font-bold text-[#0b1320] cursor-pointer">
                          Купить
                        </button>
                        {qty > 0 && item.consumable && (
                          <button type="button" onClick={() => onUseItem(item.id)} className="min-h-[38px] rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-[#f4efe4] cursor-pointer">
                            Исп.
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'garage' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#f8f3e8]">
                  {snapshot.role === 'fsb_chief' ? 'Служебный гараж ФСБ' : 'Гараж и кортеж'}
                </h3>
                <p className="text-xs text-[#c7c2b7]">
                  Выбирайте машину: катайтесь лично за рулём или отправляйтесь на заднем сиденье с водителем и джипами сопровождения.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VEHICLES.map((v) => {
                  const active = snapshot.selectedVehicle === v.id;
                  return (
                    <div
                      key={v.id}
                      className={`rounded-lg border p-4 ${
                        active
                          ? 'border-[#d4af5f] bg-[#16253d]'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#d4af5f]">{v.classLabel}</div>
                          <h4 className="text-base font-bold text-[#f8f3e8]">{v.name}</h4>
                        </div>
                        <div className="text-right font-mono-num text-xs text-[#c7c2b7]">
                          <div>{Math.round(v.maxSpeed * 3.6)} км/ч</div>
                          <div>Броня {v.armor}%</div>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-[#c7c2b7] leading-relaxed">{v.description}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectVehicle(v.id)}
                          className={`min-h-[40px] flex-1 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-[#2a3f63] text-[#e9c97e]'
                              : 'bg-[#d4af5f] text-[#0b1320] hover:bg-[#e9c97e]'
                          }`}
                        >
                          {active ? 'Подана у входа' : 'Выбрать машину'}
                        </button>
                        {active && (
                          <button
                            type="button"
                            onClick={onEnterSelfDrive}
                            className="min-h-[40px] rounded-lg border border-[#d4af5f] px-3 py-2 text-xs font-bold text-[#e9c97e] hover:bg-[#d4af5f]/15 cursor-pointer whitespace-nowrap"
                          >
                            Ехать самому
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'guards' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#f8f3e8]">
                    {snapshot.role === 'fsb_chief'
                      ? 'Командный центр ФСБ (активная роль)'
                      : 'Управление личной охраной'}
                  </h3>
                  <p className="text-xs text-[#c7c2b7]">
                    {snapshot.role === 'fsb_chief'
                      ? 'Вы — Начальник ФСБ: носите служебное удостоверение, командуете отделами и эскортом.'
                      : 'Охрана физически ходит за вами, меняет строй и сопровождает кортеж на дорогах.'}
                  </p>
                </div>
                {snapshot.role === 'fsb_chief' && (
                  <button
                    type="button"
                    onClick={() => {
                      onGuardOrder('alert');
                      onGuardCount(4);
                      onEscortCount(2);
                    }}
                    className="min-h-[40px] rounded-lg bg-[#d4af5f] px-4 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer whitespace-nowrap"
                  >
                    Полный кортеж (4 + 2)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(
                  [
                    ['follow', 'Сопровождение', 'Идут плотным строем рядом'],
                    ['hold', 'Охранять точку', 'Остаются на текущей позиции'],
                    ['perimeter', 'Круговой периметр', 'Окружают вас защитным кольцом'],
                    ['alert', 'Боевая тревога', 'Быстрый строй и спецсигналы'],
                  ] as [GuardOrder, string, string][]
                ).map(([ord, title, desc]) => (
                  <button
                    key={ord}
                    type="button"
                    onClick={() => onGuardOrder(ord)}
                    className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      snapshot.guardOrder === ord
                        ? 'border-[#d4af5f] bg-[#1a2c48] text-[#f8f3e8]'
                        : 'border-white/10 bg-white/[0.03] text-[#d9d4c9] hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#e9c97e]">{title}</div>
                    <div className="mt-1 text-[11px] text-[#c7c2b7] leading-snug">{desc}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-white/10 pt-4">
                <div>
                  <div className="text-xs text-[#c7c2b7] mb-2">
                    Телохранители рядом: <span className="font-mono-num font-bold text-[#f8f3e8]">{snapshot.guardCount}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onGuardCount(n)}
                        className={`min-h-[40px] flex-1 rounded font-mono-num text-xs font-bold cursor-pointer ${
                          snapshot.guardCount === n
                            ? 'bg-[#d4af5f] text-[#0b1320]'
                            : 'bg-white/10 text-[#f4efe4]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#c7c2b7] mb-2">
                    Джипы кортежа: <span className="font-mono-num font-bold text-[#f8f3e8]">{snapshot.escortSUVs}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onEscortCount(n)}
                        className={`min-h-[40px] flex-1 rounded font-mono-num text-xs font-bold cursor-pointer ${
                          snapshot.escortSUVs === n
                            ? 'bg-[#d4af5f] text-[#0b1320]'
                            : 'bg-white/10 text-[#f4efe4]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#c7c2b7] mb-2">Спецсигналы и маячки</div>
                  <button
                    type="button"
                    onClick={onToggleSiren}
                    className={`min-h-[40px] w-full rounded-lg border px-4 text-xs font-bold cursor-pointer ${
                      snapshot.sirenActive
                        ? 'border-[#5bb2ff] bg-[#18385c] text-[#9ed0ff]'
                        : 'border-white/20 bg-white/5 text-[#d9d4c9]'
                    }`}
                  >
                    {snapshot.sirenActive ? 'Включены (Синий / Красный)' : 'Выключены'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'flight' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#f8f3e8]">
                    Самолёт Борт №1 и мировые переговоры
                  </h3>
                  <p className="text-xs text-[#c7c2b7]">
                    Поднимайтесь по реалистичному 11-ступенчатому трапу в салон, заказывайте еду у стюарда с подачей на стол, а в каждом из 6 городов мира заходите на 360° панорамный этаж небоскрёба!
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {snapshot.currentFlightDest !== 'home' && snapshot.zone === 'city' && (
                    snapshot.inPanoramic ? (
                      <button
                        type="button"
                        onClick={onExitPanoramic}
                        className="min-h-[42px] rounded-lg border border-white/25 bg-white/10 px-3.5 text-xs font-bold text-[#f4efe4] cursor-pointer whitespace-nowrap"
                      >
                        Спуститься на площадь
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onEnterPanoramic}
                        className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#e9c97e]/65 bg-[#1b2c44] px-3.5 text-xs font-bold text-[#e9c97e] hover:bg-[#243a5a] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="h-4 w-4" />
                        Панорамный этаж
                      </button>
                    )
                  )}
                  {snapshot.zone === 'plane' && snapshot.planeFoodOnTable && (
                    <button
                      type="button"
                      onClick={onEatMeal}
                      className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#e9c97e] px-3.5 text-xs font-bold text-[#0b1320] cursor-pointer whitespace-nowrap"
                    >
                      <Utensils className="h-4 w-4" />
                      Есть обед
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDrink('whiskey')}
                    className="min-h-[42px] rounded-lg border border-[#e5a54b]/55 bg-[#2a1d11] px-3.5 text-xs font-bold text-[#f5c77e] hover:bg-[#3b2917] cursor-pointer whitespace-nowrap"
                  >
                    Виски ({snapshot.whiskeyCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => onDrink('coffee')}
                    className="min-h-[42px] rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-[#f4efe4] hover:bg-white/15 cursor-pointer whitespace-nowrap"
                  >
                    Кофе
                  </button>
                  {snapshot.zone === 'city' ? (
                    <button
                      type="button"
                      onClick={onBoardPlane}
                      className="min-h-[42px] rounded-lg bg-[#5bb2ff] px-4 text-xs font-bold text-[#0b1320] hover:bg-[#82c6ff] cursor-pointer whitespace-nowrap"
                    >
                      Подняться по трапу
                    </button>
                  ) : snapshot.flightPhase !== 'parked' ? (
                    <button
                      type="button"
                      onClick={onRequestLanding}
                      className="min-h-[42px] rounded-lg bg-[#e9c97e] px-4 text-xs font-bold text-[#0b1320] cursor-pointer whitespace-nowrap"
                    >
                      Запросить посадку
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onExitPlane}
                      className="min-h-[42px] rounded-lg border border-white/25 bg-white/10 px-4 text-xs font-semibold text-[#f4efe4] cursor-pointer whitespace-nowrap"
                    >
                      Спуститься в город
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {FLIGHT_DESTINATIONS.map((dest) => {
                  const done = snapshot.completedSummits.includes(dest.id);
                  const active = snapshot.targetFlightDest === dest.id && snapshot.flightPhase !== 'parked';
                  return (
                    <div
                      key={dest.id}
                      className={`rounded-lg border p-4 ${
                        active
                          ? 'border-[#5bb2ff] bg-[#132944]'
                          : done
                            ? 'border-[#49b675]/45 bg-[#10261e]'
                            : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#8bc9ff]">
                            {dest.country} · <span className="font-mono-num">{dest.distanceKm} км</span>
                          </div>
                          <h4 className="text-base font-bold text-[#f8f3e8]">{dest.city}</h4>
                        </div>
                        {done && (
                          <span className="text-[11px] font-semibold text-[#6ee09a]">
                            Договор есть
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#d9d4c9]">{dest.summitTitle}</p>
                      <p className="mt-1 text-[11px] text-[#a9a499]">{dest.leaderName} · {dest.leaderRole}</p>
                      <button
                        type="button"
                        onClick={() => onStartFlight(dest.id)}
                        className="mt-3 min-h-[40px] w-full rounded-lg bg-[#d4af5f] px-3 py-2 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
                      >
                        {active ? 'Уже летим сюда' : `Вылететь в ${dest.city}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'decrees' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#f8f3e8]">
                  {snapshot.role === 'fsb_chief' ? 'Указы и распоряжения (полный доступ)' : 'Государственные указы'}
                </h3>
                <p className="text-xs text-[#c7c2b7]">
                  Доступ открыт обеим ролям: каждый подписанный указ напрямую влияет на рейтинг, бюджет, безопасность и дипломатию.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DECREES.map((d) => {
                  const signed = snapshot.signedDecreeIds.includes(d.id);
                  return (
                    <div
                      key={d.id}
                      className={`flex flex-col justify-between rounded-lg border p-4 ${
                        signed
                          ? 'border-[#49b675]/40 bg-[#10241d]'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div>
                        <div className="text-[11px] text-[#d4af5f]">{d.category}</div>
                        <h4 className="text-sm font-bold text-[#f8f3e8]">{d.title}</h4>
                        <p className="mt-1 text-xs text-[#c7c2b7]">{d.summary}</p>
                        <div className="mt-2 font-mono-num text-[11px] text-[#e9c97e]">
                          Рейтинг {d.approval >= 0 ? `+${d.approval}` : d.approval} · Бюджет{' '}
                          {d.budget >= 0 ? `+${d.budget}` : d.budget} · Охрана{' '}
                          {d.security >= 0 ? `+${d.security}` : d.security} · Дипл.{' '}
                          {d.diplomacy >= 0 ? `+${d.diplomacy}` : d.diplomacy}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={signed}
                        onClick={() => onSignDecree(d.id)}
                        className={`mt-3 min-h-[40px] w-full rounded-lg px-3 py-2 text-xs font-bold ${
                          signed
                            ? 'bg-white/10 text-[#6ee09a] cursor-default'
                            : 'bg-[#d4af5f] text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer'
                        }`}
                      >
                        {signed ? 'Подписано' : 'Подписать указ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'apk' && (
            <div className="space-y-4 max-w-2xl">
              <h3 className="text-base font-bold text-[#f8f3e8]">
                Установка на Android и сборка APK
              </h3>
              <p className="text-xs sm:text-sm text-[#c7c2b7] leading-relaxed">
                Эта игра собрана как полноценное полноэкранное Android-приложение (PWA) с сенсорным управлением и офлайн-кэшем. Прямо сейчас вы можете установить её на рабочий стол телефона как обычное приложение — или упаковать исходный код в установочный файл <span className="font-mono-num text-[#e9c97e]">.apk</span>.
              </p>

              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="flex min-h-[46px] items-center gap-2 rounded-lg bg-[#d4af5f] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Установить игру на Android прямо сейчас
                </button>
              )}

              <div className="space-y-3 border-t border-white/10 pt-4 text-xs sm:text-sm text-[#d9d4c9]">
                <div>
                  <div className="font-bold text-[#e9c97e]">Способ 1 — Без компьютера (напрямую на телефоне)</div>
                  <p className="mt-1 text-[#c7c2b7]">
                    Откройте эту ссылку в Google Chrome на Android → нажмите меню (⋮) → «Добавить на главный экран» / «Установить приложение». Игра откроется в полноэкранном режиме без рамок браузера.
                  </p>
                </div>
                <div>
                  <div className="font-bold text-[#e9c97e]">Способ 2 — Сборка настоящего .apk через PWABuilder</div>
                  <p className="mt-1 text-[#c7c2b7]">
                    Вставьте опубликованную ссылку игры на сайте pwabuilder.com → нажмите Package for Stores → Android → скачайте готовый подписанный APK для установки на любой смартфон.
                  </p>
                </div>
                <div>
                  <div className="font-bold text-[#e9c97e]">Способ 3 — Локально через Capacitor</div>
                  <div className="mt-2 rounded-lg border border-white/10 bg-black/40 p-3 font-mono-num text-[11px] text-[#e9c97e] leading-relaxed">
                    npm run build<br />
                    npm install @capacitor/core @capacitor/cli @capacitor/android<br />
                    npx cap init &quot;Президент №1&quot; com.president.game --web-dir=dist<br />
                    npx cap add android && npx cap open android
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
