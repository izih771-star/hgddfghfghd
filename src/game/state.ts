import { CITY_MAP_BOUNDS, DECREES, getFlightDestination, getVehicleSpec, SHOP_ITEMS } from './data';
import type {
  CityLocationId,
  DetaineeRecord,
  FlightDestinationId,
  GameStats,
  GuardOrder,
  PersistentSave,
  ShopItemId,
  VehicleId,
} from './types';

export const SAVE_STORAGE_KEY = 'president_no1_save_v1';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function createInitialStats(): GameStats {
  return {
    approval: 64,
    budget: 240,
    security: 78,
    diplomacy: 58,
    energy: 92,
    day: 1,
    treatiesSigned: 0,
    decreesSigned: 0,
    flightsCompleted: 0,
    distanceDrivenKm: 0,
  };
}

export function createDefaultSave(): PersistentSave {
  return {
    role: 'president',
    stats: createInitialStats(),
    selectedVehicle: 'aurus_limo',
    guardCount: 3,
    escortSUVs: 2,
    guardOrder: 'follow',
    sirenActive: true,
    currentCityLoc: 'residence',
    currentFlightDest: 'home',
    signedDecreeIds: [],
    completedSummits: [],
    bestApproval: 64,
    whiskeyCount: 0,
    inspectionsDone: 0,
    detentionsCount: 0,
    inventory: { lighter: 1, cigarettes: 1 },
    detainees: [
      {
        id: 'det_seed_1',
        name: 'В. Соболев',
        reason: 'Незаконная передача служебных документов',
        location: 'Бизнес-центр (№103)',
        method: 'dispatch',
        inKpz: true,
      },
    ],
    bankBalances: { alfa_bank: 120, tinkoff_bank: 85 },
  };
}

export function applyStatDelta(
  stats: GameStats,
  delta: Partial<Pick<GameStats, 'approval' | 'budget' | 'security' | 'diplomacy' | 'energy'>>,
): GameStats {
  return {
    ...stats,
    approval: clamp(Math.round(stats.approval + (delta.approval ?? 0)), 0, 100),
    budget: clamp(Math.round(stats.budget + (delta.budget ?? 0)), 0, 999),
    security: clamp(Math.round(stats.security + (delta.security ?? 0)), 0, 100),
    diplomacy: clamp(Math.round(stats.diplomacy + (delta.diplomacy ?? 0)), 0, 100),
    energy: clamp(Math.round(stats.energy + (delta.energy ?? 0)), 0, 100),
  };
}

export function applyDecree(
  stats: GameStats,
  signedIds: string[],
  decreeId: string,
): { ok: boolean; reason?: string; stats: GameStats; signedIds: string[] } {
  if (signedIds.includes(decreeId)) {
    return { ok: false, reason: 'Этот указ уже подписан', stats, signedIds };
  }
  const decree = DECREES.find((d) => d.id === decreeId);
  if (!decree) {
    return { ok: false, reason: 'Указ не найден', stats, signedIds };
  }
  if (decree.budget < 0 && stats.budget + decree.budget < 0) {
    return { ok: false, reason: 'Недостаточно средств в бюджете', stats, signedIds };
  }
  const next = applyStatDelta(stats, {
    approval: decree.approval,
    budget: decree.budget,
    security: decree.security,
    diplomacy: decree.diplomacy,
    energy: -decree.energyCost,
  });
  next.decreesSigned += 1;
  next.day += 1;
  return {
    ok: true,
    stats: next,
    signedIds: [...signedIds, decreeId],
  };
}

export function applyNegotiationChoice(
  stats: GameStats,
  completedSummits: FlightDestinationId[],
  destId: FlightDestinationId,
  choiceId: string,
): { ok: boolean; reply: string; stats: GameStats; completedSummits: FlightDestinationId[] } {
  const dest = getFlightDestination(destId);
  const choice = dest.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { ok: false, reply: 'Вариант не найден', stats, completedSummits };
  }
  const next = applyStatDelta(stats, {
    approval: choice.approval,
    budget: choice.budget,
    diplomacy: choice.diplomacy,
    security: choice.security,
    energy: -6,
  });
  const alreadyDone = completedSummits.includes(destId);
  const nextSummits = alreadyDone ? completedSummits : [...completedSummits, destId];
  if (destId !== 'home' && !alreadyDone) {
    next.treatiesSigned += 1;
    next.day += 1;
  }
  return {
    ok: true,
    reply: choice.reply,
    stats: next,
    completedSummits: nextSummits,
  };
}

export function checkEndCondition(stats: GameStats): 'victory' | 'impeachment' | null {
  if (stats.approval <= 0 || stats.security <= 0) return 'impeachment';
  if (stats.treatiesSigned >= 4 && stats.approval >= 75) return 'victory';
  return null;
}

export function computeFlightTelemetry(
  phase: 'parked' | 'takeoff' | 'cruise' | 'landing',
  progress: number,
): { altitudeMeters: number; airspeedKmh: number; pitchRad: number } {
  const p = clamp(progress, 0, 1);
  if (phase === 'parked') {
    return { altitudeMeters: 0, airspeedKmh: 0, pitchRad: 0 };
  }
  if (phase === 'takeoff') {
    return {
      altitudeMeters: Math.round(p * p * 10200),
      airspeedKmh: Math.round(120 + p * 740),
      pitchRad: Math.sin(p * Math.PI) * 0.14 + 0.05 * p,
    };
  }
  if (phase === 'cruise') {
    return {
      altitudeMeters: Math.round(10200 + Math.sin(p * Math.PI * 2) * 180),
      airspeedKmh: Math.round(860 + Math.sin(p * Math.PI * 4) * 18),
      pitchRad: 0,
    };
  }
  // landing
  const inv = 1 - p;
  return {
    altitudeMeters: Math.round(inv * inv * 10200),
    airspeedKmh: Math.round(Math.max(0, inv * 760)),
    pitchRad: -Math.sin(p * Math.PI) * 0.09,
  };
}

export function computeGuardFormationOffsets(
  order: GuardOrder,
  count: number,
  yaw: number,
): { dx: number; dz: number }[] {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const local: { lx: number; lz: number }[] = [];

  for (let i = 0; i < count; i++) {
    if (order === 'perimeter') {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.PI / 4;
      local.push({ lx: Math.cos(angle) * 4.5, lz: Math.sin(angle) * 4.5 });
    } else if (order === 'alert') {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      local.push({ lx: side * (1.5 + row * 0.6), lz: row === 0 ? -1.4 : 1.7 });
    } else {
      // follow / hold default tight rear-flank V formation
      const side = i % 2 === 0 ? -1 : 1;
      const rank = Math.floor(i / 2) + 1;
      local.push({ lx: side * (1.6 + (rank - 1) * 0.7), lz: 1.9 + (rank - 1) * 1.4 });
    }
  }

  return local.map(({ lx, lz }) => ({
    dx: lx * cos + lz * sin,
    dz: -lx * sin + lz * cos,
  }));
}

export function clampToCityBounds(x: number, z: number, margin = 2): { x: number; z: number } {
  return {
    x: clamp(x, CITY_MAP_BOUNDS.minX + margin, CITY_MAP_BOUNDS.maxX - margin),
    z: clamp(z, CITY_MAP_BOUNDS.minZ + margin, CITY_MAP_BOUNDS.maxZ - margin),
  };
}

export function stepVehiclePhysics(
  state: { x: number; z: number; yaw: number; speed: number },
  input: { throttle: number; steer: number; brake: boolean },
  vehicleId: VehicleId,
  dt: number,
): { x: number; z: number; yaw: number; speed: number; distMoved: number } {
  const spec = getVehicleSpec(vehicleId);
  let { x, z, yaw, speed } = state;

  if (input.brake) {
    speed *= Math.max(0, 1 - dt * 5.5);
  } else if (Math.abs(input.throttle) > 0.01) {
    speed += input.throttle * spec.accel * dt;
  } else {
    // gentle rolling drag
    speed *= Math.max(0, 1 - dt * 1.8);
  }

  speed = clamp(speed, -spec.maxSpeed * 0.4, spec.maxSpeed);
  if (Math.abs(speed) < 0.04 && Math.abs(input.throttle) < 0.01) speed = 0;

  const steerFactor = clamp(Math.abs(speed) / 4, 0, 1) * (speed >= 0 ? 1 : -1);
  yaw += input.steer * 1.65 * steerFactor * dt;

  // Forward direction in Three.js with yaw=0 looking along -Z
  const nx = x - Math.sin(yaw) * speed * dt;
  const nz = z - Math.cos(yaw) * speed * dt;
  const clamped = clampToCityBounds(nx, nz, 3.2);
  const distMoved = Math.hypot(clamped.x - x, clamped.z - z);

  // If hit perimeter wall, damp speed
  if (Math.abs(clamped.x - nx) > 0.001 || Math.abs(clamped.z - nz) > 0.001) {
    speed *= 0.35;
  }

  return { x: clamped.x, z: clamped.z, yaw, speed, distMoved };
}

export function buildMotorcadeRoute(
  from: { x: number; z: number },
  toLocId: CityLocationId,
): { x: number; z: number }[] {
  const targets: Record<CityLocationId, { x: number; z: number }> = {
    residence: { x: 0, z: -2 },
    parliament: { x: -32, z: -4 },
    security_hq: { x: 32, z: -4 },
    press_center: { x: -32, z: 26 },
    business: { x: 36, z: 24 },
    airport: { x: 0, z: 50 },
    shop: { x: -20, z: 22 },
    alfa_bank: { x: 20, z: -10 },
    tinkoff_bank: { x: 20, z: 22 },
    police_post_north: { x: 0, z: 16 },
    police_post_west: { x: -13, z: 10 },
  };
  const dest = targets[toLocId];
  // Route along the main avenue (x=0 or z=10) so the motorcade never drives through buildings
  const points: { x: number; z: number }[] = [{ x: from.x, z: from.z }];
  if (Math.abs(from.x) > 8 && Math.abs(dest.x) > 8 && Math.sign(from.x) !== Math.sign(dest.x)) {
    points.push({ x: from.x, z: 10 });
    points.push({ x: 0, z: 10 });
    points.push({ x: dest.x, z: 10 });
  } else if (Math.abs(from.x - dest.x) > 10 && Math.abs(from.z - dest.z) > 10) {
    points.push({ x: from.x, z: 10 });
    points.push({ x: dest.x, z: 10 });
  }
  points.push(dest);
  return points;
}

export function samplePolyline(
  points: { x: number; z: number }[],
  t: number,
): { x: number; z: number; yaw: number } {
  if (points.length === 0) return { x: 0, z: 0, yaw: 0 };
  if (points.length === 1) return { x: points[0].x, z: points[0].z, yaw: 0 };

  let total = 0;
  const segLens: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const l = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
    segLens.push(l);
    total += l;
  }
  if (total < 0.001) return { x: points[0].x, z: points[0].z, yaw: 0 };

  const targetDist = clamp(t, 0, 1) * total;
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const l = segLens[i];
    if (acc + l >= targetDist || i === segLens.length - 1) {
      const localT = l > 0.001 ? (targetDist - acc) / l : 0;
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const yaw = Math.atan2(-dx, -dz);
      return {
        x: a.x + dx * localT,
        z: a.z + dz * localT,
        yaw,
      };
    }
    acc += l;
  }
  return { x: points[0].x, z: points[0].z, yaw: 0 };
}

export function loadSaveFromStorage(): PersistentSave {
  try {
    if (typeof localStorage === 'undefined') return createDefaultSave();
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Omit<Partial<PersistentSave>, 'role'> & { role?: string };
    const def = createDefaultSave();
    const role: PersistentSave['role'] =
      parsed.role === 'fso_chief' || parsed.role === 'fsb_chief' ? 'fsb_chief' : 'president';
    return {
      ...def,
      ...parsed,
      role,
      stats: { ...def.stats, ...(parsed.stats ?? {}) },
      signedDecreeIds: Array.isArray(parsed.signedDecreeIds) ? parsed.signedDecreeIds : [],
      completedSummits: Array.isArray(parsed.completedSummits) ? parsed.completedSummits : [],
      inspectionsDone: typeof parsed.inspectionsDone === 'number' ? parsed.inspectionsDone : 0,
      detentionsCount: typeof parsed.detentionsCount === 'number' ? parsed.detentionsCount : 0,
      inventory: parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : def.inventory,
      detainees: Array.isArray(parsed.detainees) ? parsed.detainees : def.detainees,
      bankBalances:
        parsed.bankBalances && typeof parsed.bankBalances === 'object'
          ? {
              alfa_bank: typeof parsed.bankBalances.alfa_bank === 'number' ? parsed.bankBalances.alfa_bank : 120,
              tinkoff_bank: typeof parsed.bankBalances.tinkoff_bank === 'number' ? parsed.bankBalances.tinkoff_bank : 85,
            }
          : def.bankBalances,
    };
  } catch {
    return createDefaultSave();
  }
}

export function writeSaveToStorage(save: PersistentSave): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

export function buyShopItem(
  stats: GameStats,
  inventory: Partial<Record<ShopItemId, number>>,
  itemId: ShopItemId,
): { ok: boolean; reason?: string; stats: GameStats; inventory: Partial<Record<ShopItemId, number>> } {
  const item = SHOP_ITEMS.find((s) => s.id === itemId);
  if (!item) return { ok: false, reason: 'Товар не найден', stats, inventory };
  if (stats.budget < item.price) {
    return { ok: false, reason: 'Недостаточно средств', stats, inventory };
  }
  const nextStats = applyStatDelta(stats, {
    budget: -item.price,
    security: item.securityDelta ?? 0,
    approval: item.approvalDelta ?? 0,
  });
  const nextInv = { ...inventory, [itemId]: (inventory[itemId] ?? 0) + 1 };
  return { ok: true, stats: nextStats, inventory: nextInv };
}

export function consumeShopItem(
  stats: GameStats,
  inventory: Partial<Record<ShopItemId, number>>,
  itemId: ShopItemId,
): { ok: boolean; reason?: string; stats: GameStats; inventory: Partial<Record<ShopItemId, number>> } {
  const count = inventory[itemId] ?? 0;
  if (count <= 0) return { ok: false, reason: 'Нет в инвентаре', stats, inventory };
  if (itemId === 'cigarettes' && (inventory.lighter ?? 0) <= 0) {
    return { ok: false, reason: 'Нужна зажигалка из магазина', stats, inventory };
  }
  const item = SHOP_ITEMS.find((s) => s.id === itemId);
  const nextStats = applyStatDelta(stats, {
    energy: item?.energyDelta ?? 10,
    approval: item?.approvalDelta ?? 0,
  });
  const nextInv = { ...inventory };
  if (item?.consumable !== false) {
    nextInv[itemId] = Math.max(0, count - 1);
  }
  return { ok: true, stats: nextStats, inventory: nextInv };
}

export function transferBank(
  stats: GameStats,
  balances: { alfa_bank: number; tinkoff_bank: number },
  bankId: 'alfa_bank' | 'tinkoff_bank',
  direction: 'deposit' | 'withdraw',
  amount: number,
): { ok: boolean; reason?: string; stats: GameStats; bankBalances: { alfa_bank: number; tinkoff_bank: number } } {
  const amt = Math.max(1, Math.round(amount));
  if (direction === 'deposit') {
    if (stats.budget < amt) return { ok: false, reason: 'Недостаточно средств в бюджете', stats, bankBalances: balances };
    return {
      ok: true,
      stats: applyStatDelta(stats, { budget: -amt }),
      bankBalances: { ...balances, [bankId]: balances[bankId] + amt },
    };
  }
  if (balances[bankId] < amt) {
    return { ok: false, reason: 'Недостаточно средств на счёте банка', stats, bankBalances: balances };
  }
  return {
    ok: true,
    stats: applyStatDelta(stats, { budget: amt }),
    bankBalances: { ...balances, [bankId]: balances[bankId] - amt },
  };
}

export function addDetainee(
  detainees: DetaineeRecord[],
  entry: Omit<DetaineeRecord, 'id' | 'inKpz'>,
): DetaineeRecord[] {
  const id = `det_${Date.now()}_${detainees.length + 1}`;
  return [{ ...entry, id, inKpz: true }, ...detainees].slice(0, 12);
}
