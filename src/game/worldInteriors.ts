import * as THREE from 'three';
import { makeCenterBox, type ColliderBox } from './collision';
import { BANK_SPECS, BUSINESS_OFFICES } from './data';
import { buildHumanoid, type HumanoidRig } from './models';
import { makeSignTexture, type ProceduralTextures } from './textures';
import type { FlightDestinationId } from './types';

export interface FsbInteriorWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  officers: HumanoidRig[];
  kpzSuspects: HumanoidRig[];
  exitPos: { x: number; z: number };
  deskPos: { x: number; z: number };
  kpzPos: { x: number; z: number };
  beaconRings: THREE.Mesh[];
  dispose: () => void;
}

export function createFsbInterior(textures: ProceduralTextures): FsbInteriorWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161d26);
  scene.fog = new THREE.FogExp2(0x161d26, 0.014);

  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  // Lighting
  const hemi = new THREE.HemisphereLight(0xf6eedf, 0x3b352c, 0.85);
  scene.add(hemi);
  const light1 = new THREE.PointLight(0xffebd0, 2.2, 26, 1.2);
  light1.position.set(0, 4.4, 2);
  const light2 = new THREE.PointLight(0xffebd0, 2.0, 26, 1.2);
  light2.position.set(0, 4.4, -7);
  scene.add(light1, light2);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    map: textures.marblePlaza,
    roughness: 0.25,
    metalness: 0.14,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x2f251e,
    map: textures.mahogany,
    roughness: 0.42,
  });
  const upperWallMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd2,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b155,
    metalness: 0.86,
    roughness: 0.22,
  });
  const crimMat = new THREE.MeshStandardMaterial({
    color: 0x7c1d24,
    roughness: 0.85,
  });

  // Grand hall floor (22m wide x 24m deep)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 24), floorMat);
  floor.position.set(0, -0.1, -2);
  scene.add(floor);

  // Crimson carpet runner straight to command desk
  const runner = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 18), crimMat);
  runner.position.set(0, -0.09, -1.5);
  scene.add(runner);

  // Ceiling with warm coffered light panels
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0xede7dc, roughness: 0.8 }),
  );
  ceil.position.set(0, 5.2, -2);
  scene.add(ceil);
  [-6, 0, 6].forEach((lx) => {
    [-7, -1, 5].forEach((lz) => {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.08, 2.2),
        new THREE.MeshBasicMaterial({ color: 0xfff3d9 }),
      );
      panel.position.set(lx, 5.08, lz);
      scene.add(panel);
    });
  });

  // Outer perimeter walls (wood wainscot + cream upper)
  const addWall = (x: number, z: number, w: number, d: number) => {
    const low = new THREE.Mesh(new THREE.BoxGeometry(w, 1.8, d), wallMat);
    low.position.set(x, 0.9, z);
    const high = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), upperWallMat);
    high.position.set(x, 3.5, z);
    scene.add(low, high);
  };
  addWall(0, -14, 22, 0.4);   // North
  addWall(0, 10, 22, 0.4);    // South (exit)
  addWall(-11, -2, 0.4, 24);  // West
  addWall(11, -2, 0.4, 24);   // East

  // Marble pillars flanking the grand aisle
  [-5.2, 5.2].forEach((px) => {
    [-8, -2, 4].forEach((pz) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 5.1, 14),
        upperWallMat,
      );
      col.position.set(px, 2.55, pz);
      scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.1), goldMat);
      cap.position.set(px, 5.0, pz);
      scene.add(cap);
      colliders.push(makeCenterBox(px, pz, 1.1, 1.1, 'fsb_pillar'));
    });
  });

  // Large illuminated FSB operational map screen on north wall
  const mapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.2),
    new THREE.MeshBasicMaterial({ map: textures.worldMap }),
  );
  mapScreen.position.set(0, 3.1, -13.75);
  scene.add(mapScreen);
  const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.55, 0.14), goldMat);
  mapFrame.position.set(0, 3.1, -13.84);
  scene.add(mapFrame);

  // Command Chief Desk (North Center)
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 1.6), wallMat);
  desk.position.set(0, 0.5, -10.4);
  scene.add(desk);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 1.75), goldMat);
  deskTop.position.set(0, 1.02, -10.4);
  scene.add(deskTop);
  colliders.push(makeCenterBox(0, -10.4, 4.8, 1.8, 'fsb_desk'));

  // Three Department Work Desks (Контрразведка / Альфа / Проверки)
  const deptCoords: [number, number][] = [
    [-8.2, -7.5],
    [-8.2, -0.5],
    [8.2, -4.0],
  ];
  const officers: HumanoidRig[] = [];
  deptCoords.forEach(([dx, dz]) => {
    const dt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.3), wallMat);
    dt.position.set(dx, 0.45, dz);
    scene.add(dt);
    colliders.push(makeCenterBox(dx, dz, 2.8, 1.5, 'fsb_dept_desk'));

    const off = buildHumanoid('fsb_officer', textures.contactShadow);
    off.group.position.set(dx + (dx < 0 ? 1.8 : -1.8), 0, dz);
    off.group.rotation.y = dx < 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(off.group);
    officers.push(off);
  });

  // Two honor guard FSB officers at the command desk
  [-2.9, 2.9].forEach((ox) => {
    const o = buildHumanoid('fsb_officer', textures.contactShadow);
    o.group.position.set(ox, 0, -10.8);
    o.group.rotation.y = 0;
    scene.add(o.group);
    officers.push(o);
  });

  // Exit double doors (South)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.2, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x1e2630, roughness: 0.35, metalness: 0.5 }),
  );
  door.position.set(0, 1.6, 9.75);
  scene.add(door);

  // Command Desk Ring (Open FSB Departments / Inspections / Detentions)
  const deskRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 28),
    new THREE.MeshBasicMaterial({ color: 0xe9c97e, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  deskRing.rotation.x = -Math.PI / 2;
  deskRing.position.set(0, 0.05, -7.8);
  scene.add(deskRing);
  beaconRings.push(deskRing);

  // Dedicated КПЗ (Detention Cell Wing) on East side of ГУ ФСБ with real iron bars!
  const kpzSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.25),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('КПЗ ФСБ', 'КАМЕРЫ ЗАДЕРЖАННЫХ', '#3b0e14', '#ffffff', '#e05252'), side: THREE.DoubleSide }),
  );
  kpzSign.position.set(7.4, 3.65, -3.2);
  kpzSign.rotation.y = -Math.PI * 0.35;
  scene.add(kpzSign);

  const barMat = new THREE.MeshStandardMaterial({ color: 0x22262d, metalness: 0.85, roughness: 0.25 });
  for (let i = 0; i <= 10; i++) {
    const bz = -5.4 + i * 0.45;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.25, 6), barMat);
    bar.position.set(7.2, 1.62, bz);
    scene.add(bar);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 4.7), barMat);
  topRail.position.set(7.2, 3.18, -3.15);
  scene.add(topRail);
  colliders.push(makeCenterBox(7.8, -3.15, 1.6, 4.7, 'kpz_bars'));

  // Bench & detained suspects standing behind iron bars inside КПЗ
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.45, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.8 }),
  );
  bench.position.set(9.6, 0.225, -3.15);
  scene.add(bench);
  const kpzSuspects: HumanoidRig[] = [];
  const kpz1 = buildHumanoid('suspect', textures.contactShadow);
  kpz1.group.position.set(8.6, 0, -4.0);
  kpz1.group.rotation.y = -Math.PI / 2;
  scene.add(kpz1.group);
  kpzSuspects.push(kpz1);
  const kpz2 = buildHumanoid('suspect', textures.contactShadow);
  kpz2.group.position.set(8.6, 0, -2.3);
  kpz2.group.rotation.y = -Math.PI / 2;
  kpz2.group.visible = false;
  scene.add(kpz2.group);
  kpzSuspects.push(kpz2);

  // КПЗ ring
  const kpzRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.18, 24),
    new THREE.MeshBasicMaterial({ color: 0xd94545, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  kpzRing.rotation.x = -Math.PI / 2;
  kpzRing.position.set(5.5, 0.05, -3.15);
  scene.add(kpzRing);
  beaconRings.push(kpzRing);

  // Exit Ring (Return to Capital street)
  const exitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 28),
    new THREE.MeshBasicMaterial({ color: 0x5bb2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.set(0, 0.05, 7.2);
  scene.add(exitRing);
  beaconRings.push(exitRing);

  return {
    scene,
    colliders,
    officers,
    kpzSuspects,
    deskPos: { x: 0, z: -7.8 },
    kpzPos: { x: 5.5, z: -3.15 },
    exitPos: { x: 0, z: 7.2 },
    beaconRings,
    dispose: () => {
      scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    },
  };
}

export interface PanoramicWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  exitPos: { x: number; z: number };
  beaconRings: THREE.Mesh[];
  dispose: () => void;
}

const PAN_SKY: Record<Exclude<FlightDestinationId, 'home'>, { sky: number; ground: number; accent: number; landmark: number }> = {
  geneva: { sky: 0xaed4f5, ground: 0x3b76a8, accent: 0x2e6ba8, landmark: 0xeef6ff },
  tokyo: { sky: 0xf4bbb5, ground: 0x1d2633, accent: 0xf25c7c, landmark: 0xe03232 },
  dubai: { sky: 0xf5d6a4, ground: 0xc9ab78, accent: 0xd4af5f, landmark: 0xdde8f2 },
  beijing: { sky: 0xd8cec0, ground: 0x5d5752, accent: 0xb82c2c, landmark: 0xd9a83f },
  newyork: { sky: 0x99bfe3, ground: 0x243140, accent: 0xe8b935, landmark: 0xc8d4e3 },
  astana: { sky: 0x9eccf2, ground: 0x5d824f, accent: 0xe2bc5f, landmark: 0xefc24a },
};

/**
 * High-altitude 360-degree panoramic glass sky-lounge unique to each country.
 * Outside the floor-to-ceiling tinted windows stands the real lit 3D skyline
 * and landmark of the city far below!
 */
export function createCountryPanoramic(
  id: Exclude<FlightDestinationId, 'home'>,
  textures: ProceduralTextures,
): PanoramicWorld {
  const theme = PAN_SKY[id];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.FogExp2(theme.sky, 0.0022);

  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  const hemi = new THREE.HemisphereLight(theme.sky, 0x3e3b36, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
  sun.position.set(45, 55, -50);
  scene.add(sun);
  const warm = new THREE.PointLight(0xffebd0, 1.8, 22, 1.2);
  warm.position.set(0, 3.8, 0);
  scene.add(warm);

  // Polished Marble Sky-Lounge Floor (18m x 18m floating high above city)
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xece6da,
    map: textures.marblePlaza,
    roughness: 0.2,
    metalness: 0.16,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.35, 18), floorMat);
  floor.position.set(0, -0.175, 0);
  scene.add(floor);

  // Modern Wood & Brass Ceiling
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(18.6, 0.28, 18.6),
    new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.4 }),
  );
  ceil.position.set(0, 4.4, 0);
  scene.add(ceil);

  // Warm recessed ceiling halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.6, 36),
    new THREE.MeshBasicMaterial({ color: 0xfff0cc, side: THREE.DoubleSide }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 4.24, 0);
  scene.add(halo);

  // Floor-to-ceiling panoramic glass curtain wall + sleek brass mullions
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x1b232e,
    metalness: 0.85,
    roughness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: theme.accent,
    metalness: 0.82,
    roughness: 0.22,
  });

  // 4 panoramic glass walls
  const addPane = (x: number, z: number, rotY: number) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.3), glassMat);
    pane.position.set(x, 2.15, z);
    pane.rotation.y = rotY;
    scene.add(pane);
    for (let i = -3; i <= 3; i++) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.16), mullionMat);
      const offset = i * 2.95;
      mul.position.set(
        x + (rotY === 0 ? offset : 0),
        2.2,
        z + (rotY !== 0 ? offset : 0),
      );
      scene.add(mul);
    }
    // Safety low marble curb
    const curb = new THREE.Mesh(new THREE.BoxGeometry(rotY === 0 ? 18 : 0.35, 0.3, rotY === 0 ? 0.35 : 18), goldMat);
    curb.position.set(x, 0.15, z);
    scene.add(curb);
  };
  addPane(0, -8.9, 0);
  addPane(0, 8.9, 0);
  addPane(-8.9, 0, Math.PI / 2);
  addPane(8.9, 0, Math.PI / 2);

  // Lounge Seating & Executive Observation Table
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.55 });
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 1.2), sofaMat);
  sofa.position.set(-4.4, 0.28, -2.5);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.25), sofaMat);
  sBack.position.set(-4.4, 0.72, -1.95);
  const tbl = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.42, 1.3),
    new THREE.MeshStandardMaterial({ map: textures.mahogany, roughness: 0.25 }),
  );
  tbl.position.set(-4.4, 0.21, -4.4);
  scene.add(sofa, sBack, tbl);

  const barCounter = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.05, 4.4),
    new THREE.MeshStandardMaterial({ map: textures.mahogany, roughness: 0.25 }),
  );
  barCounter.position.set(6.4, 0.525, -2.4);
  scene.add(barCounter);
  colliders.push(makeCenterBox(6.4, -2.4, 1.3, 4.6, 'pan_bar'));

  // Panoramic view deck BELOW (distant ground & sweeping real 3D skyline ring!)
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 0.9 }),
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.y = -58;
  scene.add(cityGround);

  // 34 detailed curtain-wall skyscrapers encircling the panoramic windows
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2;
    const dist = 48 + (i % 4) * 24;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const bw = 11 + (i % 3) * 4;
    const bd = 11 + ((i + 1) % 3) * 4;
    const bh = 38 + (i % 5) * 18;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshPhysicalMaterial({
        color: i % 3 === 0 ? 0xffffff : 0xc2d1e0,
        map: textures.curtainWall,
        roughness: 0.16,
        metalness: 0.55,
      }),
    );
    tower.position.set(bx, -58 + bh / 2, bz);
    scene.add(tower);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.72, 2.2, bd * 0.72),
      new THREE.MeshStandardMaterial({ color: theme.accent, metalness: 0.75, roughness: 0.25 }),
    );
    roof.position.set(bx, -58 + bh + 1.1, bz);
    scene.add(roof);
  }

  // Signature hero landmark centered directly out the North panoramic window!
  const heroG = new THREE.Group();
  heroG.position.set(0, -58, -62);
  if (id === 'tokyo') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 9.5, 42, 4),
      new THREE.MeshStandardMaterial({ color: 0xe03232, emissive: 0x450a0a, emissiveIntensity: 0.4 }),
    );
    base.position.y = 21;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 3.2, 44, 4),
      new THREE.MeshStandardMaterial({ color: 0xf4f4f4 }),
    );
    top.position.y = 64;
    heroG.add(base, top);
  } else if (id === 'dubai') {
    [13, 9.5, 6.2, 3.1].forEach((r, idx) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.7, r, 24, 6),
        new THREE.MeshPhysicalMaterial({ color: 0xdce8f4, metalness: 0.8, roughness: 0.12 }),
      );
      m.position.y = 12 + idx * 24;
      heroG.add(m);
    });
  } else if (id === 'astana') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 5.2, 56, 12),
      new THREE.MeshStandardMaterial({ color: 0xf2f4f7 }),
    );
    shaft.position.y = 28;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(9, 24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0xefc24a, metalness: 0.88, roughness: 0.12, emissive: 0x6b4b06, emissiveIntensity: 0.35 }),
    );
    sphere.position.y = 62;
    heroG.add(shaft, sphere);
  } else if (id === 'geneva') {
    for (let i = -3; i <= 3; i++) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(26, 68 + Math.abs(i) * 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x6f7f92, roughness: 0.92 }),
      );
      m.position.set(i * 34, 34, -46);
      const s = new THREE.Mesh(
        new THREE.ConeGeometry(13, 30, 6),
        new THREE.MeshStandardMaterial({ color: 0xf5f8fc }),
      );
      s.position.set(i * 34, 58, -46);
      heroG.add(m, s);
    }
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 3.0, 58, 12),
      new THREE.MeshBasicMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.78 }),
    );
    jet.position.set(0, 29, 8);
    heroG.add(jet);
  } else if (id === 'beijing') {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(44, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0x9e2124 }),
    );
    wall.position.y = 9;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(50, 4.5, 20),
      new THREE.MeshStandardMaterial({ color: 0xd9a83f, metalness: 0.5 }),
    );
    roof.position.y = 20;
    heroG.add(wall, roof);
  } else {
    // New York landmark spire + illuminated Chrysler-inspired crown
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(20, 68, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: textures.curtainWall, metalness: 0.6, roughness: 0.14 }),
    );
    shaft.position.y = 34;
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(14, 16, 14),
      new THREE.MeshPhysicalMaterial({ color: 0xdce6f0, metalness: 0.75, roughness: 0.18 }),
    );
    tier.position.y = 74;
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 2.5, 28, 8),
      new THREE.MeshStandardMaterial({ color: 0xf4f7fb, metalness: 0.9, roughness: 0.1 }),
    );
    spire.position.y = 94;
    heroG.add(shaft, tier, spire);
  }
  scene.add(heroG);

  // Elevator Exit Ring (South)
  const exitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 28),
    new THREE.MeshBasicMaterial({ color: 0x5bb2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.set(0, 0.04, 6.2);
  scene.add(exitRing);
  beaconRings.push(exitRing);

  // Elevator door frame behind exit ring
  const elev = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.0, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x2a3442, metalness: 0.7, roughness: 0.25 }),
  );
  elev.position.set(0, 1.5, 8.65);
  scene.add(elev);

  return {
    scene,
    colliders,
    exitPos: { x: 0, z: 6.2 },
    beaconRings,
    dispose: () => {
      scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    },
  };
}

export interface SimpleInteriorWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  beaconRings: THREE.Mesh[];
  exitPos: { x: number; z: number };
  mainPos: { x: number; z: number };
  extraPos?: { x: number; z: number };
  officeSpots?: { id: string; label: string; pos: { x: number; z: number } }[];
  dispose: () => void;
}

function disposeScene(scene: THREE.Scene): void {
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  });
}

export function createShopInterior(textures: ProceduralTextures): SimpleInteriorWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xedf2ee);
  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d2ca, 1.1));
  const pl = new THREE.PointLight(0xfff8e6, 2.0, 22, 1.1);
  pl.position.set(0, 3.8, 0);
  scene.add(pl);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xe6eae5, map: textures.marblePlaza, roughness: 0.4 }),
  );
  floor.position.set(0, -0.1, 0);
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xf7faf7, roughness: 0.8 }),
  );
  ceil.position.set(0, 4.1, 0);
  scene.add(floor, ceil);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xdce6dc, roughness: 0.65 });
  const addW = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d), wallMat);
    m.position.set(x, 2.1, z);
    scene.add(m);
  };
  addW(0, -8, 16, 0.4);
  addW(0, 8, 16, 0.4);
  addW(-8, 0, 0.4, 16);
  addW(8, 0, 0.4, 16);

  // Grocery shelves with colorful items
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x3b4840, roughness: 0.6 });
  const itemColors = [0xd9483b, 0x2e854a, 0xf2b729, 0x3574b8];
  [-4.4, 4.4].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 6.2), shelfMat);
    sh.position.set(sx, 1.1, -1.5);
    scene.add(sh);
    colliders.push(makeCenterBox(sx, -1.5, 1.6, 6.4, 'shop_shelf'));
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.35, 0.9),
        new THREE.MeshStandardMaterial({ color: itemColors[i] }),
      );
      box.position.set(sx, 0.8 + i * 0.45, -3.5 + i * 1.4);
      scene.add(box);
    }
  });

  // Checkout counter + cashier (dark slate-emerald counter with gold trim for crisp contrast)
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.94, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x193829, roughness: 0.4 }),
  );
  counter.position.set(0, 0.47, -5.2);
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.92, 0.07, 1.3),
    new THREE.MeshStandardMaterial({ color: 0xd4af5f, metalness: 0.72, roughness: 0.25 }),
  );
  counterTop.position.set(0, 0.96, -5.2);
  scene.add(counter, counterTop);
  colliders.push(makeCenterBox(0, -5.2, 5.0, 1.4, 'shop_counter'));

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.4),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('КАССА · 24/7', 'СИГАРЕТЫ · ЕДА · АПТЕЧКА', '#1b6637', '#ffffff', '#f5d86e') }),
  );
  sign.position.set(0, 3.0, -7.7);
  scene.add(sign);

  const cashier = buildHumanoid('cashier', textures.contactShadow);
  cashier.group.position.set(0, 0, -6.2);
  scene.add(cashier.group);

  // Shoplifter / suspect near east aisle for live detention!
  const suspect = buildHumanoid('suspect', textures.contactShadow);
  suspect.group.position.set(2.4, 0, -0.5);
  suspect.group.rotation.y = Math.PI / 2;
  scene.add(suspect.group);

  const mkRing = (x: number, z: number, color: number) => {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.12, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.04, z);
    scene.add(r);
    beaconRings.push(r);
  };
  mkRing(0, -3.5, 0x35c967); // Buy items
  mkRing(2.4, 0.8, 0xd94545); // Detain suspect
  mkRing(0, 5.8, 0x5bb2ff); // Exit

  return {
    scene,
    colliders,
    beaconRings,
    mainPos: { x: 0, z: -3.5 },
    extraPos: { x: 2.4, z: 0.8 },
    exitPos: { x: 0, z: 5.8 },
    dispose: () => disposeScene(scene),
  };
}

export function createBankInterior(
  bankId: 'alfa_bank' | 'tinkoff_bank',
  textures: ProceduralTextures,
): SimpleInteriorWorld {
  const spec = BANK_SPECS[bankId];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bankId === 'alfa_bank' ? 0xf5f0f0 : 0x1e2024);
  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.05));
  const pl = new THREE.PointLight(bankId === 'alfa_bank' ? 0xfff5f5 : 0xfff3c4, 2.2, 24, 1.1);
  pl.position.set(0, 3.8, -1);
  scene.add(pl);

  const floorColor = bankId === 'alfa_bank' ? 0xf0eceb : 0x262930;
  const wallColor = bankId === 'alfa_bank' ? 0xffffff : 0x2e3138;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.2, 18),
    new THREE.MeshStandardMaterial({ color: floorColor, map: textures.marblePlaza, roughness: 0.22 }),
  );
  floor.position.set(0, -0.1, 0);
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.2, 18),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.7 }),
  );
  ceil.position.set(0, 4.4, 0);
  scene.add(floor, ceil);

  const wMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.65 });
  const aMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.3 });
  const addW = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.5, d), wMat);
    m.position.set(x, 2.25, z);
    scene.add(m);
  };
  addW(0, -9, 18, 0.4);
  addW(0, 9, 18, 0.4);
  addW(-9, 0, 0.4, 18);
  addW(9, 0, 0.4, 18);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 2.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(spec.name.toUpperCase(), 'СЧЕТА · ПРОВЕРКИ · КРЕДИТЫ', spec.bgHex, spec.fgHex, spec.accentHex) }),
  );
  sign.position.set(0, 3.0, -8.7);
  scene.add(sign);

  // Teller desk
  const desk = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.05, 1.4), aMat);
  desk.position.set(0, 0.525, -5.2);
  scene.add(desk);
  colliders.push(makeCenterBox(0, -5.2, 6.8, 1.6, 'bank_desk'));

  const teller = buildHumanoid('diplomat', textures.contactShadow);
  teller.group.position.set(-1.5, 0, -6.3);
  const mgr = buildHumanoid('suspect', textures.contactShadow);
  mgr.group.position.set(1.8, 0, -6.3);
  scene.add(teller.group, mgr.group);

  const mkRing = (x: number, z: number, color: number) => {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 28),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }),
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.04, z);
    scene.add(r);
    beaconRings.push(r);
  };
  mkRing(0, -3.2, bankId === 'alfa_bank' ? 0xef3124 : 0xffdd2d);
  mkRing(0, 6.4, 0x5bb2ff);

  return {
    scene,
    colliders,
    beaconRings,
    mainPos: { x: 0, z: -3.2 },
    exitPos: { x: 0, z: 6.4 },
    dispose: () => disposeScene(scene),
  };
}

export function createBusinessCenterInterior(textures: ProceduralTextures): SimpleInteriorWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2430);
  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  scene.add(new THREE.HemisphereLight(0xeef4fa, 0x3b3832, 0.95));
  const pl1 = new THREE.PointLight(0xfff1d6, 2.2, 30, 1.1);
  pl1.position.set(0, 4.0, -4);
  const pl2 = new THREE.PointLight(0xfff1d6, 2.2, 30, 1.1);
  pl2.position.set(0, 4.0, 5);
  scene.add(pl1, pl2);

  // Long corridor + 6 flanking glass-walled offices (3 left, 3 right!)
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.2, 30),
    new THREE.MeshStandardMaterial({ color: 0xe6e2da, map: textures.marblePlaza, roughness: 0.25 }),
  );
  floor.position.set(0, -0.1, 0);
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.2, 30),
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.75 }),
  );
  ceil.position.set(0, 4.3, 0);
  scene.add(floor, ceil);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xaad4f5, transparent: true, opacity: 0.25, roughness: 0.1, side: THREE.DoubleSide });
  const deskMat = new THREE.MeshStandardMaterial({ map: textures.mahogany, roughness: 0.3 });

  const addOuter = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, d), wallMat);
    m.position.set(x, 2.2, z);
    scene.add(m);
  };
  addOuter(0, -15, 22, 0.4);
  addOuter(0, 15, 22, 0.4);
  addOuter(-11, 0, 0.4, 30);
  addOuter(11, 0, 0.4, 30);

  const officeSpots: { id: string; label: string; pos: { x: number; z: number } }[] = [];
  BUSINESS_OFFICES.forEach((off, i) => {
    const side = i < 3 ? -1 : 1;
    const row = i % 3;
    const oz = -9.5 + row * 9.0;
    const ox = side * 7.2;

    // Glass partition with open doorway
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), glassMat);
    pane.position.set(side * 4.1, 2.1, oz - 1.2);
    pane.rotation.y = Math.PI / 2;
    scene.add(pane);

    // Office door sign facing corridor
    const sMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 1.15),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(off.number, off.title.slice(0, 22), '#0f1826', '#f8f3e8', '#d4af5f'), side: THREE.DoubleSide }),
    );
    sMesh.position.set(side * 3.95, 3.25, oz);
    sMesh.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(sMesh);

    // Executive desk inside each cabinet + occupant
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.3), deskMat);
    desk.position.set(ox, 0.425, oz);
    scene.add(desk);
    colliders.push(makeCenterBox(ox, oz, 2.8, 1.5, off.id));

    const staff = buildHumanoid(off.suspectName ? 'suspect' : 'diplomat', textures.contactShadow);
    staff.group.position.set(ox + side * 1.4, 0, oz);
    staff.group.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(staff.group);

    // Ring inside corridor right at cabinet door
    const rx = side * 2.5;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.0, 22),
      new THREE.MeshBasicMaterial({ color: off.suspectName ? 0xe9c97e : 0x5bb2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(rx, 0.04, oz);
    scene.add(ring);
    beaconRings.push(ring);

    officeSpots.push({ id: off.id, label: `${off.number} · ${off.title}`, pos: { x: rx, z: oz } });
  });

  // Exit ring (South)
  const exitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x5bb2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.set(0, 0.04, 12.2);
  scene.add(exitRing);
  beaconRings.push(exitRing);

  return {
    scene,
    colliders,
    beaconRings,
    mainPos: { x: 0, z: 0 },
    exitPos: { x: 0, z: 12.2 },
    officeSpots,
    dispose: () => disposeScene(scene),
  };
}
