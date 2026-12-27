import * as THREE from 'three';
import type { ProceduralTextures } from './textures';
import type { VehicleSpec } from './types';

export interface HumanoidRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
}

export function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  rx: number,
  rz: number,
  y = 0.015,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

export type PersonRole =
  | 'guard'
  | 'fsb_officer'
  | 'police'
  | 'cashier'
  | 'suspect'
  | 'captain'
  | 'copilot'
  | 'steward'
  | 'diplomat';

export function buildHumanoid(
  role: PersonRole,
  shadowTex: THREE.CanvasTexture,
): HumanoidRig {
  const group = new THREE.Group();

  const suitColor =
    role === 'guard'
      ? 0x151922
      : role === 'fsb_officer'
        ? 0x142235
        : role === 'police'
          ? 0x2f4e73
          : role === 'cashier'
            ? 0x276e3f
            : role === 'suspect'
              ? 0x5c534a
              : role === 'captain' || role === 'copilot'
                ? 0x132038
                : role === 'steward'
                  ? 0x213c63
                  : 0x3b3532;
  const shirtColor =
    role === 'steward'
      ? 0xf3eee6
      : role === 'suspect'
        ? 0x9aa2ad
        : 0xf4f6f9;
  const tieColor =
    role === 'guard'
      ? 0x1e2430
      : role === 'fsb_officer'
        ? 0x8e242a
        : role === 'police'
          ? 0x16243a
          : role === 'cashier'
            ? 0x1f4f2f
            : role === 'suspect'
              ? 0x5c534a
              : role === 'steward'
                ? 0x9b2c32
                : 0xc9a354;
  const skinColor = role === 'diplomat' ? 0xd9b394 : 0xe3bfa0;

  const suitMat = new THREE.MeshStandardMaterial({
    color: suitColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.85,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: tieColor,
    roughness: 0.45,
    metalness: 0.25,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x0f1014,
    roughness: 0.28,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b45b,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Legs pivoted at hip
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.86, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.86, 0);

  const legGeo = new THREE.BoxGeometry(0.16, 0.78, 0.17);
  const shoeGeo = new THREE.BoxGeometry(0.16, 0.1, 0.26);
  [leftLeg, rightLeg].forEach((leg) => {
    const l = new THREE.Mesh(legGeo, suitMat);
    l.position.y = -0.39;
    l.castShadow = true;
    leg.add(l);
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.81, -0.04);
    leg.add(shoe);
    group.add(leg);
  });

  // Torso jacket + shirt V + tie + lapel
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), suitMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  group.add(torso);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.04), shirtMat);
  shirt.position.set(0, 1.28, -0.115);
  group.add(shirt);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.045), tieMat);
  tie.position.set(0, 1.22, -0.125);
  group.add(tie);

  // Shoulders
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.05, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x0f0f12, roughness: 0.3 }),
  );
  belt.position.y = 0.88;
  group.add(belt);

  // Role-specific insignia
  if (role === 'captain' || role === 'copilot') {
    [-0.18, 0.18].forEach((x) => {
      const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.14), goldMat);
      epaulette.position.set(x, 1.43, 0);
      group.add(epaulette);
    });
  } else if (role === 'guard' || role === 'fsb_officer') {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.022),
      role === 'fsb_officer'
        ? new THREE.MeshStandardMaterial({ color: 0xa8242b, roughness: 0.35 })
        : goldMat,
    );
    badge.position.set(0.12, 1.32, -0.125);
    group.add(badge);
    if (role === 'fsb_officer') {
      [-0.18, 0.18].forEach((x) => {
        const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.14), goldMat);
        epaulette.position.set(x, 1.43, 0);
        group.add(epaulette);
      });
    }
  } else if (role === 'police') {
    // High-vis yellow DPS reflective vest strip across chest
    const vestMat = new THREE.MeshStandardMaterial({ color: 0xe6e02e, emissive: 0x4f4b04, emissiveIntensity: 0.4, roughness: 0.45 });
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.34, 0.255), vestMat);
    vest.position.set(0, 1.16, 0);
    group.add(vest);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.025), goldMat);
    badge.position.set(0.12, 1.28, -0.135);
    group.add(badge);
  } else if (role === 'steward') {
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), tieMat);
    scarf.position.set(0, 1.39, -0.11);
    group.add(scarf);
  }

  // Arms pivoted at shoulder
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 1.36, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 1.36, 0);
  const armGeo = new THREE.BoxGeometry(0.12, 0.52, 0.13);
  const handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  [leftArm, rightArm].forEach((arm) => {
    const a = new THREE.Mesh(armGeo, suitMat);
    a.position.y = -0.24;
    a.castShadow = true;
    arm.add(a);
    const h = new THREE.Mesh(handGeo, skinMat);
    h.position.y = -0.53;
    arm.add(h);
    group.add(arm);
  });

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.24), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hairMat = new THREE.MeshStandardMaterial({
    color: role === 'diplomat' ? 0x6f7074 : 0x261d17,
    roughness: 0.85,
  });
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.09, 0.255), hairMat);
  hair.position.y = 0.11;
  head.add(hair);

  // Guard sunglasses + earpiece
  if (role === 'guard') {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x06070a,
      roughness: 0.08,
      metalness: 0.9,
    });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.04), glassMat);
    shades.position.set(0, 0.02, -0.12);
    head.add(shades);
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 8), goldMat);
    ear.position.set(0.13, -0.02, 0.02);
    ear.rotation.z = Math.PI / 2;
    head.add(ear);
  } else {
    // Simple crisp eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1e24 });
    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.02), eyeMat);
      eye.position.set(ex, 0.02, -0.12);
      head.add(eye);
    });
  }

  // Captain / Copilot / FSB Officer / Police peaked cap
  if (role === 'captain' || role === 'copilot' || role === 'fsb_officer' || role === 'police') {
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.08, 12), suitMat);
    capTop.position.set(0, 0.16, 0);
    head.add(capTop);
    const bandColor = role === 'fsb_officer' ? 0x265da8 : role === 'police' ? 0xc92a32 : 0;
    if (bandColor) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 0.028, 12),
        new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.4 }),
      );
      band.position.set(0, 0.135, 0);
      head.add(band);
    }
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.12), shoeMat);
    visor.position.set(0, 0.12, -0.14);
    head.add(visor);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), goldMat);
    emblem.position.set(0, 0.17, -0.14);
    head.add(emblem);
  }

  group.add(head);
  addContactShadow(group, shadowTex, 0.42, 0.34, 0.02);

  return { group, leftLeg, rightLeg, leftArm, rightArm, head };
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  beaconRed: THREE.Mesh;
  beaconBlue: THREE.Mesh;
  steeringWheel: THREE.Group;
}

export function buildVehicle(
  spec: VehicleSpec,
  shadowTex: THREE.CanvasTexture,
  isEscort = false,
): VehicleRig {
  const group = new THREE.Group();
  const { length: L, width: W, height: H, bodyColor, trimColor, isSUV, isCoupe } = spec;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: isEscort ? 0x161b24 : bodyColor,
    metalness: 0.72,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    metalness: 0.94,
    roughness: 0.14,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x101824,
    metalness: 0.15,
    roughness: 0.06,
    transparent: true,
    opacity: 0.78,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.88,
    metalness: 0.05,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5da,
    emissive: 0xfff0c4,
    emissiveIntensity: 1.2,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xb82424,
    emissive: 0xd92626,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const wheelR = isSUV ? 0.42 : isCoupe ? 0.34 : 0.37;
  const chassisBottom = wheelR * 0.7;
  const bodyH = isSUV ? H * 0.48 : isCoupe ? H * 0.46 : H * 0.45;

  // Lower chassis body
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, bodyH, L), paintMat);
  body.position.y = chassisBottom + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Upper cabin greenhouse
  const cabL = isSUV ? L * 0.64 : isCoupe ? L * 0.44 : L * 0.56;
  const cabH = isSUV ? H * 0.36 : isCoupe ? H * 0.34 : H * 0.35;
  const cabOffsetZ = isSUV ? 0.25 : isCoupe ? 0.2 : 0.35;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, cabH, cabL), paintMat);
  cabin.position.set(0, chassisBottom + bodyH + cabH / 2 - 0.02, cabOffsetZ);
  cabin.castShadow = true;
  group.add(cabin);

  // Tinted glass wrap band
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.86, cabH * 0.72, cabL * 0.92),
    glassMat,
  );
  glass.position.set(0, chassisBottom + bodyH + cabH * 0.46, cabOffsetZ);
  group.add(glass);

  // Monumental Aurus-style vertical chrome grille
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.48, bodyH * 0.62, 0.08),
    chromeMat,
  );
  grille.position.set(0, chassisBottom + bodyH * 0.48, -L / 2 - 0.02);
  group.add(grille);

  // Chrome side trim strip
  [-W / 2 - 0.015, W / 2 + 0.015].forEach((sx) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.06, L * 0.82),
      chromeMat,
    );
    strip.position.set(sx, chassisBottom + bodyH * 0.28, 0);
    group.add(strip);
  });

  // Headlights & Taillights
  [-W * 0.35, W * 0.35].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), headlightMat);
    hl.position.set(lx, chassisBottom + bodyH * 0.66, -L / 2 - 0.02);
    group.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), taillightMat);
    tl.position.set(lx, chassisBottom + bodyH * 0.66, L / 2 + 0.02);
    group.add(tl);
  });

  // Presidential hood flags (for main limo)
  if (!isEscort) {
    const flagPoleMat = chromeMat;
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xc8a24a, roughness: 0.6 });
    [-W * 0.38, W * 0.38].forEach((fx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.38, 6), flagPoleMat);
      pole.position.set(fx, chassisBottom + bodyH + 0.18, -L * 0.36);
      group.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.22), flagMat);
      flag.position.set(fx, chassisBottom + bodyH + 0.3, -L * 0.36 + 0.11);
      group.add(flag);
    });
  }

  // Flashing red & blue escort beacons
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  const beaconBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2b7bff,
    emissive: 0x1e66ff,
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  const beaconY = chassisBottom + bodyH + cabH + 0.05;
  const beaconRed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), beaconRedMat);
  beaconRed.position.set(-0.26, beaconY, cabOffsetZ - 0.1);
  const beaconBlue = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), beaconBlueMat);
  beaconBlue.position.set(0.26, beaconY, cabOffsetZ - 0.1);
  group.add(beaconRed, beaconBlue);

  // Interior simple steering wheel (visible in first-person self-drive)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.38, chassisBottom + bodyH + 0.14, cabOffsetZ - cabL * 0.36);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.024, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.45 }),
  );
  steeringWheel.add(rim);
  group.add(steeringWheel);

  // 4 composite wheels (tire + chrome rim)
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.3, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const wx = W / 2 - 0.02;
  const wzs = [-L * 0.32, L * 0.32];
  wzs.forEach((wz) => {
    [-wx, wx].forEach((sideX) => {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(sideX, wheelR, wz);
      wheel.castShadow = true;
      const hub = new THREE.Mesh(hubGeo, chromeMat);
      wheel.add(hub);
      group.add(wheel);
      wheels.push(wheel);
    });
  });

  addContactShadow(group, shadowTex, W * 0.72, L * 0.62, 0.02);

  return { group, wheels, beaconRed, beaconBlue, steeringWheel };
}

export function buildPresidentialPlaneExterior(textures: ProceduralTextures): THREE.Group {
  const plane = new THREE.Group();

  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f9,
    roughness: 0.22,
    metalness: 0.2,
    clearcoat: 0.9,
  });
  const navyMat = new THREE.MeshPhysicalMaterial({
    color: 0x163156,
    roughness: 0.26,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af5f,
    roughness: 0.24,
    metalness: 0.85,
  });
  const engineMat = new THREE.MeshStandardMaterial({
    color: 0xbec7d4,
    roughness: 0.28,
    metalness: 0.78,
  });

  // Main fuselage cylinder aligned along X axis (nose toward -X)
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 24, 24), whiteMat);
  fuselage.rotation.z = Math.PI / 2;
  fuselage.position.y = 4.2;
  fuselage.castShadow = true;
  plane.add(fuselage);

  // Diplomatic navy cheatline stripe + gold accent
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.33, 2.33, 21.5, 24), navyMat);
  stripe.rotation.z = Math.PI / 2;
  stripe.position.y = 3.55;
  stripe.scale.set(0.32, 1, 1.01);
  plane.add(stripe);

  const goldLine = new THREE.Mesh(new THREE.BoxGeometry(22, 0.14, 4.72), goldMat);
  goldLine.position.set(0, 4.08, 0);
  plane.add(goldLine);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.8, 24), whiteMat);
  nose.rotation.z = Math.PI / 2;
  nose.position.set(-14.4, 4.2, 0);
  plane.add(nose);

  // Cockpit windshield visor
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.65, 2.4),
    new THREE.MeshPhysicalMaterial({ color: 0x101c2d, roughness: 0.08, metalness: 0.8 }),
  );
  glass.position.set(-12.7, 5.15, 0);
  glass.rotation.z = 0.28;
  plane.add(glass);

  // Tail cone
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 6.2, 24), whiteMat);
  tailCone.rotation.z = -Math.PI / 2;
  tailCone.position.set(15.1, 4.2, 0);
  plane.add(tailCone);

  // Swept vertical stabilizer (navy + gold band)
  const fin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.4, 0.35), navyMat);
  fin.position.set(12.2, 7.6, 0);
  fin.rotation.z = -0.32;
  plane.add(fin);
  const finStripe = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 0.4), goldMat);
  finStripe.position.set(11.8, 8.8, 0);
  plane.add(finStripe);

  // Swept main wings
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.32, 13.5), whiteMat);
    wing.position.set(0.6, 3.6, side * 7.8);
    wing.rotation.y = side * -0.28;
    wing.castShadow = true;
    plane.add(wing);

    // 2 underwing jet turbines per side (4 engines like presidential widebody)
    [5.4, 9.6].forEach((dist) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 2.8, 16), engineMat);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(-0.6 + dist * 0.22, 2.7, side * dist);
      plane.add(pod);
    });
  });

  // Landing gear struts & wheels
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9 });
  [
    [-9.5, 0],
    [1.8, -2.5],
    [1.8, 2.5],
  ].forEach(([gx, gz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), engineMat);
    strut.position.set(gx, 1.4, gz);
    plane.add(strut);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(gx, 0.45, gz);
    plane.add(w);
  });

  // Open illuminated front passenger doorway frame on fuselage side
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 2.25, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x16243a, roughness: 0.4 }),
  );
  doorFrame.position.set(-7.5, 4.15, -2.25);
  plane.add(doorFrame);
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.98),
    new THREE.MeshBasicMaterial({ color: 0xffe8bf, side: THREE.DoubleSide }),
  );
  doorGlow.position.set(-7.5, 4.15, -2.39);
  doorGlow.rotation.y = Math.PI;
  plane.add(doorGlow);

  // Realistic 11-step Boarding Staircase (Трап) leading right up to cabin door
  const stairGroup = new THREE.Group();
  stairGroup.position.set(-7.5, 0, -4.8);
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x9b1f27, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf4, metalness: 0.85, roughness: 0.2 });

  const stepCount = 11;
  for (let i = 0; i < stepCount; i++) {
    const t = i / (stepCount - 1);
    const sy = 0.2 + t * 2.86;
    const sz = -2.65 + t * 4.55;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.48), engineMat);
    tread.position.set(0, sy, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.5), carpetMat);
    carpet.position.set(0, sy + 0.095, sz);
    stairGroup.add(carpet);
  }
  // Top landing platform flush with door (no overlap with step 10)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.1), engineMat);
  platform.position.set(0, 3.16, 2.68);
  stairGroup.add(platform);
  const platCarpet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 1.1), carpetMat);
  platCarpet.position.set(0, 3.305, 2.68);
  stairGroup.add(platCarpet);

  // Side structural stringers & rolling wheel chassis base
  [-1.08, 1.08].forEach((sx) => {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 6.3), engineMat);
    stringer.position.set(sx, 1.65, -0.05);
    stringer.rotation.x = -0.52;
    stairGroup.add(stringer);

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 6.2), goldMat);
    handrail.position.set(sx, 2.68, -0.05);
    handrail.rotation.x = -0.52;
    stairGroup.add(handrail);

    // Vertical stanchion posts
    [-2.4, -0.8, 0.8, 2.4].forEach((pz, pi) => {
      const py = 0.2 + (pi / 3) * 2.95 + 0.48;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.96, 6), railMat);
      post.position.set(sx, py, pz);
      stairGroup.add(post);
    });
  });

  // Stair support wheels
  [-0.95, 0.95].forEach((wx) => {
    [-1.8, 2.1].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.28, wz);
      stairGroup.add(w);
    });
  });

  plane.add(stairGroup);

  // Ground red carpet approach
  const approach = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 10), carpetMat);
  approach.position.set(-7.5, 0.03, -12.2);
  plane.add(approach);

  addContactShadow(plane, textures.contactShadow, 15, 12, 0.02);

  return plane;
}

export function buildFsbBadgeMesh(fsbBadgeTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.135, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x62151b, roughness: 0.48 }),
  );
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.225, 0.12),
    new THREE.MeshBasicMaterial({ map: fsbBadgeTex }),
  );
  face.position.z = 0.008;
  g.add(cover, face);
  return g;
}

export function buildPlaneMealTray(): THREE.Group {
  const trayG = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b155, metalness: 0.85, roughness: 0.25 });

  // Silver serving tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.42), silverMat);
  trayG.add(tray);

  // Porcelain dinner plate
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.022, 18), plateMat);
  plate.position.set(-0.08, 0.022, 0);
  trayG.add(plate);

  // Gourmet grilled salmon/steak + herbs + side
  const steak = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.036, 0.085),
    new THREE.MeshStandardMaterial({ color: 0xc96c4a, roughness: 0.52 }),
  );
  steak.position.set(-0.1, 0.048, -0.01);
  const garnish = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x4b8744, roughness: 0.78 }),
  );
  garnish.position.set(-0.02, 0.048, 0.04);
  const potato = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8d08e, roughness: 0.65 }),
  );
  potato.position.set(-0.03, 0.044, -0.04);
  trayG.add(steak, garnish, potato);

  // Gold-rimmed wine/juice glass + espresso cup on right side of tray
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.022, 0.095, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xe5a24a, transparent: true, opacity: 0.78, roughness: 0.12 }),
  );
  glass.position.set(0.18, 0.06, -0.08);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.06, 12), plateMat);
  cup.position.set(0.18, 0.042, 0.09);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.01, 12), goldMat);
  saucer.position.set(0.18, 0.018, 0.09);
  trayG.add(glass, cup, saucer);

  // Napkin & silverware
  const napkin = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.018, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x991f28, roughness: 0.88 }),
  );
  napkin.position.set(-0.26, 0.022, 0);
  trayG.add(napkin);

  return trayG;
}

/**
 * Distinct dark-navy armored FSB squad van with flashing blue/red roof beacons
 * and crimson/gold service stripe.
 */
export function buildFsbSquadVan(shadowTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x101c2e, roughness: 0.25, metalness: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xb8242e, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2bc5f, metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b121c, roughness: 0.1, metalness: 0.85 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.85, 5.1), bodyMat);
  hull.position.set(0, 1.25, 0);
  hull.castShadow = true;
  g.add(hull);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 5.14), stripeMat);
  stripe.position.set(0, 0.96, 0);
  g.add(stripe);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.21, 0.07, 5.14), goldMat);
  trim.position.set(0, 1.1, 0);
  g.add(trim);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 0.12), glassMat);
  windshield.position.set(0, 1.62, -2.53);
  g.add(windshield);

  // Flashing blue & red roof bar
  const barBlue = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.18, 0.3),
    new THREE.MeshBasicMaterial({ color: 0x2f8fff }),
  );
  barBlue.position.set(-0.34, 2.26, -1.2);
  const barRed = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.18, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b }),
  );
  barRed.position.set(0.34, 2.26, -1.2);
  g.add(barBlue, barRed);
  g.userData.barBlue = barBlue;
  g.userData.barRed = barRed;

  // Headlights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff3cc });
  [-0.75, 0.75].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    hl.position.set(hx, 0.78, -2.56);
    g.add(hl);
  });

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 12);
  [
    [-1.08, -1.6], [1.08, -1.6],
    [-1.08, 1.6], [1.08, 1.6],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.42, wz);
    g.add(w);
  });

  addContactShadow(g, shadowTex, 1.5, 3.0, 0.03);
  return g;
}
