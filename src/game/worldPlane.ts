import * as THREE from 'three';
import { buildHumanoid, buildPlaneMealTray, type HumanoidRig } from './models';
import type { ProceduralTextures } from './textures';

export interface PlaneWorld {
  scene: THREE.Scene;
  cabinGroup: THREE.Group;
  clouds: THREE.InstancedMesh;
  groundStrip: THREE.Mesh;
  skyTopMat: THREE.MeshBasicMaterial;
  captain: HumanoidRig;
  copilot: HumanoidRig;
  steward1: HumanoidRig;
  steward2: HumanoidRig;
  diplomat: HumanoidRig;
  tableMealTray: THREE.Group;
  carriedMealTray: THREE.Group;
  interactRings: THREE.Mesh[];
  updateFlightVisuals: (
    altitudeMeters: number,
    airspeedKmh: number,
    pitchRad: number,
    skyTop: number,
    skyHorizon: number,
    time: number,
    dt: number,
  ) => void;
  dispose: () => void;
}

export function createPlaneWorld(textures: ProceduralTextures): PlaneWorld {
  const scene = new THREE.Scene();
  const skyColor = new THREE.Color(0x3b78b8);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0xcfdff0, 0.0045);

  const skyTopMat = new THREE.MeshBasicMaterial({ color: 0x3b78b8, side: THREE.BackSide });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 20, 14), skyTopMat);
  scene.add(skyDome);

  // Exterior ground / runway strip rushing below during takeoff/landing
  const groundStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.runway,
      roughness: 0.9,
    }),
  );
  groundStrip.rotation.x = -Math.PI / 2;
  groundStrip.position.y = -6.0;
  scene.add(groundStrip);

  // Animated 3D cloud deck strictly OUTSIDE the fuselage envelope
  const cloudCount = 46;
  const cloudGeo = new THREE.DodecahedronGeometry(6.5, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
  });
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const cloudData: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
  for (let i = 0; i < cloudCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const isBelow = i % 4 === 0;
    cloudData.push({
      x: isBelow ? (Math.random() - 0.5) * 60 : side * (26 + Math.random() * 62),
      y: isBelow ? -14 - Math.random() * 8 : -2 + Math.random() * 20,
      z: -130 + Math.random() * 220,
      sx: 1.4 + Math.random() * 2.2,
      sy: 0.45 + Math.random() * 0.45,
      sz: 1.8 + Math.random() * 2.6,
    });
  }
  const dummy = new THREE.Object3D();
  cloudData.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.scale.set(c.sx, c.sy, c.sz);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  });
  clouds.computeBoundingSphere();
  scene.add(clouds);

  // Cabin Lighting: Warm executive overhead + daylight bouncing from windows
  const hemi = new THREE.HemisphereLight(0xf2f6ff, 0x8a7558, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d4, 1.45);
  sun.position.set(16, 18, -12);
  scene.add(sun);

  const cabinLight1 = new THREE.PointLight(0xffebd0, 1.6, 14, 1.4);
  cabinLight1.position.set(0, 2.55, 6);
  const cabinLight2 = new THREE.PointLight(0xffebd0, 1.8, 16, 1.4);
  cabinLight2.position.set(0, 2.55, -2);
  const cockpitGlow = new THREE.PointLight(0x6bb8ff, 1.2, 8, 1.4);
  cockpitGlow.position.set(0, 1.8, -11.5);
  scene.add(cabinLight1, cabinLight2, cockpitGlow);

  // Walkable Interior Group (tilts gently during takeoff/landing!)
  // Interior coordinates: Z from +11 (exit door rear) to -13 (cockpit nose!)
  const cabinGroup = new THREE.Group();
  scene.add(cabinGroup);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cabinWall,
    roughness: 0.65,
    metalness: 0.04,
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cabinCarpet,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.mahogany,
    roughness: 0.28,
    metalness: 0.08,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a20,
    roughness: 0.5,
    metalness: 0.06,
  });
  const creamLeatherMat = new THREE.MeshStandardMaterial({
    color: 0xe3d6c1,
    roughness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af5f,
    roughness: 0.22,
    metalness: 0.88,
  });
  const darkPanelMat = new THREE.MeshStandardMaterial({
    color: 0x161f2c,
    roughness: 0.55,
    metalness: 0.3,
  });

  // Floor (width 4.8, length 24, z = -12..+12)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 24), carpetMat);
  floor.position.set(0, -0.08, 0);
  floor.receiveShadow = true;
  cabinGroup.add(floor);

  // Ceiling with warm LED cove strips
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 24), wallMat);
  ceiling.position.set(0, 2.95, 0);
  cabinGroup.add(ceiling);
  [-1.1, 1.1].forEach((lx) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.05, 21),
      new THREE.MeshBasicMaterial({ color: 0xfff0d1 }),
    );
    strip.position.set(lx, 2.83, 0.5);
    cabinGroup.add(strip);
  });

  // Side walls built with REAL window openings so you see clouds/runway outside!
  [-2.35, 2.35].forEach((wx) => {
    // Lower dado panel (mahogany)
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 24), woodMat);
    lower.position.set(wx, 0.525, 0);
    cabinGroup.add(lower);

    // Upper header strip
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 24), wallMat);
    upper.position.set(wx, 2.5, 0);
    cabinGroup.add(upper);

    // Brass handrail stripe
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 22), goldMat);
    trim.position.set(wx, 1.06, 0);
    cabinGroup.add(trim);

    // Vertical pillars between porthole windows
    for (let z = -11; z <= 11; z += 2.6) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 1.0), wallMat);
      pillar.position.set(wx, 1.56, z);
      cabinGroup.add(pillar);
    }

    // Rear glass rim tint (subtle)
    const glassBand = new THREE.Mesh(
      new THREE.PlaneGeometry(21, 0.96),
      new THREE.MeshBasicMaterial({
        color: 0xdff0ff,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
      }),
    );
    glassBand.rotation.y = Math.PI / 2;
    glassBand.position.set(wx + (wx > 0 ? 0.05 : -0.05), 1.55, 0.5);
    cabinGroup.add(glassBand);
  });

  // Rear bulkhead + Exit boarding door
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 0.2), wallMat);
  rearWall.position.set(0, 1.5, 11.9);
  cabinGroup.add(rearWall);
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x991f28, roughness: 0.6 }),
  );
  exitDoor.position.set(0, 1.1, 11.76);
  cabinGroup.add(exitDoor);
  const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.35, 0.06), goldMat);
  exitFrame.position.set(0, 1.15, 11.8);
  cabinGroup.add(exitFrame);

  // Mid bulkhead separating Conference Room & Cockpit Galley (with wide open aisle!)
  [-1.65, 1.65].forEach((bx) => {
    const div = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.9, 0.18), woodMat);
    div.position.set(bx, 1.45, -7.8);
    cabinGroup.add(div);
  });
  const headerArch = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.22), goldMat);
  headerArch.position.set(0, 2.62, -7.8);
  cabinGroup.add(headerArch);

  // === ZONE 1: CONFERENCE / NEGOTIATIONS CABIN (z = -5 .. +2) ===
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 5.2), woodMat);
  tableTop.position.set(0, 0.78, -1.5);
  cabinGroup.add(tableTop);
  const tableEdge = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.04, 5.26), goldMat);
  tableEdge.position.set(0, 0.81, -1.5);
  cabinGroup.add(tableEdge);
  // Treaty folders & water glasses on conference table
  [-2.6, -1.4, -0.3].forEach((fz) => {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.025, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x162b4d, roughness: 0.5 }),
    );
    folder.position.set(0.42, 0.85, fz);
    cabinGroup.add(folder);
    const f2 = folder.clone();
    f2.position.set(-0.42, 0.85, fz);
    cabinGroup.add(f2);
  });
  [-1.4, 1.4].forEach((lz) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.76, 12), woodMat);
    ped.position.set(0, 0.38, -1.5 + lz);
    cabinGroup.add(ped);
  });

  // Executive leather armchairs around the conference table
  [-2.6, -1.4, -0.2].forEach((cz) => {
    [-1.45, 1.45].forEach((cx) => {
      const chair = new THREE.Group();
      chair.position.set(cx, 0, cz);
      chair.rotation.y = cx < 0 ? -Math.PI / 2 : Math.PI / 2;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), creamLeatherMat);
      seat.position.y = 0.46;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.14), creamLeatherMat);
      back.position.set(0, 0.82, 0.26);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.42, 10), goldMat);
      base.position.y = 0.21;
      chair.add(seat, back, base);
      cabinGroup.add(chair);
    });
  });

  // Wall-mounted Global Route Map Screen
  const mapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: textures.worldMap }),
  );
  mapScreen.position.set(2.24, 1.85, -1.5);
  mapScreen.rotation.y = -Math.PI / 2;
  cabinGroup.add(mapScreen);

  // === ZONE 2: STEWARD GALLEY & LOUNGE (z = +3.5 .. +9.5) ===
  const barCounter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.96, 3.6), woodMat);
  barCounter.position.set(1.72, 0.48, 6.2);
  cabinGroup.add(barCounter);
  const espresso = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.42, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xadb5bd, metalness: 0.9, roughness: 0.2 }),
  );
  espresso.position.set(1.65, 1.18, 5.4);
  cabinGroup.add(espresso);

  // VIP sofa opposite bar
  const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 3.2), leatherMat);
  sofaSeat.position.set(-1.75, 0.25, 6.2);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 3.2), leatherMat);
  sofaBack.position.set(-2.12, 0.7, 6.2);
  cabinGroup.add(sofaSeat, sofaBack);

  // === ZONE 3: COCKPIT (z = -8.2 .. -12.6) ===
  // Main instrument glareshield
  const dash = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.98, 1.3), darkPanelMat);
  dash.position.set(0, 0.56, -11.5);
  cabinGroup.add(dash);

  // Glowing glass avionics displays
  const avionics = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.62),
    new THREE.MeshBasicMaterial({ map: textures.cockpitAvionics }),
  );
  avionics.position.set(0, 1.12, -10.82);
  cabinGroup.add(avionics);

  // Center throttle quadrant pedestal
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 1.6), darkPanelMat);
  pedestal.position.set(0, 0.42, -10.2);
  cabinGroup.add(pedestal);
  [-0.14, 0.14].forEach((tx) => {
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.08), goldMat);
    lever.position.set(tx, 0.95, -10.2);
    lever.rotation.x = -0.35;
    cabinGroup.add(lever);
  });

  // Panoramic open cockpit windshield frame (shows sky & clouds directly!)
  const noseFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 2.2), darkPanelMat);
  noseFloor.position.set(0, 0.05, -11.9);
  cabinGroup.add(noseFloor);
  [-1.95, 0, 1.95].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.18), darkPanelMat);
    mullion.position.set(mx, 2.02, -11.75);
    mullion.rotation.x = 0.28;
    cabinGroup.add(mullion);
  });

  // Twin pilot seats
  [-0.95, 0.95].forEach((px) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.56), leatherMat);
    s.position.set(px, 0.42, -9.9);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.16), leatherMat);
    b.position.set(px, 0.86, -9.58);
    cabinGroup.add(s, b);
  });

  // === LIVE CREW & DIPLOMAT ON BOARD ===
  const captain = buildHumanoid('captain', textures.contactShadow);
  captain.group.position.set(-0.95, 0, -9.75);
  captain.group.rotation.y = 0; // faces windshield (-Z)
  cabinGroup.add(captain.group);

  const copilot = buildHumanoid('copilot', textures.contactShadow);
  copilot.group.position.set(0.95, 0, -9.75);
  copilot.group.rotation.y = 0;
  cabinGroup.add(copilot.group);

  const steward1 = buildHumanoid('steward', textures.contactShadow);
  steward1.group.position.set(0.95, 0, 5.4);
  steward1.group.rotation.y = -Math.PI * 0.55;
  cabinGroup.add(steward1.group);

  const steward2 = buildHumanoid('steward', textures.contactShadow);
  steward2.group.position.set(-1.1, 0, 2.8);
  steward2.group.rotation.y = Math.PI * 0.2;
  cabinGroup.add(steward2.group);

  const diplomat = buildHumanoid('diplomat', textures.contactShadow);
  diplomat.group.position.set(0, 0, -4.5);
  diplomat.group.rotation.y = Math.PI; // faces the president walking in
  cabinGroup.add(diplomat.group);

  // Gourmet serving tray placed on conference table when steward delivers food!
  const tableMealTray = buildPlaneMealTray();
  tableMealTray.position.set(0, 0.85, -0.3);
  tableMealTray.visible = false;
  cabinGroup.add(tableMealTray);

  // Tray carried in front of steward1 during the walk-up delivery animation
  const carriedMealTray = buildPlaneMealTray();
  carriedMealTray.position.set(0, 1.12, -0.45);
  carriedMealTray.visible = false;
  steward1.group.add(carriedMealTray);

  // Subtle floor interaction rings inside plane
  const interactRings: THREE.Mesh[] = [];
  const ringDefs: [number, number, number][] = [
    [0, -8.5, 0x5bb2ff],  // Captain
    [0, 5.4, 0xe9c97e],   // Steward
    [0, 1.4, 0x62d99a],   // Negotiation Table
    [0, 10.6, 0xff7b72],  // Exit door
  ];
  ringDefs.forEach(([x, z, col]) => {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 24),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.03, z);
    cabinGroup.add(r);
    interactRings.push(r);
  });

  const cTop = new THREE.Color(0x3b78b8);
  const cHor = new THREE.Color(0xcfdff0);
  const mDummy = new THREE.Object3D();

  const updateFlightVisuals = (
    altitudeMeters: number,
    airspeedKmh: number,
    pitchRad: number,
    skyTopHex: number,
    skyHorHex: number,
    time: number,
    dt: number,
  ) => {
    cTop.setHex(skyTopHex);
    cHor.setHex(skyHorHex);
    skyTopMat.color.lerp(cTop, Math.min(1, dt * 1.5));
    (scene.background as THREE.Color).lerp(cHor, Math.min(1, dt * 1.5));
    (scene.fog as THREE.FogExp2).color.copy(scene.background as THREE.Color);

    // Smooth gentle turbulence & flight pitch
    const turb = airspeedKmh > 100 ? Math.sin(time * 2.1) * 0.008 + Math.cos(time * 3.4) * 0.005 : 0;
    cabinGroup.rotation.x = THREE.MathUtils.damp(cabinGroup.rotation.x, pitchRad + turb, 3.0, dt);
    cabinGroup.rotation.z = THREE.MathUtils.damp(
      cabinGroup.rotation.z,
      airspeedKmh > 100 ? Math.sin(time * 0.8) * 0.015 : 0,
      2.5,
      dt,
    );

    // Runway drops below as we climb
    groundStrip.visible = altitudeMeters < 1800;
    groundStrip.position.y = -6.0 - altitudeMeters * 0.06;
    if (airspeedKmh > 20 && textures.runway) {
      textures.runway.offset.y -= (airspeedKmh / 450) * dt * 1.8;
    }

    // Move clouds past windows & windshield (keep strictly clear of fuselage)
    const speedZ = 1.5 + (airspeedKmh / 860) * 38;
    for (let i = 0; i < cloudCount; i++) {
      const cd = cloudData[i];
      cd.z += speedZ * dt;
      if (cd.z > 95) cd.z = -125;
      const safeY = Math.abs(cd.x) < 18 && cd.z > -28 && cd.z < 22 ? Math.min(cd.y, -11.5) : cd.y;
      mDummy.position.set(cd.x, safeY - Math.max(0, 4 - altitudeMeters * 0.0012), cd.z);
      mDummy.scale.set(cd.sx, cd.sy, cd.sz);
      mDummy.updateMatrix();
      clouds.setMatrixAt(i, mDummy.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
  };

  return {
    scene,
    cabinGroup,
    clouds,
    groundStrip,
    skyTopMat,
    captain,
    copilot,
    steward1,
    steward2,
    diplomat,
    tableMealTray,
    carriedMealTray,
    interactRings,
    updateFlightVisuals,
    dispose: () => {
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    },
  };
}
