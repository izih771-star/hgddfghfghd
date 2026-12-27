import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  BANK_SPECS,
  BUSINESS_OFFICES,
  DECREES,
  FLIGHT_DESTINATIONS,
  FSB_DEPARTMENTS,
  FSB_INSPECTIONS,
  POLICE_DIALOGUES,
  SHOP_ITEMS,
  STEWARD_OPTIONS,
  getFlightDestination,
  roleAddress,
} from '../game/data';
import type { ActiveModal, FlightDestinationId, GameStateSnapshot, ShopItemId } from '../game/types';

interface InteractionModalProps {
  modal: ActiveModal;
  snapshot: GameStateSnapshot;
  onClose: () => void;
  onDrink: (kind: 'whiskey' | 'coffee') => void;
  onSmoke: () => void;
  onShowBadge: () => void;
  onEatMeal: () => void;
  onStewardDeliver: (energyDelta: number, approvalDelta: number, reply: string) => void;
  onRunInspection: (id: string) => string;
  onTriggerDetention: () => void;
  onDetainTarget: (name: string, reason: string, location: string, method: 'personal' | 'dispatch') => void;
  onCallFsbSquad: (postId?: 'police_post_north' | 'police_post_west') => void;
  onPoliceChoice: (postId: 'police_post_north' | 'police_post_west', choiceId: string) => string;
  onPoliceShowBadge: (postId: 'police_post_north' | 'police_post_west') => string;
  onBuyItem: (id: ShopItemId) => void;
  onUseItem: (id: ShopItemId) => void;
  onBankAction: (bankId: 'alfa_bank' | 'tinkoff_bank', direction: 'deposit' | 'withdraw', amount: number) => void;
  onAuditBank: (bankId: 'alfa_bank' | 'tinkoff_bank') => string;
  onOfficeAction: (officeId: string) => string;
  onEnterFsb: () => void;
  onExitFsb: () => void;
  onExitInterior: () => void;
  onEnterPanoramic: () => void;
  onExitPanoramic: () => void;
  onStartFlight: (dest: FlightDestinationId) => void;
  onRequestLanding: () => void;
  onExitPlane: () => void;
  onStewardService: (energyDelta: number, approvalDelta: number, reply: string) => void;
  onNegotiate: (destId: FlightDestinationId, choiceId: string) => string;
  onSignDecree: (id: string) => void;
  onQuickAction: (
    kind: 'press' | 'parliament' | 'security' | 'business',
    delta: { approval?: number; budget?: number; security?: number; diplomacy?: number; energy?: number },
    toastText: string,
  ) => void;
}

export const InteractionModal: React.FC<InteractionModalProps> = ({
  modal,
  snapshot,
  onClose,
  onDrink,
  onSmoke,
  onShowBadge,
  onEatMeal,
  onStewardDeliver,
  onRunInspection,
  onTriggerDetention,
  onDetainTarget,
  onCallFsbSquad,
  onPoliceChoice,
  onPoliceShowBadge,
  onBuyItem,
  onUseItem,
  onBankAction,
  onAuditBank,
  onOfficeAction,
  onEnterFsb,
  onExitFsb,
  onExitInterior,
  onEnterPanoramic,
  onExitPanoramic,
  onStartFlight,
  onRequestLanding,
  onExitPlane,
  onStewardService,
  onNegotiate,
  onSignDecree,
  onQuickAction,
}) => {
  const [replyText, setReplyText] = useState<string | null>(null);

  if (modal.type === 'none' || modal.type === 'tablet') return null;

  const activeDest = getFlightDestination(
    snapshot.flightPhase === 'parked' ? snapshot.currentFlightDest : snapshot.targetFlightDest,
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#d4af5f]/45 bg-[#0c1626] text-[#f4efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#d4af5f]/25 px-5 py-3.5">
          <h2 className="font-display text-xl font-bold text-[#f8f3e8]">
            {modal.type === 'captain' && 'Кабина пилотов · Капитан'}
            {modal.type === 'steward' && 'Бортпроводник · Сервис'}
            {modal.type === 'negotiation' && `Переговоры · ${activeDest.city}`}
            {modal.type === 'decree' && 'Белый дом · Указы и документы'}
            {modal.type === 'press' && 'Пресс-центр · Прямой эфир'}
            {modal.type === 'parliament' && 'Трибуна Парламента'}
            {modal.type === 'security' && 'Главное управление ФСБ'}
            {modal.type === 'fsb_dept' && 'ГУ ФСБ · Отделы, проверки и КПЗ'}
            {modal.type === 'panoramic' && `Панорамный этаж · ${activeDest.city}`}
            {modal.type === 'business' && 'Бизнес-центр · Инвесторы'}
            {modal.type === 'police_stop' && 'Пост ДПС · Остановка инспектором'}
            {modal.type === 'shop' && 'Магазин «24/7 Гастроном»'}
            {modal.type === 'bank' && (modal.bankId === 'tinkoff_bank' ? 'Тинькофф Банк' : 'Альфа-Банк')}
            {modal.type === 'office' &&
              (() => {
                const off = BUSINESS_OFFICES.find((o) => o.id === modal.officeId);
                return off ? `Кабинет ${off.number} · ${off.title}` : 'Бизнес-центр · Кабинет';
              })()}
          </h2>
          <button
            type="button"
            onClick={() => {
              setReplyText(null);
              onClose();
            }}
            aria-label="Закрыть окно"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#f4efe4] hover:bg-white/15 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="pres-scroll flex-1 overflow-y-auto p-5 space-y-4">
          {replyText && (
            <div className="rounded-lg border border-[#d4af5f]/40 bg-[#172740] p-3.5 text-sm text-[#f8f3e8]">
              {replyText}
            </div>
          )}

          {modal.type === 'captain' && (
            <>
              <p className="text-sm text-[#d9d4c9]">
                «{roleAddress(snapshot.role, true)}, все четыре двигателя Борта №1 в норме. Выберите город назначения для взлёта или запросите посадку.»
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-[#8bc9ff] font-mono-num">
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  Высота: {snapshot.altitudeMeters} м
                </div>
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  Скорость: {snapshot.airspeedKmh} км/ч
                </div>
              </div>
              {snapshot.flightPhase !== 'parked' && (
                <button
                  type="button"
                  onClick={onRequestLanding}
                  className="min-h-[44px] w-full rounded-lg bg-[#e9c97e] px-4 text-sm font-bold text-[#0b1320] cursor-pointer"
                >
                  Начать снижение и посадку
                </button>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {FLIGHT_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => onStartFlight(dest.id)}
                    className="rounded-lg border border-[#5bb2ff]/35 bg-[#12263f] p-3 text-left hover:bg-[#193556] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#f8f3e8]">{dest.city}</div>
                    <div className="text-[11px] text-[#8bc9ff]">
                      {dest.country} · {dest.distanceKm} км
                    </div>
                  </button>
                ))}
              </div>
              {snapshot.flightPhase === 'parked' && (
                <button
                  type="button"
                  onClick={onExitPlane}
                  className="min-h-[42px] w-full rounded-lg border border-white/20 bg-white/5 text-xs font-semibold text-[#f4efe4] cursor-pointer"
                >
                  Сойти по трапу в аэропорт
                </button>
              )}
            </>
          )}

          {modal.type === 'steward' && (
            <>
              <p className="text-sm text-[#d9d4c9]">
                «Добро пожаловать в салон, {snapshot.role === 'fsb_chief' ? 'товарищ Начальник ФСБ' : 'господин президент'}. Подать напитки в руки или принести горячий обед прямо на стол?»
              </p>
              {snapshot.planeFoodOnTable && (
                <button
                  type="button"
                  onClick={onEatMeal}
                  className="min-h-[44px] w-full rounded-lg bg-[#e9c97e] px-4 text-sm font-bold text-[#0b1320] hover:bg-[#f5d98e] cursor-pointer"
                >
                  Поесть сейчас (анимация вилкой)
                </button>
              )}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onDrink('whiskey')}
                  className="rounded-lg border border-[#e5a54b]/60 bg-[#2a1d11] p-3.5 text-left hover:bg-[#3a2817] cursor-pointer"
                >
                  <div className="text-sm font-bold text-[#f5c77e]">Налить виски со льдом</div>
                  <div className="mt-1 text-xs text-[#d6be9c]">Хрустальный стакан прямо перед камерой</div>
                  <div className="mt-2 font-mono-num text-[11px] text-[#e5a54b]">Расслабление · +10 Силы · +2 Рейтинг</div>
                </button>
                <button
                  type="button"
                  onClick={() => onDrink('coffee')}
                  className="rounded-lg border border-[#d4af5f]/45 bg-[#1b2434] p-3.5 text-left hover:bg-[#243046] cursor-pointer"
                >
                  <div className="text-sm font-bold text-[#e9c97e]">Двойной эспрессо</div>
                  <div className="mt-1 text-xs text-[#c7c2b7]">Фарфоровая чашка с анимацией · бодрость</div>
                  <div className="mt-2 font-mono-num text-[11px] text-[#6ee09a]">+18 Силы · Бодрость</div>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STEWARD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.id === 'dinner' || opt.id === 'espresso') {
                        onStewardDeliver(opt.energyDelta, opt.approvalDelta, opt.reply);
                      } else {
                        onStewardService(opt.energyDelta, opt.approvalDelta, opt.reply);
                        setReplyText(opt.reply);
                      }
                    }}
                    className="rounded-lg border border-[#d4af5f]/35 bg-white/[0.04] p-3.5 text-left hover:bg-white/[0.09] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#e9c97e]">{opt.name}</div>
                    <div className="mt-1 text-xs text-[#c7c2b7]">
                      {opt.id === 'dinner' || opt.id === 'espresso'
                        ? 'Стюард принесёт серебряный поднос и поставит на стол'
                        : opt.description}
                    </div>
                    <div className="mt-2 font-mono-num text-[11px] text-[#6ee09a]">
                      Силы +{opt.energyDelta}
                      {opt.approvalDelta > 0 ? ` · Рейтинг +${opt.approvalDelta}` : ''}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {modal.type === 'negotiation' && (
            <>
              <div className="text-xs text-[#d4af5f]">
                {activeDest.leaderName} · {activeDest.leaderRole}
                {snapshot.role === 'fsb_chief' && ' · Вы выступаете как Начальник ФСБ (протокол безопасности)'}
              </div>
              <p className="text-sm text-[#d9d4c9] leading-relaxed">{activeDest.briefing}</p>
              <div className="space-y-2.5">
                {activeDest.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      const reply = onNegotiate(activeDest.id, ch.id);
                      setReplyText(reply);
                    }}
                    className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#f8f3e8]">{ch.label}</div>
                    <div className="mt-1 font-mono-num text-xs text-[#e9c97e]">{ch.effectText}</div>
                  </button>
                ))}
              </div>
            </>
          )}

          {modal.type === 'decree' && (
            <div className="space-y-2.5">
              {DECREES.map((d) => {
                const signed = snapshot.signedDecreeIds.includes(d.id);
                return (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3"
                  >
                    <div className="max-w-md">
                      <div className="text-sm font-bold text-[#f8f3e8]">{d.title}</div>
                      <div className="text-xs text-[#c7c2b7]">{d.summary}</div>
                    </div>
                    <button
                      type="button"
                      disabled={signed}
                      onClick={() => onSignDecree(d.id)}
                      className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold ${
                        signed
                          ? 'bg-white/10 text-[#6ee09a]'
                          : 'bg-[#d4af5f] text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer'
                      }`}
                    >
                      {signed ? 'Подписан' : 'Подписать'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal.type === 'press' && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#d9d4c9]">Камеры включены. О чём вы объявите стране в прямом эфире?</p>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('press', { approval: 8, energy: -8 }, 'Яркое выступление! Рейтинг одобрения вырос.');
                  setReplyText('Журналисты аплодируют. Телезрители высоко оценили открытость.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Рассказать о социальных гарантиях</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+8 Рейтинг · -8 Силы</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('press', { diplomacy: 8, approval: 3, energy: -6 }, 'Мирная речь поддержана за рубежом.');
                  setReplyText('Зарубежные агентства цитируют вашу речь на первых полосах.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Сделать международное заявление</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+8 Дипломатия · +3 Рейтинг</div>
              </button>
            </div>
          )}

          {modal.type === 'parliament' && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#d9d4c9]">Депутаты ждут вашей инициативы перед голосованием.</p>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('parliament', { budget: 35, approval: -3, energy: -10 }, 'Принят бюджетный пакет: казна пополнена.');
                  setReplyText('Законопроект поддержан большинством голосов.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Утвердить профицитный бюджет</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+35 млрд Бюджет · -3 Рейтинг</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('parliament', { approval: 7, security: 5, budget: -18 }, 'Реформа одобрена палатой.');
                  setReplyText('Закон принят единогласно, граждане поддерживают курс.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Закон о поддержке регионов</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+7 Рейтинг · +5 Охрана · -18 млрд</div>
              </button>
            </div>
          )}

          {modal.type === 'security' && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#d9d4c9]">
                {snapshot.role === 'fsb_chief'
                  ? 'Главное управление ФСБ в вашем прямом подчинении. Войдите внутрь, отдайте приказ по проверкам или задержанию.'
                  : 'Начальник ФСБ приглашает вас в здание управления для доклада и проверок.'}
              </p>
              <button
                type="button"
                onClick={onEnterFsb}
                className="min-h-[44px] w-full rounded-lg bg-[#d4af5f] px-4 text-sm font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
              >
                Войти в здание ГУ ФСБ
              </button>
              <button
                type="button"
                onClick={onTriggerDetention}
                className="w-full rounded-lg border border-[#c43a44]/60 bg-[#3a1218] p-3.5 text-left hover:bg-[#521a22] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8e6e8]">Команда на задержание («Альфа»)</div>
                <div className="text-xs text-[#e0b8bc]">Офицер подходит, показывает удостоверение и уводит задержанного</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('security', { security: 14, budget: -15 }, 'Протокол ФСБ усилен до максимума.');
                  setReplyText('Оперативные группы переведены на усиленное дежурство.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Провести учения охраны и эвакуации</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+14 Безопасность · -15 млрд</div>
              </button>
            </div>
          )}

          {modal.type === 'fsb_dept' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onShowBadge}
                  className="min-h-[40px] rounded-lg border border-[#c43a44]/70 bg-[#3a1218] px-4 text-xs font-bold text-[#f8e6e8] hover:bg-[#521a22] cursor-pointer"
                >
                  Показать удостоверение
                </button>
                <button
                  type="button"
                  onClick={() => onDetainTarget('А. Петров', 'Подделка пропуска и уклонение от досмотра', 'ГУ ФСБ', 'personal')}
                  className="min-h-[40px] rounded-lg border border-[#d4af5f]/60 bg-[#2a2210] px-4 text-xs font-bold text-[#f4dfaa] hover:bg-[#3f3318] cursor-pointer"
                >
                  Задержать лично с отделом
                </button>
                <button
                  type="button"
                  onClick={() => onDetainTarget('К. Орлов', 'Экономическое нарушение', 'Центральный округ', 'dispatch')}
                  className="min-h-[40px] rounded-lg border border-[#5bb2ff]/55 bg-[#122b47] px-4 text-xs font-bold text-[#cbe6ff] hover:bg-[#193d64] cursor-pointer"
                >
                  Отдел сам привезёт в КПЗ
                </button>
                <button
                  type="button"
                  onClick={() => onCallFsbSquad()}
                  className="min-h-[40px] rounded-lg bg-[#1d4ed8] px-4 text-xs font-bold text-white hover:bg-[#2563eb] cursor-pointer"
                >
                  Вызвать наряд ФСБ
                </button>
                <button
                  type="button"
                  onClick={onExitFsb}
                  className="min-h-[40px] rounded-lg border border-white/20 bg-white/10 px-4 text-xs font-semibold text-[#f4efe4] cursor-pointer"
                >
                  Выйти на улицу
                </button>
              </div>
              <div className="rounded-lg border border-[#c43a44]/40 bg-[#1e1215] p-3">
                <div className="text-xs font-bold text-[#f0c766] mb-2">
                  КПЗ ГУ ФСБ · Задержанных: {snapshot.detainees.length}
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {snapshot.detainees.map((d) => (
                    <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-black/30 px-2.5 py-1.5 text-xs">
                      <div>
                        <span className="font-bold text-[#f8f3e8]">{d.name}</span>
                        <span className="text-[#c7c2b7]"> — {d.reason}</span>
                      </div>
                      <span className="text-[11px] text-[#e9c97e]">
                        {d.location} · {d.method === 'personal' ? 'Лично' : 'Наряд ФСБ'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {FSB_DEPARTMENTS.map((dept) => (
                  <div key={dept.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                    <div className="text-xs font-bold text-[#f8f3e8]">{dept.name}</div>
                    <div className="mt-1 text-[11px] text-[#e9c97e]">{dept.chief}</div>
                    <div className="mt-1 text-[11px] text-[#c7c2b7]">{dept.staffCount} сотрудников</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#d4af5f]">
                  Запустить проверку объекта
                </div>
                {FSB_INSPECTIONS.map((insp) => (
                  <button
                    key={insp.id}
                    type="button"
                    onClick={() => {
                      const report = onRunInspection(insp.id);
                      if (report) setReplyText(report);
                    }}
                    className="w-full rounded-lg border border-[#d4af5f]/35 bg-[#14233a] p-3 text-left hover:bg-[#1c3252] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#f8f3e8]">{insp.siteName}</div>
                    <div className="mt-0.5 text-xs text-[#c7c2b7]">{insp.summary}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {modal.type === 'panoramic' && (
            <div className="space-y-3">
              <p className="text-sm text-[#d9d4c9]">
                Панорамный зал 360° с видом на небоскрёбы и главную достопримечательность города {activeDest.city}.
              </p>
              {snapshot.inPanoramic ? (
                <button
                  type="button"
                  onClick={onExitPanoramic}
                  className="min-h-[44px] w-full rounded-lg bg-[#d4af5f] px-4 text-sm font-bold text-[#0b1320] cursor-pointer"
                >
                  Спуститься на площадь
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onEnterPanoramic}
                  className="min-h-[44px] w-full rounded-lg bg-[#d4af5f] px-4 text-sm font-bold text-[#0b1320] cursor-pointer"
                >
                  Подняться на панорамный этаж
                </button>
              )}
            </div>
          )}

          {modal.type === 'business' && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#d9d4c9]">Крупные инвесторы предлагают проекты для роста экономики.</p>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('business', { budget: 48, diplomacy: 4, energy: -8 }, 'Подписаны новые инвестконтракты!');
                  setReplyText('Фонды перевели первый транш в национальный резерв.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Одобрить технопарк и экспорт</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+48 млрд Бюджет · +4 Дипломатия</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAction('business', { approval: 6, budget: 22, energy: -6 }, 'Созданы новые рабочие места для молодёжи.');
                  setReplyText('Деловое сообщество высоко оценило стабильность правил.');
                }}
                className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-4 text-left hover:bg-[#1c3252] cursor-pointer"
              >
                <div className="text-sm font-bold text-[#f8f3e8]">Поддержать малый и средний бизнес</div>
                <div className="text-xs font-mono-num text-[#e9c97e]">+22 млрд Бюджет · +6 Рейтинг</div>
              </button>
            </div>
          )}
          {modal.type === 'police_stop' && (() => {
            const postId = modal.policePostId ?? 'police_post_north';
            return (
              <div className="space-y-3" data-testid="police-stop-dialog">
                <p className="text-sm text-[#d9d4c9]">
                  Инспектор ДПС поднял жезл: «Здравствуйте! Проводится проверка документов на посту. Как ответите?»
                </p>
                <div className="space-y-2">
                  {POLICE_DIALOGUES.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setReplyText(onPoliceChoice(postId, ch.id))}
                      className="w-full rounded-lg border border-[#d4af5f]/40 bg-[#14233a] p-3.5 text-left hover:bg-[#1c3252] cursor-pointer"
                    >
                      <div className="text-sm font-bold text-[#f8f3e8]">{ch.label}</div>
                      <div className="mt-1 text-xs text-[#e9c97e]">{ch.hint}</div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    data-testid="police-show-badge-btn"
                    onClick={() => setReplyText(onPoliceShowBadge(postId))}
                    className="min-h-[44px] rounded-lg border border-[#c43a44]/80 bg-[#3a1218] px-4 text-xs font-bold text-[#f8e6e8] hover:bg-[#521a22] cursor-pointer"
                  >
                    Просто показать удостоверение
                  </button>
                  <button
                    type="button"
                    data-testid="police-call-fsb-btn"
                    onClick={() => onCallFsbSquad(postId)}
                    className="min-h-[44px] rounded-lg bg-[#1d4ed8] px-4 text-xs font-bold text-white hover:bg-[#2563eb] cursor-pointer"
                  >
                    Вызвать наряд ФСБ (разрулит)
                  </button>
                </div>
              </div>
            );
          })()}

          {modal.type === 'shop' && (
            <div className="space-y-4" data-testid="shop-modal">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7c2b7]">
                <span>Бюджет: <strong className="font-mono-num text-[#e9c97e]">{Math.round(snapshot.stats.budget)} млрд</strong></span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onSmoke}
                    className="min-h-[36px] rounded-lg border border-[#d97736]/60 bg-[#2a190e] px-3 text-xs font-bold text-[#f5b47a] cursor-pointer"
                  >
                    Закурить (сигареты + зажигалка)
                  </button>
                  <button
                    type="button"
                    onClick={onExitInterior}
                    className="min-h-[36px] rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-[#f4efe4] cursor-pointer"
                  >
                    Выйти из магазина
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SHOP_ITEMS.map((item) => {
                  const qty = snapshot.inventory[item.id] ?? 0;
                  return (
                    <div key={item.id} className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.03] p-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-bold text-[#f8f3e8]">{item.name}</div>
                          <span className="font-mono-num text-xs text-[#e9c97e]">{item.price} млрд</span>
                        </div>
                        <p className="mt-1 text-xs text-[#c7c2b7]">{item.description}</p>
                        <div className="mt-1 text-[11px] text-[#6ee09a]">{item.effectLabel} · В наличии: {qty}</div>
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => onBuyItem(item.id)}
                          className="min-h-[38px] flex-1 rounded-lg bg-[#d4af5f] px-3 text-xs font-bold text-[#0b1320] hover:bg-[#e9c97e] cursor-pointer"
                        >
                          Купить
                        </button>
                        {qty > 0 && item.consumable && (
                          <button
                            type="button"
                            onClick={() => onUseItem(item.id)}
                            className="min-h-[38px] rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-[#f4efe4] hover:bg-white/20 cursor-pointer"
                          >
                            Исп.
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="rounded-lg border border-[#c43a44]/50 bg-[#2a1116] p-3.5 space-y-2">
                <div className="text-xs font-bold text-[#f8e6e8]">Задержание в магазине: Р. Захаров (кража товаров)</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onDetainTarget('Р. Захаров', 'Кража товаров и угроза охране', 'Магазин 24/7', 'personal')}
                    className="min-h-[40px] rounded-lg border border-[#e9c97e]/60 bg-[#3a2a12] px-3 text-xs font-bold text-[#f4dfaa] cursor-pointer"
                  >
                    Задержать лично с отделом
                  </button>
                  <button
                    type="button"
                    onClick={() => onDetainTarget('Р. Захаров', 'Кража товаров и угроза охране', 'Магазин 24/7', 'dispatch')}
                    className="min-h-[40px] rounded-lg bg-[#1d4ed8] px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    Отдел сам заберёт в КПЗ
                  </button>
                </div>
              </div>
            </div>
          )}

          {modal.type === 'bank' && (() => {
            const bankId = modal.bankId ?? 'alfa_bank';
            const spec = BANK_SPECS[bankId];
            const bal = snapshot.bankBalances[bankId];
            return (
              <div className="space-y-4">
                <div
                  className="flex items-center justify-between rounded-lg px-4 py-3"
                  style={{ backgroundColor: spec.bgHex, color: spec.fgHex }}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded font-black text-xl border border-current">
                      {spec.brandLetter}
                    </span>
                    <div>
                      <div className="font-bold text-base">{spec.name}</div>
                      <div className="text-xs opacity-90">Счёт: {Math.round(bal)} млрд</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onExitInterior}
                    className="rounded px-3 py-1.5 text-xs font-bold bg-black/25 cursor-pointer"
                  >
                    Выйти
                  </button>
                </div>
                <p className="text-xs text-[#c7c2b7]">{spec.description} Бюджет: <strong className="font-mono-num text-[#e9c97e]">{Math.round(snapshot.stats.budget)} млрд</strong>.</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => onBankAction(bankId, 'deposit', 20)} className="min-h-[42px] rounded-lg bg-[#d4af5f] text-xs font-bold text-[#0b1320] cursor-pointer">
                    Положить +20 млрд
                  </button>
                  <button type="button" onClick={() => onBankAction(bankId, 'withdraw', 20)} className="min-h-[42px] rounded-lg border border-white/20 bg-white/10 text-xs font-bold text-[#f4efe4] cursor-pointer">
                    Снять 20 млрд
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyText(onAuditBank(bankId))}
                  className="min-h-[42px] w-full rounded-lg border border-[#5bb2ff]/60 bg-[#122b47] text-xs font-bold text-[#cbe6ff] cursor-pointer"
                >
                  Провести проверку счетов ФСБ (+12 млрд)
                </button>
                <div className="rounded-lg border border-[#c43a44]/50 bg-[#2a1116] p-3.5 space-y-2">
                  <div className="text-xs font-bold text-[#f8e6e8]">{spec.suspectName} — {spec.suspectReason}</div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onDetainTarget(spec.suspectName, spec.suspectReason, spec.name, 'personal')}
                      className="min-h-[40px] rounded-lg border border-[#e9c97e]/60 bg-[#3a2a12] px-3 text-xs font-bold text-[#f4dfaa] cursor-pointer"
                    >
                      Задержать лично с отделом
                    </button>
                    <button
                      type="button"
                      onClick={() => onDetainTarget(spec.suspectName, spec.suspectReason, spec.name, 'dispatch')}
                      className="min-h-[40px] rounded-lg bg-[#1d4ed8] px-3 text-xs font-bold text-white cursor-pointer"
                    >
                      Отдел сам заберёт в КПЗ
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {modal.type === 'office' && (() => {
            const off = BUSINESS_OFFICES.find((o) => o.id === modal.officeId) ?? BUSINESS_OFFICES[0];
            return (
              <div className="space-y-3">
                <div className="text-xs text-[#e9c97e]">Ответственный: {off.occupant}</div>
                <p className="text-sm text-[#d9d4c9]">{off.description}</p>
                <button
                  type="button"
                  onClick={() => setReplyText(onOfficeAction(off.id))}
                  className="min-h-[44px] w-full rounded-lg bg-[#d4af5f] px-4 text-sm font-bold text-[#0b1320] cursor-pointer"
                >
                  {off.actionLabel}
                </button>
                {off.suspectName && (
                  <div className="rounded-lg border border-[#c43a44]/50 bg-[#2a1116] p-3.5 space-y-2">
                    <div className="text-xs font-bold text-[#f8e6e8]">Оперативное задержание: {off.suspectName}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onDetainTarget(off.suspectName!, 'Финансовая проверка в бизнес-центре', `БЦ ${off.number}`, 'personal')}
                        className="min-h-[40px] rounded-lg border border-[#e9c97e]/60 bg-[#3a2a12] px-3 text-xs font-bold text-[#f4dfaa] cursor-pointer"
                      >
                        Лично с отделом
                      </button>
                      <button
                        type="button"
                        onClick={() => onDetainTarget(off.suspectName!, 'Финансовая проверка в бизнес-центре', `БЦ ${off.number}`, 'dispatch')}
                        className="min-h-[40px] rounded-lg bg-[#1d4ed8] px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        Отдел сам в КПЗ
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onExitInterior}
                  className="min-h-[40px] w-full rounded-lg border border-white/20 bg-white/10 text-xs font-semibold text-[#f4efe4] cursor-pointer"
                >
                  Выйти из Бизнес-центра
                </button>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
