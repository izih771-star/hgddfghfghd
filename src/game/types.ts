export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type PlayerRole = 'president' | 'fsb_chief';

export type WorldZone = 'city' | 'plane';

export type ControlMode = 'walk' | 'drive_self' | 'drive_chauffeured';

export type ActionAnimKind =
  | 'none'
  | 'drink_whiskey'
  | 'drink_coffee'
  | 'eat_meal'
  | 'show_badge'
  | 'smoke_cig'
  | 'climb_stairs'
  | 'descend_stairs'
  | 'enter_car';

export type GuardOrder = 'follow' | 'hold' | 'perimeter' | 'alert';

export type FlightPhase = 'parked' | 'takeoff' | 'cruise' | 'landing';

export type CityLocationId =
  | 'residence'
  | 'parliament'
  | 'security_hq'
  | 'press_center'
  | 'business'
  | 'airport'
  | 'shop'
  | 'alfa_bank'
  | 'tinkoff_bank'
  | 'police_post_north'
  | 'police_post_west';

export type InteriorKind =
  | 'none'
  | 'fsb'
  | 'panoramic'
  | 'shop'
  | 'alfa_bank'
  | 'tinkoff_bank'
  | 'business_center';

export type ShopItemId =
  | 'cigarettes'
  | 'lighter'
  | 'energy_drink'
  | 'sandwich'
  | 'medkit'
  | 'sunglasses';

export interface DetaineeRecord {
  id: string;
  name: string;
  reason: string;
  location: string;
  method: 'personal' | 'dispatch';
  inKpz: boolean;
}

export type FlightDestinationId =
  | 'home'
  | 'geneva'
  | 'tokyo'
  | 'dubai'
  | 'beijing'
  | 'newyork'
  | 'astana';

export type VehicleId =
  | 'aurus_limo'
  | 'aurus_suv'
  | 'pullman'
  | 'coupe';

export interface Vec2 {
  x: number;
  z: number;
}

export interface CityLocation {
  id: CityLocationId;
  name: string;
  shortName: string;
  description: string;
  coords: Vec2;
  spawnPos: Vec2;
  spawnYaw: number;
  buildingColor: number;
  accentColor: number;
  interactionLabel: string;
  actionType:
    | 'decree'
    | 'parliament'
    | 'security'
    | 'press'
    | 'business'
    | 'board_plane'
    | 'shop'
    | 'alfa_bank'
    | 'tinkoff_bank'
    | 'police_stop';
}

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  classLabel: string;
  description: string;
  maxSpeed: number; // m/s
  accel: number;
  armor: number; // 0..100
  bodyColor: number;
  trimColor: number;
  length: number;
  width: number;
  height: number;
  isSUV?: boolean;
  isCoupe?: boolean;
}

export interface FlightDestination {
  id: FlightDestinationId;
  city: string;
  country: string;
  summitTitle: string;
  flightDurationSec: number;
  distanceKm: number;
  skyTop: number;
  skyHorizon: number;
  leaderName: string;
  leaderRole: string;
  briefing: string;
  choices: {
    id: string;
    label: string;
    effectText: string;
    approval: number;
    budget: number;
    diplomacy: number;
    security: number;
    reply: string;
  }[];
}

export interface DecreeItem {
  id: string;
  title: string;
  category: 'Экономика' | 'Безопасность' | 'Социум' | 'Дипломатия' | 'Оборона' | 'Медиа';
  summary: string;
  approval: number;
  budget: number;
  security: number;
  diplomacy: number;
  energyCost: number;
}

export interface StewardOption {
  id: string;
  name: string;
  description: string;
  energyDelta: number;
  approvalDelta: number;
  reply: string;
}

export interface GameStats {
  approval: number;   // 0..100
  budget: number;     // billions, e.g. 50..999
  security: number;   // 0..100
  diplomacy: number;  // 0..100
  energy: number;     // 0..100
  day: number;
  treatiesSigned: number;
  decreesSigned: number;
  flightsCompleted: number;
  distanceDrivenKm: number;
}

export interface ActiveModal {
  type:
    | 'none'
    | 'tablet'
    | 'captain'
    | 'steward'
    | 'negotiation'
    | 'decree'
    | 'press'
    | 'security'
    | 'parliament'
    | 'business'
    | 'panoramic'
    | 'fsb_dept'
    | 'police_stop'
    | 'shop'
    | 'bank'
    | 'office';
  initialTab?: TabletTab;
  bankId?: 'alfa_bank' | 'tinkoff_bank';
  officeId?: string;
  policePostId?: 'police_post_north' | 'police_post_west';
}

export type TabletTab = 'map' | 'fsb' | 'garage' | 'guards' | 'decrees' | 'flight' | 'shop' | 'apk';

export interface PersistentSave {
  role: PlayerRole;
  stats: GameStats;
  selectedVehicle: VehicleId;
  guardCount: number;
  escortSUVs: number;
  guardOrder: GuardOrder;
  sirenActive: boolean;
  currentCityLoc: CityLocationId;
  currentFlightDest: FlightDestinationId;
  signedDecreeIds: string[];
  completedSummits: FlightDestinationId[];
  bestApproval: number;
  whiskeyCount: number;
  inspectionsDone: number;
  detentionsCount: number;
  inventory: Partial<Record<ShopItemId, number>>;
  detainees: DetaineeRecord[];
  bankBalances: { alfa_bank: number; tinkoff_bank: number };
}

export interface GameStateSnapshot {
  phase: GamePhase;
  role: PlayerRole;
  zone: WorldZone;
  controlMode: ControlMode;
  actionAnim: ActionAnimKind;
  actionAnimProgress: number;
  whiskeyCount: number;
  guardOrder: GuardOrder;
  guardCount: number;
  escortSUVs: number;
  sirenActive: boolean;
  selectedVehicle: VehicleId;
  currentCityLoc: CityLocationId;
  driverTarget: CityLocationId | null;
  driverProgress: number; // 0..1
  currentFlightDest: FlightDestinationId;
  targetFlightDest: FlightDestinationId;
  flightPhase: FlightPhase;
  flightProgress: number; // 0..1
  altitudeMeters: number;
  airspeedKmh: number;
  carSpeedKmh: number;
  stats: GameStats;
  signedDecreeIds: string[];
  completedSummits: FlightDestinationId[];
  bestApproval: number;
  nearPrompt: string | null;
  toast: { text: string; id: number } | null;
  muted: boolean;
  endReason: 'victory' | 'impeachment' | null;
  inspectionsDone: number;
  detentionsCount: number;
  lastInspectionReport: string | null;
  planeFoodOnTable: boolean;
  stewardDelivering: boolean;
  inPanoramic: boolean;
  inFsbInterior: boolean;
  activeInterior: InteriorKind;
  inventory: Partial<Record<ShopItemId, number>>;
  detainees: DetaineeRecord[];
  bankBalances: { alfa_bank: number; tinkoff_bank: number };
  fsbSquadActive: boolean;
  fsbSquadMessage: string | null;
  policeBarrierOpen: { north: boolean; west: boolean };
}

export interface InteractableHint {
  id: string;
  label: string;
  zone: WorldZone;
  pos: { x: number; y: number; z: number };
  radius: number;
  action:
    | 'enter_car_driver'
    | 'enter_car_self'
    | 'board_plane'
    | 'exit_plane'
    | 'captain'
    | 'steward'
    | 'negotiation'
    | 'decree'
    | 'parliament'
    | 'security'
    | 'press'
    | 'business'
    | 'enter_panoramic'
    | 'exit_panoramic'
    | 'enter_fsb'
    | 'exit_fsb'
    | 'fsb_dept'
    | 'eat_table_meal'
    | 'police_post_north'
    | 'police_post_west'
    | 'enter_shop'
    | 'exit_shop'
    | 'shop_counter'
    | 'shop_suspect'
    | 'enter_alfa'
    | 'enter_tinkoff'
    | 'exit_bank'
    | 'bank_teller'
    | 'enter_business'
    | 'exit_business'
    | 'office_101'
    | 'office_102'
    | 'office_103'
    | 'office_104'
    | 'office_105'
    | 'office_106'
    | 'kpz_wing';
}
