import * as THREE from 'three';
import { makeCenterBox, type ColliderBox } from './collision';
import { CITY_LOCATIONS } from './data';
import { buildFsbSquadVan, buildHumanoid, buildPresidentialPlaneExterior, type HumanoidRig } from './models';
import { makeSignTexture, type ProceduralTextures } from './textures';

export interface CityWorld {
  scene: THREE.Scene;
  colliders: ColliderBox[];
  beaconRings: THREE.Mesh[];
  planeExterior: THREE.Group;
  fsbOfficers: HumanoidRig[];
  suspects: HumanoidRig[];
  policeOfficers: HumanoidRig[];
  barrierNorth: THREE.Group;
  barrierWest: THREE.Group;
  fsbSquadVan: THREE.Group;
  dispose: () => void;
}

function addNeoclassicalBuilding(
  scene: THREE.Scene,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  accent: number,
  rotY: number,
  textures: ProceduralTextures,
  withDome = false,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const stoneMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.04,
  });
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.buildingWindows,
    roughness: 0.65,
    metalness: 0.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.28,
    metalness: 0.72,
  });

  // Base podium steps
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 5, 1.2, d + 4), stoneMat);
  podium.position.y = 0.6;
  podium.receiveShadow = true;
  g.add(podium);

  // Main block
  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat);
  main.position.y = 1.2 + h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Cornice roof band
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.9, d + 1.4), stoneMat);
  cornice.position.y = 1.2 + h + 0.45;
  g.add(cornice);

  // Front portico columns
  const colGeo = new THREE.CylinderGeometry(0.42, 0.48, h * 0.85, 12);
  const colCount = 6;
  const colSpan = Math.min(w * 0.72, 16);
  for (let i = 0; i < colCount; i++) {
    const cx = -colSpan / 2 + (i / (colCount - 1)) * colSpan;
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(cx, 1.2 + h * 0.425, d / 2 + 2.2);
    col.castShadow = true;
    g.add(col);
  }

  // Portico roof pediment + brass frieze band
  const pediment = new THREE.Mesh(new THREE.BoxGeometry(colSpan + 3.2, 1.15, 3.9), stoneMat);
  pediment.position.set(0, 1.2 + h * 0.88, d / 2 + 2.2);
  g.add(pediment);
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(colSpan + 3.3, 0.24, 4.0), accentMat);
  frieze.position.set(0, 1.2 + h * 0.88 - 0.5, d / 2 + 2.2);
  g.add(frieze);

  // Dark grand doorway
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 4.8, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.35, metalness: 0.5 }),
  );
  door.position.set(0, 3.6, d / 2 + 0.15);
  g.add(door);

  // Flagpole / Dome landmark
  if (withDome) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 3.4, 18), stoneMat);
    drum.position.y = 1.2 + h + 2.2;
    g.add(drum);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.3, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      accentMat,
    );
    dome.position.y = 1.2 + h + 3.8;
    dome.castShadow = true;
    g.add(dome);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 5.2, 8), accentMat);
    spire.position.y = 1.2 + h + 9.2;
    g.add(spire);
  } else {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 8), accentMat);
    pole.position.set(0, 1.2 + h + 3.6, d / 2 + 1.2);
    g.add(pole);
  }

  scene.add(g);
}

function addGlassTower(
  scene: THREE.Scene,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  accent: number,
  textures: ProceduralTextures,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.buildingWindowsDark,
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 0.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.24,
    metalness: 0.82,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  base.position.y = h / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 2.2, d * 0.72), trimMat);
  cap.position.y = h + 1.1;
  g.add(cap);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.6, d + 0.5), trimMat);
  crown.position.y = h - 0.3;
  g.add(crown);

  scene.add(g);
}

export function createCityWorld(textures: ProceduralTextures): CityWorld {
  const scene = new THREE.Scene();
  const colliders: ColliderBox[] = [];
  const skyColor = 0xb9d7f5;
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.FogExp2(skyColor, 0.0032);

  // Lighting: Warm sunlit directional key + cool sky/warm ground hemisphere + soft rim
  const hemi = new THREE.HemisphereLight(0xaad0f5, 0x566448, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sun.position.set(60, 88, 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  const sd = 82;
  sun.shadow.camera.left = -sd;
  sun.shadow.camera.right = sd;
  sun.shadow.camera.top = sd;
  sun.shadow.camera.bottom = -sd;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // Subtle rim light for metallic car silhouettes
  const rim = new THREE.DirectionalLight(0x88b4e8, 0.55);
  rim.position.set(-50, 32, -60);
  scene.add(rim);

  // Ground lawn extending far into horizon fog
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grass,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Road network (offset Y=+0.03 to prevent Z-fighting)
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphalt,
    roughness: 0.88,
    metalness: 0.02,
  });
  const laneMarkMat = new THREE.MeshBasicMaterial({ color: 0xebe6d5 });

  // Central North-South Grand Avenue (x=0, z=-18..58)
  const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.06, 94), roadMat);
  nsRoad.position.set(0, 0.03, 18);
  nsRoad.receiveShadow = true;
  scene.add(nsRoad);
  for (let z = -12; z <= 50; z += 7) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 3.2), laneMarkMat);
    dash.position.set(0, 0.04, z);
    scene.add(dash);
  }

  // East-West Diplomatic Boulevard (z=10, x=-55..55)
  const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(118, 0.06, 14), roadMat);
  ewRoad.position.set(0, 0.03, 10);
  ewRoad.receiveShadow = true;
  scene.add(ewRoad);
  for (let x = -50; x <= 50; x += 7) {
    if (Math.abs(x) < 9) continue;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 0.32), laneMarkMat);
    dash.position.set(x, 0.04, 10);
    scene.add(dash);
  }

  // Side connector streets to side buildings
  [-32, 32].forEach((sx) => {
    const conn = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 48), roadMat);
    conn.position.set(sx, 0.03, 10);
    conn.receiveShadow = true;
    scene.add(conn);
  });

  // Residence Marble Courtyard Plaza
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.marblePlaza,
    roughness: 0.58,
    metalness: 0.05,
  });
  const resPlaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.08, 22), plazaMat);
  resPlaza.position.set(0, 0.04, -10);
  resPlaza.receiveShadow = true;
  scene.add(resPlaza);

  // Red carpet at Residence entrance
  const redCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.09, 10),
    new THREE.MeshStandardMaterial({ color: 0x991f28, roughness: 0.9 }),
  );
  redCarpet.position.set(0, 0.045, -14);
  scene.add(redCarpet);

  // 1. Белый дом — Отдел Президента (North centerpiece with golden dome & clear sign!)
  addNeoclassicalBuilding(scene, 0, -28, 28, 12, 16, 0xeee6d5, 0xd4af5f, 0, textures, true);
  colliders.push(makeCenterBox(0, -28, 30, 18, 'residence'));
  const whSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 3.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('БЕЛЫЙ ДОМ', 'ОТДЕЛ ПРЕЗИДЕНТА', '#0e1b30', '#f8f3e8', '#d4af5f') }),
  );
  whSign.position.set(0, 12.2, -17.6);
  scene.add(whSign);

  // 2. Parliament (West North)
  addNeoclassicalBuilding(scene, -52, -16, 22, 11, 14, 0xdcd7cb, 0x365b80, Math.PI / 2, textures, false);
  colliders.push(makeCenterBox(-52, -16, 16, 24, 'parliament'));

  // 3. Monumental Главное управление ФСБ (East North — classic ochre/granite Lubyanka-style HQ!)
  const fsbG = new THREE.Group();
  fsbG.position.set(52, 0, -16);
  fsbG.rotation.y = -Math.PI / 2;
  const fsbMain = new THREE.Mesh(
    new THREE.BoxGeometry(26, 15, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.fsbFacade,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  fsbMain.position.y = 7.5;
  fsbMain.castShadow = true;
  fsbMain.receiveShadow = true;
  fsbG.add(fsbMain);
  const fsbRoof = new THREE.Mesh(
    new THREE.BoxGeometry(27.2, 1.4, 17.2),
    new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.65 }),
  );
  fsbRoof.position.y = 15.6;
  fsbG.add(fsbRoof);
  // Crimson-and-gold FSB emblem shield above entrance
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 3.6, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x8e242a, roughness: 0.35 }),
  );
  shield.position.set(0, 10.6, 8.15);
  const shieldBorder = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 3.9, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xd9b155, metalness: 0.85, roughness: 0.2 }),
  );
  shieldBorder.position.set(0, 10.6, 8.08);
  fsbG.add(shieldBorder, shield);
  const fsbDoor = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 4.6, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x161f2b, roughness: 0.35, metalness: 0.6 }),
  );
  fsbDoor.position.set(0, 2.3, 8.1);
  fsbG.add(fsbDoor);
  // Front columns
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.5, 13.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xd9c6a3, roughness: 0.72 }),
    );
    col.position.set(i * 4.5, 6.75, 9.2);
    fsbG.add(col);
  }
  // Clear crimson-gold signage on ГУ ФСБ
  const fsbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('ГУ ФСБ РОССИИ', 'ОТДЕЛЫ · КПЗ · ПРОВЕРКИ', '#111d2e', '#f8f3e8', '#c9343d') }),
  );
  fsbSign.position.set(0, 14.5, 8.35);
  fsbG.add(fsbSign);
  scene.add(fsbG);
  colliders.push(makeCenterBox(52, -16, 18.5, 27, 'security_hq'));

  // Live 3D FSB Officers & Suspects outside FSB HQ & Business District for real detentions!
  const fsbOfficers: HumanoidRig[] = [];
  const suspects: HumanoidRig[] = [];
  const officerPositions: [number, number][] = [
    [39, -12],
    [39, -20],
  ];
  officerPositions.forEach(([ox, oz]) => {
    const off = buildHumanoid('fsb_officer', textures.contactShadow);
    off.group.position.set(ox, 0, oz);
    off.group.rotation.y = Math.PI / 2;
    scene.add(off.group);
    fsbOfficers.push(off);
  });
  const suspectPositions: [number, number][] = [
    [29, -10],
    [30, 16],
  ];
  suspectPositions.forEach(([sx, sz]) => {
    const sus = buildHumanoid('suspect', textures.contactShadow);
    sus.group.position.set(sx, 0, sz);
    sus.group.rotation.y = -Math.PI / 2;
    scene.add(sus.group);
    suspects.push(sus);
  });

  // 4. Press Center (West South)
  addNeoclassicalBuilding(scene, -52, 34, 18, 9, 14, 0xd0d9e2, 0x2f6b8c, Math.PI / 2, textures, false);
  colliders.push(makeCenterBox(-52, 34, 16, 20, 'press_center'));

  // 5. Business Center (East South — Multi-office glass skyscraper!)
  addGlassTower(scene, 50, 34, 14, 28, 14, 0xd4af5f, textures);
  addGlassTower(scene, 64, 22, 11, 20, 11, 0x4b749e, textures);
  const bcSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 2.8),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('БИЗНЕС-ЦЕНТР', '6 КАБИНЕТОВ · МОСКВА-СИТИ', '#0f1826', '#f8f3e8', '#d4af5f') }),
  );
  bcSign.position.set(42.8, 6.2, 34);
  bcSign.rotation.y = -Math.PI / 2;
  scene.add(bcSign);
  colliders.push(makeCenterBox(50, 34, 14.5, 14.5, 'business_1'));
  colliders.push(makeCenterBox(64, 22, 11.5, 11.5, 'business_2'));

  // 5b. Альфа-Банк (Red/White branded branch at x=20, z=-20)
  const alfaG = new THREE.Group();
  alfaG.position.set(20, 0, -20);
  const alfaBody = new THREE.Mesh(
    new THREE.BoxGeometry(11, 8.5, 9),
    new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 0.4 }),
  );
  alfaBody.position.y = 4.25;
  alfaBody.castShadow = true;
  const alfaStripe = new THREE.Mesh(
    new THREE.BoxGeometry(11.3, 1.8, 9.3),
    new THREE.MeshStandardMaterial({ color: 0xef3124, roughness: 0.3 }),
  );
  alfaStripe.position.y = 7.6;
  const alfaDoor = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.6, 0.3),
    new THREE.MeshPhysicalMaterial({ color: 0x1e2530, roughness: 0.15, metalness: 0.6 }),
  );
  alfaDoor.position.set(0, 1.8, 4.55);
  const alfaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 2.5),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('A · АЛЬФА-БАНК', 'ОТДЕЛЕНИЕ №1', '#ef3124', '#ffffff', '#ffffff') }),
  );
  alfaSign.position.set(0, 5.8, 4.72);
  alfaG.add(alfaBody, alfaStripe, alfaDoor, alfaSign);
  scene.add(alfaG);
  colliders.push(makeCenterBox(20, -20, 11.6, 9.6, 'alfa_bank'));

  // 5c. Тинькофф Банк (Signature Yellow/Charcoal branch at x=20, z=32)
  const tinkG = new THREE.Group();
  tinkG.position.set(20, 0, 32);
  tinkG.rotation.y = Math.PI;
  const tinkBody = new THREE.Mesh(
    new THREE.BoxGeometry(11, 8.5, 9),
    new THREE.MeshStandardMaterial({ color: 0x26282e, roughness: 0.35, metalness: 0.25 }),
  );
  tinkBody.position.y = 4.25;
  tinkBody.castShadow = true;
  const tinkStripe = new THREE.Mesh(
    new THREE.BoxGeometry(11.3, 1.8, 9.3),
    new THREE.MeshStandardMaterial({ color: 0xffdd2d, roughness: 0.3 }),
  );
  tinkStripe.position.y = 7.6;
  const tinkDoor = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.6, 0.3),
    new THREE.MeshPhysicalMaterial({ color: 0x101318, roughness: 0.15, metalness: 0.7 }),
  );
  tinkDoor.position.set(0, 1.8, 4.55);
  const tinkSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 2.5),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('Т · ТИНЬКОФФ БАНК', 'ГЛАВНЫЙ ОФИС', '#ffdd2d', '#1c1d21', '#1c1d21') }),
  );
  tinkSign.position.set(0, 5.8, 4.72);
  tinkG.add(tinkBody, tinkStripe, tinkDoor, tinkSign);
  scene.add(tinkG);
  colliders.push(makeCenterBox(20, 32, 11.6, 9.6, 'tinkoff_bank'));

  // 5d. Магазин «24/7 Гастроном» (Green/White grocery storefront at x=-20, z=32)
  const shopG = new THREE.Group();
  shopG.position.set(-20, 0, 32);
  shopG.rotation.y = Math.PI;
  const shopBody = new THREE.Mesh(
    new THREE.BoxGeometry(11, 5.8, 8.5),
    new THREE.MeshStandardMaterial({ color: 0xf2f4f0, roughness: 0.55 }),
  );
  shopBody.position.y = 2.9;
  shopBody.castShadow = true;
  const shopAwning = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.9, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x268a4b, roughness: 0.45 }),
  );
  shopAwning.position.set(0, 3.9, 4.65);
  const shopGlass = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 2.8, 0.2),
    new THREE.MeshPhysicalMaterial({ color: 0x8ad0f0, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.65 }),
  );
  shopGlass.position.set(0, 1.5, 4.3);
  const shopSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 2.3),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('МАГАЗИН 24/7', 'ГАСТРОНОМ · ТОВАРЫ', '#1b6637', '#ffffff', '#f5d86e') }),
  );
  shopSign.position.set(0, 5.1, 4.4);
  shopG.add(shopBody, shopAwning, shopGlass, shopSign);
  scene.add(shopG);
  colliders.push(makeCenterBox(-20, 32, 11.6, 9.0, 'shop'));

  // 5e. Two Police Checkpoints (Посты ДПС) with distinct Police Officers, booths, blue beacons & raising barrier arms!
  const policeOfficers: HumanoidRig[] = [];
  const makePolicePost = (x: number, z: number, rotY: number) => {
    const post = new THREE.Group();
    post.position.set(x, 0, z);
    post.rotation.y = rotY;

    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.9, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.45 }),
    );
    booth.position.set(6.2, 1.45, 0);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.55, 2.9),
      new THREE.MeshStandardMaterial({ color: 0x1e5cb8, roughness: 0.35 }),
    );
    band.position.set(6.2, 1.9, 0);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.32, 3.3),
      new THREE.MeshStandardMaterial({ color: 0x162e52, roughness: 0.35 }),
    );
    roof.position.set(6.2, 3.0, 0);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.32, 10),
      new THREE.MeshBasicMaterial({ color: 0x3b9eff }),
    );
    beacon.position.set(6.2, 3.3, 0);
    const pSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.05),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('ПОСТ ДПС', 'ПОЛИЦИЯ', '#133d7a', '#ffffff', '#e6e02e'), side: THREE.DoubleSide }),
    );
    pSign.position.set(6.2, 3.7, -1.5);
    post.add(booth, band, roof, beacon, pSign);

    // Barrier hinge + red/white striped arm spanning road
    const pivot = new THREE.Group();
    pivot.position.set(4.5, 1.05, 0);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.14, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.4 }),
    );
    arm.position.set(-3.4, 0, 0);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.16, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
    );
    stripe.position.set(-2.2, 0, 0);
    const stripe2 = stripe.clone();
    stripe2.position.set(-4.8, 0, 0);
    pivot.add(arm, stripe, stripe2);
    post.add(pivot);

    // Two distinct police officers in blue/yellow DPS vests
    const cop1 = buildHumanoid('police', textures.contactShadow);
    cop1.group.position.set(3.2, 0, -2.0);
    cop1.group.rotation.y = 0;
    post.add(cop1.group);
    policeOfficers.push(cop1);

    scene.add(post);
    return pivot;
  };
  const barrierNorth = makePolicePost(0, 22, 0);
  const barrierWest = makePolicePost(-20, 10, Math.PI / 2);

  // Distinct FSB Armored Squad Van parked by ГУ ФСБ (drives out when dispatched!)
  const fsbSquadVan = buildFsbSquadVan(textures.contactShadow);
  fsbSquadVan.position.set(32, 0, -14);
  fsbSquadVan.rotation.y = Math.PI / 2;
  scene.add(fsbSquadVan);

  // 6. Government Airport & Runway (South)
  const tarmac = new THREE.Mesh(
    new THREE.BoxGeometry(110, 0.08, 44),
    new THREE.MeshStandardMaterial({ color: 0x3d434c, roughness: 0.9 }),
  );
  tarmac.position.set(0, 0.04, 72);
  tarmac.receiveShadow = true;
  scene.add(tarmac);

  const runwayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(96, 0.1, 14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.runway, roughness: 0.85 }),
  );
  runwayMesh.rotation.y = Math.PI / 2;
  // Re-orient runway horizontally along X axis
  runwayMesh.rotation.y = 0;
  runwayMesh.geometry.dispose();
  runwayMesh.geometry = new THREE.BoxGeometry(16, 0.1, 98);
  runwayMesh.rotation.z = 0;
  runwayMesh.rotation.y = Math.PI / 2;
  runwayMesh.position.set(0, 0.05, 84);
  scene.add(runwayMesh);

  // Airport Control Tower
  const towerG = new THREE.Group();
  towerG.position.set(34, 0, 58);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.5, 19, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.55 }),
  );
  shaft.position.y = 9.5;
  towerG.add(shaft);
  const cab = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 2.8, 3.2, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x1e3852, roughness: 0.1, metalness: 0.6 }),
  );
  cab.position.y = 20;
  towerG.add(cab);
  const roofCap = new THREE.Mesh(
    new THREE.CylinderGeometry(3.9, 3.6, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0xd4af5f, metalness: 0.8, roughness: 0.25 }),
  );
  roofCap.position.y = 22;
  towerG.add(roofCap);
  scene.add(towerG);
  colliders.push(makeCenterBox(34, 58, 6.2, 6.2, 'control_tower'));

  // Presidential Terminal Building
  const term = new THREE.Mesh(
    new THREE.BoxGeometry(22, 6, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xe8edf3, roughness: 0.25, metalness: 0.2 }),
  );
  term.position.set(-28, 3, 56);
  term.castShadow = true;
  scene.add(term);
  colliders.push(makeCenterBox(-28, 56, 22, 8, 'terminal'));

  // Parked Presidential Airplane (Борт №1)
  const planeExterior = buildPresidentialPlaneExterior(textures);
  planeExterior.position.set(4, 0.08, 70);
  scene.add(planeExterior);
  colliders.push(makeCenterBox(4, 70, 26, 7.5, 'plane_fuselage'));

  // Detailed horizon skyline towers (curtain-wall texture, no plain flat boxes!)
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const rad = 112 + (i % 3) * 18;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad + 10;
    const bw = 13 + (i % 4) * 4;
    const bh = 22 + (i % 5) * 11;
    const bd = 13 + ((i * 3) % 4) * 3;
    const mat = new THREE.MeshPhysicalMaterial({
      color: i % 2 === 0 ? 0xd2dfed : 0xa6bcd4,
      map: textures.curtainWall,
      roughness: 0.25,
      metalness: 0.42,
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    m.position.set(bx, bh / 2, bz);
    scene.add(m);
  }

  // Instanced Trees lining avenues and parks (zero draw-call bloat!)
  const treeCoords: [number, number][] = [];
  for (let z = -12; z <= 42; z += 10) {
    if (Math.abs(z - 10) < 9) continue;
    treeCoords.push([-12, z], [12, z]);
  }
  for (let x = -40; x <= 40; x += 12) {
    if (Math.abs(x) < 14 || Math.abs(x - 32) < 9 || Math.abs(x + 32) < 9) continue;
    treeCoords.push([x, 0], [x, 21]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.38, 2.8, 8);
  const crownGeo = new THREE.ConeGeometry(2.2, 4.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3b6e39, roughness: 0.84 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const crownsTop = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.86 + (i % 4) * 0.12;
    dummy.position.set(tx, 1.4 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.8 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 5.4 * s, tz);
    dummy.scale.set(s * 0.72, s * 0.82, s * 0.72);
    dummy.updateMatrix();
    crownsTop.setMatrixAt(i, dummy.matrix);

    cTmp.setHex(i % 2 === 0 ? 0x386e3b : 0x4b8244);
    crowns.setColorAt(i, cTmp);
    cTmp.setHex(i % 2 === 0 ? 0x498449 : 0x5a9652);
    crownsTop.setColorAt(i, cTmp);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  crownsTop.computeBoundingSphere();
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  if (crownsTop.instanceColor) crownsTop.instanceColor.needsUpdate = true;
  scene.add(trunks, crowns, crownsTop);

  // Ornamental boulevard streetlights
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 5.2, 6);
  const globeGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.8, roughness: 0.3 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
  const lamps: [number, number][] = [
    [-9, -6], [9, -6], [-9, 24], [9, 24], [-9, 44], [9, 44], [-22, 2], [22, 2],
  ];
  lamps.forEach(([lx, lz]) => {
    const p = new THREE.Mesh(poleGeo, poleMat);
    p.position.set(lx, 2.6, lz);
    const b = new THREE.Mesh(globeGeo, bulbMat);
    b.position.set(lx, 5.3, lz);
    scene.add(p, b);
  });

  // Glowing interaction rings (skip police posts since they have distinct beacons & booths)
  const beaconRings: THREE.Mesh[] = [];
  CITY_LOCATIONS.forEach((loc) => {
    const color =
      loc.id === 'airport'
        ? 0x5bb2ff
        : loc.id === 'alfa_bank'
          ? 0xef3124
          : loc.id === 'tinkoff_bank'
            ? 0xffdd2d
            : loc.id === 'shop'
              ? 0x35c967
              : loc.id.startsWith('police_')
                ? 0x3b9eff
                : 0xe9c97e;
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.55, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const rx = loc.id === 'airport' ? -3.5 : loc.id === 'residence' ? 0 : loc.spawnPos.x;
    const rz = loc.id === 'airport' ? 58 : loc.id === 'residence' ? -11 : loc.spawnPos.z;
    ring.position.set(rx, 0.11, rz);
    scene.add(ring);
    beaconRings.push(ring);
  });

  return {
    scene,
    colliders,
    beaconRings,
    planeExterior,
    fsbOfficers,
    suspects,
    policeOfficers,
    barrierNorth,
    barrierWest,
    fsbSquadVan,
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
