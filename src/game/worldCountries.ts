import * as THREE from 'three';
import { makeCenterBox, type ColliderBox } from './collision';
import { buildPresidentialPlaneExterior } from './models';
import type { ProceduralTextures } from './textures';
import type { FlightDestinationId } from './types';

export interface CountryWorld {
  id: FlightDestinationId;
  scene: THREE.Scene;
  colliders: ColliderBox[];
  beaconRings: THREE.Mesh[];
  spawnPos: { x: number; z: number };
  spawnYaw: number;
  summitPos: { x: number; z: number };
  planeDoorPos: { x: number; z: number };
  panoramicPos: { x: number; z: number };
  dispose: () => void;
}

interface ThemeConfig {
  skyColor: number;
  fogDensity: number;
  groundColor: number;
  roadColor: number;
  accentColor: number;
  treeColor: number;
  towerStyle: 'alpine' | 'tokyo' | 'dubai' | 'beijing' | 'newyork' | 'astana';
}

const THEMES: Record<Exclude<FlightDestinationId, 'home'>, ThemeConfig> = {
  geneva: {
    skyColor: 0xbfdcf5,
    fogDensity: 0.0028,
    groundColor: 0x4b7d4c,
    roadColor: 0x3b4048,
    accentColor: 0x2e6ba8,
    treeColor: 0x346b42,
    towerStyle: 'alpine',
  },
  tokyo: {
    skyColor: 0xf2c6be,
    fogDensity: 0.0034,
    groundColor: 0x454952,
    roadColor: 0x242830,
    accentColor: 0xd93838,
    treeColor: 0xf2a6be, // cherry blossom sakura!
    towerStyle: 'tokyo',
  },
  dubai: {
    skyColor: 0xf5dfb8,
    fogDensity: 0.0028,
    groundColor: 0xd6bc8c,
    roadColor: 0x3f434a,
    accentColor: 0xd4af5f,
    treeColor: 0x4b783c,
    towerStyle: 'dubai',
  },
  beijing: {
    skyColor: 0xd6d2c9,
    fogDensity: 0.0034,
    groundColor: 0x7c766e,
    roadColor: 0x34383f,
    accentColor: 0xb82c2c,
    treeColor: 0x426b39,
    towerStyle: 'beijing',
  },
  newyork: {
    skyColor: 0xaecbe6,
    fogDensity: 0.0032,
    groundColor: 0x484d54,
    roadColor: 0x282c34,
    accentColor: 0x3e6f9e,
    treeColor: 0x3d7341,
    towerStyle: 'newyork',
  },
  astana: {
    skyColor: 0xaed5f5,
    fogDensity: 0.0026,
    groundColor: 0x6b8e58,
    roadColor: 0x383f4a,
    accentColor: 0xe2bc5f,
    treeColor: 0x457d47,
    towerStyle: 'astana',
  },
};

export function createCountryWorld(
  id: Exclude<FlightDestinationId, 'home'>,
  textures: ProceduralTextures,
): CountryWorld {
  const theme = THEMES[id];
  const scene = new THREE.Scene();
  const colliders: ColliderBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  scene.background = new THREE.Color(theme.skyColor);
  scene.fog = new THREE.FogExp2(theme.skyColor, theme.fogDensity);

  // Lighting tailored to each city's mood
  const hemi = new THREE.HemisphereLight(theme.skyColor, 0x4c4a42, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(
    id === 'tokyo' || id === 'dubai' ? 0xffe4bc : 0xfff4df,
    2.0,
  );
  sun.position.set(55, 85, 45);
  scene.add(sun);

  // Vast ground plain
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: theme.groundColor, roughness: 0.92 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Central boulevard connecting parked plane -> Summit Plaza -> Iconic Landmark
  const roadMat = new THREE.MeshStandardMaterial({
    color: theme.roadColor,
    map: textures.asphalt,
    roughness: 0.88,
  });
  const mainAve = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 120), roadMat);
  mainAve.position.set(0, 0.04, 18);
  scene.add(mainAve);

  const crossAve = new THREE.Mesh(new THREE.BoxGeometry(120, 0.08, 14), roadMat);
  crossAve.position.set(0, 0.04, 10);
  scene.add(crossAve);

  // Marble Summit Plaza
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.1, 26),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.marblePlaza,
      roughness: 0.55,
    }),
  );
  plaza.position.set(0, 0.05, -14);
  scene.add(plaza);

  // Tarmac & parked Air Force One at South end (same boarding layout!)
  const tarmac = new THREE.Mesh(
    new THREE.BoxGeometry(96, 0.08, 42),
    new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.9 }),
  );
  tarmac.position.set(0, 0.04, 66);
  scene.add(tarmac);
  const planeExt = buildPresidentialPlaneExterior(textures);
  planeExt.position.set(4, 0.08, 66);
  scene.add(planeExt);
  colliders.push(makeCenterBox(4, 66, 26, 7.5, 'plane_fuselage'));

  // Helper to add a realistic stepped curtain-wall skyscraper WITH lobby podium & collider
  const addSkyscraper = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colorHex: number,
    accentHex: number,
    useDarkTex = true,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // Street podium base with lit lobby
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.4, 4.2, d + 1.4),
      new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.45, metalness: 0.35 }),
    );
    podium.position.y = 2.1;
    g.add(podium);

    // Main shaft using detailed modern curtain-wall glass facade
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        map: useDarkTex ? textures.curtainWall : textures.buildingWindows,
        roughness: useDarkTex ? 0.14 : 0.55,
        metalness: useDarkTex ? 0.58 : 0.08,
      }),
    );
    body.position.y = h / 2;
    g.add(body);

    // Architectural setback crown tier + glowing trim strip
    const setback = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, Math.max(4, h * 0.18), d * 0.72),
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        map: useDarkTex ? textures.curtainWall : textures.buildingWindows,
        roughness: 0.16,
        metalness: 0.62,
      }),
    );
    setback.position.y = h + Math.max(2, h * 0.09);
    g.add(setback);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.75, d + 0.5),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.25,
        metalness: 0.72,
        roughness: 0.24,
      }),
    );
    cap.position.y = h + 0.35;
    g.add(cap);

    // Slim rooftop antenna spire
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.85, roughness: 0.2 }),
    );
    ant.position.y = h + Math.max(4, h * 0.18) + 3;
    g.add(ant);

    scene.add(g);
    colliders.push(makeCenterBox(x, z, w + 1.4, d + 1.4, 'skyscraper'));
  };

  // === UNIQUE ICONIC LANDMARKS & BIOMES ===
  if (theme.towerStyle === 'alpine') {
    // GENEVA: Lake Geneva + Jet d'Eau fountain + Snow-capped Alps + UN Summit Palace
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0x2a6ea8,
        roughness: 0.12,
        metalness: 0.35,
      }),
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, 0.06, -68);
    scene.add(lake);

    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 2.2, 34, 14),
      new THREE.MeshBasicMaterial({ color: 0xeff8ff, transparent: true, opacity: 0.75 }),
    );
    fountain.position.set(0, 17, -58);
    scene.add(fountain);

    // Snow-capped Alpine mountain peaks ring
    for (let i = -4; i <= 4; i++) {
      const mh = 34 + (Math.abs(i * 7) % 24);
      const mtn = new THREE.Mesh(
        new THREE.ConeGeometry(26, mh, 6),
        new THREE.MeshStandardMaterial({ color: 0x6f7f91, roughness: 0.95 }),
      );
      mtn.position.set(i * 34, mh / 2, -118);
      scene.add(mtn);
      const snow = new THREE.Mesh(
        new THREE.ConeGeometry(13.5, mh * 0.46, 6),
        new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.85 }),
      );
      snow.position.set(i * 34, mh * 0.78, -118);
      scene.add(snow);
    }

    addSkyscraper(-28, -22, 16, 16, 12, 0xe8e3d6, 0x2e6ba8, false);
    addSkyscraper(28, -22, 16, 14, 12, 0xe8e3d6, 0xd4af5f, false);
    addSkyscraper(-36, 18, 14, 22, 14, 0xd5dce6, 0x2e6ba8, false);
    addSkyscraper(36, 18, 14, 20, 14, 0xd5dce6, 0x2e6ba8, false);
  } else if (theme.towerStyle === 'tokyo') {
    // TOKYO: Glowing red-and-white lattice tower + sleek neon-trimmed skyscrapers + sakura trees
    const tBase = new THREE.Group();
    tBase.position.set(0, 0, -40);
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xe03232,
      emissive: 0x4f0a0a,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.35 });
    const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 8.5, 28, 4), redMat);
    leg1.position.y = 14;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 8), whiteMat);
    mid.position.y = 28;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.2, 34, 4), redMat);
    upper.position.y = 46;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 16, 8), whiteMat);
    spire.position.y = 70;
    tBase.add(leg1, mid, upper, spire);
    scene.add(tBase);
    colliders.push(makeCenterBox(0, -40, 13, 13, 'tokyo_tower'));

    addSkyscraper(-28, -22, 14, 38, 14, 0x2d3a4d, 0xf25c7c);
    addSkyscraper(28, -22, 14, 44, 14, 0x233042, 0x5cc9f5);
    addSkyscraper(-34, 18, 16, 32, 14, 0x1e2636, 0xf5d46e);
    addSkyscraper(34, 18, 16, 36, 14, 0x222c3c, 0xf25c7c);
  } else if (theme.towerStyle === 'dubai') {
    // DUBAI: Towering stepped Burj-inspired spire + golden desert dunes + luxury waterfront
    const spireG = new THREE.Group();
    spireG.position.set(0, 0, -42);
    const silMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe6f0,
      metalness: 0.78,
      roughness: 0.14,
      clearcoat: 1.0,
    });
    const tiers = [
      [11, 22, 11],
      [8.4, 24, 34],
      [5.8, 22, 56],
      [3.4, 20, 76],
      [1.2, 18, 94],
    ];
    tiers.forEach(([r, h, y]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 6), silMat);
      m.position.y = y;
      spireG.add(m);
    });
    scene.add(spireG);
    colliders.push(makeCenterBox(0, -42, 18, 18, 'burj_spire'));

    // Desert sand dunes ring
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dune = new THREE.Mesh(
        new THREE.SphereGeometry(28, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0xd6b57e, roughness: 0.95 }),
      );
      dune.scale.set(1.6, 0.32, 1.2);
      dune.position.set(Math.cos(ang) * 112, -2, Math.sin(ang) * 112);
      scene.add(dune);
    }

    addSkyscraper(-30, -18, 14, 46, 14, 0xc7d2de, 0xd4af5f);
    addSkyscraper(30, -18, 14, 52, 14, 0xc2c9d4, 0xd4af5f);
    addSkyscraper(-34, 22, 14, 34, 14, 0xdfe4eb, 0xd4af5f);
    addSkyscraper(34, 22, 14, 38, 14, 0xd8dee6, 0xd4af5f);
  } else if (theme.towerStyle === 'beijing') {
    // BEIJING: Imperial crimson-and-gold tiered pavilion gate + lanterns + CBD towers
    const gate = new THREE.Group();
    gate.position.set(0, 0, -34);
    const crimMat = new THREE.MeshStandardMaterial({ color: 0x9e2124, roughness: 0.58 });
    const goldRoof = new THREE.MeshStandardMaterial({ color: 0xd9a83f, roughness: 0.32, metalness: 0.5 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 10), crimMat);
    wall.position.y = 4;
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 13), goldRoof);
    roof1.position.y = 9;
    const upperHall = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 7), crimMat);
    upperHall.position.y = 13;
    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(24, 2.6, 10), goldRoof);
    roof2.position.y = 17;
    gate.add(wall, roof1, upperHall, roof2);
    scene.add(gate);
    colliders.push(makeCenterBox(0, -34, 30, 10, 'imperial_gate'));

    addSkyscraper(-34, -20, 14, 42, 14, 0x303a48, 0xd9a83f);
    addSkyscraper(34, -20, 14, 38, 14, 0x2c3645, 0xb82c2c);
    addSkyscraper(-34, 20, 14, 30, 14, 0x454f5e, 0xd9a83f);
    addSkyscraper(34, 20, 14, 32, 14, 0x3c4554, 0xb82c2c);
  } else if (theme.towerStyle === 'newyork') {
    // NEW YORK: Dense Manhattan dark-glass skyscraper canyon + Central Spire + Yellow cabs
    const nySpire = new THREE.Group();
    nySpire.position.set(0, 0, -40);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(16, 68, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.buildingWindowsDark,
        metalness: 0.6,
        roughness: 0.16,
      }),
    );
    tower.position.y = 34;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 7.6, 14, 8),
      new THREE.MeshStandardMaterial({ color: 0xc8d2de, metalness: 0.8, roughness: 0.2 }),
    );
    crown.position.y = 74;
    const needle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.5, 18, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.9, roughness: 0.15 }),
    );
    needle.position.y = 88;
    nySpire.add(tower, crown, needle);
    scene.add(nySpire);
    colliders.push(makeCenterBox(0, -40, 16, 16, 'ny_tower'));

    addSkyscraper(-28, -22, 16, 52, 16, 0x364659, 0xe8b935);
    addSkyscraper(28, -22, 16, 48, 16, 0x2a3647, 0x9ab3cc);
    addSkyscraper(-30, 18, 16, 38, 14, 0x455264, 0xcad6e3);
    addSkyscraper(30, 18, 16, 44, 14, 0x303b4a, 0xe8b935);

    // Classic yellow taxis parked on avenue
    [-12, 12].forEach((tx, idx) => {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.3, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xf2c22e, roughness: 0.3, metalness: 0.35 }),
      );
      cab.position.set(tx > 0 ? 5.6 : -5.6, 0.72, 18 + idx * 14);
      scene.add(cab);
    });
  } else {
    // ASTANA: Iconic golden glowing sphere monument tower (Bayterek-inspired) + steppe skyline
    const bayterek = new THREE.Group();
    bayterek.position.set(0, 0, -36);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.25, metalness: 0.3 });
    const goldSphere = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 22, 18),
      new THREE.MeshPhysicalMaterial({
        color: 0xefc24a,
        emissive: 0x6e4e08,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.14,
      }),
    );
    goldSphere.position.y = 32;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 4.4, 28, 12), whiteMat);
    shaft.position.y = 14;
    bayterek.add(shaft, goldSphere);
    scene.add(bayterek);
    colliders.push(makeCenterBox(0, -36, 9, 9, 'astana_monument'));

    addSkyscraper(-30, -18, 16, 30, 14, 0x2f5f87, 0xe2bc5f);
    addSkyscraper(30, -18, 16, 34, 14, 0x3b6e8c, 0xe2bc5f);
    addSkyscraper(-34, 20, 14, 26, 14, 0xe4e8ed, 0x2f87a8, false);
    addSkyscraper(34, 20, 14, 24, 14, 0xe4e8ed, 0xe2bc5f, false);
  }

  // Detailed distant horizon skyline (NO plain untextured gray cubes!)
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const rad = 108 + (i % 3) * 18;
    const bw = 15 + (i % 3) * 4;
    const bh = 28 + (i % 5) * 12;
    const bd = 15 + ((i * 2) % 3) * 3;
    const tg = new THREE.Group();
    tg.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xd9e4f0 : 0xadc0d4,
        map: theme.towerStyle === 'alpine' ? textures.buildingWindows : textures.curtainWall,
        roughness: 0.22,
        metalness: 0.45,
      }),
    );
    m.position.y = bh / 2;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.65, 2.5, bd * 0.65),
      new THREE.MeshStandardMaterial({
        color: theme.accentColor,
        metalness: 0.75,
        roughness: 0.25,
      }),
    );
    crown.position.y = bh + 1.25;
    tg.add(m, crown);
    scene.add(tg);
  }

  // Themed Trees (Sakura pink in Tokyo, Palms in Dubai, Conifers in Geneva/Astana)
  const treeCoords: [number, number][] = [
    [-12, -2], [12, -2], [-12, 22], [12, 22], [-12, 42], [12, 42],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: theme.treeColor, roughness: 0.85 });
  treeCoords.forEach(([tx, tz]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.2, 8), trunkMat);
    trunk.position.set(tx, 1.6, tz);
    const crown = new THREE.Mesh(
      id === 'tokyo'
        ? new THREE.DodecahedronGeometry(2.3, 1)
        : id === 'dubai'
          ? new THREE.ConeGeometry(2.6, 1.8, 7)
          : new THREE.ConeGeometry(2.2, 4.4, 8),
      leafMat,
    );
    crown.position.set(tx, id === 'dubai' ? 3.8 : 4.2, tz);
    scene.add(trunk, crown);
    colliders.push(makeCenterBox(tx, tz, 1.0, 1.0, 'tree'));
  });

  // Glowing Summit Negotiation Ring & Plane Boarding Ring
  const summitRing = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.7, 28),
    new THREE.MeshBasicMaterial({
      color: 0x62d99a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    }),
  );
  summitRing.rotation.x = -Math.PI / 2;
  summitRing.position.set(0, 0.14, -12);
  scene.add(summitRing);
  beaconRings.push(summitRing);

  const boardRing = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.7, 28),
    new THREE.MeshBasicMaterial({
      color: 0x5bb2ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    }),
  );
  boardRing.rotation.x = -Math.PI / 2;
  boardRing.position.set(-3.5, 0.14, 54);
  scene.add(boardRing);
  beaconRings.push(boardRing);

  // Glowing Panoramic Sky-Lounge Entrance Ring (takes you up to the 360° glass tower!)
  const panRing = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.72, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe9c97e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  panRing.rotation.x = -Math.PI / 2;
  panRing.position.set(-14, 0.14, -14);
  scene.add(panRing);
  beaconRings.push(panRing);

  return {
    id,
    scene,
    colliders,
    beaconRings,
    spawnPos: { x: 0, z: 46 },
    spawnYaw: 0, // faces straight down the avenue toward the iconic landmark & summit plaza!
    summitPos: { x: 0, z: -12 },
    planeDoorPos: { x: -3.5, z: 54 },
    panoramicPos: { x: -14, z: -14 },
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
