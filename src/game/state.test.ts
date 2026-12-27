import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDetainee,
  applyDecree,
  applyNegotiationChoice,
  applyStatDelta,
  buildMotorcadeRoute,
  buyShopItem,
  checkEndCondition,
  computeFlightTelemetry,
  computeGuardFormationOffsets,
  consumeShopItem,
  createInitialStats,
  samplePolyline,
  stepVehiclePhysics,
  transferBank,
} from './state';

test('applyStatDelta clamps metrics safely inside valid bounds', () => {
  const base = createInitialStats();
  const boosted = applyStatDelta(base, { approval: 200, budget: 2000, security: -500 });
  assert.equal(boosted.approval, 100);
  assert.equal(boosted.budget, 999);
  assert.equal(boosted.security, 0);
});

test('applyDecree signs decree once and prevents duplicate signing or negative budget', () => {
  const base = createInitialStats();
  const first = applyDecree(base, [], 'dec_social');
  assert.equal(first.ok, true);
  assert.equal(first.stats.decreesSigned, 1);
  assert.equal(first.stats.approval, 78);
  assert.equal(first.stats.budget, 205);

  const dup = applyDecree(first.stats, first.signedIds, 'dec_social');
  assert.equal(dup.ok, false);

  const broke = { ...base, budget: 5 };
  const fail = applyDecree(broke, [], 'dec_social');
  assert.equal(fail.ok, false);
});

test('applyNegotiationChoice increments treaties and updates diplomacy', () => {
  const base = createInitialStats();
  const res = applyNegotiationChoice(base, [], 'geneva', 'gen_trade');
  assert.equal(res.ok, true);
  assert.equal(res.stats.treatiesSigned, 1);
  assert.equal(res.stats.diplomacy, 70);
  assert.ok(res.completedSummits.includes('geneva'));
});

test('checkEndCondition handles impeachment and victory accurately', () => {
  const base = createInitialStats();
  assert.equal(checkEndCondition(base), null);
  assert.equal(checkEndCondition({ ...base, approval: 0 }), 'impeachment');
  assert.equal(checkEndCondition({ ...base, security: 0 }), 'impeachment');
  assert.equal(
    checkEndCondition({ ...base, treatiesSigned: 4, approval: 80 }),
    'victory',
  );
});

test('computeFlightTelemetry ramps altitude smoothly across takeoff, cruise, and landing', () => {
  const parked = computeFlightTelemetry('parked', 0);
  assert.equal(parked.altitudeMeters, 0);
  assert.equal(parked.airspeedKmh, 0);

  const climb = computeFlightTelemetry('takeoff', 0.5);
  assert.ok(climb.altitudeMeters > 1000 && climb.altitudeMeters < 5000);
  assert.ok(climb.pitchRad > 0);

  const cruise = computeFlightTelemetry('cruise', 0.5);
  assert.ok(cruise.altitudeMeters >= 10000);
  assert.ok(cruise.airspeedKmh >= 830);

  const endLand = computeFlightTelemetry('landing', 1);
  assert.equal(endLand.altitudeMeters, 0);
  assert.equal(endLand.airspeedKmh, 0);
});

test('computeGuardFormationOffsets produces distinct counts and layouts', () => {
  const follow = computeGuardFormationOffsets('follow', 3, 0);
  assert.equal(follow.length, 3);
  const perim = computeGuardFormationOffsets('perimeter', 4, 0);
  assert.equal(perim.length, 4);
  for (const offset of perim) {
    assert.ok(Math.hypot(offset.dx, offset.dz) > 4.0);
  }
});

test('stepVehiclePhysics accelerates, steers, and stays inside city bounds', () => {
  const start = { x: 0, z: 0, yaw: 0, speed: 0 };
  const moved = stepVehiclePhysics(start, { throttle: 1, steer: 0, brake: false }, 'coupe', 0.5);
  assert.ok(moved.speed > 0);
  assert.ok(moved.z < 0);
  assert.ok(moved.distMoved > 0);

  const edge = stepVehiclePhysics({ x: 0, z: -50, yaw: 0, speed: 30 }, { throttle: 1, steer: 0, brake: false }, 'coupe', 1.0);
  assert.ok(edge.z >= -49.5);
});

test('buildMotorcadeRoute and samplePolyline connect start and destination cleanly', () => {
  const route = buildMotorcadeRoute({ x: -32, z: -4 }, 'airport');
  assert.ok(route.length >= 2);
  const s0 = samplePolyline(route, 0);
  const s1 = samplePolyline(route, 1);
  assert.ok(Math.hypot(s0.x - -32, s0.z - -4) < 0.01);
  assert.ok(Math.hypot(s1.x - 0, s1.z - 50) < 0.01);
});

test('buyShopItem and consumeShopItem enforce budget and require lighter for cigarettes', () => {
  const base = createInitialStats();
  const bought = buyShopItem(base, {}, 'cigarettes');
  assert.equal(bought.ok, true);
  assert.equal(bought.inventory.cigarettes, 1);
  assert.equal(bought.stats.budget, base.budget - 2);

  const noLighter = consumeShopItem(bought.stats, bought.inventory, 'cigarettes');
  assert.equal(noLighter.ok, false);

  const withLighter = buyShopItem(bought.stats, bought.inventory, 'lighter');
  assert.equal(withLighter.ok, true);
  const smoked = consumeShopItem(withLighter.stats, withLighter.inventory, 'cigarettes');
  assert.equal(smoked.ok, true);
  assert.equal(smoked.inventory.cigarettes, 0);
  assert.equal(smoked.inventory.lighter, 1);
});

test('transferBank deposits, withdraws, and guards against overdrafts', () => {
  const base = createInitialStats();
  const bal = { alfa_bank: 120, tinkoff_bank: 85 };
  const dep = transferBank(base, bal, 'alfa_bank', 'deposit', 20);
  assert.equal(dep.ok, true);
  assert.equal(dep.bankBalances.alfa_bank, 140);
  assert.equal(dep.stats.budget, base.budget - 20);

  const wdr = transferBank(dep.stats, dep.bankBalances, 'tinkoff_bank', 'withdraw', 35);
  assert.equal(wdr.ok, true);
  assert.equal(wdr.bankBalances.tinkoff_bank, 50);

  const fail = transferBank(wdr.stats, wdr.bankBalances, 'tinkoff_bank', 'withdraw', 500);
  assert.equal(fail.ok, false);
});

test('addDetainee prepends detained suspect inside КПЗ', () => {
  const list = addDetainee([], {
    name: 'Р. Захаров',
    reason: 'Кража в магазине',
    location: 'Магазин 24/7',
    method: 'personal',
  });
  assert.equal(list.length, 1);
  assert.equal(list[0].inKpz, true);
  assert.equal(list[0].name, 'Р. Захаров');
});

test('buildMotorcadeRoute supports shop, banks, and police checkpoints', () => {
  for (const dest of ['shop', 'alfa_bank', 'tinkoff_bank', 'police_post_north', 'police_post_west'] as const) {
    const r = buildMotorcadeRoute({ x: 0, z: -2 }, dest);
    assert.ok(r.length >= 2);
  }
});

