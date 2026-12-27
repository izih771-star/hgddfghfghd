import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { stepWithWallSliding } from './collision';
import {
  BANK_SPECS,
  BUSINESS_OFFICES,
  CITY_LOCATIONS,
  FSB_INSPECTIONS,
  POLICE_DIALOGUES,
  SHOP_ITEMS,
  getCityLocation,
  getFlightDestination,
  getVehicleSpec,
  roleAddress,
} from './data';
import { createFirstPersonBody, type FirstPersonBodyRig } from './firstPersonBody';
import { buildFsbBadgeMesh, buildHumanoid, buildVehicle, type HumanoidRig, type VehicleRig } from './models';
import {
  addDetainee,
  applyDecree,
  applyNegotiationChoice,
  applyStatDelta,
  buildMotorcadeRoute,
  buyShopItem,
  checkEndCondition,
  clamp,
  clampToCityBounds,
  computeFlightTelemetry,
  computeGuardFormationOffsets,
  consumeShopItem,
  createDefaultSave,
  loadSaveFromStorage,
  samplePolyline,
  stepVehiclePhysics,
  transferBank,
  writeSaveToStorage,
} from './state';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import type {
  ActionAnimKind,
  ActiveModal,
  CityLocationId,
  ControlMode,
  DetaineeRecord,
  FlightDestinationId,
  FlightPhase,
  GamePhase,
  GameStateSnapshot,
  GameStats,
  GuardOrder,
  InteractableHint,
  InteriorKind,
  PlayerRole,
  ShopItemId,
  VehicleId,
  WorldZone,
} from './types';
import { createCityWorld, type CityWorld } from './worldCity';
import { createCountryWorld, type CountryWorld } from './worldCountries';
import {
  createBankInterior,
  createBusinessCenterInterior,
  createCountryPanoramic,
  createFsbInterior,
  createShopInterior,
  type FsbInteriorWorld,
  type PanoramicWorld,
  type SimpleInteriorWorld,
} from './worldInteriors';
import { createPlaneWorld, type PlaneWorld } from './worldPlane';

export interface EngineCallbacks {
  onSnapshot: (snap: GameStateSnapshot) => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export class PresidentEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextures;
  private cityWorld: CityWorld;
  private planeWorld: PlaneWorld;
  private countryWorlds = new Map<Exclude<FlightDestinationId, 'home'>, CountryWorld>();
  private panoramicWorlds = new Map<Exclude<FlightDestinationId, 'home'>, PanoramicWorld>();
  private fsbInterior: FsbInteriorWorld | null = null;
  private shopInterior: SimpleInteriorWorld | null = null;
  private alfaBankInterior: SimpleInteriorWorld | null = null;
  private tinkoffBankInterior: SimpleInteriorWorld | null = null;
  private businessInterior: SimpleInteriorWorld | null = null;
  private officerBadgeMesh: THREE.Group | null = null;
  private audio = new GameAudio();
  private fpBody: FirstPersonBodyRig;
  private envTex: THREE.Texture;

  private mainVehicle: VehicleRig | null = null;
  private escortRigs: VehicleRig[] = [];
  private guardRigs: HumanoidRig[] = [];

  // Runtime simulation state
  private phase: GamePhase = 'title';
  private role: PlayerRole = 'president';
  private zone: WorldZone = 'city';
  private controlMode: ControlMode = 'walk';
  private actionAnim: ActionAnimKind = 'none';
  private actionAnimTime = 0;
  private actionAnimDuration = 1.0;
  private actionAnimSipPlayed = false;
  private whiskeyCount = 0;
  private drunkSway = 0;
  private inspectionsDone = 0;
  private detentionsCount = 0;
  private lastInspectionReport: string | null = null;
  private inPanoramic = false;
  private inFsbInterior = false;
  private activeInterior: InteriorKind = 'none';
  private inventory: Partial<Record<ShopItemId, number>> = { cigarettes: 1, lighter: 1 };
  private detainees: DetaineeRecord[] = [];
  private bankBalances = { alfa_bank: 120, tinkoff_bank: 85 };
  private fsbSquadActive = false;
  private fsbSquadTimer = 0;
  private fsbSquadTarget: { x: number; z: number; yaw: number } | null = null;
  private fsbSquadMessage: string | null = null;
  private policeBarrierOpen = { north: false, west: false };
  private pendingFlightDest: FlightDestinationId | null = null;
  private planeFoodOnTable = false;
  private stewardDelivering = false;
  private stewardDeliveryTimer = 0;
  private detentionActive = false;
  private detentionTimer = 0;
  private stairCameraExitActive = false;
  private guardOrder: GuardOrder = 'follow';
  private guardCount = 3;
  private escortSUVs = 2;
  private sirenActive = true;
  private selectedVehicle: VehicleId = 'aurus_limo';
  private currentCityLoc: CityLocationId = 'residence';
  private currentFlightDest: FlightDestinationId = 'home';
  private targetFlightDest: FlightDestinationId = 'geneva';
  private flightPhase: FlightPhase = 'parked';
  private flightProgress = 0;

  private driverTarget: CityLocationId | null = null;
  private driverRoute: { x: number; z: number }[] = [];
  private driverProgress = 0;

  private stats: GameStats;
  private signedDecreeIds: string[];
  private completedSummits: FlightDestinationId[];
  private bestApproval = 64;
  private endReason: 'victory' | 'impeachment' | null = null;

  // Player / Camera / Car spatial state
  private playerPos = new THREE.Vector3(0, 0, -2);
  private playerYaw = 0;
  private playerPitch = -0.02;
  private walkBobPhase = 0;
  private lastStepIndex = 0;

  private planePlayerPos = new THREE.Vector3(0, 0, 8.6);
  private planePlayerYaw = 0; // looking forward (-Z toward cabin & cockpit)
  private planePlayerPitch = 0;

  private carState = { x: -5.5, z: -4, yaw: 0, speed: 0 };
  private carSteerVisual = 0;
  private distAccumMeters = 0;

  private guardHoldAnchor = new THREE.Vector3(0, 0, -2);

  // Inputs
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchBrake = false;
  private isDragging = false;
  private lastPointer = { x: 0, y: 0 };
  private activeInteractable: InteractableHint | null = null;

  // UI/HUD throttling
  private toast: { text: string; id: number } | null = null;
  private toastSeq = 0;
  private toastTimer = 0;
  private hudSyncTimer = 0;
  private modalOpen = false;

  // Loop & lifecycle
  private frameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private disposed = false;
  private resizeObs: ResizeObserver | null = null;

  // Scratch vectors (zero GC in loop)
  private readonly _tmpV = new THREE.Vector3();
  private readonly _tmpLook = new THREE.Vector3();

  // First-person cockpit/passenger overlay steering wheel in camera space
  private fpDashGroup = new THREE.Group();
  private fpWheelMesh: THREE.Mesh;

  constructor(container: HTMLElement, cb: EngineCallbacks, autostart: boolean) {
    this.container = container;
    this.cb = cb;

    const save = loadSaveFromStorage();
    this.role = save.role ?? 'president';
    this.whiskeyCount = save.whiskeyCount ?? 0;
    this.inspectionsDone = save.inspectionsDone ?? 0;
    this.detentionsCount = save.detentionsCount ?? 0;
    this.inventory = save.inventory ?? { cigarettes: 1, lighter: 1 };
    this.detainees = save.detainees ?? [];
    this.bankBalances = save.bankBalances ?? { alfa_bank: 120, tinkoff_bank: 85 };
    this.stats = save.stats;
    this.selectedVehicle = save.selectedVehicle;
    this.guardCount = save.guardCount;
    this.escortSUVs = save.escortSUVs;
    this.guardOrder = save.guardOrder;
    this.sirenActive = save.sirenActive;
    this.currentCityLoc = save.currentCityLoc;
    this.currentFlightDest = save.currentFlightDest;
    this.signedDecreeIds = save.signedDecreeIds;
    this.completedSummits = save.completedSummits;
    this.bestApproval = Math.max(save.bestApproval, save.stats.approval);

    // Software WebGL detection from GPU renderer string
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(68, w / h, 0.12, 340);

    // Build textures & scenes
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.cityWorld = createCityWorld(this.textures);
    this.planeWorld = createPlaneWorld(this.textures);

    // Studio environment map for realistic car paint, gold dome, and glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.envTex = envTex;
    this.cityWorld.scene.environment = envTex;
    this.planeWorld.scene.environment = envTex;
    pmrem.dispose();

    // First-person GTA-style player body (arms, watch, tie/badge, legs, whiskey glass, espresso cup, fork, FSB ID booklet)
    this.fpBody = createFirstPersonBody(this.textures.fsbBadge);
    this.fpBody.setRole(this.role);
    this.camera.add(this.fpBody.root);

    // Attach red leather FSB ID booklet to first FSB officer outside HQ for live detention animations!
    if (this.cityWorld.fsbOfficers.length > 0) {
      this.officerBadgeMesh = buildFsbBadgeMesh(this.textures.fsbBadge);
      this.officerBadgeMesh.position.set(0, -0.45, -0.18);
      this.officerBadgeMesh.visible = false;
      this.cityWorld.fsbOfficers[0].rightArm.add(this.officerBadgeMesh);
    }

    // First-person dashboard / steering wheel rig (shown only in drive modes)
    const dashBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.24, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.45, metalness: 0.18 }),
    );
    dashBar.position.set(0, -0.44, -0.78);
    const trimStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.035, 0.43),
      new THREE.MeshStandardMaterial({ color: 0xc8a354, roughness: 0.22, metalness: 0.85 }),
    );
    trimStrip.position.set(0, -0.35, -0.77);
    this.fpWheelMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.024, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0x241d19, roughness: 0.4 }),
    );
    this.fpWheelMesh.position.set(-0.02, -0.36, -0.56);
    const wheelHub = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.06, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xc8a354, metalness: 0.85, roughness: 0.22 }),
    );
    this.fpWheelMesh.add(wheelHub);
    this.fpDashGroup.add(dashBar, trimStrip, this.fpWheelMesh);
    this.fpDashGroup.visible = false;
    this.camera.add(this.fpDashGroup);
    this.cityWorld.scene.add(this.camera);

    // Spawn vehicles & guards
    this.rebuildVehicles();
    this.rebuildGuards();
    this.placeAtCityLocation(this.currentCityLoc);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.cityWorld.scene, this.camera);
    }

    if (autostart) {
      this.startGame(true);
    } else {
      document.body.dataset.state = 'title';
      this.emitSnapshot();
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(this.container);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private onBlur = (): void => {
    this.keys.clear();
    this.touchMove.x = 0;
    this.touchMove.y = 0;
    this.touchBrake = false;
    this.isDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.add(code);

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.modalOpen) {
        this.cb.onOpenModal({ type: 'none' });
      } else if (this.phase === 'playing') {
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        this.setPaused(false);
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'Tab') {
      e.preventDefault();
      this.audio.playClick();
      this.cb.onOpenModal(
        this.modalOpen ? { type: 'none' } : { type: 'tablet', initialTab: 'map' },
      );
      return;
    }

    if (this.modalOpen) return;

    if (code === 'KeyE') {
      this.triggerInteract();
    } else if (code === 'KeyV') {
      this.startDrink('whiskey');
    } else if (code === 'KeyG') {
      this.smokeCigarette();
    } else if (code === 'KeyB') {
      this.showBadge();
    } else if (code === 'KeyF' && this.zone === 'city' && this.currentFlightDest === 'home' && !this.inFsbInterior && this.activeInterior === 'none') {
      if (this.controlMode === 'walk') this.enterVehicle('drive_self');
      else this.exitVehicle();
    } else if (code === 'Digit1') {
      this.setGuardOrder('follow');
    } else if (code === 'Digit2') {
      this.setGuardOrder('hold');
    } else if (code === 'Digit3') {
      this.setGuardOrder('perimeter');
    } else if (code === 'Digit4') {
      this.setGuardOrder('alert');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.isDragging = true;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || this.phase !== 'playing' || this.modalOpen) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;

    const sens = 0.0046;
    if (this.zone === 'city') {
      this.playerYaw -= dx * sens;
      this.playerPitch = clamp(this.playerPitch - dy * sens, -0.58, 0.62);
    } else {
      this.planePlayerYaw -= dx * sens;
      this.planePlayerPitch = clamp(this.planePlayerPitch - dy * sens, -0.52, 0.58);
    }
  };

  private onPointerUp = (): void => {
    this.isDragging = false;
  };

  // === PUBLIC API FOR REACT HUD & MODALS ===

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.keys.clear();
      this.touchMove.x = 0;
      this.touchMove.y = 0;
      document.exitPointerLock?.();
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = clamp(x, -1, 1);
    this.touchMove.y = clamp(y, -1, 1);
  }

  public setTouchBrake(active: boolean): void {
    this.touchBrake = active;
  }

  public startGame(fromAutoStart = false): void {
    if (!fromAutoStart) {
      this.audio.unlock();
      this.audio.playClick();
    }
    this.phase = 'playing';
    this.endReason = null;
    this.keys.clear();
    document.body.dataset.state = 'playing';
    this.showToast(`Добро пожаловать, ${roleAddress(this.role)}! Служба готова.`);
    this.emitSnapshot();
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.phase;
    this.keys.clear();
    this.emitSnapshot();
  }

  public restartGame(): void {
    const def = createDefaultSave();
    this.stats = def.stats;
    this.selectedVehicle = def.selectedVehicle;
    this.guardCount = def.guardCount;
    this.escortSUVs = def.escortSUVs;
    this.guardOrder = def.guardOrder;
    this.sirenActive = def.sirenActive;
    this.currentCityLoc = 'residence';
    this.currentFlightDest = 'home';
    this.targetFlightDest = 'geneva';
    this.flightPhase = 'parked';
    this.flightProgress = 0;
    this.signedDecreeIds = [];
    this.completedSummits = [];
    this.inventory = def.inventory;
    this.detainees = def.detainees;
    this.bankBalances = def.bankBalances;
    this.policeBarrierOpen = { north: false, west: false };
    this.activeInterior = 'none';
    this.inFsbInterior = false;
    this.inPanoramic = false;
    this.endReason = null;
    this.driverTarget = null;
    this.controlMode = 'walk';
    this.zone = 'city';
    this.rebuildVehicles();
    this.rebuildGuards();
    this.placeAtCityLocation('residence');
    this.persist();
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.showToast(
      this.role === 'fsb_chief'
        ? 'Новая смена Начальника ФСБ начата!'
        : 'Новый государственный срок начат!',
    );
    this.emitSnapshot();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.controlMode = 'walk';
    this.zone = 'city';
    this.modalOpen = false;
    this.cb.onOpenModal({ type: 'none' });
    document.body.dataset.state = 'title';
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitSnapshot();
  }

  public setRole(role: PlayerRole): void {
    this.role = role;
    this.fpBody.setRole(role);
    this.persist();
    this.showToast(
      role === 'fsb_chief'
        ? 'Роль: Начальник ФСБ — здание управления, отделы, проверки и задержания'
        : 'Роль: Президент — управление страной и переговоры',
    );
    this.emitSnapshot();
  }

  public startDrink(kind: 'whiskey' | 'coffee'): void {
    if (this.actionAnim !== 'none') return;
    this.audio.unlock();
    this.audio.playClick();
    this.actionAnim = kind === 'whiskey' ? 'drink_whiskey' : 'drink_coffee';
    this.actionAnimTime = 0;
    this.actionAnimDuration = 2.6;
    this.actionAnimSipPlayed = false;
    this.cb.onOpenModal({ type: 'none' });
    if (kind === 'whiskey') {
      this.whiskeyCount += 1;
      this.drunkSway = Math.min(1.0, this.drunkSway + 0.34);
      this.stats = applyStatDelta(this.stats, { energy: 14, approval: 1 });
      this.showToast('Виски со льдом подан — приятного отдыха!');
    } else {
      this.drunkSway = Math.max(0, this.drunkSway - 0.45);
      this.stats = applyStatDelta(this.stats, { energy: 26 });
      this.showToast('Горячий эспрессо бодрит и снимает усталость.');
    }
    this.persist();
    this.emitSnapshot();
  }

  public showBadge(): void {
    if (this.actionAnim !== 'none' || this.controlMode !== 'walk') return;
    this.audio.unlock();
    this.audio.playClick();
    this.actionAnim = 'show_badge';
    this.actionAnimTime = 0;
    this.actionAnimDuration = 2.8;
    this.actionAnimSipPlayed = false;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast(
      this.role === 'fsb_chief'
        ? 'Удостоверение Начальника Управления ФСБ предъявлено.'
        : 'Служебное удостоверение предъявлено.',
    );
    this.emitSnapshot();
  }

  public startEatMeal(): void {
    if (this.actionAnim !== 'none') return;
    this.audio.unlock();
    this.audio.playClick();
    this.actionAnim = 'eat_meal';
    this.actionAnimTime = 0;
    this.actionAnimDuration = 2.6;
    this.actionAnimSipPlayed = false;
    this.planeFoodOnTable = false;
    this.planeWorld.tableMealTray.visible = false;
    this.cb.onOpenModal({ type: 'none' });
    this.stats = applyStatDelta(this.stats, { energy: 40, approval: 2 });
    this.showToast('Горячий обед на борту: вкусно и сытно! Силы восстановлены.');
    this.persist();
    this.emitSnapshot();
  }

  public startStewardMealDelivery(energyDelta: number, approvalDelta: number, reply: string): void {
    this.audio.unlock();
    this.audio.playCabinChime();
    this.cb.onOpenModal({ type: 'none' });
    this.stewardDelivering = true;
    this.stewardDeliveryTimer = 0;
    this.planeWorld.carriedMealTray.visible = true;
    this.stats = applyStatDelta(this.stats, { energy: Math.round(energyDelta * 0.25), approval: approvalDelta });
    this.showToast(reply || 'Стюард несёт горячий обед к столу...');
    this.persist();
    this.emitSnapshot();
  }

  public enterFsbBuilding(): void {
    if (!this.fsbInterior) {
      this.fsbInterior = createFsbInterior(this.textures);
      this.fsbInterior.scene.environment = this.envTex;
    }
    this.syncKpzVisibility();
    this.inFsbInterior = true;
    this.inPanoramic = false;
    this.activeInterior = 'fsb';
    this.zone = 'city';
    this.controlMode = 'walk';
    this.currentFlightDest = 'home';
    this.playerPos.set(0, 0, 5.8);
    this.playerYaw = 0;
    this.playerPitch = -0.02;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Главное управление ФСБ · Отделы, командный стол и крыло КПЗ справа.');
    this.emitSnapshot();
  }

  public exitFsbBuilding(): void {
    this.inFsbInterior = false;
    this.activeInterior = 'none';
    this.placeAtCityLocation('security_hq');
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Вы вышли из здания ГУ ФСБ на площадь.');
    this.emitSnapshot();
  }

  public enterShop(): void {
    if (!this.shopInterior) {
      this.shopInterior = createShopInterior(this.textures);
      this.shopInterior.scene.environment = this.envTex;
    }
    this.inFsbInterior = false;
    this.inPanoramic = false;
    this.activeInterior = 'shop';
    this.zone = 'city';
    this.controlMode = 'walk';
    this.currentFlightDest = 'home';
    this.playerPos.set(0, 0, 4.2);
    this.playerYaw = 0;
    this.playerPitch = -0.02;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Магазин «24/7 Гастроном» · Касса прямо, нарушитель справа.');
    this.emitSnapshot();
  }

  public enterBank(bankId: 'alfa_bank' | 'tinkoff_bank'): void {
    if (bankId === 'alfa_bank' && !this.alfaBankInterior) {
      this.alfaBankInterior = createBankInterior('alfa_bank', this.textures);
      this.alfaBankInterior.scene.environment = this.envTex;
    }
    if (bankId === 'tinkoff_bank' && !this.tinkoffBankInterior) {
      this.tinkoffBankInterior = createBankInterior('tinkoff_bank', this.textures);
      this.tinkoffBankInterior.scene.environment = this.envTex;
    }
    this.inFsbInterior = false;
    this.inPanoramic = false;
    this.activeInterior = bankId;
    this.zone = 'city';
    this.controlMode = 'walk';
    this.currentFlightDest = 'home';
    this.playerPos.set(0, 0, 4.8);
    this.playerYaw = 0;
    this.playerPitch = -0.02;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast(`Добро пожаловать в ${BANK_SPECS[bankId].name}, ${roleAddress(this.role)}!`);
    this.emitSnapshot();
  }

  public enterBusinessCenter(): void {
    if (!this.businessInterior) {
      this.businessInterior = createBusinessCenterInterior(this.textures);
      this.businessInterior.scene.environment = this.envTex;
    }
    this.inFsbInterior = false;
    this.inPanoramic = false;
    this.activeInterior = 'business_center';
    this.zone = 'city';
    this.controlMode = 'walk';
    this.currentFlightDest = 'home';
    this.playerPos.set(0, 0, 10.6);
    this.playerYaw = 0;
    this.playerPitch = -0.02;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Бизнес-центр «Москва-Сити» · 6 кабинетов (№101–№106) открыты для вас.');
    this.emitSnapshot();
  }

  public exitCurrentInterior(): void {
    const prev = this.activeInterior;
    this.activeInterior = 'none';
    this.inFsbInterior = false;
    this.inPanoramic = false;
    const mapBack: Record<InteriorKind, CityLocationId> = {
      none: this.currentCityLoc,
      fsb: 'security_hq',
      panoramic: this.currentCityLoc,
      shop: 'shop',
      alfa_bank: 'alfa_bank',
      tinkoff_bank: 'tinkoff_bank',
      business_center: 'business',
    };
    this.placeAtCityLocation(mapBack[prev] ?? 'residence');
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Вы вышли на улицу.');
    this.emitSnapshot();
  }

  private syncKpzVisibility(): void {
    if (!this.fsbInterior) return;
    const count = Math.max(1, this.detainees.length);
    this.fsbInterior.kpzSuspects.forEach((s, i) => {
      s.group.visible = i < count;
    });
  }

  public buyItem(itemId: ShopItemId): { ok: boolean; reason?: string } {
    const res = buyShopItem(this.stats, this.inventory, itemId);
    if (!res.ok) {
      this.showToast(res.reason ?? 'Не удалось купить');
      return { ok: false, reason: res.reason };
    }
    this.audio.playClick();
    this.stats = res.stats;
    this.inventory = res.inventory;
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    this.showToast(`Куплено: ${item?.name ?? itemId}`);
    this.persist();
    this.emitSnapshot();
    return { ok: true };
  }

  public useItem(itemId: ShopItemId): { ok: boolean; reason?: string } {
    if (itemId === 'cigarettes') {
      return this.smokeCigarette();
    }
    const res = consumeShopItem(this.stats, this.inventory, itemId);
    if (!res.ok) {
      this.showToast(res.reason ?? 'Нельзя использовать');
      return { ok: false, reason: res.reason };
    }
    this.audio.playClick();
    this.stats = res.stats;
    this.inventory = res.inventory;
    if (itemId === 'medkit') this.drunkSway = 0;
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    this.showToast(`Использовано: ${item?.name ?? itemId}`);
    this.persist();
    this.emitSnapshot();
    return { ok: true };
  }

  public smokeCigarette(): { ok: boolean; reason?: string } {
    if (this.actionAnim !== 'none' || this.controlMode !== 'walk') {
      return { ok: false, reason: 'Сейчас занято' };
    }
    const res = consumeShopItem(this.stats, this.inventory, 'cigarettes');
    if (!res.ok) {
      this.showToast(res.reason ?? 'Нужны сигареты и зажигалка из магазина');
      return { ok: false, reason: res.reason };
    }
    this.audio.unlock();
    this.audio.playClick();
    this.stats = res.stats;
    this.inventory = res.inventory;
    this.actionAnim = 'smoke_cig';
    this.actionAnimTime = 0;
    this.actionAnimDuration = 3.2;
    this.actionAnimSipPlayed = false;
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Вы прикурили сигарету зажигалкой Zippo...');
    this.persist();
    this.emitSnapshot();
    return { ok: true };
  }

  public bankAction(
    bankId: 'alfa_bank' | 'tinkoff_bank',
    direction: 'deposit' | 'withdraw',
    amount: number,
  ): { ok: boolean; reason?: string } {
    const res = transferBank(this.stats, this.bankBalances, bankId, direction, amount);
    if (!res.ok) {
      this.showToast(res.reason ?? 'Операция отклонена');
      return { ok: false, reason: res.reason };
    }
    this.audio.playStamp();
    this.stats = res.stats;
    this.bankBalances = res.bankBalances;
    this.showToast(
      direction === 'deposit'
        ? `${BANK_SPECS[bankId].name}: пополнено на ${amount} млрд`
        : `${BANK_SPECS[bankId].name}: снято ${amount} млрд в бюджет`,
    );
    this.persist();
    this.emitSnapshot();
    return { ok: true };
  }

  public auditBank(bankId: 'alfa_bank' | 'tinkoff_bank'): string {
    const spec = BANK_SPECS[bankId];
    this.audio.playStamp();
    this.inspectionsDone += 1;
    this.stats = applyStatDelta(this.stats, { security: 8, budget: 12, approval: 2 });
    this.lastInspectionReport = `${spec.name}: проверка транзакций завершена, нарушения выявлены.`;
    this.showToast(`Проверка ФСБ: ${spec.name} · +12 млрд в бюджет`);
    this.persist();
    this.emitSnapshot();
    return this.lastInspectionReport;
  }

  public officeAction(officeId: string): string {
    const off = BUSINESS_OFFICES.find((o) => o.id === officeId) ?? BUSINESS_OFFICES[0];
    this.audio.playStamp();
    this.stats = applyStatDelta(this.stats, {
      budget: off.budgetDelta,
      security: off.securityDelta,
      approval: off.approvalDelta,
    });
    const msg = `${off.number} (${off.title}): выполнено.`;
    this.showToast(msg);
    this.persist();
    this.emitSnapshot();
    return msg;
  }

  public handlePoliceChoice(postId: 'police_post_north' | 'police_post_west', choiceId: string): string {
    const ch = POLICE_DIALOGUES.find((c) => c.id === choiceId) ?? POLICE_DIALOGUES[0];
    this.audio.playClick();
    this.stats = applyStatDelta(this.stats, {
      approval: ch.approvalDelta,
      security: ch.securityDelta,
    });
    if (postId === 'police_post_north') this.policeBarrierOpen.north = true;
    else this.policeBarrierOpen.west = true;
    const reply = this.role === 'fsb_chief' ? ch.replyFsb : ch.replyPresident;
    this.showToast(reply);
    this.persist();
    this.emitSnapshot();
    return reply;
  }

  public policeShowBadge(postId: 'police_post_north' | 'police_post_west'): string {
    this.showBadge();
    if (postId === 'police_post_north') this.policeBarrierOpen.north = true;
    else this.policeBarrierOpen.west = true;
    const msg =
      this.role === 'fsb_chief'
        ? 'Инспектор ДПС увидел удостоверение Начальника ФСБ, отдал честь и поднял шлагбаум!'
        : 'Инспектор ДПС увидел служебное удостоверение и немедленно открыл проезд!';
    this.stats = applyStatDelta(this.stats, { security: 5, approval: 2 });
    this.showToast(msg);
    this.persist();
    this.emitSnapshot();
    return msg;
  }

  public callFsbSquad(postId?: 'police_post_north' | 'police_post_west'): void {
    this.audio.unlock();
    this.audio.playRadioBeep();
    this.sirenActive = true;
    this.fsbSquadActive = true;
    this.fsbSquadTimer = 0;
    const target =
      postId === 'police_post_west'
        ? { x: -13, z: 10, yaw: -Math.PI / 2 }
        : { x: 2.5, z: 15, yaw: 0 };
    this.fsbSquadTarget = target;
    if (postId === 'police_post_north') this.policeBarrierOpen.north = true;
    if (postId === 'police_post_west') this.policeBarrierOpen.west = true;
    this.fsbSquadMessage = postId
      ? 'Наряд ФСБ выехал с мигалками на пост ДПС и решает вопрос!'
      : 'Спецнаряд ФСБ выехал по вашему вызову!';
    this.stats = applyStatDelta(this.stats, { security: 7 });
    this.showToast(this.fsbSquadMessage);
    this.cb.onOpenModal({ type: 'none' });
    this.persist();
    this.emitSnapshot();
  }

  public detainTarget(
    name: string,
    reason: string,
    location: string,
    method: 'personal' | 'dispatch',
  ): void {
    this.audio.unlock();
    this.audio.playRadioBeep();
    this.detentionsCount += 1;
    this.detainees = addDetainee(this.detainees, { name, reason, location, method });
    this.syncKpzVisibility();
    this.stats = applyStatDelta(this.stats, {
      security: method === 'personal' ? 11 : 8,
      approval: method === 'personal' ? 4 : 2,
    });
    this.detentionActive = true;
    this.detentionTimer = 0;
    if (this.officerBadgeMesh) this.officerBadgeMesh.visible = true;
    if (method === 'personal') {
      if (this.controlMode === 'walk') {
        this.actionAnim = 'show_badge';
        this.actionAnimTime = 0;
        this.actionAnimDuration = 2.6;
      }
      this.showToast(`Личное задержание с отделом: ${name} доставлен в КПЗ ФСБ!`);
    } else {
      this.fsbSquadActive = true;
      this.fsbSquadTimer = 0;
      this.fsbSquadTarget = { x: this.playerPos.x + 3.5, z: this.playerPos.z + 2, yaw: 0 };
      this.fsbSquadMessage = `Отдел ФСБ выехал и сам доставит задержанного (${name}) в КПЗ.`;
      this.showToast(this.fsbSquadMessage);
    }
    this.cb.onOpenModal({ type: 'none' });
    this.persist();
    this.emitSnapshot();
  }

  public enterPanoramicFloor(): void {
    if (this.currentFlightDest === 'home') return;
    const id = this.currentFlightDest;
    let pw = this.panoramicWorlds.get(id);
    if (!pw) {
      pw = createCountryPanoramic(id, this.textures);
      pw.scene.environment = this.envTex;
      this.panoramicWorlds.set(id, pw);
    }
    this.inPanoramic = true;
    this.inFsbInterior = false;
    this.activeInterior = 'panoramic';
    this.controlMode = 'walk';
    this.playerPos.set(0, 0, 4.2);
    this.playerYaw = 0;
    this.playerPitch = -0.03;
    this.cb.onOpenModal({ type: 'none' });
    const dest = getFlightDestination(id);
    this.showToast(`Панорамный этаж · ${dest.city} — 360° вид на мегаполис!`);
    this.emitSnapshot();
  }

  public exitPanoramicFloor(): void {
    this.inPanoramic = false;
    this.activeInterior = 'none';
    if (this.currentFlightDest !== 'home') {
      const cw = this.getOrCreateCountryWorld(this.currentFlightDest);
      this.playerPos.set(cw.panoramicPos.x + 2, 0, cw.panoramicPos.z + 4);
      this.playerYaw = 0;
    }
    this.cb.onOpenModal({ type: 'none' });
    this.showToast('Вы спустились на лифте на улицу.');
    this.emitSnapshot();
  }

  public runFsbInspection(inspectionId: string): string {
    const target = FSB_INSPECTIONS.find((t) => t.id === inspectionId) ?? FSB_INSPECTIONS[0];
    this.audio.playStamp();
    this.inspectionsDone += 1;
    this.stats = applyStatDelta(this.stats, {
      security: target.securityDelta,
      budget: target.budgetDelta,
      approval: target.approvalDelta,
    });
    this.lastInspectionReport = `${target.siteName}: ${target.reportOk}`;
    this.showToast(`Проверка завершена: ${target.siteName}`);
    this.persist();
    this.emitSnapshot();
    return this.lastInspectionReport;
  }

  public triggerDetention(): void {
    this.detainTarget(
      'А. Петров',
      'Уклонение от проверки и подделка пропуска',
      'Площадь ГУ ФСБ',
      'dispatch',
    );
  }

  public setGuardOrder(order: GuardOrder): void {
    this.audio.unlock();
    this.audio.playRadioBeep();
    this.guardOrder = order;
    if (order === 'hold') {
      this.guardHoldAnchor.copy(this.playerPos);
    }
    if (order === 'alert') {
      this.sirenActive = true;
    }
    const labels: Record<GuardOrder, string> = {
      follow: 'ФСО: Сопровождение вплотную',
      hold: 'ФСО: Удерживать позицию',
      perimeter: 'ФСО: Круговой периметр',
      alert: 'ФСО: Боевая готовность · Мигалки включены',
    };
    this.showToast(labels[order]);
    this.persist();
    this.emitSnapshot();
  }

  public setGuardCount(count: number): void {
    this.guardCount = clamp(Math.round(count), 1, 4);
    this.rebuildGuards();
    this.persist();
    this.emitSnapshot();
  }

  public setEscortSUVs(count: number): void {
    this.escortSUVs = clamp(Math.round(count), 0, 2);
    this.rebuildVehicles();
    this.persist();
    this.emitSnapshot();
  }

  public toggleSiren(): void {
    this.audio.unlock();
    this.audio.playRadioBeep();
    this.sirenActive = !this.sirenActive;
    this.showToast(this.sirenActive ? 'Спецсигналы кортежа включены' : 'Спецсигналы выключены');
    this.persist();
    this.emitSnapshot();
  }

  public selectVehicle(id: VehicleId): void {
    this.audio.unlock();
    this.audio.playClick();
    this.selectedVehicle = id;
    this.rebuildVehicles();
    const spec = getVehicleSpec(id);
    this.showToast(`Подана машина: ${spec.name}`);
    this.persist();
    this.emitSnapshot();
  }

  public enterVehicle(mode: 'drive_self' | 'drive_chauffeured', dest?: CityLocationId): void {
    this.audio.unlock();
    this.audio.playClick();
    this.zone = 'city';
    this.controlMode = mode;
    this.planePlayerPitch = 0;
    this.playerPitch = -0.02;
    this.playerYaw = this.carState.yaw;

    if (mode === 'drive_chauffeured') {
      const target = dest ?? this.currentCityLoc;
      this.driverTarget = target;
      this.driverRoute = buildMotorcadeRoute({ x: this.carState.x, z: this.carState.z }, target);
      this.driverProgress = 0;
      const loc = getCityLocation(target);
      this.showToast(`Водитель везёт вас: ${loc.name}`);
    } else {
      this.driverTarget = null;
      this.showToast('Вы за рулём! WASD / Педали для вождения');
    }
    this.cb.onOpenModal({ type: 'none' });
    this.emitSnapshot();
  }

  public commandDriverTo(locId: CityLocationId): void {
    if (this.zone === 'plane') {
      this.exitPlane();
    }
    this.enterVehicle('drive_chauffeured', locId);
  }

  public teleportWalkTo(locId: CityLocationId): void {
    this.audio.unlock();
    this.audio.playClick();
    this.zone = 'city';
    this.controlMode = 'walk';
    this.driverTarget = null;
    this.placeAtCityLocation(locId);
    const loc = getCityLocation(locId);
    this.showToast(`Прибытие: ${loc.name}`);
    this.cb.onOpenModal({ type: 'none' });
    this.persist();
    this.emitSnapshot();
  }

  public exitVehicle(): void {
    if (this.controlMode === 'walk') return;
    this.audio.playClick();
    this.controlMode = 'walk';
    this.carState.speed = 0;
    this.driverTarget = null;
    // Step out safely to the left/right of the vehicle door
    const sideX = Math.cos(this.carState.yaw) * 2.4;
    const sideZ = -Math.sin(this.carState.yaw) * 2.4;
    const safe = clampToCityBounds(this.carState.x + sideX, this.carState.z + sideZ, 2);
    this.playerPos.set(safe.x, 0, safe.z);
    this.playerYaw = this.carState.yaw;
    this.showToast('Вы вышли из автомобиля. Охрана рядом.');
    this.emitSnapshot();
  }

  public boardPlane(): void {
    this.audio.unlock();
    this.audio.playCabinChime();
    this.cb.onOpenModal({ type: 'none' });
    this.controlMode = 'walk';
    this.driverTarget = null;
    this.activeInteractable = null;
    this.inFsbInterior = false;
    this.inPanoramic = false;
    if (this.zone === 'city') {
      // Snap player cleanly to the BOTTOM of the REAL 3D red-carpet aircraft staircase facing UP into the cabin door!
      const isForeign = this.currentFlightDest !== 'home';
      const stairBottomZ = isForeign ? 58.2 : 62.2;
      this.playerPos.set(-3.5, 0, stairBottomZ);
      this.playerYaw = Math.PI; // forward = +Z straight up the staircase!
      this.playerPitch = 0.22; // natural upward gaze toward the illuminated aircraft door
      this.actionAnim = 'climb_stairs';
      this.actionAnimTime = 0;
      this.actionAnimDuration = 2.1;
      this.actionAnimSipPlayed = false;
      this.showToast('Поднимаетесь по трапу на Борт №1...');
    } else {
      this.finishBoardPlane();
    }
    this.emitSnapshot();
  }

  private finishBoardPlane(): void {
    this.zone = 'plane';
    this.controlMode = 'walk';
    this.activeInteractable = null;
    this.planePlayerPos.set(0, 0, 8.6);
    this.planePlayerYaw = 0;
    this.planePlayerPitch = -0.02;
    this.updatePlaneInteractable();
    if (this.pendingFlightDest) {
      const destId = this.pendingFlightDest;
      this.pendingFlightDest = null;
      this.flightPhase = 'takeoff';
      this.flightProgress = 0;
      const dest = getFlightDestination(destId);
      this.showToast(`Капитан: Взлетаем! Курс — ${dest.city} (${dest.distanceKm} км).`);
    } else {
      this.showToast('Добро пожаловать на Борт №1! Впереди — стюарды, зал переговоров и кабина пилотов.');
    }
    this.emitSnapshot();
  }

  public exitPlane(): void {
    this.audio.unlock();
    this.audio.playClick();
    if (this.flightPhase !== 'parked') {
      this.showToast('Сначала выполните посадку через капитана!');
      return;
    }
    this.cb.onOpenModal({ type: 'none' });
    this.inFsbInterior = false;
    this.inPanoramic = false;
    // Switch immediately to exterior scene so the player steps DOWN the actual 3D staircase looking at the city!
    this.zone = 'city';
    this.stairCameraExitActive = true;
    const isForeign = this.currentFlightDest !== 'home';
    const stairTopZ = isForeign ? 63.8 : 67.8;
    this.playerPos.set(-3.5, 0, stairTopZ);
    this.playerYaw = 0; // forward = -Z facing DOWN the staircase onto the red carpet & city!
    this.playerPitch = -0.18;
    this.actionAnim = 'descend_stairs';
    this.actionAnimTime = 0;
    this.actionAnimDuration = 2.0;
    this.actionAnimSipPlayed = false;
    const dest = getFlightDestination(this.currentFlightDest);
    this.showToast(`Спускаетесь по трапу: ${dest.city}...`);
    this.emitSnapshot();
  }

  private finishExitPlane(): void {
    this.stairCameraExitActive = false;
    this.zone = 'city';
    this.controlMode = 'walk';
    this.activeInteractable = null;
    if (this.currentFlightDest === 'home') {
      this.playerPos.set(-3.5, 0, 58.2);
      this.playerYaw = 0;
      this.playerPitch = -0.02;
      this.updateCityInteractable();
      this.showToast('Вы в столице. Кортеж и охрана ожидают у трапа.');
    } else {
      const cw = this.getOrCreateCountryWorld(this.currentFlightDest);
      this.playerPos.set(cw.spawnPos.x, 0, cw.spawnPos.z);
      this.playerYaw = cw.spawnYaw;
      this.playerPitch = -0.02;
      this.updateCountryInteractable(cw);
      const dest = getFlightDestination(this.currentFlightDest);
      this.showToast(`Вы прибыли: ${dest.city}, ${dest.country}! Заходите в панорамную башню или на саммит.`);
    }
    this.emitSnapshot();
  }

  private getOrCreateCountryWorld(id: Exclude<FlightDestinationId, 'home'>): CountryWorld {
    const existing = this.countryWorlds.get(id);
    if (existing) return existing;
    const created = createCountryWorld(id, this.textures);
    created.scene.environment = this.envTex;
    this.countryWorlds.set(id, created);
    return created;
  }

  public startFlight(destId: FlightDestinationId): void {
    this.audio.unlock();
    this.audio.playCabinChime();
    this.targetFlightDest = destId;
    if (this.zone !== 'plane') {
      this.pendingFlightDest = destId;
      this.boardPlane();
      return;
    }
    this.flightPhase = 'takeoff';
    this.flightProgress = 0;
    const dest = getFlightDestination(destId);
    this.showToast(`Капитан: Взлетаем! Курс — ${dest.city} (${dest.distanceKm} км).`);
    this.cb.onOpenModal({ type: 'none' });
    this.emitSnapshot();
  }

  public requestLanding(): void {
    if (this.flightPhase === 'parked') {
      this.showToast('Самолёт уже на земле.');
      return;
    }
    this.audio.playCabinChime();
    this.flightPhase = 'landing';
    this.flightProgress = 0;
    this.showToast('Капитан: Начинаем снижение и посадку!');
    this.cb.onOpenModal({ type: 'none' });
    this.emitSnapshot();
  }

  public signDecree(decreeId: string): { ok: boolean; reason?: string } {
    const res = applyDecree(this.stats, this.signedDecreeIds, decreeId);
    if (!res.ok) {
      this.showToast(res.reason ?? 'Не удалось подписать');
      return { ok: false, reason: res.reason };
    }
    this.audio.playStamp();
    this.stats = res.stats;
    this.signedDecreeIds = res.signedIds;
    this.bestApproval = Math.max(this.bestApproval, this.stats.approval);
    this.showToast('Указ подписан и вступил в силу!');
    this.checkOutcome();
    this.persist();
    this.emitSnapshot();
    return { ok: true };
  }

  public chooseNegotiation(destId: FlightDestinationId, choiceId: string): string {
    const res = applyNegotiationChoice(this.stats, this.completedSummits, destId, choiceId);
    if (res.ok) {
      this.audio.playStamp();
      this.stats = res.stats;
      this.completedSummits = res.completedSummits;
      this.bestApproval = Math.max(this.bestApproval, this.stats.approval);
      this.showToast('Соглашение зафиксировано в протоколе!');
      this.checkOutcome();
      this.persist();
      this.emitSnapshot();
    }
    return res.reply;
  }

  public useStewardService(
    energyDelta: number,
    approvalDelta: number,
    reply: string,
  ): void {
    this.audio.playClick();
    this.stats = applyStatDelta(this.stats, {
      energy: energyDelta,
      approval: approvalDelta,
    });
    this.showToast(reply);
    this.persist();
    this.emitSnapshot();
  }

  public quickAction(
    kind: 'press' | 'parliament' | 'security' | 'business',
    delta: { approval?: number; budget?: number; security?: number; diplomacy?: number; energy?: number },
    toastText: string,
  ): void {
    this.audio.playStamp();
    this.stats = applyStatDelta(this.stats, delta);
    if (kind === 'parliament' || kind === 'business') this.stats.day += 1;
    this.bestApproval = Math.max(this.bestApproval, this.stats.approval);
    this.showToast(toastText);
    this.checkOutcome();
    this.persist();
    this.emitSnapshot();
  }

  public triggerInteract(): void {
    if (!this.activeInteractable) return;
    const act = this.activeInteractable.action;
    this.audio.playClick();
    if (act === 'enter_car_driver') {
      this.cb.onOpenModal({ type: 'tablet', initialTab: 'map' });
    } else if (act === 'enter_car_self') {
      this.enterVehicle('drive_self');
    } else if (act === 'board_plane') {
      this.boardPlane();
    } else if (act === 'exit_plane') {
      this.exitPlane();
    } else if (act === 'enter_panoramic') {
      this.enterPanoramicFloor();
    } else if (act === 'exit_panoramic') {
      this.exitPanoramicFloor();
    } else if (act === 'enter_fsb') {
      this.enterFsbBuilding();
    } else if (act === 'exit_fsb') {
      this.exitFsbBuilding();
    } else if (act === 'enter_shop') {
      this.enterShop();
    } else if (act === 'enter_alfa') {
      this.enterBank('alfa_bank');
    } else if (act === 'enter_tinkoff') {
      this.enterBank('tinkoff_bank');
    } else if (act === 'enter_business') {
      this.enterBusinessCenter();
    } else if (act === 'exit_shop' || act === 'exit_bank' || act === 'exit_business') {
      this.exitCurrentInterior();
    } else if (act === 'shop_counter' || act === 'shop_suspect') {
      this.cb.onOpenModal({ type: 'shop' });
    } else if (act === 'bank_teller') {
      this.cb.onOpenModal({
        type: 'bank',
        bankId: this.activeInterior === 'tinkoff_bank' ? 'tinkoff_bank' : 'alfa_bank',
      });
    } else if (act.startsWith('office_')) {
      this.cb.onOpenModal({ type: 'office', officeId: act });
    } else if (act === 'kpz_wing') {
      this.cb.onOpenModal({ type: 'fsb_dept' });
    } else if (act === 'police_post_north' || act === 'police_post_west') {
      this.cb.onOpenModal({ type: 'police_stop', policePostId: act });
    } else if (act === 'eat_table_meal') {
      this.startEatMeal();
    } else {
      this.cb.onOpenModal({ type: act as ActiveModal['type'] });
    }
  }

  private checkOutcome(): void {
    const end = checkEndCondition(this.stats);
    if (end) {
      this.endReason = end;
      this.phase = 'gameover';
      document.body.dataset.state = 'gameover';
      this.cb.onOpenModal({ type: 'none' });
    }
  }

  private showToast(text: string): void {
    this.toastSeq += 1;
    this.toast = { text, id: this.toastSeq };
    this.toastTimer = 3.6;
  }

  private persist(): void {
    writeSaveToStorage({
      role: this.role,
      stats: this.stats,
      selectedVehicle: this.selectedVehicle,
      guardCount: this.guardCount,
      escortSUVs: this.escortSUVs,
      guardOrder: this.guardOrder,
      sirenActive: this.sirenActive,
      currentCityLoc: this.currentCityLoc,
      currentFlightDest: this.currentFlightDest,
      signedDecreeIds: this.signedDecreeIds,
      completedSummits: this.completedSummits,
      bestApproval: this.bestApproval,
      whiskeyCount: this.whiskeyCount,
      inspectionsDone: this.inspectionsDone,
      detentionsCount: this.detentionsCount,
      inventory: this.inventory,
      detainees: this.detainees,
      bankBalances: this.bankBalances,
    });
  }

  private rebuildVehicles(): void {
    if (this.mainVehicle) {
      this.cityWorld.scene.remove(this.mainVehicle.group);
    }
    this.escortRigs.forEach((r) => this.cityWorld.scene.remove(r.group));
    this.escortRigs = [];

    const mainSpec = getVehicleSpec(this.selectedVehicle);
    this.mainVehicle = buildVehicle(mainSpec, this.textures.contactShadow, false);
    this.mainVehicle.group.position.set(this.carState.x, 0, this.carState.z);
    this.mainVehicle.group.rotation.y = this.carState.yaw;
    this.cityWorld.scene.add(this.mainVehicle.group);

    const suvSpec = getVehicleSpec('aurus_suv');
    for (let i = 0; i < this.escortSUVs; i++) {
      const rig = buildVehicle(suvSpec, this.textures.contactShadow, true);
      const offsetZ = i === 0 ? -8.5 : 8.5;
      rig.group.position.set(this.carState.x, 0, this.carState.z + offsetZ);
      this.cityWorld.scene.add(rig.group);
      this.escortRigs.push(rig);
    }
  }

  private rebuildGuards(): void {
    this.guardRigs.forEach((g) => this.cityWorld.scene.remove(g.group));
    this.guardRigs = [];
    const offsets = computeGuardFormationOffsets(this.guardOrder, this.guardCount, this.playerYaw);
    for (let i = 0; i < this.guardCount; i++) {
      const g = buildHumanoid('guard', this.textures.contactShadow);
      g.group.position.set(
        this.playerPos.x + (offsets[i]?.dx ?? 1.5),
        0,
        this.playerPos.z + (offsets[i]?.dz ?? 1.5),
      );
      this.cityWorld.scene.add(g.group);
      this.guardRigs.push(g);
    }
  }

  private placeAtCityLocation(locId: CityLocationId): void {
    const loc = getCityLocation(locId);
    this.currentCityLoc = locId;
    this.playerPos.set(loc.spawnPos.x, 0, loc.spawnPos.z);
    this.playerYaw = loc.spawnYaw;
    this.playerPitch = -0.03;
    this.carState = {
      x: loc.spawnPos.x - 5.2,
      z: loc.spawnPos.z - 1.5,
      yaw: loc.spawnYaw,
      speed: 0,
    };
    this.guardHoldAnchor.copy(this.playerPos);
    if (this.mainVehicle) {
      this.mainVehicle.group.position.set(this.carState.x, 0, this.carState.z);
      this.mainVehicle.group.rotation.y = this.carState.yaw;
    }
    const offsets = computeGuardFormationOffsets(this.guardOrder, this.guardCount, this.playerYaw);
    this.guardRigs.forEach((g, i) => {
      // Spawn first two guards visibly flanking forward on initial city arrival
      if (locId === 'residence' && i < 2) {
        g.group.position.set(i === 0 ? -2.6 : 2.6, 0, loc.spawnPos.z - 5.2);
      } else {
        g.group.position.set(
          this.playerPos.x + (offsets[i]?.dx ?? 1.8),
          0,
          this.playerPos.z + (offsets[i]?.dz ?? 1.8),
        );
      }
    });
    this.activeInteractable = null;
  }

  // === MAIN SIMULATION LOOP ===

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsedTime += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
      }
    }

    if (this.phase === 'title') {
      this.fpBody.root.visible = false;
      this.updateTitleCamera();
      this.updateBeaconsAndCrew(dt);
      this.updateVehicleBeacons(dt);
      this.audio.updateLoops(false, 0, false, 0, dt);
      this.renderer.render(this.cityWorld.scene, this.camera);
    } else if (this.phase === 'playing') {
      this.updateActionAnimation(dt);
      this.updateFlightProgress(dt);
      this.drunkSway = Math.max(0, this.drunkSway - dt * 0.025);

      const isForeignCity = this.zone === 'city' && this.currentFlightDest !== 'home';
      const animProgress =
        this.actionAnim === 'none'
          ? 0
          : clamp(this.actionAnimTime / this.actionAnimDuration, 0, 1);

      if (this.zone === 'city') {
        if (this.inPanoramic && isForeignCity) {
          const pw = this.panoramicWorlds.get(this.currentFlightDest as Exclude<FlightDestinationId, 'home'>);
          if (pw) {
            this.updateInteriorSimulation(pw.scene, pw.colliders, 8.2, dt, pw.beaconRings, [
              { id: 'exit_pan', label: 'Лифт вниз — на улицу', pos: pw.exitPos, radius: 2.8, action: 'exit_panoramic' },
            ]);
            this.fpDashGroup.visible = false;
            this.fpBody.update({
              visible: true,
              walkPhase: this.walkBobPhase,
              speedNorm: this.isMovingLastFrame ? 0.85 : 0.04,
              anim: this.actionAnim,
              animProgress,
              pitch: this.playerPitch,
              time: this.elapsedTime,
            });
            if (this.camera.parent !== pw.scene) pw.scene.add(this.camera);
            this.renderer.render(pw.scene, this.camera);
          }
        } else if (this.inFsbInterior && this.fsbInterior) {
          this.updateInteriorSimulation(
            this.fsbInterior.scene,
            this.fsbInterior.colliders,
            10.2,
            dt,
            this.fsbInterior.beaconRings,
            [
              { id: 'fsb_desk', label: 'Отделы ФСБ, проверки и КПЗ', pos: this.fsbInterior.deskPos, radius: 3.4, action: 'fsb_dept' },
              { id: 'kpz_wing', label: 'Крыло КПЗ · Список задержанных', pos: this.fsbInterior.kpzPos, radius: 3.2, action: 'kpz_wing' },
              { id: 'exit_fsb', label: 'Выйти из здания ГУ ФСБ', pos: this.fsbInterior.exitPos, radius: 2.8, action: 'exit_fsb' },
            ],
          );
          this.fsbInterior.officers.forEach((o, idx) => {
            o.head.rotation.y = Math.sin(this.elapsedTime * 0.7 + idx) * 0.16;
          });
          this.fpDashGroup.visible = false;
          this.fpBody.update({
            visible: true,
            walkPhase: this.walkBobPhase,
            speedNorm: this.isMovingLastFrame ? 0.85 : 0.04,
            anim: this.actionAnim,
            animProgress,
            pitch: this.playerPitch,
            time: this.elapsedTime,
          });
          if (this.camera.parent !== this.fsbInterior.scene) this.fsbInterior.scene.add(this.camera);
          this.renderer.render(this.fsbInterior.scene, this.camera);
        } else if (this.activeInterior === 'shop' && this.shopInterior) {
          this.updateInteriorSimulation(
            this.shopInterior.scene,
            this.shopInterior.colliders,
            7.2,
            dt,
            this.shopInterior.beaconRings,
            [
              { id: 'shop_counter', label: 'Касса · Купить товары', pos: this.shopInterior.mainPos, radius: 3.0, action: 'shop_counter' },
              { id: 'shop_suspect', label: 'Задержать нарушителя в магазине', pos: this.shopInterior.extraPos ?? { x: 2.4, z: 0.8 }, radius: 2.6, action: 'shop_suspect' },
              { id: 'exit_shop', label: 'Выйти из магазина', pos: this.shopInterior.exitPos, radius: 2.6, action: 'exit_shop' },
            ],
          );
          this.fpDashGroup.visible = false;
          this.fpBody.update({ visible: true, walkPhase: this.walkBobPhase, speedNorm: this.isMovingLastFrame ? 0.85 : 0.04, anim: this.actionAnim, animProgress, pitch: this.playerPitch, time: this.elapsedTime });
          if (this.camera.parent !== this.shopInterior.scene) this.shopInterior.scene.add(this.camera);
          this.renderer.render(this.shopInterior.scene, this.camera);
        } else if ((this.activeInterior === 'alfa_bank' && this.alfaBankInterior) || (this.activeInterior === 'tinkoff_bank' && this.tinkoffBankInterior)) {
          const bw = this.activeInterior === 'alfa_bank' ? this.alfaBankInterior! : this.tinkoffBankInterior!;
          const bName = this.activeInterior === 'alfa_bank' ? 'Альфа-Банк' : 'Тинькофф Банк';
          this.updateInteriorSimulation(
            bw.scene,
            bw.colliders,
            8.2,
            dt,
            bw.beaconRings,
            [
              { id: 'bank_teller', label: `${bName} · Счета, аудит и задержание`, pos: bw.mainPos, radius: 3.2, action: 'bank_teller' },
              { id: 'exit_bank', label: `Выйти из ${bName}`, pos: bw.exitPos, radius: 2.6, action: 'exit_bank' },
            ],
          );
          this.fpDashGroup.visible = false;
          this.fpBody.update({ visible: true, walkPhase: this.walkBobPhase, speedNorm: this.isMovingLastFrame ? 0.85 : 0.04, anim: this.actionAnim, animProgress, pitch: this.playerPitch, time: this.elapsedTime });
          if (this.camera.parent !== bw.scene) bw.scene.add(this.camera);
          this.renderer.render(bw.scene, this.camera);
        } else if (this.activeInterior === 'business_center' && this.businessInterior) {
          const officeHints = (this.businessInterior.officeSpots ?? []).map((o) => ({
            id: o.id,
            label: o.label,
            pos: o.pos,
            radius: 2.8,
            action: o.id as InteractableHint['action'],
          }));
          officeHints.push({ id: 'exit_business', label: 'Выйти из Бизнес-центра', pos: this.businessInterior.exitPos, radius: 2.8, action: 'exit_business' });
          this.updateInteriorSimulation(this.businessInterior.scene, this.businessInterior.colliders, 10.2, dt, this.businessInterior.beaconRings, officeHints);
          this.fpDashGroup.visible = false;
          this.fpBody.update({ visible: true, walkPhase: this.walkBobPhase, speedNorm: this.isMovingLastFrame ? 0.85 : 0.04, anim: this.actionAnim, animProgress, pitch: this.playerPitch, time: this.elapsedTime });
          if (this.camera.parent !== this.businessInterior.scene) this.businessInterior.scene.add(this.camera);
          this.renderer.render(this.businessInterior.scene, this.camera);
        } else if (isForeignCity) {
          const cw = this.getOrCreateCountryWorld(this.currentFlightDest as Exclude<FlightDestinationId, 'home'>);
          this.updateForeignCitySimulation(cw, dt);
          this.fpDashGroup.visible = false;
          this.fpBody.update({
            visible: true,
            walkPhase: this.walkBobPhase,
            speedNorm: this.actionAnim === 'climb_stairs' || this.actionAnim === 'descend_stairs' ? 0.92 : this.isMovingLastFrame ? 0.85 : 0.04,
            anim: this.actionAnim,
            animProgress,
            pitch: this.playerPitch,
            time: this.elapsedTime,
          });
          if (this.camera.parent !== cw.scene) cw.scene.add(this.camera);
          this.renderer.render(cw.scene, this.camera);
        } else {
          this.updateCitySimulation(dt);
          this.updateBeaconsAndCrew(dt);
          this.updateVehicleBeacons(dt);
          this.updateFsbOfficersAndDetention(dt);
          this.updatePoliceAndSquadVan(dt);
          this.fpDashGroup.visible = this.controlMode !== 'walk';
          this.fpBody.update({
            visible: this.controlMode === 'walk',
            walkPhase: this.walkBobPhase,
            speedNorm: this.actionAnim === 'climb_stairs' || this.actionAnim === 'descend_stairs' ? 0.92 : this.isMovingLastFrame ? 0.85 : 0.04,
            anim: this.actionAnim,
            animProgress,
            pitch: this.playerPitch,
            time: this.elapsedTime,
          });
          if (this.camera.parent !== this.cityWorld.scene) this.cityWorld.scene.add(this.camera);
          this.renderer.render(this.cityWorld.scene, this.camera);
        }
      } else {
        this.fpDashGroup.visible = false;
        this.updatePlaneSimulation(dt);
        this.fpBody.update({
          visible: true,
          walkPhase: this.walkBobPhase,
          speedNorm: this.actionAnim === 'descend_stairs' ? 0.9 : this.isMovingLastFrame ? 0.78 : 0.04,
          anim: this.actionAnim,
          animProgress,
          pitch: this.planePlayerPitch,
          time: this.elapsedTime,
        });
        const dest = getFlightDestination(this.targetFlightDest);
        const tel = computeFlightTelemetry(this.flightPhase, this.flightProgress);
        this.planeWorld.updateFlightVisuals(
          tel.altitudeMeters,
          tel.airspeedKmh,
          tel.pitchRad,
          dest.skyTop,
          dest.skyHorizon,
          this.elapsedTime,
          dt,
        );
        this.updatePlaneCrew(dt);
        if (this.camera.parent !== this.planeWorld.scene) this.planeWorld.scene.add(this.camera);
        this.renderer.render(this.planeWorld.scene, this.camera);
      }
    } else {
      // Paused or GameOver renders static current scene cleanly
      if (this.zone === 'city') {
        this.renderer.render(this.cityWorld.scene, this.camera);
      } else {
        this.renderer.render(this.planeWorld.scene, this.camera);
      }
      this.audio.updateLoops(false, 0, false, 0, dt);
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.14) {
      this.hudSyncTimer = 0;
      this.emitSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleCamera(): void {
    const t = this.elapsedTime * 0.14;
    const cx = -4.5 + Math.sin(t) * 8;
    const cz = 16 + Math.cos(t * 0.7) * 4;
    this.camera.position.set(cx, 7.6 + Math.sin(t * 1.4) * 0.6, cz);
    this._tmpLook.set(-9.5, 4.2, -22);
    this.camera.lookAt(this._tmpLook);
    this.camera.updateMatrixWorld(true);
    this.fpDashGroup.visible = false;
  }

  private updateFlightProgress(dt: number): void {
    const dest = getFlightDestination(this.targetFlightDest);
    if (this.flightPhase === 'takeoff') {
      this.flightProgress += dt / 5.5;
      if (this.flightProgress >= 1) {
        this.flightPhase = 'cruise';
        this.flightProgress = 0;
        this.audio.playCabinChime();
        this.showToast(`Эшелон 10 200 м! Можно обсудить переговоры в зале или вызвать стюарда.`);
      }
    } else if (this.flightPhase === 'cruise') {
      this.flightProgress += dt / Math.max(8, dest.flightDurationSec);
      if (this.flightProgress >= 1) {
        this.flightPhase = 'landing';
        this.flightProgress = 0;
        this.audio.playCabinChime();
        this.showToast(`Капитан: Подлетаем к ${dest.city}. Пристегните ремни — посадка!`);
      }
    } else if (this.flightPhase === 'landing') {
      this.flightProgress += dt / 5.0;
      if (this.flightProgress >= 1) {
        this.flightPhase = 'parked';
        this.flightProgress = 0;
        this.currentFlightDest = this.targetFlightDest;
        this.stats.flightsCompleted += 1;
        this.audio.playCabinChime();
        this.showToast(`Приземлились: ${dest.city}! Пройдите в зал переговоров или выйдите из самолёта.`);
        this.persist();
      }
    }
  }

  private updateCitySimulation(dt: number): void {
    const fwdInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMove.y;
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMove.x;

    const fwd = this.modalOpen ? 0 : clamp(fwdInput, -1, 1);
    const side = this.modalOpen ? 0 : clamp(strafeInput, -1, 1);

    if (this.controlMode === 'walk') {
      const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 9.5 : 5.8;
      const sin = Math.sin(this.playerYaw);
      const cos = Math.cos(this.playerYaw);
      const vx = (-sin * fwd + cos * side) * speed;
      const vz = (-cos * fwd - sin * side) * speed;
      const rawNext = clampToCityBounds(this.playerPos.x + vx * dt, this.playerPos.z + vz * dt, 2.5);
      const slid = stepWithWallSliding(
        this.playerPos.x,
        this.playerPos.z,
        rawNext.x,
        rawNext.z,
        0.75,
        this.cityWorld.colliders,
      );
      const moved = Math.hypot(slid.x - this.playerPos.x, slid.z - this.playerPos.z);
      this.isMovingLastFrame = moved > 0.004;
      this.playerPos.x = slid.x;
      this.playerPos.z = slid.z;

      if (moved > 0.005) {
        this.walkBobPhase += moved * 2.1;
        const stepIdx = Math.floor(this.walkBobPhase / Math.PI);
        if (stepIdx !== this.lastStepIndex) {
          this.lastStepIndex = stepIdx;
          this.audio.playFootstep('stone');
        }
      }
      const pStair = this.actionAnimDuration > 0 ? clamp(this.actionAnimTime / this.actionAnimDuration, 0, 1) : 0;
      const onStairs = this.actionAnim === 'climb_stairs' || this.actionAnim === 'descend_stairs';
      if (onStairs) {
        // Move diagonally along the ACTUAL 3D red-carpet aircraft boarding staircase at x = -3.5!
        const startZ = this.actionAnim === 'climb_stairs' ? 62.2 : 67.8;
        const endZ = this.actionAnim === 'climb_stairs' ? 67.8 : 62.2;
        const startY = this.actionAnim === 'climb_stairs' ? 1.58 : 4.68;
        const endY = this.actionAnim === 'climb_stairs' ? 4.68 : 1.58;
        const stepPulse = Math.abs(Math.sin(pStair * Math.PI * 10)) * 0.085;
        this.playerPos.x = -3.5;
        this.playerPos.z = THREE.MathUtils.lerp(startZ, endZ, pStair);
        this.camera.position.set(
          -3.5,
          THREE.MathUtils.lerp(startY, endY, pStair) + stepPulse,
          this.playerPos.z,
        );
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.actionAnim === 'climb_stairs' ? Math.PI : 0;
        this.camera.rotation.x = this.actionAnim === 'climb_stairs' ? 0.2 : -0.18;
        this.camera.rotation.z = Math.sin(pStair * Math.PI * 10) * 0.015;
        this.camera.updateMatrixWorld(true);
      } else {
        const drinkTilt =
          this.actionAnim === 'drink_whiskey' || this.actionAnim === 'drink_coffee'
            ? Math.sin((this.actionAnimTime / this.actionAnimDuration) * Math.PI) * 0.14
            : 0;
        const swayZ = this.drunkSway * Math.sin(this.elapsedTime * 1.9) * 0.035;
        const bobY = moved > 0.005 ? Math.sin(this.walkBobPhase) * 0.055 : 0;
        this.camera.position.set(this.playerPos.x, 1.68 + bobY, this.playerPos.z);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.playerYaw;
        this.camera.rotation.x = this.playerPitch + drinkTilt;
        this.camera.rotation.z = swayZ;
        this.camera.updateMatrixWorld(true);
      }

      // Update closest city location badge
      let bestDist = 999;
      let bestLoc = this.currentCityLoc;
      CITY_LOCATIONS.forEach((loc) => {
        const d = Math.hypot(this.playerPos.x - loc.spawnPos.x, this.playerPos.z - loc.spawnPos.z);
        if (d < bestDist && d < 24) {
          bestDist = d;
          bestLoc = loc.id;
        }
      });
      this.currentCityLoc = bestLoc;
      this.audio.updateLoops(true, -1, false, 0, dt);
    } else if (this.controlMode === 'drive_self') {
      const steer = -side;
      const brake = this.keys.has('Space') || this.touchBrake;
      const next = stepVehiclePhysics(this.carState, { throttle: fwd, steer, brake }, this.selectedVehicle, dt);
      const slidCar = stepWithWallSliding(
        this.carState.x,
        this.carState.z,
        next.x,
        next.z,
        1.75,
        this.cityWorld.colliders,
      );
      this.carState = {
        x: slidCar.x,
        z: slidCar.z,
        yaw: next.yaw,
        speed: slidCar.hit ? next.speed * 0.25 : next.speed,
      };
      this.distAccumMeters += next.distMoved;
      if (this.distAccumMeters >= 200) {
        this.stats.distanceDrivenKm += 0.2;
        this.distAccumMeters -= 200;
      }

      this.carSteerVisual = THREE.MathUtils.damp(this.carSteerVisual, steer * 0.85, 8, dt);
      this.fpWheelMesh.position.x = -0.04;
      this.fpWheelMesh.rotation.z = this.carSteerVisual;
      this.playerYaw = THREE.MathUtils.damp(this.playerYaw, this.carState.yaw, 5.5, dt);

      const spec = getVehicleSpec(this.selectedVehicle);
      const eyeY = spec.isSUV ? 1.48 : spec.isCoupe ? 1.12 : 1.28;
      this.camera.position.set(this.carState.x, eyeY, this.carState.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.carState.yaw + (this.playerYaw - this.carState.yaw) * 0.35;
      this.camera.rotation.x = this.playerPitch * 0.4 - 0.03;
      this.camera.rotation.z = -steer * Math.min(0.035, Math.abs(this.carState.speed) * 0.002);

      // Keep main vehicle parked under camera (hide roof glass clutter by shifting slightly ahead visually via fpDash)
      this.playerPos.set(this.carState.x, 0, this.carState.z);
      this.audio.updateLoops(true, Math.abs(this.carState.speed) / spec.maxSpeed, this.sirenActive, 0, dt);
    } else if (this.controlMode === 'drive_chauffeured') {
      if (this.driverTarget && this.driverRoute.length >= 2) {
        this.driverProgress += dt * 0.14;
        const p = samplePolyline(this.driverRoute, Math.min(1, this.driverProgress));
        const moved = Math.hypot(p.x - this.carState.x, p.z - this.carState.z);
        this.carState.speed = moved / Math.max(0.001, dt);
        this.carState.x = p.x;
        this.carState.z = p.z;
        this.carState.yaw = p.yaw;
        this.distAccumMeters += moved;
        if (this.distAccumMeters >= 200) {
          this.stats.distanceDrivenKm += 0.2;
          this.distAccumMeters -= 200;
        }

        // First-person rear passenger seat perspective (free look around!)
        this.camera.position.set(this.carState.x, 1.38, this.carState.z);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.carState.yaw + (this.isDragging ? this.playerYaw - this.carState.yaw : 0);
        this.camera.rotation.x = -0.02 + this.playerPitch * 0.3;
        this.fpWheelMesh.rotation.z = Math.sin(this.elapsedTime * 1.4) * 0.08;
        this.playerPos.set(this.carState.x, 0, this.carState.z);
        this.audio.updateLoops(true, 0.55, this.sirenActive, 0, dt);

        if (this.driverProgress >= 1) {
          const arrived = this.driverTarget;
          this.currentCityLoc = arrived;
          this.driverTarget = null;
          this.exitVehicle();
          this.placeAtCityLocation(arrived);
          this.persist();
          const loc = getCityLocation(arrived);
          this.showToast(`Водитель доставил вас: ${loc.name}`);
        }
      }
    }

    // Position main vehicle & escort SUVs
    if (this.mainVehicle) {
      this.mainVehicle.group.visible = this.controlMode === 'walk';
      this.mainVehicle.group.position.set(this.carState.x, 0, this.carState.z);
      this.mainVehicle.group.rotation.y = this.carState.yaw;
      this.mainVehicle.wheels.forEach((w) => {
        w.rotation.x -= this.carState.speed * dt * 2.2;
      });
    }
    this.escortRigs.forEach((rig, i) => {
      const dist = i === 0 ? -9.2 : 9.2;
      const targetX = this.carState.x + Math.sin(this.carState.yaw) * dist;
      const targetZ = this.carState.z + Math.cos(this.carState.yaw) * dist;
      if (this.controlMode === 'walk') {
        rig.group.position.x = THREE.MathUtils.damp(rig.group.position.x, targetX, 2.5, dt);
        rig.group.position.z = THREE.MathUtils.damp(rig.group.position.z, targetZ, 2.5, dt);
      } else {
        rig.group.position.set(
          THREE.MathUtils.damp(rig.group.position.x, targetX, 6.5, dt),
          0,
          THREE.MathUtils.damp(rig.group.position.z, targetZ, 6.5, dt),
        );
      }
      rig.group.rotation.y = THREE.MathUtils.damp(rig.group.rotation.y, this.carState.yaw, 5, dt);
      rig.wheels.forEach((w) => {
        w.rotation.x -= this.carState.speed * dt * 2.2;
      });
    });

    // Update live FSO bodyguard formation AI
    const anchor = this.guardOrder === 'hold' ? this.guardHoldAnchor : this.playerPos;
    const offsets = computeGuardFormationOffsets(this.guardOrder, this.guardCount, this.playerYaw);
    this.guardRigs.forEach((g, i) => {
      const visible = this.controlMode === 'walk';
      g.group.visible = visible;
      if (!visible) return;
      const tx = anchor.x + (offsets[i]?.dx ?? 1.5);
      const tz = anchor.z + (offsets[i]?.dz ?? 1.5);
      const dx = tx - g.group.position.x;
      const dz = tz - g.group.position.z;
      const dist = Math.hypot(dx, dz);
      const maxSpd = this.guardOrder === 'alert' ? 7.8 : 5.4;
      if (dist > 0.25) {
        const step = Math.min(dist, maxSpd * dt);
        g.group.position.x += (dx / dist) * step;
        g.group.position.z += (dz / dist) * step;
        const targetYaw = Math.atan2(-dx, -dz);
        g.group.rotation.y = THREE.MathUtils.damp(g.group.rotation.y, targetYaw, 6, dt);
        const swing = Math.sin(this.elapsedTime * 11 + i * 1.4) * 0.45;
        g.leftLeg.rotation.x = swing;
        g.rightLeg.rotation.x = -swing;
        g.leftArm.rotation.x = -swing * 0.65;
        g.rightArm.rotation.x = swing * 0.65;
      } else {
        g.leftLeg.rotation.x *= 0.8;
        g.rightLeg.rotation.x *= 0.8;
        g.leftArm.rotation.x *= 0.8;
        g.rightArm.rotation.x *= 0.8;
        const faceYaw = this.guardOrder === 'perimeter'
          ? Math.atan2(g.group.position.x - anchor.x, g.group.position.z - anchor.z) + Math.PI
          : this.playerYaw;
        g.group.rotation.y = THREE.MathUtils.damp(g.group.rotation.y, faceYaw, 4, dt);
      }
    });

    this.updateCityInteractable();
  }

  private updatePlaneSimulation(dt: number): void {
    const fwd = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
            (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
            this.touchMove.y,
          -1,
          1,
        );
    const side = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
            (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
            this.touchMove.x,
          -1,
          1,
        );

    const speed = 4.2;
    const sin = Math.sin(this.planePlayerYaw);
    const cos = Math.cos(this.planePlayerYaw);
    const vx = (-sin * fwd + cos * side) * speed;
    const vz = (-cos * fwd - sin * side) * speed;

    const nx = clamp(this.planePlayerPos.x + vx * dt, -1.75, 1.75);
    const nz = clamp(this.planePlayerPos.z + vz * dt, -8.8, 10.8);

    // Prevent clipping straight through the center conference table
    let finalX = nx;
    if (nz > -4.2 && nz < 1.2 && Math.abs(nx) < 1.05) {
      finalX = nx >= 0 ? 1.05 : -1.05;
    }

    const moved = Math.hypot(finalX - this.planePlayerPos.x, nz - this.planePlayerPos.z);
    this.isMovingLastFrame = moved > 0.004;
    this.planePlayerPos.x = finalX;
    this.planePlayerPos.z = nz;

    if (moved > 0.004) {
      this.walkBobPhase += moved * 2.3;
      const stepIdx = Math.floor(this.walkBobPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.audio.playFootstep('carpet');
      }
    }

    const drinkTilt =
      this.actionAnim === 'drink_whiskey' || this.actionAnim === 'drink_coffee'
        ? Math.sin((this.actionAnimTime / this.actionAnimDuration) * Math.PI) * 0.14
        : 0;
    const descendDrop =
      this.actionAnim === 'descend_stairs'
        ? (this.actionAnimTime / this.actionAnimDuration) * -1.1
        : 0;
    const swayZ = this.drunkSway * Math.sin(this.elapsedTime * 1.9) * 0.035;
    const bobY = moved > 0.004 ? Math.sin(this.walkBobPhase) * 0.035 : 0;
    this.camera.position.set(this.planePlayerPos.x, 1.62 + bobY + descendDrop, this.planePlayerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.planePlayerYaw;
    this.camera.rotation.x = this.planePlayerPitch + this.planeWorld.cabinGroup.rotation.x + drinkTilt;
    this.camera.rotation.z = this.planeWorld.cabinGroup.rotation.z + swayZ;
    this.camera.updateMatrixWorld(true);

    const tel = computeFlightTelemetry(this.flightPhase, this.flightProgress);
    const jetLevel =
      this.flightPhase === 'parked' ? 0.12 : clamp(tel.airspeedKmh / 860, 0.28, 1);
    this.audio.updateLoops(true, -1, false, jetLevel, dt);

    this.updatePlaneInteractable();
  }

  private updatePlaneCrew(dt: number): void {
    const t = this.elapsedTime;
    this.planeWorld.captain.head.rotation.y = Math.sin(t * 0.6) * 0.18;
    this.planeWorld.copilot.head.rotation.y = Math.cos(t * 0.5) * 0.15;

    // Animated Steward walk-up delivery to conference table!
    if (this.stewardDelivering) {
      this.stewardDeliveryTimer += dt;
      const total = 4.2;
      const st = this.planeWorld.steward1;
      if (this.stewardDeliveryTimer < 1.8) {
        const p = this.stewardDeliveryTimer / 1.8;
        st.group.position.set(
          THREE.MathUtils.lerp(0.95, 0.9, p),
          0,
          THREE.MathUtils.lerp(5.4, 0.3, p),
        );
        st.group.rotation.y = 0; // walks forward toward table (-Z)
        const swing = Math.sin(t * 10) * 0.4;
        st.leftLeg.rotation.x = swing;
        st.rightLeg.rotation.x = -swing;
        st.leftArm.rotation.x = 0.72;
        st.rightArm.rotation.x = 0.72;
      } else if (this.stewardDeliveryTimer < 2.4) {
        // Places silver tray gently on conference table!
        if (!this.planeFoodOnTable) {
          this.planeFoodOnTable = true;
          this.planeWorld.carriedMealTray.visible = false;
          this.planeWorld.tableMealTray.visible = true;
          this.audio.playClick();
          this.showToast('Обед подан на стол! Нажмите [E] у стола, чтобы поесть.');
          this.emitSnapshot();
        }
        st.leftLeg.rotation.x = 0;
        st.rightLeg.rotation.x = 0;
        st.leftArm.rotation.x = 0.35;
        st.rightArm.rotation.x = 0.35;
        st.group.rotation.y = Math.PI * 0.45;
      } else if (this.stewardDeliveryTimer < total) {
        const p = (this.stewardDeliveryTimer - 2.4) / (total - 2.4);
        st.group.position.set(
          THREE.MathUtils.lerp(0.9, 0.95, p),
          0,
          THREE.MathUtils.lerp(0.3, 5.4, p),
        );
        st.group.rotation.y = Math.PI;
        const swing = Math.sin(t * 10) * 0.4;
        st.leftLeg.rotation.x = swing;
        st.rightLeg.rotation.x = -swing;
        st.leftArm.rotation.x = -swing * 0.5;
        st.rightArm.rotation.x = swing * 0.5;
      } else {
        this.stewardDelivering = false;
        st.group.position.set(0.95, 0, 5.4);
        st.group.rotation.y = -Math.PI * 0.55;
        st.leftLeg.rotation.x = 0;
        st.rightLeg.rotation.x = 0;
        st.leftArm.rotation.x = 0;
        st.rightArm.rotation.x = 0;
      }
    } else {
      this.planeWorld.steward1.head.rotation.y = Math.sin(t * 0.9) * 0.22;
    }

    this.planeWorld.steward2.group.rotation.y = Math.atan2(
      this.planePlayerPos.x - this.planeWorld.steward2.group.position.x,
      this.planePlayerPos.z - this.planeWorld.steward2.group.position.z,
    ) + Math.PI;
    this.planeWorld.diplomat.head.rotation.y = Math.sin(t * 0.7) * 0.16;
    this.planeWorld.interactRings.forEach((r, i) => {
      const s = 1 + Math.sin(t * 3 + i) * 0.08;
      r.scale.set(s, s, 1);
    });
  }

  private updateFsbOfficersAndDetention(dt: number): void {
    const officers = this.cityWorld.fsbOfficers;
    const suspects = this.cityWorld.suspects;
    if (officers.length === 0 || suspects.length === 0) return;

    const off = officers[0];
    const sus = suspects[0];
    if (this.detentionActive) {
      this.detentionTimer += dt;
      if (this.detentionTimer < 2.2) {
        // Officer approaches suspect
        const p = this.detentionTimer / 2.2;
        off.group.position.set(
          THREE.MathUtils.lerp(39, 30.8, p),
          0,
          THREE.MathUtils.lerp(-12, -10, p),
        );
        off.group.rotation.y = Math.PI / 2;
        const swing = Math.sin(this.elapsedTime * 11) * 0.42;
        off.leftLeg.rotation.x = swing;
        off.rightLeg.rotation.x = -swing;
      } else if (this.detentionTimer < 5.0) {
        // Officer raises red FSB ID booklet in front of suspect; suspect raises hands!
        off.leftLeg.rotation.x = 0;
        off.rightLeg.rotation.x = 0;
        off.rightArm.rotation.x = 1.15;
        if (this.officerBadgeMesh) this.officerBadgeMesh.visible = true;
        sus.leftArm.rotation.x = 2.4;
        sus.rightArm.rotation.x = 2.4;
      } else if (this.detentionTimer < 8.5) {
        // Escort suspect back toward FSB HQ door!
        if (this.officerBadgeMesh) this.officerBadgeMesh.visible = false;
        const p = (this.detentionTimer - 5.0) / 3.5;
        off.rightArm.rotation.x = 0.25;
        off.group.position.set(THREE.MathUtils.lerp(30.8, 41.5, p), 0, THREE.MathUtils.lerp(-10, -14.5, p));
        off.group.rotation.y = -Math.PI / 2;
        sus.group.position.set(THREE.MathUtils.lerp(29, 39.8, p), 0, THREE.MathUtils.lerp(-10, -14.5, p));
        sus.group.rotation.y = -Math.PI / 2;
        const swing = Math.sin(this.elapsedTime * 10) * 0.4;
        off.leftLeg.rotation.x = swing;
        off.rightLeg.rotation.x = -swing;
        sus.leftLeg.rotation.x = swing;
        sus.rightLeg.rotation.x = -swing;
      } else {
        // Reset cleanly for future detention orders
        this.detentionActive = false;
        off.group.position.set(39, 0, -12);
        off.group.rotation.y = Math.PI / 2;
        off.leftLeg.rotation.x = 0;
        off.rightLeg.rotation.x = 0;
        off.rightArm.rotation.x = 0;
        sus.group.position.set(29, 0, -10);
        sus.group.rotation.y = -Math.PI / 2;
        sus.leftLeg.rotation.x = 0;
        sus.rightLeg.rotation.x = 0;
        sus.leftArm.rotation.x = 0;
        sus.rightArm.rotation.x = 0;
      }
    } else {
      officers.forEach((o, i) => {
        o.head.rotation.y = Math.sin(this.elapsedTime * 0.65 + i) * 0.2;
      });
    }
  }

  private updatePoliceAndSquadVan(dt: number): void {
    // Animate police checkpoint barriers smoothly up/down
    const targetN = this.policeBarrierOpen.north ? -Math.PI * 0.46 : 0;
    const targetW = this.policeBarrierOpen.west ? -Math.PI * 0.46 : 0;
    this.cityWorld.barrierNorth.rotation.z = THREE.MathUtils.damp(this.cityWorld.barrierNorth.rotation.z, targetN, 4.5, dt);
    this.cityWorld.barrierWest.rotation.z = THREE.MathUtils.damp(this.cityWorld.barrierWest.rotation.z, targetW, 4.5, dt);

    // Subtle police officer head scan & salute wave when barrier opened
    this.cityWorld.policeOfficers.forEach((cop, i) => {
      cop.head.rotation.y = Math.sin(this.elapsedTime * 0.75 + i * 1.3) * 0.22;
      const open = i === 0 ? this.policeBarrierOpen.north : this.policeBarrierOpen.west;
      cop.rightArm.rotation.x = THREE.MathUtils.damp(cop.rightArm.rotation.x, open ? 1.8 : 0, 5, dt);
    });

    // FSB Armored Squad Van dispatch animation + flashing blue/red roof bar
    const van = this.cityWorld.fsbSquadVan;
    const barBlue = van.userData.barBlue as THREE.Mesh | undefined;
    const barRed = van.userData.barRed as THREE.Mesh | undefined;
    if (this.fsbSquadActive && this.fsbSquadTarget) {
      this.fsbSquadTimer += dt;
      van.position.x = THREE.MathUtils.damp(van.position.x, this.fsbSquadTarget.x, 1.4, dt);
      van.position.z = THREE.MathUtils.damp(van.position.z, this.fsbSquadTarget.z, 1.4, dt);
      van.rotation.y = THREE.MathUtils.damp(van.rotation.y, this.fsbSquadTarget.yaw, 2.2, dt);
      const flash = Math.sin(this.elapsedTime * 18) > 0;
      if (barBlue) barBlue.visible = flash;
      if (barRed) barRed.visible = !flash;
      if (this.fsbSquadTimer > 12) {
        this.fsbSquadActive = false;
        this.fsbSquadTarget = null;
        this.fsbSquadMessage = null;
      }
    } else {
      van.position.x = THREE.MathUtils.damp(van.position.x, 32, 0.8, dt);
      van.position.z = THREE.MathUtils.damp(van.position.z, -14, 0.8, dt);
      van.rotation.y = THREE.MathUtils.damp(van.rotation.y, Math.PI / 2, 1.2, dt);
      if (barBlue) barBlue.visible = true;
      if (barRed) barRed.visible = true;
    }
  }

  private updateBeaconsAndCrew(_dt: number): void {
    const t = this.elapsedTime;
    this.cityWorld.beaconRings.forEach((ring, i) => {
      const s = 1 + Math.sin(t * 2.5 + i) * 0.07;
      ring.scale.set(s, s, 1);
    });
  }

  private updateVehicleBeacons(_dt: number): void {
    const flash = Math.sin(this.elapsedTime * 16) > 0;
    const all: VehicleRig[] = this.mainVehicle
      ? [this.mainVehicle, ...this.escortRigs]
      : [...this.escortRigs];
    all.forEach((rig) => {
      const redMat = rig.beaconRed.material as THREE.MeshStandardMaterial;
      const blueMat = rig.beaconBlue.material as THREE.MeshStandardMaterial;
      if (this.sirenActive) {
        redMat.emissiveIntensity = flash ? 2.6 : 0.2;
        blueMat.emissiveIntensity = flash ? 0.2 : 2.6;
      } else {
        redMat.emissiveIntensity = 0.08;
        blueMat.emissiveIntensity = 0.08;
      }
    });
  }

  private updateCityInteractable(): void {
    if (this.controlMode !== 'walk') {
      this.activeInteractable = null;
      return;
    }
    const hints: InteractableHint[] = [
      {
        id: 'car_self',
        label: 'Сесть за руль самому · [F]',
        zone: 'city',
        pos: { x: this.carState.x, y: 0, z: this.carState.z },
        radius: 4.2,
        action: 'enter_car_driver',
      },
      {
        id: 'res_desk',
        label: 'Белый дом · Указы и документы',
        zone: 'city',
        pos: { x: 0, y: 0, z: -11 },
        radius: 5.5,
        action: 'decree',
      },
      {
        id: 'parliament',
        label: 'Выступить в Парламенте',
        zone: 'city',
        pos: { x: -34, y: 0, z: -8 },
        radius: 6,
        action: 'parliament',
      },
      {
        id: 'security_hq',
        label: 'Войти в здание ГУ ФСБ (Отделы и КПЗ)',
        zone: 'city',
        pos: { x: 34, y: 0, z: -8 },
        radius: 7.5,
        action: 'enter_fsb',
      },
      {
        id: 'press_center',
        label: 'Пресс-конференция',
        zone: 'city',
        pos: { x: -33, y: 0, z: 24 },
        radius: 6,
        action: 'press',
      },
      {
        id: 'business',
        label: 'Войти в Бизнес-центр (6 кабинетов)',
        zone: 'city',
        pos: { x: 38, y: 0, z: 24 },
        radius: 7,
        action: 'enter_business',
      },
      {
        id: 'shop',
        label: 'Войти в магазин «24/7 Гастроном»',
        zone: 'city',
        pos: { x: -20, y: 0, z: 22 },
        radius: 6.5,
        action: 'enter_shop',
      },
      {
        id: 'alfa_bank',
        label: 'Войти в Альфа-Банк',
        zone: 'city',
        pos: { x: 20, y: 0, z: -10 },
        radius: 6.5,
        action: 'enter_alfa',
      },
      {
        id: 'tinkoff_bank',
        label: 'Войти в Тинькофф Банк',
        zone: 'city',
        pos: { x: 20, y: 0, z: 22 },
        radius: 6.5,
        action: 'enter_tinkoff',
      },
      {
        id: 'police_post_north',
        label: 'Пост ДПС · Диалог / Удост. / Наряд ФСБ',
        zone: 'city',
        pos: { x: 0, y: 0, z: 16 },
        radius: 6.5,
        action: 'police_post_north',
      },
      {
        id: 'police_post_west',
        label: 'Пост ДПС (Запад) · Диалог / Наряд ФСБ',
        zone: 'city',
        pos: { x: -13, y: 0, z: 10 },
        radius: 6.5,
        action: 'police_post_west',
      },
      {
        id: 'board_plane',
        label: 'Подняться на Борт №1 (Трап)',
        zone: 'city',
        pos: { x: -3.5, y: 0, z: 58 },
        radius: 8.5,
        action: 'board_plane',
      },
    ];
    let best: InteractableHint | null = null;
    let bestDist = 999;
    for (const h of hints) {
      const d = Math.hypot(this.playerPos.x - h.pos.x, this.playerPos.z - h.pos.z);
      if (d <= h.radius && d < bestDist) {
        best = h;
        bestDist = d;
      }
    }
    this.activeInteractable = best;
  }

  private updatePlaneInteractable(): void {
    const hints: InteractableHint[] = [
      {
        id: 'captain',
        label: 'Капитан · Маршрут и взлёт',
        zone: 'plane',
        pos: { x: 0, y: 0, z: -8.5 },
        radius: 2.8,
        action: 'captain',
      },
      {
        id: 'negotiation',
        label: this.planeFoodOnTable ? 'Поесть горячий обед за столом' : 'Переговоры с делегацией',
        zone: 'plane',
        pos: { x: 0, y: 0, z: 1.4 },
        radius: 3.1,
        action: this.planeFoodOnTable ? 'eat_table_meal' : 'negotiation',
      },
      {
        id: 'steward',
        label: 'Стюард · Еда, кофе и сервис',
        zone: 'plane',
        pos: { x: 0, y: 0, z: 5.4 },
        radius: 2.8,
        action: 'steward',
      },
      {
        id: 'exit_plane',
        label: this.flightPhase === 'parked' ? 'Выйти на трап в город' : 'Идёт полёт (сначала посадка)',
        zone: 'plane',
        pos: { x: 0, y: 0, z: 10.6 },
        radius: 2.4,
        action: 'exit_plane',
      },
    ];
    let best: InteractableHint | null = null;
    let bestDist = 999;
    for (const h of hints) {
      const d = Math.hypot(this.planePlayerPos.x - h.pos.x, this.planePlayerPos.z - h.pos.z);
      if (d <= h.radius && d < bestDist) {
        best = h;
        bestDist = d;
      }
    }
    this.activeInteractable = best;
  }

  private isMovingLastFrame = false;

  private updateActionAnimation(dt: number): void {
    if (this.actionAnim === 'none') return;
    this.actionAnimTime += dt;
    const p = this.actionAnimTime / this.actionAnimDuration;

    if ((this.actionAnim === 'drink_whiskey' || this.actionAnim === 'drink_coffee') && !this.actionAnimSipPlayed && p >= 0.42) {
      this.actionAnimSipPlayed = true;
      this.audio.playDrinkSip();
    }
    if ((this.actionAnim === 'climb_stairs' || this.actionAnim === 'descend_stairs') && Math.floor(p * 5) !== this.lastStepIndex) {
      this.lastStepIndex = Math.floor(p * 5);
      this.audio.playFootstep('stone');
    }

    if (p >= 1) {
      const doneKind = this.actionAnim;
      this.actionAnim = 'none';
      this.actionAnimTime = 0;
      if (doneKind === 'climb_stairs') {
        this.finishBoardPlane();
      } else if (doneKind === 'descend_stairs') {
        this.finishExitPlane();
      } else if (doneKind === 'drink_whiskey') {
        this.showToast('Отличный виски! Силы восстановлены.');
      }
    }
  }

  private updateForeignCitySimulation(cw: CountryWorld, dt: number): void {
    const fwd = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
            (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
            this.touchMove.y,
          -1,
          1,
        );
    const side = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
            (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
            this.touchMove.x,
          -1,
          1,
        );
    const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 9.5 : 6.0;
    const sin = Math.sin(this.playerYaw);
    const cos = Math.cos(this.playerYaw);
    const vx = (-sin * fwd + cos * side) * speed;
    const vz = (-cos * fwd - sin * side) * speed;

    const rawNext = clampToCityBounds(this.playerPos.x + vx * dt, this.playerPos.z + vz * dt, 2.5);
    const slid = stepWithWallSliding(
      this.playerPos.x,
      this.playerPos.z,
      rawNext.x,
      rawNext.z,
      0.75,
      cw.colliders,
    );
    const moved = Math.hypot(slid.x - this.playerPos.x, slid.z - this.playerPos.z);
    this.isMovingLastFrame = moved > 0.004;
    this.playerPos.x = slid.x;
    this.playerPos.z = slid.z;

    if (moved > 0.005) {
      this.walkBobPhase += moved * 2.1;
      const stepIdx = Math.floor(this.walkBobPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.audio.playFootstep('stone');
      }
    }
    const pStair = this.actionAnimDuration > 0 ? clamp(this.actionAnimTime / this.actionAnimDuration, 0, 1) : 0;
    const onStairs = this.actionAnim === 'climb_stairs' || this.actionAnim === 'descend_stairs';
    if (onStairs) {
      // Diagonal movement along the ACTUAL 3D red-carpet staircase at x = -3.5!
      const startZ = this.actionAnim === 'climb_stairs' ? 58.2 : 63.8;
      const endZ = this.actionAnim === 'climb_stairs' ? 63.8 : 58.2;
      const startY = this.actionAnim === 'climb_stairs' ? 1.58 : 4.68;
      const endY = this.actionAnim === 'climb_stairs' ? 4.68 : 1.58;
      const stepPulse = Math.abs(Math.sin(pStair * Math.PI * 10)) * 0.085;
      this.playerPos.x = -3.5;
      this.playerPos.z = THREE.MathUtils.lerp(startZ, endZ, pStair);
      this.camera.position.set(
        -3.5,
        THREE.MathUtils.lerp(startY, endY, pStair) + stepPulse,
        this.playerPos.z,
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.actionAnim === 'climb_stairs' ? Math.PI : 0;
      this.camera.rotation.x = this.actionAnim === 'climb_stairs' ? 0.2 : -0.18;
      this.camera.rotation.z = Math.sin(pStair * Math.PI * 10) * 0.015;
      this.camera.updateMatrixWorld(true);
    } else {
      const drinkTilt =
        this.actionAnim === 'drink_whiskey' || this.actionAnim === 'drink_coffee'
          ? Math.sin((this.actionAnimTime / this.actionAnimDuration) * Math.PI) * 0.14
          : 0;
      const bobY = moved > 0.005 ? Math.sin(this.walkBobPhase) * 0.055 : 0;
      const swayZ = this.drunkSway * Math.sin(this.elapsedTime * 1.9) * 0.035;
      this.camera.position.set(this.playerPos.x, 1.68 + bobY, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.playerYaw;
      this.camera.rotation.x = this.playerPitch + drinkTilt;
      this.camera.rotation.z = swayZ;
      this.camera.updateMatrixWorld(true);
    }

    cw.beaconRings.forEach((ring, i) => {
      const s = 1 + Math.sin(this.elapsedTime * 2.5 + i) * 0.07;
      ring.scale.set(s, s, 1);
    });
    this.audio.updateLoops(true, -1, false, 0, dt);
    this.updateCountryInteractable(cw);
  }

  private updateInteriorSimulation(
    _scene: THREE.Scene,
    colliders: import('./collision').ColliderBox[],
    halfBound: number,
    dt: number,
    rings: THREE.Mesh[],
    hints: { id: string; label: string; pos: { x: number; z: number }; radius: number; action: InteractableHint['action'] }[],
  ): void {
    const fwd = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
            (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
            this.touchMove.y,
          -1,
          1,
        );
    const side = this.modalOpen
      ? 0
      : clamp(
          (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
            (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
            this.touchMove.x,
          -1,
          1,
        );
    const speed = 5.0;
    const sin = Math.sin(this.playerYaw);
    const cos = Math.cos(this.playerYaw);
    const vx = (-sin * fwd + cos * side) * speed;
    const vz = (-cos * fwd - sin * side) * speed;

    const rawX = clamp(this.playerPos.x + vx * dt, -halfBound, halfBound);
    const rawZ = clamp(this.playerPos.z + vz * dt, -halfBound - 2, halfBound);
    const slid = stepWithWallSliding(this.playerPos.x, this.playerPos.z, rawX, rawZ, 0.7, colliders);
    const moved = Math.hypot(slid.x - this.playerPos.x, slid.z - this.playerPos.z);
    this.isMovingLastFrame = moved > 0.004;
    this.playerPos.x = slid.x;
    this.playerPos.z = slid.z;

    if (moved > 0.005) {
      this.walkBobPhase += moved * 2.2;
      const stepIdx = Math.floor(this.walkBobPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.audio.playFootstep('stone');
      }
    }
    const drinkTilt =
      this.actionAnim === 'drink_whiskey' || this.actionAnim === 'drink_coffee'
        ? Math.sin((this.actionAnimTime / this.actionAnimDuration) * Math.PI) * 0.14
        : 0;
    const bobY = moved > 0.005 ? Math.sin(this.walkBobPhase) * 0.045 : 0;
    this.camera.position.set(this.playerPos.x, 1.66 + bobY, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.playerYaw;
    this.camera.rotation.x = this.playerPitch + drinkTilt;
    this.camera.rotation.z = this.drunkSway * Math.sin(this.elapsedTime * 1.9) * 0.03;
    this.camera.updateMatrixWorld(true);

    rings.forEach((r, i) => {
      const s = 1 + Math.sin(this.elapsedTime * 2.5 + i) * 0.08;
      r.scale.set(s, s, 1);
    });
    let best: InteractableHint | null = null;
    let bestD = 999;
    for (const h of hints) {
      const d = Math.hypot(this.playerPos.x - h.pos.x, this.playerPos.z - h.pos.z);
      if (d <= h.radius && d < bestD) {
        best = {
          id: h.id,
          label: h.label,
          zone: 'city',
          pos: { x: h.pos.x, y: 0, z: h.pos.z },
          radius: h.radius,
          action: h.action,
        };
        bestD = d;
      }
    }
    this.activeInteractable = best;
    this.audio.updateLoops(true, -1, false, 0, dt);
  }

  private updateCountryInteractable(cw: CountryWorld): void {
    const dest = getFlightDestination(this.currentFlightDest);
    const dSummit = Math.hypot(this.playerPos.x - cw.summitPos.x, this.playerPos.z - cw.summitPos.z);
    const dPlane = Math.hypot(this.playerPos.x - cw.planeDoorPos.x, this.playerPos.z - cw.planeDoorPos.z);
    const dPan = Math.hypot(this.playerPos.x - cw.panoramicPos.x, this.playerPos.z - cw.panoramicPos.z);
    if (dPan <= 6.2) {
      this.activeInteractable = {
        id: 'foreign_panoramic',
        label: `Панорамный этаж · ${dest.city}`,
        zone: 'city',
        pos: { x: cw.panoramicPos.x, y: 0, z: cw.panoramicPos.z },
        radius: 6.2,
        action: 'enter_panoramic',
      };
    } else if (dSummit <= 7.5) {
      this.activeInteractable = {
        id: 'foreign_summit',
        label: `Переговоры в городе ${dest.city}`,
        zone: 'city',
        pos: { x: cw.summitPos.x, y: 0, z: cw.summitPos.z },
        radius: 7.5,
        action: 'negotiation',
      };
    } else if (dPlane <= 8.5) {
      this.activeInteractable = {
        id: 'foreign_board',
        label: 'Подняться на Борт №1 (Трап)',
        zone: 'city',
        pos: { x: cw.planeDoorPos.x, y: 0, z: cw.planeDoorPos.z },
        radius: 8.5,
        action: 'board_plane',
      };
    } else {
      this.activeInteractable = null;
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const tel = computeFlightTelemetry(this.flightPhase, this.flightProgress);
    return {
      phase: this.phase,
      role: this.role,
      zone: this.zone,
      controlMode: this.controlMode,
      actionAnim: this.actionAnim,
      actionAnimProgress:
        this.actionAnim === 'none'
          ? 0
          : clamp(this.actionAnimTime / this.actionAnimDuration, 0, 1),
      whiskeyCount: this.whiskeyCount,
      guardOrder: this.guardOrder,
      guardCount: this.guardCount,
      escortSUVs: this.escortSUVs,
      sirenActive: this.sirenActive,
      selectedVehicle: this.selectedVehicle,
      currentCityLoc: this.currentCityLoc,
      driverTarget: this.driverTarget,
      driverProgress: this.driverProgress,
      currentFlightDest: this.currentFlightDest,
      targetFlightDest: this.targetFlightDest,
      flightPhase: this.flightPhase,
      flightProgress: this.flightProgress,
      altitudeMeters: tel.altitudeMeters,
      airspeedKmh: tel.airspeedKmh,
      carSpeedKmh: Math.round(Math.abs(this.carState.speed) * 3.6),
      stats: { ...this.stats },
      signedDecreeIds: [...this.signedDecreeIds],
      completedSummits: [...this.completedSummits],
      bestApproval: this.bestApproval,
      nearPrompt: this.activeInteractable?.label ?? null,
      toast: this.toast ? { ...this.toast } : null,
      muted: this.audio.isMuted(),
      endReason: this.endReason,
      inspectionsDone: this.inspectionsDone,
      detentionsCount: this.detentionsCount,
      lastInspectionReport: this.lastInspectionReport,
      planeFoodOnTable: this.planeFoodOnTable,
      stewardDelivering: this.stewardDelivering,
      inPanoramic: this.inPanoramic,
      inFsbInterior: this.inFsbInterior,
      activeInterior: this.activeInterior,
      inventory: { ...this.inventory },
      detainees: [...this.detainees],
      bankBalances: { ...this.bankBalances },
      fsbSquadActive: this.fsbSquadActive,
      fsbSquadMessage: this.fsbSquadMessage,
      policeBarrierOpen: { ...this.policeBarrierOpen },
    };
  }

  private emitSnapshot(): void {
    this.cb.onSnapshot(this.getSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.resizeObs?.disconnect();
    this.audio.dispose();
    this.fpBody.dispose();
    this.cityWorld.dispose();
    this.countryWorlds.forEach((cw) => cw.dispose());
    this.panoramicWorlds.forEach((pw) => pw.dispose());
    this.fsbInterior?.dispose();
    this.shopInterior?.dispose();
    this.alfaBankInterior?.dispose();
    this.tinkoffBankInterior?.dispose();
    this.businessInterior?.dispose();
    this.planeWorld.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
