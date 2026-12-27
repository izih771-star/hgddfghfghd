/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { InteractionModal } from './components/InteractionModal';
import { PauseModal } from './components/PauseModal';
import { TabletModal } from './components/TabletModal';
import { TitleScreen } from './components/TitleScreen';
import { PresidentEngine } from './game/engine';
import { createDefaultSave, loadSaveFromStorage } from './game/state';
import type { ActiveModal, GameStateSnapshot } from './game/types';

function makeInitialSnapshot(): GameStateSnapshot {
  const save = loadSaveFromStorage();
  return {
    phase: 'title',
    role: save.role ?? 'president',
    zone: 'city',
    controlMode: 'walk',
    actionAnim: 'none',
    actionAnimProgress: 0,
    whiskeyCount: save.whiskeyCount ?? 0,
    guardOrder: save.guardOrder,
    guardCount: save.guardCount,
    escortSUVs: save.escortSUVs,
    sirenActive: save.sirenActive,
    selectedVehicle: save.selectedVehicle,
    currentCityLoc: save.currentCityLoc,
    driverTarget: null,
    driverProgress: 0,
    currentFlightDest: save.currentFlightDest,
    targetFlightDest: 'geneva',
    flightPhase: 'parked',
    flightProgress: 0,
    altitudeMeters: 0,
    airspeedKmh: 0,
    carSpeedKmh: 0,
    stats: save.stats,
    signedDecreeIds: save.signedDecreeIds,
    completedSummits: save.completedSummits,
    bestApproval: save.bestApproval,
    nearPrompt: null,
    toast: null,
    muted: false,
    endReason: null,
    inspectionsDone: save.inspectionsDone ?? 0,
    detentionsCount: save.detentionsCount ?? 0,
    lastInspectionReport: null,
    planeFoodOnTable: false,
    stewardDelivering: false,
    inPanoramic: false,
    inFsbInterior: false,
    activeInterior: 'none',
    inventory: save.inventory ?? { cigarettes: 1, lighter: 1 },
    detainees: save.detainees ?? [],
    bankBalances: save.bankBalances ?? { alfa_bank: 120, tinkoff_bank: 85 },
    fsbSquadActive: false,
    fsbSquadMessage: null,
    policeBarrierOpen: { north: false, west: false },
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PresidentEngine | null>(null);
  const [snapshot, setSnapshot] = useState<GameStateSnapshot>(makeInitialSnapshot);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const hasSavedProgress =
    snapshot.stats.day > 1 ||
    snapshot.stats.decreesSigned > 0 ||
    snapshot.stats.treatiesSigned > 0 ||
    snapshot.stats.flightsCompleted > 0;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new PresidentEngine(
      el,
      {
        onSnapshot: (snap) => setSnapshot(snap),
        onOpenModal: (nextModal) => {
          setModal(nextModal);
          engine.setModalOpen(nextModal.type !== 'none');
        },
      },
      autostart,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openModal = (next: ActiveModal) => {
    setModal(next);
    engineRef.current?.setModalOpen(next.type !== 'none');
  };

  const closeModal = () => openModal({ type: 'none' });

  const defBest = createDefaultSave().bestApproval;
  const whiskeyVignetteOpacity =
    snapshot.actionAnim === 'drink_whiskey'
      ? Math.sin(Math.min(1, Math.max(0, snapshot.actionAnimProgress)) * Math.PI) * 0.24
      : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b1320]">
      {/* Isolated WebGL canvas host */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Subtle warm amber edge vignette during whiskey sip animation */}
      {whiskeyVignetteOpacity > 0.005 && (
        <div
          className="pointer-events-none fixed inset-0 z-[5]"
          aria-hidden="true"
          style={{
            opacity: whiskeyVignetteOpacity,
            background:
              'radial-gradient(circle at center, rgba(212,135,45,0) 42%, rgba(201,115,28,0.82) 100%)',
          }}
        />
      )}

      {snapshot.phase === 'title' && (
        <TitleScreen
          role={snapshot.role}
          bestApproval={Math.max(snapshot.bestApproval, defBest)}
          hasSavedProgress={hasSavedProgress}
          onSelectRole={(r) => engineRef.current?.setRole(r)}
          onStart={() => engineRef.current?.startGame()}
          onNewGame={() => engineRef.current?.restartGame()}
        />
      )}

      {snapshot.phase === 'playing' && (
        <HudOverlay
          snapshot={snapshot}
          onOpenTablet={(tab) => openModal({ type: 'tablet', initialTab: tab })}
          onInteract={() => engineRef.current?.triggerInteract()}
          onGuardOrder={(ord) => engineRef.current?.setGuardOrder(ord)}
          onDrink={(kind) => engineRef.current?.startDrink(kind)}
          onSmoke={() => engineRef.current?.smokeCigarette()}
          onShowBadge={() => engineRef.current?.showBadge()}
          onEatMeal={() => engineRef.current?.startEatMeal()}
          onExitVehicle={() => engineRef.current?.exitVehicle()}
          onToggleSiren={() => engineRef.current?.toggleSiren()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchBrake={(a) => engineRef.current?.setTouchBrake(a)}
        />
      )}

      {snapshot.phase === 'playing' && modal.type === 'tablet' && (
        <TabletModal
          snapshot={snapshot}
          initialTab={modal.initialTab}
          onClose={closeModal}
          onSelectRole={(r) => engineRef.current?.setRole(r)}
          onDrink={(kind) => {
            closeModal();
            engineRef.current?.startDrink(kind);
          }}
          onShowBadge={() => {
            closeModal();
            engineRef.current?.showBadge();
          }}
          onEatMeal={() => {
            closeModal();
            engineRef.current?.startEatMeal();
          }}
          onEnterFsb={() => {
            closeModal();
            engineRef.current?.enterFsbBuilding();
          }}
          onExitFsb={() => {
            closeModal();
            engineRef.current?.exitFsbBuilding();
          }}
          onEnterPanoramic={() => {
            closeModal();
            engineRef.current?.enterPanoramicFloor();
          }}
          onExitPanoramic={() => {
            closeModal();
            engineRef.current?.exitPanoramicFloor();
          }}
          onRunInspection={(id) => engineRef.current?.runFsbInspection(id) ?? ''}
          onTriggerDetention={() => {
            closeModal();
            engineRef.current?.triggerDetention();
          }}
          onDetainTarget={(name, reason, location, method) => {
            closeModal();
            engineRef.current?.detainTarget(name, reason, location, method);
          }}
          onCallFsbSquad={() => {
            closeModal();
            engineRef.current?.callFsbSquad();
          }}
          onBuyItem={(id) => void engineRef.current?.buyItem(id)}
          onUseItem={(id) => void engineRef.current?.useItem(id)}
          onSmoke={() => {
            closeModal();
            engineRef.current?.smokeCigarette();
          }}
          onEnterShop={() => {
            closeModal();
            engineRef.current?.enterShop();
          }}
          onEnterBank={(b) => {
            closeModal();
            engineRef.current?.enterBank(b);
          }}
          onEnterBusiness={() => {
            closeModal();
            engineRef.current?.enterBusinessCenter();
          }}
          onDriveTo={(loc) => engineRef.current?.commandDriverTo(loc)}
          onWalkTo={(loc) => engineRef.current?.teleportWalkTo(loc)}
          onSelectVehicle={(id) => engineRef.current?.selectVehicle(id)}
          onEnterSelfDrive={() => engineRef.current?.enterVehicle('drive_self')}
          onGuardOrder={(ord) => engineRef.current?.setGuardOrder(ord)}
          onGuardCount={(n) => engineRef.current?.setGuardCount(n)}
          onEscortCount={(n) => engineRef.current?.setEscortSUVs(n)}
          onToggleSiren={() => engineRef.current?.toggleSiren()}
          onSignDecree={(id) => void engineRef.current?.signDecree(id)}
          onBoardPlane={() => engineRef.current?.boardPlane()}
          onExitPlane={() => engineRef.current?.exitPlane()}
          onStartFlight={(dest) => engineRef.current?.startFlight(dest)}
          onRequestLanding={() => engineRef.current?.requestLanding()}
        />
      )}

      {snapshot.phase === 'playing' && modal.type !== 'none' && modal.type !== 'tablet' && (
        <InteractionModal
          modal={modal}
          snapshot={snapshot}
          onClose={closeModal}
          onDrink={(kind) => {
            closeModal();
            engineRef.current?.startDrink(kind);
          }}
          onSmoke={() => {
            closeModal();
            engineRef.current?.smokeCigarette();
          }}
          onShowBadge={() => {
            closeModal();
            engineRef.current?.showBadge();
          }}
          onEatMeal={() => {
            closeModal();
            engineRef.current?.startEatMeal();
          }}
          onStewardDeliver={(e, a, r) => {
            closeModal();
            engineRef.current?.startStewardMealDelivery(e, a, r);
          }}
          onRunInspection={(id) => engineRef.current?.runFsbInspection(id) ?? ''}
          onTriggerDetention={() => {
            closeModal();
            engineRef.current?.triggerDetention();
          }}
          onDetainTarget={(name, reason, location, method) => {
            closeModal();
            engineRef.current?.detainTarget(name, reason, location, method);
          }}
          onCallFsbSquad={(postId) => {
            closeModal();
            engineRef.current?.callFsbSquad(postId);
          }}
          onPoliceChoice={(postId, choiceId) => engineRef.current?.handlePoliceChoice(postId, choiceId) ?? ''}
          onPoliceShowBadge={(postId) => engineRef.current?.policeShowBadge(postId) ?? ''}
          onBuyItem={(id) => void engineRef.current?.buyItem(id)}
          onUseItem={(id) => void engineRef.current?.useItem(id)}
          onBankAction={(b, dir, amt) => void engineRef.current?.bankAction(b, dir, amt)}
          onAuditBank={(b) => engineRef.current?.auditBank(b) ?? ''}
          onOfficeAction={(id) => engineRef.current?.officeAction(id) ?? ''}
          onEnterFsb={() => {
            closeModal();
            engineRef.current?.enterFsbBuilding();
          }}
          onExitFsb={() => {
            closeModal();
            engineRef.current?.exitFsbBuilding();
          }}
          onExitInterior={() => {
            closeModal();
            engineRef.current?.exitCurrentInterior();
          }}
          onEnterPanoramic={() => {
            closeModal();
            engineRef.current?.enterPanoramicFloor();
          }}
          onExitPanoramic={() => {
            closeModal();
            engineRef.current?.exitPanoramicFloor();
          }}
          onStartFlight={(dest) => engineRef.current?.startFlight(dest)}
          onRequestLanding={() => engineRef.current?.requestLanding()}
          onExitPlane={() => engineRef.current?.exitPlane()}
          onStewardService={(e, a, r) => engineRef.current?.useStewardService(e, a, r)}
          onNegotiate={(dest, choice) => engineRef.current?.chooseNegotiation(dest, choice) ?? ''}
          onSignDecree={(id) => void engineRef.current?.signDecree(id)}
          onQuickAction={(k, d, t) => engineRef.current?.quickAction(k, d, t)}
        />
      )}

      {(snapshot.phase === 'paused' || snapshot.phase === 'gameover') && (
        <PauseModal
          snapshot={snapshot}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.restartGame()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
