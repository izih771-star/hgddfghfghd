import * as THREE from 'three';
import { buildFsbBadgeMesh } from './models';
import type { ActionAnimKind, PlayerRole } from './types';

export interface FirstPersonBodyRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  torso: THREE.Mesh;
  tie: THREE.Mesh;
  badge: THREE.Mesh;
  whiskeyGlass: THREE.Group;
  coffeeCup: THREE.Group;
  forkGroup: THREE.Group;
  fsbBadgeBook: THREE.Group;
  cigGroup: THREE.Group;
  lighterGroup: THREE.Group;
  setRole: (role: PlayerRole) => void;
  update: (params: {
    visible: boolean;
    walkPhase: number;
    speedNorm: number;
    anim: ActionAnimKind;
    animProgress: number;
    pitch: number;
    time: number;
  }) => void;
  dispose: () => void;
}

/**
 * GTA-style first-person player body attached to camera space.
 * Supports visible suit sleeves, white cuffs, gold watch, legs,
 * crystal whiskey glass, espresso cup, eating fork & gourmet bite,
 * and raising the red leather FSB ID booklet right in front of your eyes!
 */
export function createFirstPersonBody(fsbBadgeTex?: THREE.CanvasTexture): FirstPersonBodyRig {
  const root = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x151c29,
    roughness: 0.72,
    metalness: 0.06,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f2,
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe3bfa0,
    roughness: 0.58,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0xc9a354,
    roughness: 0.4,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe5be6a,
    roughness: 0.22,
    metalness: 0.88,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x11151d,
    roughness: 0.8,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c10,
    roughness: 0.25,
    metalness: 0.25,
  });

  // Lower chest / jacket torso (visible when glancing down)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), suitMat);
  torso.position.set(0, -0.66, -0.14);
  root.add(torso);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.04), tieMat);
  tie.position.set(0, -0.56, -0.25);
  root.add(tie);

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.025), goldMat);
  badge.position.set(0.14, -0.49, -0.255);
  badge.visible = false;
  root.add(badge);

  // Legs (visible when looking down & climbing stairs!)
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.125, -0.9, -0.16);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.17), pantsMat);
    leg.position.y = -0.34;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.09, 0.26), shoeMat);
    shoe.position.set(0, -0.71, -0.05);
    g.add(leg, shoe);
    root.add(g);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Arms with tailored jacket sleeves, white shirt cuffs, watch, and articulated hands
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, -0.42, -0.18);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.42, 0.125), suitMat);
    sleeve.position.set(0, -0.06, -0.2);
    sleeve.rotation.x = Math.PI * 0.42;
    arm.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.055, 0.105), cuffMat);
    cuff.position.set(0, -0.02, -0.41);
    cuff.rotation.x = Math.PI * 0.42;
    arm.add(cuff);

    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.05), goldMat);
      watch.position.set(0, 0.0, -0.39);
      arm.add(watch);
    }

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.125), skinMat);
    hand.position.set(0, -0.01, -0.49);
    arm.add(hand);

    root.add(arm);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 3D Crystal Whiskey Rocks Glass with amber liquid & ice cube!
  const whiskeyGlass = new THREE.Group();
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.043, 0.105, 16, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      transparent: true,
      opacity: 0.46,
      roughness: 0.06,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const glassBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.043, 0.043, 0.018, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      transparent: true,
      opacity: 0.65,
      roughness: 0.08,
    }),
  );
  glassBase.position.y = -0.044;
  const amberLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.039, 0.056, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xc96a16,
      emissive: 0x6b2f06,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      transparent: true,
      opacity: 0.88,
    }),
  );
  amberLiquid.position.y = -0.01;
  const iceCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.024, 0.028),
    new THREE.MeshPhysicalMaterial({
      color: 0xeef8ff,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
    }),
  );
  iceCube.position.set(0.008, 0.016, -0.006);
  iceCube.rotation.set(0.3, 0.5, 0.2);
  whiskeyGlass.add(glassBase, amberLiquid, iceCube, glassWall);
  whiskeyGlass.position.set(-0.02, 0.04, -0.52);
  whiskeyGlass.visible = false;
  rightArm.add(whiskeyGlass);

  // 3D Porcelain Espresso Cup
  const coffeeCup = new THREE.Group();
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.034, 0.082, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.2 }),
  );
  const coffeeRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.039, 0.039, 0.01, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.18 }),
  );
  coffeeRim.position.y = 0.038;
  const cupBand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.043, 0.012, 16), goldMat);
  cupBand.position.y = 0.02;
  coffeeCup.add(cupBody, coffeeRim, cupBand);
  coffeeCup.position.set(-0.02, 0.04, -0.52);
  coffeeCup.visible = false;
  rightArm.add(coffeeCup);

  // 3D Silver Fork with gourmet salmon bite for eating animation on Air Force One!
  const forkGroup = new THREE.Group();
  const forkShaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.008, 0.19),
    new THREE.MeshStandardMaterial({ color: 0xd9e1ea, metalness: 0.9, roughness: 0.18 }),
  );
  const forkHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.008, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xd9e1ea, metalness: 0.9, roughness: 0.18 }),
  );
  forkHead.position.set(0, 0, -0.105);
  const bite = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.026, 0.036),
    new THREE.MeshStandardMaterial({ color: 0xc96c4a, roughness: 0.55 }),
  );
  bite.position.set(0, 0.016, -0.115);
  forkGroup.add(forkShaft, forkHead, bite);
  forkGroup.position.set(-0.01, 0.04, -0.54);
  forkGroup.visible = false;
  rightArm.add(forkGroup);

  // 3D Open Red Leather FSB ID Booklet on Left Hand!
  const fsbBadgeBook = fsbBadgeTex
    ? buildFsbBadgeMesh(fsbBadgeTex)
    : new THREE.Group();
  fsbBadgeBook.position.set(0.04, 0.05, -0.52);
  fsbBadgeBook.scale.set(1.45, 1.45, 1.45);
  fsbBadgeBook.visible = false;
  leftArm.add(fsbBadgeBook);

  // 3D Cigarette + Glowing Ember + Smoke Puff (Right hand) & Brass Lighter (Left hand)
  const cigGroup = new THREE.Group();
  const cigBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 }),
  );
  cigBody.rotation.x = Math.PI / 2;
  const cigFilter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0082, 0.0082, 0.032, 8),
    new THREE.MeshStandardMaterial({ color: 0xc98a42, roughness: 0.65 }),
  );
  cigFilter.rotation.x = Math.PI / 2;
  cigFilter.position.z = 0.044;
  const cigEmber = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6b1a }),
  );
  cigEmber.position.z = -0.062;
  const smokePuff = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xdce4ee, transparent: true, opacity: 0.42 }),
  );
  smokePuff.position.set(0, 0.045, -0.07);
  smokePuff.name = 'smokePuff';
  cigGroup.add(cigBody, cigFilter, cigEmber, smokePuff);
  cigGroup.position.set(-0.02, 0.03, -0.52);
  cigGroup.visible = false;
  rightArm.add(cigGroup);

  const lighterGroup = new THREE.Group();
  const lighterBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.058, 0.018),
    goldMat,
  );
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.014, 0.044, 8),
    new THREE.MeshBasicMaterial({ color: 0xffae2b }),
  );
  flame.position.set(0, 0.05, 0);
  flame.name = 'flame';
  lighterGroup.add(lighterBody, flame);
  lighterGroup.position.set(0.02, 0.03, -0.5);
  lighterGroup.visible = false;
  leftArm.add(lighterGroup);

  // Slightly scale whiskey glass so it reads clearly both outdoors & inside plane
  whiskeyGlass.scale.set(1.25, 1.25, 1.25);
  coffeeCup.scale.set(1.18, 1.18, 1.18);

  const setRole = (role: PlayerRole) => {
    if (role === 'fsb_chief') {
      suitMat.color.setHex(0x131d2d);
      tieMat.color.setHex(0x8e242a);
      badge.visible = true;
    } else {
      suitMat.color.setHex(0x162238);
      tieMat.color.setHex(0xc9a354);
      badge.visible = false;
    }
  };

  const update: FirstPersonBodyRig['update'] = ({
    visible,
    walkPhase,
    speedNorm,
    anim,
    animProgress,
    pitch,
    time,
  }) => {
    root.visible = visible;
    if (!visible) return;

    const breathe = Math.sin(time * 2.2) * 0.008;
    const isClimbing = anim === 'climb_stairs' || anim === 'descend_stairs';
    const legSwingAmp = isClimbing ? 0.55 : speedNorm * 0.42;
    const swing = Math.sin(isClimbing ? time * 9.5 : walkPhase) * legSwingAmp;

    // Slightly tuck torso/legs downward unless looking down or climbing stairs
    const pitchDrop = pitch < -0.15 ? 0.08 : 0;
    torso.position.y = -0.66 + breathe + pitchDrop * 0.3;
    tie.position.y = -0.56 + breathe + pitchDrop * 0.3;
    badge.position.y = -0.49 + breathe + pitchDrop * 0.3;

    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;

    const isShowingBadge = anim === 'show_badge';
    const isSmoking = anim === 'smoke_cig';
    fsbBadgeBook.visible = isShowingBadge;
    cigGroup.visible = isSmoking;
    lighterGroup.visible = isSmoking;

    if (isShowingBadge) {
      // Raise open red leather FSB ID booklet briskly right in front of the camera!
      const p = animProgress;
      let raise = 0;
      if (p < 0.14) raise = Math.sin((p / 0.14) * (Math.PI / 2));
      else if (p < 0.82) raise = 1;
      else raise = Math.cos(((p - 0.82) / 0.18) * (Math.PI / 2));

      leftArm.position.set(
        THREE.MathUtils.lerp(-0.28, -0.04, raise),
        THREE.MathUtils.lerp(-0.36, -0.02, raise),
        THREE.MathUtils.lerp(-0.1, 0.16, raise),
      );
      leftArm.rotation.set(raise * 0.08, raise * -0.02, 0.02 * (1 - raise));
      fsbBadgeBook.rotation.set(-0.08, 0.02, 0);
    } else if (isSmoking) {
      const p = animProgress;
      const lift = p < 0.18 ? p / 0.18 : p > 0.84 ? (1 - p) / 0.16 : 1;
      leftArm.position.set(
        THREE.MathUtils.lerp(-0.30, -0.14, lift),
        THREE.MathUtils.lerp(-0.40, -0.22, lift),
        THREE.MathUtils.lerp(-0.14, -0.06, lift),
      );
      leftArm.rotation.set(lift * 0.12, -0.16, 0.08);
      const flameObj = lighterGroup.getObjectByName('flame');
      if (flameObj) {
        flameObj.visible = p < 0.55;
        flameObj.scale.setScalar(0.9 + Math.sin(time * 28) * 0.2);
      }
    } else {
      // Default swinging left arm (reaches forward near handrail when climbing stairs)
      leftArm.position.set(-0.32, -0.42 + breathe + (isClimbing ? 0.1 : 0), -0.12);
      leftArm.rotation.set(
        isClimbing ? 0.48 + swing * 0.28 : -swing * 0.45,
        -0.08,
        0.08,
      );
    }

    const isDrinking = anim === 'drink_whiskey' || anim === 'drink_coffee';
    const isEating = anim === 'eat_meal';
    whiskeyGlass.visible = anim === 'drink_whiskey';
    coffeeCup.visible = anim === 'drink_coffee';
    forkGroup.visible = isEating;

    if (isDrinking) {
      // Smooth brisk GTA drink curve: raise (0..0.18) -> sip & tilt (0.18..0.78) -> lower (0.78..1.0)
      const p = animProgress;
      let raise = 0;
      let tilt = 0;
      if (p < 0.18) {
        raise = Math.sin((p / 0.18) * (Math.PI / 2));
      } else if (p < 0.78) {
        raise = 1;
        tilt = Math.sin(((p - 0.18) / 0.6) * Math.PI);
      } else {
        raise = Math.cos(((p - 0.78) / 0.22) * (Math.PI / 2));
      }
      rightArm.position.set(
        THREE.MathUtils.lerp(0.3, 0.09, raise),
        THREE.MathUtils.lerp(-0.38, -0.03, raise),
        THREE.MathUtils.lerp(-0.1, 0.14, raise),
      );
      rightArm.rotation.set(
        raise * 0.24 + tilt * 0.28,
        raise * 0.18,
        -0.06 - tilt * 0.18,
      );
      const vessel = anim === 'drink_whiskey' ? whiskeyGlass : coffeeCup;
      vessel.rotation.set(-tilt * 0.6, 0, tilt * 0.12);
    } else if (isEating) {
      // Two realistic bites with the silver fork raised prominently!
      const p = animProgress;
      const cycle = Math.sin(p * Math.PI * 2);
      const lift = Math.max(0.25, cycle);
      rightArm.position.set(
        THREE.MathUtils.lerp(0.28, 0.07, lift),
        THREE.MathUtils.lerp(-0.34, -0.04, lift),
        THREE.MathUtils.lerp(-0.1, 0.15, lift),
      );
      rightArm.rotation.set(lift * 0.22, lift * 0.16, -0.06);
      bite.visible = p < 0.78;
    } else if (isSmoking) {
      const p = animProgress;
      const lift = p < 0.18 ? p / 0.18 : p > 0.84 ? (1 - p) / 0.16 : 1;
      rightArm.position.set(
        THREE.MathUtils.lerp(0.30, 0.14, lift),
        THREE.MathUtils.lerp(-0.40, -0.22, lift),
        THREE.MathUtils.lerp(-0.14, -0.06, lift),
      );
      rightArm.rotation.set(lift * 0.14, 0.18, -0.08);
      const puff = cigGroup.getObjectByName('smokePuff');
      if (puff) {
        const st = (time * 1.4) % 1;
        puff.position.set(Math.sin(time * 3) * 0.015, 0.03 + st * 0.16, -0.07);
        puff.scale.setScalar(0.6 + st * 1.8);
      }
    } else {
      rightArm.position.set(0.32, -0.42 + breathe + (isClimbing ? 0.1 : 0), -0.12);
      rightArm.rotation.set(
        isClimbing ? 0.48 - swing * 0.28 : swing * 0.45,
        0.08,
        -0.08,
      );
    }
  };

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    torso,
    tie,
    badge,
    whiskeyGlass,
    coffeeCup,
    forkGroup,
    fsbBadgeBook,
    cigGroup,
    lighterGroup,
    setRole,
    update,
    dispose: () => {
      root.traverse((o) => {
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
