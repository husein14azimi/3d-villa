import * as THREE from 'three';
import { GOLDEN_KEYS, MEZZANINE_Y, type RoomId } from './floorPlan';
import type { VillaMaterialLibrary } from './materials';
import type { InteractableItem } from './types';
import { drawTVChannel } from './textures';
import { villaAudio } from './audio';

export interface AnimatedPropController {
  update: (dt: number, elapsed: number, nightFactor: number) => void;
  setDayNightLights: (nightFactor: number) => void;
  collectKey: (keyId: string) => void;
  resetCollectibles: () => void;
  spawnBurst: (x: number, y: number, z: number, colorHex: number, count?: number) => void;
  dispose: () => void;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

export function buildRoomsAndProps(
  scene: THREE.Scene,
  mats: VillaMaterialLibrary,
  interactables: InteractableItem[],
  onKeyCollected: (keyId: string, title: string) => void,
  onSecretTriggered: (secretId: string) => void
): AnimatedPropController {
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Helper to create meshes
  const makeMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = false,
    receiveShadow = true
  ) => {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  };

  // --- POOLED PARTICLE SYSTEM (Zero-GC InstancedMesh Ring Buffer) ---
  const MAX_PARTICLES = 120;
  const particleGeo = track(new THREE.IcosahedronGeometry(0.045, 0));
  const particleMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    })
  );
  const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleInst.frustumCulled = false;
  propsGroup.add(particleInst);

  const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    scale: 1,
    color: new THREE.Color(0xffffff),
  }));
  let particleCursor = 0;
  const _dummy = new THREE.Object3D();
  const _tmpColor = new THREE.Color();

  const spawnParticle = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    maxLife = 1.0,
    scale = 1.0
  ) => {
    const slot = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.scale = scale;
    slot.color.setHex(colorHex);
  };

  const spawnBurst = (x: number, y: number, z: number, colorHex: number, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.1;
      spawnParticle(
        x,
        y,
        z,
        Math.cos(a) * spd,
        0.9 + Math.random() * 1.4,
        Math.sin(a) * spd,
        colorHex,
        0.75 + Math.random() * 0.4,
        1.1
      );
    }
  };

  // --- COMPOSITE SOFA & ARMCHAIR FACTORIES (5-9 part THREE.Group) ---
  const createSofa = (
    x: number,
    z: number,
    rotY: number,
    fabricMat: THREE.Material,
    accentPillowHex: number,
    seats: 3 | 1
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const width = seats === 3 ? 1.85 : 0.72;
    const depth = 0.74;

    // 4 tapered walnut legs
    const legGeo = new THREE.CylinderGeometry(0.028, 0.018, 0.14, 8);
    const lx = width / 2 - 0.09;
    const lz = depth / 2 - 0.09;
    for (const [px, pz] of [
      [-lx, -lz],
      [lx, -lz],
      [-lx, lz],
      [lx, lz],
    ]) {
      makeMesh(g, legGeo, mats.darkWalnut, px, 0.07, pz);
    }
    // Base frame
    makeMesh(g, new THREE.BoxGeometry(width, 0.12, depth), mats.oakWood, 0, 0.19, 0, true, true);
    // Seat cushions
    const cushionCount = seats;
    const cw = (width - 0.16) / cushionCount;
    for (let i = 0; i < cushionCount; i++) {
      const cx = -((cushionCount - 1) / 2) * cw + i * cw;
      makeMesh(g, new THREE.BoxGeometry(cw - 0.02, 0.15, depth - 0.12), fabricMat, cx, 0.32, 0.03, true, true);
      // Backrest cushion
      makeMesh(g, new THREE.BoxGeometry(cw - 0.02, 0.38, 0.14), fabricMat, cx, 0.56, -depth / 2 + 0.11, true, true);
    }
    // Armrests
    makeMesh(g, new THREE.BoxGeometry(0.11, 0.32, depth - 0.04), fabricMat, -width / 2 + 0.055, 0.39, 0, true, true);
    makeMesh(g, new THREE.BoxGeometry(0.11, 0.32, depth - 0.04), fabricMat, width / 2 - 0.055, 0.39, 0, true, true);

    // Accent throw pillows
    const pillowMat = track(new THREE.MeshStandardMaterial({ color: accentPillowHex, roughness: 0.88 }));
    const p1 = makeMesh(g, new THREE.BoxGeometry(0.24, 0.24, 0.08), pillowMat, -width / 2 + 0.24, 0.5, -0.1, false, true);
    p1.rotation.set(-0.2, 0.3, 0.12);
    if (seats === 3) {
      const p2 = makeMesh(g, new THREE.BoxGeometry(0.24, 0.24, 0.08), pillowMat, width / 2 - 0.24, 0.5, -0.1, false, true);
      p2.rotation.set(-0.2, -0.3, -0.12);
    }

    propsGroup.add(g);
    return g;
  };

  // --- ZONE 1: ENTRANCE LOBBY ---
  // Woven doormat
  makeMesh(propsGroup, new THREE.BoxGeometry(0.95, 0.02, 0.55), mats.rugSand, -4.05, 0.015, 4.45);
  // Entry oak console bench + smart keypad
  const lobbyBench = new THREE.Group();
  lobbyBench.position.set(-4.55, 0, 3.55);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.42, 0.06, 1.05), mats.oakWood, 0, 0.44, 0, true, true);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.38, 0.42, 0.06), mats.darkSteel, 0, 0.21, -0.45);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.38, 0.42, 0.06), mats.darkSteel, 0, 0.21, 0.45);
  // Decorative ceramic tray on bench
  makeMesh(lobbyBench, new THREE.CylinderGeometry(0.12, 0.09, 0.05, 16), mats.ceramicWhite, 0, 0.49, 0.1);
  // Brass coat hooks & mirror on West wall
  makeMesh(lobbyBench, new THREE.CylinderGeometry(0.32, 0.32, 0.03, 24), mats.brassMetal, -0.32, 1.48, 0).rotation.z = Math.PI / 2;
  makeMesh(lobbyBench, new THREE.CylinderGeometry(0.29, 0.29, 0.035, 24), mats.chromeMetal, -0.31, 1.48, 0).rotation.z = Math.PI / 2;
  propsGroup.add(lobbyBench);

  // Interactive Smart Doorbell/Keypad beside Front Door
  const keypadMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x10b981, emissiveIntensity: 0.6 }));
  const keypad = makeMesh(propsGroup, new THREE.BoxGeometry(0.08, 0.14, 0.04), keypadMat, -3.42, 1.32, 4.86);
  interactables.push({
    id: 'lobby_keypad',
    label: 'Smart Villa Keypad',
    actionVerb: 'Ring Chime',
    roomId: 'lobby',
    mesh: keypad,
    worldPos: new THREE.Vector3(-3.42, 1.32, 4.86),
    radius: 2.0,
    onInteract: () => {
      villaAudio.playKeyPickup();
      keypadMat.emissive.setHex(0xf59e0b);
      setTimeout(() => keypadMat.emissive.setHex(0x10b981), 600);
      return 'Welcome chime sounded! Villa security armed-ready.';
    },
  });

  // --- ZONE 3: MAIN LIVING HALL (exact plan furniture cluster) ---
  makeMesh(propsGroup, new THREE.BoxGeometry(3.2, 0.025, 4.1), mats.rugCrimson, -1.3, 0.015, 2.1, false, true);
  createSofa(-2.6, 2.1, Math.PI / 2, mats.sofaFabricWarm, 0x991b1b, 3);
  createSofa(0.0, 2.1, -Math.PI / 2, mats.sofaFabricWarm, 0xb45309, 3);
  createSofa(-1.62, 0.55, 0, mats.sofaFabricWarm, 0x0f766e, 1);
  createSofa(-0.92, 0.55, 0, mats.sofaFabricWarm, 0x0f766e, 1);
  createSofa(-1.62, 3.65, Math.PI, mats.sofaFabricWarm, 0x991b1b, 1);
  createSofa(-0.92, 3.65, Math.PI, mats.sofaFabricWarm, 0x991b1b, 1);

  // Walnut Coffee Table + Persian Tea Set + Interactive Backgammon Dice
  const livingTable = new THREE.Group();
  livingTable.position.set(-1.3, 0, 2.1);
  makeMesh(livingTable, new THREE.BoxGeometry(0.84, 0.055, 1.05), mats.darkWalnut, 0, 0.42, 0, true, true);
  makeMesh(livingTable, new THREE.BoxGeometry(0.74, 0.39, 0.04), mats.darkSteel, 0, 0.2, -0.42);
  makeMesh(livingTable, new THREE.BoxGeometry(0.74, 0.39, 0.04), mats.darkSteel, 0, 0.2, 0.42);
  // Brass tea tray + samovar teapot + 2 saffron tea cups
  makeMesh(livingTable, new THREE.CylinderGeometry(0.19, 0.17, 0.02, 20), mats.brassMetal, 0, 0.46, -0.25);
  makeMesh(livingTable, new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.06, 0.02),
    new THREE.Vector2(0.075, 0.09),
    new THREE.Vector2(0.035, 0.16),
    new THREE.Vector2(0.045, 0.19),
    new THREE.Vector2(0.01, 0.21),
  ], 16), mats.brassMetal, -0.04, 0.47, -0.26);
  const teaGlassMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.25, roughness: 0.15 }));
  makeMesh(livingTable, new THREE.CylinderGeometry(0.028, 0.022, 0.06, 12), teaGlassMat, 0.08, 0.5, -0.2);
  makeMesh(livingTable, new THREE.CylinderGeometry(0.028, 0.022, 0.06, 12), teaGlassMat, 0.07, 0.5, -0.32);

  // Backgammon ("Takhte Nard") Board & Interactive Dice
  const boardMesh = makeMesh(livingTable, new THREE.BoxGeometry(0.46, 0.035, 0.36), mats.oakWood, 0, 0.465, 0.22);
  makeMesh(livingTable, new THREE.BoxGeometry(0.4, 0.04, 0.3), mats.bedThrow, 0, 0.468, 0.22);
  const diceGeo = new THREE.BoxGeometry(0.042, 0.042, 0.042);
  const die1 = makeMesh(livingTable, diceGeo, mats.ceramicWhite, -0.06, 0.51, 0.2);
  const die2 = makeMesh(livingTable, diceGeo, mats.ceramicWhite, 0.06, 0.51, 0.24);
  propsGroup.add(livingTable);

  let diceBounceTimer = 0;
  interactables.push({
    id: 'backgammon_dice',
    label: 'Backgammon Board',
    actionVerb: 'Roll Dice',
    roomId: 'living',
    secretId: 'dice_roll',
    mesh: boardMesh,
    worldPos: new THREE.Vector3(-1.3, 0.48, 2.32),
    radius: 2.0,
    onInteract: () => {
      villaAudio.playDiceRoll();
      diceBounceTimer = 0.55;
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      die1.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      die2.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      onSecretTriggered('dice_roll');
      return `Rolled Backgammon dice: ${d1} & ${d2}${d1 === d2 ? ' (Joft / Doubles!)' : '!'}`;
    },
  });

  // Interactive Vinyl Turntable Console (South-West of Living Hall)
  const vinylGroup = new THREE.Group();
  vinylGroup.position.set(-2.75, 0, 4.35);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.9, 0.58, 0.42), mats.darkWalnut, 0, 0.34, 0, true, true);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.84, 0.08, 0.04), mats.darkSteel, 0, 0.04, 0.16);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.84, 0.08, 0.04), mats.darkSteel, 0, 0.04, -0.16);
  // Turntable plinth + platter + spinning black vinyl LP
  const ttBase = makeMesh(vinylGroup, new THREE.BoxGeometry(0.42, 0.05, 0.34), mats.oakWood, -0.15, 0.655, 0);
  const vinylMat = track(new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.25, metalness: 0.2 }));
  const vinylDisc = makeMesh(vinylGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.012, 24), vinylMat, -0.15, 0.688, 0);
  makeMesh(vinylDisc, new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), mats.bedThrow, 0, 0.002, 0);
  // Tonearm
  const toneArm = makeMesh(vinylGroup, new THREE.BoxGeometry(0.015, 0.015, 0.15), mats.brassMetal, 0.02, 0.71, -0.05);
  // Vintage bookshelf speaker
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.22, 0.34, 0.22), mats.darkSteel, 0.26, 0.8, 0, true, true);
  makeMesh(vinylGroup, new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), mats.brassMetal, 0.26, 0.75, 0.11).rotation.x = Math.PI / 2;
  propsGroup.add(vinylGroup);

  let vinylPlaying = false;
  interactables.push({
    id: 'vinyl_turntable',
    label: 'Vinyl Record Player',
    actionVerb: 'Play / Pause LP',
    roomId: 'living',
    secretId: 'vinyl_play',
    mesh: ttBase,
    worldPos: new THREE.Vector3(-2.75, 0.7, 4.35),
    radius: 2.0,
    onInteract: () => {
      vinylPlaying = villaAudio.toggleVinyl();
      toneArm.rotation.y = vinylPlaying ? 0.35 : 0;
      if (vinylPlaying) {
        onSecretTriggered('vinyl_play');
        spawnBurst(-2.75, 0.9, 4.35, 0xf59e0b, 8);
      }
      return vinylPlaying ? 'Spinning chill Persian-jazz vinyl LP.' : 'Turntable paused.';
    },
  });

  // Living Room Arc Floor Lamp (Toggleable warm light!)
  const livingLampGroup = new THREE.Group();
  livingLampGroup.position.set(-2.75, 0, 0.35);
  makeMesh(livingLampGroup, new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16), mats.brassMetal, 0, 0.02, 0);
  makeMesh(livingLampGroup, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 10), mats.brassMetal, 0, 0.95, 0);
  const lampShadeMat = track(new THREE.MeshStandardMaterial({ color: 0xfbf4e4, emissive: 0xffb347, emissiveIntensity: 0.7, roughness: 0.6 }));
  const livingShade = makeMesh(livingLampGroup, new THREE.CylinderGeometry(0.16, 0.24, 0.26, 18), lampShadeMat, 0.28, 1.85, 0);
  makeMesh(livingLampGroup, new THREE.BoxGeometry(0.32, 0.02, 0.02), mats.brassMetal, 0.14, 1.96, 0);
  propsGroup.add(livingLampGroup);

  let livingLampOn = true;
  interactables.push({
    id: 'living_lamp',
    label: 'Brass Arc Floor Lamp',
    actionVerb: 'Toggle Light',
    roomId: 'living',
    mesh: livingShade,
    worldPos: new THREE.Vector3(-2.5, 1.8, 0.35),
    radius: 2.1,
    onInteract: () => {
      livingLampOn = !livingLampOn;
      villaAudio.playClick(livingLampOn);
      lampShadeMat.emissiveIntensity = livingLampOn ? 0.75 : 0.0;
      return `Floor lamp turned ${livingLampOn ? 'on' : 'off'}`;
    },
  });

  // Wall Art in Living, Formal Reception, and Bedroom
  const art1 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 1.15, 0.9), mats.darkWalnut, -4.87, 1.85, 3.8);
  makeMesh(art1, new THREE.PlaneGeometry(0.82, 1.05), mats.artworkMaterials[0], 0.025, 0, 0).rotation.y = Math.PI / 2;

  const art2 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 1.05, 0.85), mats.darkWalnut, 4.87, 1.75, 0.15);
  makeMesh(art2, new THREE.PlaneGeometry(0.76, 0.96), mats.artworkMaterials[1], -0.025, 0, 0).rotation.y = -Math.PI / 2;

  const art3 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.92, 0.72), mats.darkWalnut, -4.87, 1.65, -3.75);
  makeMesh(art3, new THREE.PlaneGeometry(0.64, 0.84), mats.artworkMaterials[2], 0.025, 0, 0).rotation.y = Math.PI / 2;

  // --- EXTERIOR COURTYARD GARDEN & POOL PATIO ---
  // Extended natural lawn fading into horizon fog
  const lawn = makeMesh(propsGroup, new THREE.PlaneGeometry(140, 140), mats.grassGround, 0, -0.09, 0, false, true);
  lawn.rotation.x = -Math.PI / 2;

  // Stone entry walkway & south-east pool patio deck
  makeMesh(propsGroup, new THREE.BoxGeometry(2.2, 0.04, 5.2), mats.patioStone, -4.05, -0.05, 7.6, false, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(6.2, 0.06, 9.2), mats.patioStone, 8.2, -0.04, 1.0, false, true);

  // Swimming Pool (x = 6.8..10.6, z = -2.0..3.6)
  makeMesh(propsGroup, new THREE.BoxGeometry(3.9, 0.18, 5.7), mats.patioStone, 8.7, 0.01, 0.8, false, true);
  const poolWaterMesh = makeMesh(propsGroup, new THREE.PlaneGeometry(3.45, 5.2), mats.poolWater, 8.7, 0.11, 0.8, false, true);
  poolWaterMesh.rotation.x = -Math.PI / 2;
  // Floating beach ball
  const ballMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 }));
  const beachBall = makeMesh(propsGroup, new THREE.SphereGeometry(0.18, 16, 16), ballMat, 8.3, 0.22, 1.4, true, false);

  // Poolside loungers
  for (const lz of [-0.4, 1.6]) {
    makeMesh(propsGroup, new THREE.BoxGeometry(1.75, 0.12, 0.66), mats.oakWood, 5.95, 0.22, lz, true, true);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.55, 0.24, 0.62), mats.bedLinen, 5.4, 0.34, lz);
  }

  // Interactive Outdoor BBQ Grill on Patio
  const grillGroup = new THREE.Group();
  grillGroup.position.set(6.0, 0, -3.0);
  const grillBody = makeMesh(grillGroup, new THREE.BoxGeometry(0.76, 0.86, 0.52), mats.darkSteel, 0, 0.43, 0, true, true);
  const grillEmbersMat = track(new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xf97316, emissiveIntensity: 0 }));
  makeMesh(grillGroup, new THREE.BoxGeometry(0.64, 0.04, 0.4), grillEmbersMat, 0, 0.87, 0);
  propsGroup.add(grillGroup);

  let grillOn = false;
  interactables.push({
    id: 'patio_grill',
    label: 'Outdoor Charcoal BBQ',
    actionVerb: 'Light Embers',
    roomId: 'garden',
    mesh: grillBody,
    worldPos: new THREE.Vector3(6.0, 0.7, -3.0),
    radius: 2.2,
    onInteract: () => {
      grillOn = !grillOn;
      grillEmbersMat.emissiveIntensity = grillOn ? 1.2 : 0;
      villaAudio.playClick(grillOn);
      return grillOn ? 'Patio BBQ embers glowing warm!' : 'BBQ grill extinguished.';
    },
  });

  // Instanced Multi-Tiered Cypress & Mediterranean Trees around Villa Perimeter
  const cypressCoords: Array<[number, number, number]> = [
    [-7.8, -6.5, 1.1],
    [-8.4, -1.5, 0.95],
    [-8.0, 4.2, 1.15],
    [-7.2, 8.8, 1.0],
    [-1.2, -7.8, 1.05],
    [3.5, -8.0, 1.2],
    [8.2, -7.5, 1.1],
    [12.4, -3.0, 1.15],
    [12.6, 3.2, 1.0],
    [11.2, 8.2, 1.1],
    [4.5, 9.2, 0.95],
    [-1.8, 9.6, 1.05],
    [-12.5, -9.5, 1.25],
    [14.5, -9.0, 1.2],
    [15.0, 8.5, 1.15],
    [-11.5, 11.5, 1.1],
  ];
  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.17, 1.4, 8));
  const crownGeo = track(new THREE.DodecahedronGeometry(0.72, 1));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.darkWalnut, cypressCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.foliageDark, cypressCoords.length * 3);
  cypressCoords.forEach(([tx, tz, sc], idx) => {
    _dummy.position.set(tx, 0.7, tz);
    _dummy.rotation.set(0, idx * 0.7, 0);
    _dummy.scale.set(sc, sc, sc);
    _dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, _dummy.matrix);

    // 3 stacked organic canopy tiers per tree
    for (let tier = 0; tier < 3; tier++) {
      const tierY = (1.85 + tier * 0.95) * sc;
      const tierScale = sc * (1.05 - tier * 0.22);
      _dummy.position.set(
        tx + (tier === 1 ? 0.1 : tier === 2 ? -0.08 : 0),
        tierY,
        tz + (tier === 1 ? -0.08 : 0.06)
      );
      _dummy.rotation.set(tier * 0.4, idx * 0.9 + tier, 0);
      _dummy.scale.set(tierScale, tierScale * 1.35, tierScale);
      _dummy.updateMatrix();
      crownInst.setMatrixAt(idx * 3 + tier, _dummy.matrix);
      _tmpColor.setHex(
        tier === 0 ? 0x2a4a28 : tier === 1 ? 0x355c32 : 0x456f3d
      );
      crownInst.setColorAt(idx * 3 + tier, _tmpColor);
    }
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  crownInst.castShadow = true;
  propsGroup.add(trunkInst, crownInst);
  makeMesh(propsGroup, new THREE.BoxGeometry(3.0, 0.025, 4.1), mats.rugTeal, 3.05, 0.015, 2.1, false, true);
  createSofa(1.52, 2.1, Math.PI / 2, mats.sofaFabricTeal, 0xd9a441, 3);
  createSofa(2.72, 0.55, 0, mats.sofaFabricTeal, 0xf3e8d2, 1);
  createSofa(3.48, 0.55, 0, mats.sofaFabricTeal, 0xf3e8d2, 1);
  createSofa(2.72, 3.65, Math.PI, mats.sofaFabricTeal, 0xd9a441, 1);
  createSofa(3.48, 3.65, Math.PI, mats.sofaFabricTeal, 0xd9a441, 1);

  // Marble formal coffee table
  const formalTable = new THREE.Group();
  formalTable.position.set(3.1, 0, 2.1);
  makeMesh(formalTable, new THREE.BoxGeometry(0.82, 0.05, 1.02), mats.counterMarble, 0, 0.4, 0, true, true);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, -0.32, 0.19, -0.4);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, 0.32, 0.19, -0.4);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, -0.32, 0.19, 0.4);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, 0.32, 0.19, 0.4);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.14, 0.09, 0.06, 16), mats.brassMetal, 0, 0.45, 0);
  propsGroup.add(formalTable);

  // Media Console & Dynamic CanvasTexture 65" Smart TV on East Wall (x = 4.7)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(4.68, 0, 2.1);
  makeMesh(tvGroup, new THREE.BoxGeometry(0.42, 0.44, 2.35), mats.darkWalnut, 0, 0.28, 0, true, true);
  makeMesh(tvGroup, new THREE.BoxGeometry(0.36, 0.08, 2.2), mats.darkSteel, 0, 0.04, 0);
  // Soundbar
  makeMesh(tvGroup, new THREE.BoxGeometry(0.12, 0.07, 1.15), mats.darkSteel, -0.08, 0.54, 0);
  // TV Frame
  makeMesh(tvGroup, new THREE.BoxGeometry(0.05, 1.02, 1.78), mats.darkSteel, 0.17, 1.38, 0, true, false);

  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 320;
  tvCanvas.height = 180;
  const tvCtx = tvCanvas.getContext('2d')!;
  let tvChannel = 1;
  drawTVChannel(tvCtx, tvChannel, 0);
  const tvTexture = track(new THREE.CanvasTexture(tvCanvas));
  tvTexture.colorSpace = THREE.SRGBColorSpace;
  const tvScreenMat = track(
    new THREE.MeshBasicMaterial({
      map: tvTexture,
    })
  );
  const tvScreen = makeMesh(tvGroup, new THREE.PlaneGeometry(1.68, 0.94), tvScreenMat, 0.14, 1.38, 0, false, false);
  tvScreen.rotation.y = -Math.PI / 2;
  propsGroup.add(tvGroup);

  const tvChannelNames = ['Standby (Off)', 'Hearth Fireplace', 'Night Sky Cosmos', 'Retro Arcade'];
  interactables.push({
    id: 'smart_tv',
    label: '65" Smart TV',
    actionVerb: 'Switch Channel',
    roomId: 'formal',
    secretId: 'tv_channel',
    mesh: tvScreen,
    worldPos: new THREE.Vector3(4.6, 1.38, 2.1),
    radius: 2.4,
    onInteract: () => {
      tvChannel = (tvChannel + 1) % 4;
      villaAudio.playClick(true);
      onSecretTriggered('tv_channel');
      return `Smart TV switched to ${tvChannelNames[tvChannel]}`;
    },
  });

  // Modern Brass Ring Chandelier over Formal Reception
  const chandGroup = new THREE.Group();
  chandGroup.position.set(3.05, 2.85, 2.1);
  makeMesh(chandGroup, new THREE.TorusGeometry(0.55, 0.025, 10, 32), mats.brassMetal, 0, 0, 0).rotation.x = Math.PI / 2;
  const chandGlowMat = track(new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xffcb77, emissiveIntensity: 1.0 }));
  makeMesh(chandGroup, new THREE.TorusGeometry(0.55, 0.015, 8, 32), chandGlowMat, 0, -0.02, 0).rotation.x = Math.PI / 2;
  makeMesh(chandGroup, new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8), mats.darkSteel, 0, 0.2, 0);
  propsGroup.add(chandGroup);

  // --- ZONE 4: CHEF KITCHEN & PENINSULA DINING ---
  // North L-Counter
  makeMesh(propsGroup, new THREE.BoxGeometry(3.55, 0.86, 0.62), mats.wallAccent, 3.05, 0.43, -4.55, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(3.6, 0.05, 0.66), mats.counterMarble, 3.05, 0.885, -4.55, true, true);
  // Backsplash tile
  makeMesh(propsGroup, new THREE.BoxGeometry(3.55, 0.65, 0.03), mats.kitchenTile, 3.05, 1.24, -4.87, false, true);
  // Upper cabinets
  makeMesh(propsGroup, new THREE.BoxGeometry(1.4, 0.65, 0.36), mats.oakWood, 2.0, 2.25, -4.7, true, true);

  // Double Sink & Interactive Faucet (x = 1.75)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.68, 0.06, 0.42), mats.chromeMetal, 1.75, 0.9, -4.55);
  const kFaucet = makeMesh(propsGroup, new THREE.CylinderGeometry(0.018, 0.02, 0.24, 10), mats.chromeMetal, 1.75, 1.02, -4.72);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.03, 0.03, 0.14), mats.chromeMetal, 1.75, 1.13, -4.65);
  const waterJetMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 }));
  const kitchenStream = makeMesh(propsGroup, new THREE.CylinderGeometry(0.012, 0.016, 0.22, 8), waterJetMat, 1.75, 1.0, -4.58);
  kitchenStream.visible = false;

  let kitchenTapOn = false;
  interactables.push({
    id: 'kitchen_faucet',
    label: 'Kitchen Sink Faucet',
    actionVerb: 'Toggle Water',
    roomId: 'kitchen',
    mesh: kFaucet,
    worldPos: new THREE.Vector3(1.75, 1.0, -4.55),
    radius: 2.0,
    onInteract: () => {
      kitchenTapOn = !kitchenTapOn;
      kitchenStream.visible = kitchenTapOn;
      villaAudio.playWaterSplash();
      return `Kitchen faucet ${kitchenTapOn ? 'running' : 'turned off'}`;
    },
  });

  // Espresso Machine on Kitchen Counter (x = 2.65)
  const espressoGroup = new THREE.Group();
  espressoGroup.position.set(2.65, 0.91, -4.52);
  const espBody = makeMesh(espressoGroup, new THREE.BoxGeometry(0.28, 0.32, 0.28), mats.darkSteel, 0, 0.16, 0, true, false);
  makeMesh(espressoGroup, new THREE.BoxGeometry(0.22, 0.04, 0.14), mats.chromeMetal, 0, 0.22, 0.12);
  makeMesh(espressoGroup, new THREE.CylinderGeometry(0.04, 0.03, 0.06, 12), mats.ceramicWhite, 0, 0.05, 0.12);
  propsGroup.add(espressoGroup);

  let espressoBrewing = false;
  interactables.push({
    id: 'espresso_machine',
    label: 'Espresso Barista Machine',
    actionVerb: 'Brew Espresso',
    roomId: 'kitchen',
    secretId: 'espresso_brew',
    mesh: espBody,
    worldPos: new THREE.Vector3(2.65, 1.08, -4.45),
    radius: 2.0,
    onInteract: () => {
      espressoBrewing = !espressoBrewing;
      villaAudio.playWaterSplash();
      onSecretTriggered('espresso_brew');
      spawnBurst(2.65, 1.1, -4.4, 0xfef3c7, 8);
      return espressoBrewing ? 'Brewing rich single-origin espresso!' : 'Espresso cup ready to sip.';
    },
  });

  // 4-Burner Gas Cooktop + Range Hood + Simmering Pot (x = 3.75)
  const stoveBody = makeMesh(propsGroup, new THREE.BoxGeometry(0.72, 0.04, 0.52), mats.darkSteel, 3.75, 0.92, -4.55);
  const burnerFlameMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const flames: THREE.Mesh[] = [];
  for (const [bx, bz] of [
    [-0.16, -0.11],
    [0.16, -0.11],
    [-0.16, 0.11],
    [0.16, 0.11],
  ]) {
    makeMesh(propsGroup, new THREE.TorusGeometry(0.065, 0.01, 8, 16), mats.darkSteel, 3.75 + bx, 0.95, -4.55 + bz).rotation.x = Math.PI / 2;
    const f = makeMesh(propsGroup, new THREE.TorusGeometry(0.048, 0.012, 8, 16), burnerFlameMat, 3.75 + bx, 0.945, -4.55 + bz);
    f.rotation.x = Math.PI / 2;
    f.visible = false;
    flames.push(f);
  }
  // Copper/steel stockpot on front-left burner
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.11, 0.1, 0.14, 16), mats.chromeMetal, 3.59, 1.03, -4.44, true, false);
  // Range hood
  makeMesh(propsGroup, new THREE.BoxGeometry(0.86, 0.12, 0.56), mats.chromeMetal, 3.75, 1.92, -4.58, true, false);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.28, 1.25, 0.24), mats.chromeMetal, 3.75, 2.6, -4.72);

  let stoveOn = false;
  interactables.push({
    id: 'gas_stove',
    label: '4-Burner Gas Stove',
    actionVerb: 'Ignite Burners',
    roomId: 'kitchen',
    secretId: 'stove_ignite',
    mesh: stoveBody,
    worldPos: new THREE.Vector3(3.75, 1.0, -4.45),
    radius: 2.1,
    onInteract: () => {
      stoveOn = !stoveOn;
      flames.forEach((f) => (f.visible = stoveOn));
      villaAudio.playClick(stoveOn);
      if (stoveOn) onSecretTriggered('stove_ignite');
      return stoveOn ? 'Gas burners ignited — saffron stew simmering!' : 'Gas cooktop turned off.';
    },
  });

  // East Pantry Counter & Interactive Refrigerator (x = 4.52, z = -2.65)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.62, 0.86, 1.05), mats.wallAccent, 4.55, 0.43, -3.72, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.66, 0.05, 1.08), mats.counterMarble, 4.55, 0.885, -3.72);

  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(4.52, 0, -2.7);
  // Fridge cabinet shell (hollow-feeling interior with stocked shelves)
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.64, 2.02, 0.78), mats.chromeMetal, 0.04, 1.01, 0, true, true);
  const fridgeGlow = track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.02, 1.75, 0.66), fridgeGlow, -0.25, 1.02, 0);
  // Stocked items inside visible when door swings open
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.1, 0.2, 0.1), mats.ceramicWhite, -0.2, 1.35, -0.14);
  makeMesh(fridgeGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), mats.terracotta, -0.2, 1.36, 0.08);
  makeMesh(fridgeGroup, new THREE.SphereGeometry(0.06, 10, 10), mats.foliageOlive, -0.2, 0.92, -0.1);
  // Hinged door
  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(-0.29, 0, -0.38);
  const fridgeDoor = makeMesh(fridgeDoorPivot, new THREE.BoxGeometry(0.06, 1.98, 0.76), mats.chromeMetal, 0, 1.0, 0.38, true, true);
  makeMesh(fridgeDoorPivot, new THREE.CylinderGeometry(0.014, 0.014, 0.8, 8), mats.darkSteel, -0.05, 1.15, 0.68);
  fridgeGroup.add(fridgeDoorPivot);
  propsGroup.add(fridgeGroup);

  let fridgeOpen = false;
  interactables.push({
    id: 'refrigerator',
    label: 'Stainless Refrigerator',
    actionVerb: 'Open Fridge',
    roomId: 'kitchen',
    secretId: 'fridge_open',
    mesh: fridgeDoor,
    worldPos: new THREE.Vector3(4.2, 1.1, -2.7),
    radius: 2.1,
    onInteract: () => {
      fridgeOpen = !fridgeOpen;
      villaAudio.playDoor(fridgeOpen);
      if (fridgeOpen) onSecretTriggered('fridge_open');
      return fridgeOpen ? 'Fridge opened — stocked with fresh juice & fruit!' : 'Fridge door closed.';
    },
  });

  // Peninsula Breakfast Bar + 3 Stools + Dining Table + 3 Chairs (exact plan match!)
  makeMesh(propsGroup, new THREE.BoxGeometry(2.8, 0.88, 0.62), mats.oakWood, 3.4, 0.44, -1.65, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(2.88, 0.05, 0.72), mats.counterMarble, 3.4, 0.9, -1.65, true, true);
  // 3 bar stools on kitchen North side (z = -2.2)
  for (const sx of [2.5, 3.35, 4.2]) {
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.18, 0.16, 0.05, 16), mats.sofaFabricTeal, sx, 0.66, -2.2, true, true);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.025, 0.04, 0.64, 10), mats.darkSteel, sx, 0.32, -2.2);
  }
  // Dining table & 3 chairs attached on South edge (z = -1.15)
  const diningTableTop = makeMesh(propsGroup, new THREE.BoxGeometry(2.4, 0.05, 0.68), mats.darkWalnut, 3.55, 0.74, -1.15, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.06, 0.72, 0.6), mats.darkSteel, 2.45, 0.36, -1.15);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.06, 0.72, 0.6), mats.darkSteel, 4.65, 0.36, -1.15);
  for (const cx of [2.85, 3.55, 4.25]) {
    makeMesh(propsGroup, new THREE.BoxGeometry(0.4, 0.05, 0.4), mats.sofaFabricWarm, cx, 0.45, -0.78, true, true);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.4, 0.42, 0.05), mats.oakWood, cx, 0.68, -0.6);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.44, 0.36), mats.darkSteel, cx - 0.17, 0.22, -0.78);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.44, 0.36), mats.darkSteel, cx + 0.17, 0.22, -0.78);
  }
  // Feast dinnerware group (toggleable!)
  const feastGroup = new THREE.Group();
  for (const px of [2.85, 3.55, 4.25]) {
    makeMesh(feastGroup, new THREE.CylinderGeometry(0.14, 0.11, 0.02, 16), mats.ceramicWhite, px, 0.775, -1.08);
    makeMesh(feastGroup, new THREE.CylinderGeometry(0.035, 0.025, 0.1, 10), mats.glassClear, px + 0.16, 0.815, -1.18);
  }
  makeMesh(feastGroup, new THREE.CylinderGeometry(0.18, 0.14, 0.08, 16), mats.brassMetal, 3.55, 0.8, -1.25);
  feastGroup.visible = false;
  propsGroup.add(feastGroup);

  interactables.push({
    id: 'dining_feast',
    label: 'Dining Table Setting',
    actionVerb: 'Set / Clear Table',
    roomId: 'kitchen',
    mesh: diningTableTop,
    worldPos: new THREE.Vector3(3.55, 0.76, -1.15),
    radius: 2.2,
    onInteract: () => {
      feastGroup.visible = !feastGroup.visible;
      villaAudio.playClick(feastGroup.visible);
      return feastGroup.visible ? 'Porcelain dinnerware & crystal goblets served!' : 'Dining table cleared.';
    },
  });

  // --- ZONE 5: SUNLIT SKYLIGHT ATRIUM (Olive tree, Pebbles, Fountain, Butterflies) ---
  // Instanced river pebbles
  const pebbleGeo = track(new THREE.DodecahedronGeometry(0.055, 0));
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, mats.roofConcrete, 36);
  for (let i = 0; i < 36; i++) {
    const px = -0.9 + ((i * 37) % 19) * 0.1;
    const pz = -4.85 + ((i * 53) % 15) * 0.11;
    _dummy.position.set(px, 0.035, pz);
    _dummy.rotation.set(i * 0.4, i * 0.9, 0);
    _dummy.scale.set(1.1, 0.55, 0.9);
    _dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, _dummy.matrix);
    _tmpColor.setHex(i % 3 === 0 ? 0x94a3b8 : i % 3 === 1 ? 0xd6d3d1 : 0x78716c);
    pebbleInst.setColorAt(i, _tmpColor);
  }
  pebbleInst.computeBoundingSphere();
  propsGroup.add(pebbleInst);

  // Indoor Olive Tree (8-part composite Group)
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-0.15, 0, -4.45);
  makeMesh(treeGroup, new THREE.CylinderGeometry(0.3, 0.24, 0.42, 16), mats.terracotta, 0, 0.21, 0, true, true);
  makeMesh(treeGroup, new THREE.CylinderGeometry(0.06, 0.1, 1.35, 10), mats.darkWalnut, 0, 0.95, 0, true, false);
  makeMesh(treeGroup, new THREE.CylinderGeometry(0.035, 0.05, 0.65, 8), mats.darkWalnut, 0.18, 1.65, 0.08).rotation.z = -0.5;
  makeMesh(treeGroup, new THREE.CylinderGeometry(0.035, 0.05, 0.65, 8), mats.darkWalnut, -0.18, 1.65, -0.06).rotation.z = 0.48;
  for (const [cx, cy, cz, r] of [
    [0, 2.15, 0, 0.48],
    [0.34, 1.95, 0.14, 0.36],
    [-0.32, 1.98, -0.12, 0.36],
    [0.08, 2.35, -0.2, 0.34],
  ]) {
    makeMesh(treeGroup, new THREE.DodecahedronGeometry(r, 1), mats.foliageOlive, cx, cy, cz, true, true);
  }
  propsGroup.add(treeGroup);

  // Interactive 3-Tier Stone Water Fountain (x = 0.6, z = -4.4)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0.6, 0, -4.4);
  const fBasin = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.36, 0.3, 0.34, 18), mats.patioStone, 0, 0.17, 0, true, true);
  makeMesh(fountainGroup, new THREE.CylinderGeometry(0.07, 0.09, 0.42, 12), mats.patioStone, 0, 0.46, 0);
  makeMesh(fountainGroup, new THREE.CylinderGeometry(0.2, 0.12, 0.1, 16), mats.patioStone, 0, 0.68, 0);
  const fWaterPool = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), mats.poolWater, 0, 0.33, 0);
  const fPlume = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.025, 0.06, 0.28, 10), waterJetMat, 0, 0.85, 0);
  fPlume.visible = true;
  propsGroup.add(fountainGroup);

  let fountainOn = true;
  interactables.push({
    id: 'atrium_fountain',
    label: 'Atrium Stone Fountain',
    actionVerb: 'Toggle Fountain',
    roomId: 'atrium',
    secretId: 'atrium_fountain',
    mesh: fBasin,
    worldPos: new THREE.Vector3(0.6, 0.5, -4.4),
    radius: 2.0,
    onInteract: () => {
      fountainOn = !fountainOn;
      fPlume.visible = fountainOn;
      fWaterPool.visible = true;
      villaAudio.playWaterSplash();
      if (fountainOn) onSecretTriggered('atrium_fountain');
      return fountainOn ? 'Atrium fountain bubbling gently beneath the skylight.' : 'Atrium fountain paused.';
    },
  });

  // Animated Atrium Butterflies
  const butterflyMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }));
  const butterflies: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const bf = new THREE.Group();
    const wL = makeMesh(bf, new THREE.PlaneGeometry(0.06, 0.08), butterflyMat, -0.03, 0, 0);
    const wR = makeMesh(bf, new THREE.PlaneGeometry(0.06, 0.08), butterflyMat, 0.03, 0, 0);
    wL.rotation.x = Math.PI / 2;
    wR.rotation.x = Math.PI / 2;
    bf.position.set(0.05, 1.55 + i * 0.25, -4.1);
    propsGroup.add(bf);
    butterflies.push(bf);
  }

  // --- ZONE 6: GUEST POWDER ROOM & WC ---
  // Vanity Anteroom (North wall z = -1.68, x = -1.3)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.92, 0.14, 0.4), mats.oakWood, -1.32, 0.76, -1.65, true, true);
  const wcSink = makeMesh(propsGroup, new THREE.CylinderGeometry(0.18, 0.14, 0.12, 16), mats.ceramicWhite, -1.32, 0.88, -1.65);
  const wcFaucet = makeMesh(propsGroup, new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), mats.chromeMetal, -1.32, 0.92, -1.78);
  const wcMirrorMat = track(new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.85, roughness: 0.08, emissive: 0xfef3c7, emissiveIntensity: 0.35 }));
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.3, 0.3, 0.025, 20), wcMirrorMat, -1.32, 1.48, -1.77).rotation.x = Math.PI / 2;

  let wcHaloOn = true;
  interactables.push({
    id: 'wc_vanity',
    label: 'Vanity Mirror & Sink',
    actionVerb: 'Toggle Halo & Tap',
    roomId: 'wc',
    mesh: wcFaucet,
    worldPos: new THREE.Vector3(-1.32, 1.1, -1.65),
    radius: 1.8,
    onInteract: () => {
      wcHaloOn = !wcHaloOn;
      wcMirrorMat.emissiveIntensity = wcHaloOn ? 0.45 : 0.0;
      villaAudio.playWaterSplash();
      return `Vanity mirror halo & tap ${wcHaloOn ? 'active' : 'off'}`;
    },
  });

  // Inner WC: Both Western Pedestal Toilet AND Persian Squat Toilet (exact plan detail!)
  const toiletGroup = new THREE.Group();
  toiletGroup.position.set(0.65, 0, -1.5);
  makeMesh(toiletGroup, new THREE.CylinderGeometry(0.16, 0.12, 0.38, 14), mats.ceramicWhite, 0, 0.19, 0);
  makeMesh(toiletGroup, new THREE.BoxGeometry(0.32, 0.44, 0.16), mats.ceramicWhite, 0.24, 0.52, 0);
  const toiletLid = makeMesh(toiletGroup, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), mats.ceramicWhite, 0, 0.4, 0);
  propsGroup.add(toiletGroup);
  // Persian Squat Toilet plate (x = 0.65, z = -0.96)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.56, 0.03, 0.44), mats.ceramicWhite, 0.65, 0.02, -0.96);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.08, 0.06, 0.04, 12), mats.darkSteel, 0.56, 0.03, -0.96);

  let toiletLidOpen = false;
  interactables.push({
    id: 'wc_toilet',
    label: 'Pedestal Toilet',
    actionVerb: 'Flush',
    roomId: 'wc',
    mesh: toiletLid,
    worldPos: new THREE.Vector3(0.65, 0.45, -1.5),
    radius: 1.8,
    onInteract: () => {
      toiletLidOpen = !toiletLidOpen;
      toiletLid.rotation.z = toiletLidOpen ? -1.35 : 0;
      toiletLid.position.set(toiletLidOpen ? 0.15 : 0, toiletLidOpen ? 0.55 : 0.4, 0);
      villaAudio.playWaterSplash();
      return 'Toilet flushed cleanly.';
    },
  });

  // --- ZONE 8: FULL BATHROOM ---
  // Floating sink & mirror on South-West wall
  makeMesh(propsGroup, new THREE.BoxGeometry(0.75, 0.14, 0.42), mats.oakWood, -0.55, 0.76, -2.12, true, true);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.17, 0.14, 0.11, 16), mats.ceramicWhite, -0.55, 0.88, -2.12);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.28, 0.28, 0.025, 20), wcMirrorMat, -0.55, 1.46, -1.94).rotation.x = Math.PI / 2;

  // Glass-Enclosed Rain Shower (East side: x = 0.2..1.05, z = -3.05..-1.95)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.86, 0.04, 1.1), mats.patioStone, 0.62, 0.025, -2.5);
  const showerGlass = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 2.1, 1.05), mats.glassClear, 0.18, 1.05, -2.5, false, false);
  const showerHead = makeMesh(propsGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), mats.chromeMetal, 0.72, 2.22, -2.5);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8), mats.chromeMetal, 0.88, 2.22, -2.5).rotation.z = Math.PI / 2;

  let showerRunning = false;
  interactables.push({
    id: 'rain_shower',
    label: 'Glass Rain Shower',
    actionVerb: 'Turn On / Off',
    roomId: 'bathroom',
    secretId: 'shower_toggle',
    mesh: showerGlass,
    worldPos: new THREE.Vector3(0.55, 1.2, -2.5),
    radius: 2.0,
    onInteract: () => {
      showerRunning = !showerRunning;
      villaAudio.playWaterSplash();
      if (showerRunning) onSecretTriggered('shower_toggle');
      return showerRunning ? 'Warm rain shower flowing!' : 'Rain shower turned off.';
    },
  });

  // --- ZONE 7: GUEST BEDROOM ---
  makeMesh(propsGroup, new THREE.BoxGeometry(2.1, 0.025, 2.4), mats.rugSand, -3.55, 0.015, -3.7, false, true);
  // Queen Bed against West wall
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-4.0, 0, -3.75);
  makeMesh(bedGroup, new THREE.BoxGeometry(1.75, 0.24, 1.48), mats.oakWood, 0, 0.18, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.12, 1.02, 1.56), mats.sofaFabricTeal, -0.84, 0.56, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(1.66, 0.22, 1.4), mats.bedLinen, 0.03, 0.4, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.95, 0.24, 1.42), mats.bedThrow, 0.38, 0.41, 0, true, true);
  // Two pillows
  makeMesh(bedGroup, new THREE.BoxGeometry(0.32, 0.12, 0.55), mats.bedLinen, -0.58, 0.56, -0.34);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.32, 0.12, 0.55), mats.bedLinen, -0.58, 0.56, 0.34);
  propsGroup.add(bedGroup);

  // Two Nightstands + Interactive Bedside Lamps
  const bedLampMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.7 }));
  for (const [nz, idx] of [
    [-4.68, 1],
    [-2.82, 2],
  ] as const) {
    makeMesh(propsGroup, new THREE.BoxGeometry(0.42, 0.46, 0.42), mats.oakWood, -4.65, 0.23, nz, true, true);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10), mats.brassMetal, -4.65, 0.52, nz);
    const shade = makeMesh(propsGroup, new THREE.CylinderGeometry(0.09, 0.13, 0.16, 12), bedLampMat, -4.65, 0.66, nz);
    if (idx === 1) {
      let bedLampOn = true;
      interactables.push({
        id: 'bedroom_lamps',
        label: 'Bedside Lamps',
        actionVerb: 'Toggle Lamps',
        roomId: 'bedroom',
        mesh: shade,
        worldPos: new THREE.Vector3(-4.5, 0.65, -4.68),
        radius: 2.2,
        onInteract: () => {
          bedLampOn = !bedLampOn;
          bedLampMat.emissiveIntensity = bedLampOn ? 0.75 : 0.0;
          villaAudio.playClick(bedLampOn);
          return `Bedroom bedside lamps ${bedLampOn ? 'glowing' : 'switched off'}`;
        },
      });
    }
  }

  // Interactive Built-in Bedroom Wardrobe (South wall x = -4.1, z = -2.14)
  const wardGroup = new THREE.Group();
  wardGroup.position.set(-4.1, 0, -2.14);
  makeMesh(wardGroup, new THREE.BoxGeometry(1.48, 2.2, 0.48), mats.oakWood, 0, 1.1, 0, true, true);
  // Clothes rail inside
  makeMesh(wardGroup, new THREE.CylinderGeometry(0.015, 0.015, 1.35, 8), mats.chromeMetal, 0, 1.65, 0).rotation.z = Math.PI / 2;
  const wardDoorPivot = new THREE.Group();
  wardDoorPivot.position.set(-0.72, 0, -0.25);
  const wardDoor = makeMesh(wardDoorPivot, new THREE.BoxGeometry(0.72, 2.14, 0.04), mats.wallAccent, 0.36, 1.07, 0);
  makeMesh(wardDoorPivot, new THREE.BoxGeometry(0.02, 0.25, 0.04), mats.brassMetal, 0.64, 1.08, -0.03);
  wardGroup.add(wardDoorPivot);
  makeMesh(wardGroup, new THREE.BoxGeometry(0.72, 2.14, 0.04), mats.wallAccent, 0.36, 1.07, -0.25);
  propsGroup.add(wardGroup);

  let wardrobeOpen = false;
  interactables.push({
    id: 'bedroom_wardrobe',
    label: 'Oak Wardrobe',
    actionVerb: 'Open / Close',
    roomId: 'bedroom',
    mesh: wardDoor,
    worldPos: new THREE.Vector3(-4.1, 1.1, -2.4),
    radius: 2.0,
    onInteract: () => {
      wardrobeOpen = !wardrobeOpen;
      villaAudio.playDoor(wardrobeOpen);
      return `Bedroom wardrobe ${wardrobeOpen ? 'opened' : 'closed'}`;
    },
  });

  // --- UPPER MEZZANINE GALLERY LOFT (Bookshelf, Lounge Chair, Brass Telescope) ---
  createSofa(-3.65, 0.15, Math.PI * 0.25, mats.sofaFabricWarm, 0xd9a441, 1).position.y = MEZZANINE_Y;
  // Bookshelf with InstancedMesh colorful books
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-4.65, MEZZANINE_Y, 0.85);
  makeMesh(shelfGroup, new THREE.BoxGeometry(0.36, 1.85, 1.4), mats.darkWalnut, 0, 0.925, 0, true, true);
  const bookGeo = track(new THREE.BoxGeometry(0.18, 0.24, 0.045));
  const bookMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
  const bookInst = new THREE.InstancedMesh(bookGeo, bookMat, 24);
  const bookPalette = [0x991b1b, 0x0f766e, 0x1e3a8a, 0xd97706, 0x57534e, 0x3f6212];
  for (let i = 0; i < 24; i++) {
    const row = Math.floor(i / 12);
    const col = i % 12;
    _dummy.position.set(0.04, 0.65 + row * 0.55, -0.52 + col * 0.088);
    _dummy.rotation.set(0, 0, (i % 5 === 0 ? 0.14 : 0));
    _dummy.scale.set(1, 0.85 + (i % 3) * 0.12, 1);
    _dummy.updateMatrix();
    bookInst.setMatrixAt(i, _dummy.matrix);
    _tmpColor.setHex(bookPalette[i % bookPalette.length]);
    bookInst.setColorAt(i, _tmpColor);
  }
  bookInst.computeBoundingSphere();
  shelfGroup.add(bookInst);
  propsGroup.add(shelfGroup);

  // Brass Stargazing Telescope on Mezzanine
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(-2.15, MEZZANINE_Y, 2.15);
  makeMesh(scopeGroup, new THREE.CylinderGeometry(0.02, 0.03, 0.95, 8), mats.darkWalnut, -0.18, 0.45, 0).rotation.z = -0.25;
  makeMesh(scopeGroup, new THREE.CylinderGeometry(0.02, 0.03, 0.95, 8), mats.darkWalnut, 0.18, 0.45, 0).rotation.z = 0.25;
  makeMesh(scopeGroup, new THREE.CylinderGeometry(0.02, 0.03, 0.95, 8), mats.darkWalnut, 0, 0.45, -0.2).rotation.x = 0.25;
  const scopeTube = makeMesh(scopeGroup, new THREE.CylinderGeometry(0.055, 0.04, 0.72, 14), mats.brassMetal, 0, 1.0, 0.08);
  scopeTube.rotation.x = Math.PI * 0.35;
  propsGroup.add(scopeGroup);

  interactables.push({
    id: 'mezz_telescope',
    label: 'Brass Observatory Telescope',
    actionVerb: 'Peer Through',
    roomId: 'mezzanine',
    mesh: scopeTube,
    worldPos: new THREE.Vector3(-2.15, MEZZANINE_Y + 1.0, 2.15),
    radius: 2.0,
    onInteract: () => {
      villaAudio.playClick(true);
      scopeTube.rotation.y += 0.4;
      return 'Gazing out across the Mediterranean cypress hills & pool deck!';
    },
  });

  // Garden Path Lanterns
  const lanternBulbMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffb347, emissiveIntensity: 0.4 }));
  for (const [lx, lz] of [
    [-5.3, 6.2],
    [-2.8, 6.2],
    [5.4, -1.8],
    [5.4, 3.4],
  ]) {
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8), mats.darkSteel, lx, 0.32, lz);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), lanternBulbMat, lx, 0.7, lz);
  }

  // --- LIGHTING RIG: Warm Interior Chandeliers & Lamps (<= 5 point lights for fast mobile FPS) ---
  const livingPointLight = new THREE.PointLight(0xffcb80, 1.6, 12, 1.6);
  livingPointLight.position.set(-1.3, 2.75, 2.1);
  const formalPointLight = new THREE.PointLight(0xffd296, 1.5, 11, 1.6);
  formalPointLight.position.set(3.05, 2.65, 2.1);
  const kitchenPointLight = new THREE.PointLight(0xfff0d6, 1.4, 10, 1.6);
  kitchenPointLight.position.set(3.0, 2.65, -3.0);
  const bedroomPointLight = new THREE.PointLight(0xffc77d, 1.2, 8, 1.6);
  bedroomPointLight.position.set(-3.5, 2.45, -3.5);
  const atriumPointLight = new THREE.PointLight(0xd9f99d, 1.0, 8, 1.6);
  atriumPointLight.position.set(0.05, 2.65, -4.05);
  propsGroup.add(livingPointLight, formalPointLight, kitchenPointLight, bedroomPointLight, atriumPointLight);

  // --- 10 GOLDEN ARCHITECTURAL KEYS (Collectibles) ---
  const keyMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5c451,
      metalness: 0.92,
      roughness: 0.18,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
      clearcoat: 0.6,
    })
  );
  const keyGroups = new Map<string, { group: THREE.Group; collected: boolean; baseY: number; spec: (typeof GOLDEN_KEYS)[number] }>();

  for (const spec of GOLDEN_KEYS) {
    const kg = new THREE.Group();
    kg.position.set(spec.x, spec.y, spec.z);
    // 3-part composite architectural key (bow torus + shaft + teeth)
    makeMesh(kg, new THREE.TorusGeometry(0.11, 0.028, 8, 16), keyMat, 0, 0.12, 0);
    makeMesh(kg, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), keyMat, 0, -0.06, 0);
    makeMesh(kg, new THREE.BoxGeometry(0.08, 0.035, 0.025), keyMat, 0.04, -0.14, 0);
    propsGroup.add(kg);
    keyGroups.set(spec.id, { group: kg, collected: false, baseY: spec.y, spec });
  }

  let lastTvUpdate = 0;

  return {
    setDayNightLights: (nightFactor: number) => {
      const interiorMult = 0.65 + nightFactor * 1.6;
      livingPointLight.intensity = (livingLampOn ? 1.5 : 0.7) * interiorMult;
      formalPointLight.intensity = 1.45 * interiorMult;
      kitchenPointLight.intensity = 1.35 * interiorMult;
      bedroomPointLight.intensity = 1.15 * interiorMult;
      atriumPointLight.intensity = 0.8 + nightFactor * 1.1;
      chandGlowMat.emissiveIntensity = 0.5 + nightFactor * 1.2;
      lanternBulbMat.emissiveIntensity = 0.15 + nightFactor * 1.5;
    },
    collectKey: (keyId: string) => {
      const entry = keyGroups.get(keyId);
      if (!entry || entry.collected) return;
      entry.collected = true;
      entry.group.visible = false;
      villaAudio.playKeyPickup();
      spawnBurst(entry.spec.x, entry.spec.y, entry.spec.z, 0xfbbf24, 18);
      onKeyCollected(keyId, entry.spec.title);
    },
    resetCollectibles: () => {
      keyGroups.forEach((entry) => {
        entry.collected = false;
        entry.group.visible = true;
      });
    },
    spawnBurst,
    update: (dt: number, elapsed: number, nightFactor: number) => {
      // Animate spinning Golden Keys
      keyGroups.forEach((entry, idxKey) => {
        if (entry.collected) return;
        const phase = idxKey.length * 0.6;
        entry.group.rotation.y += dt * 1.7;
        entry.group.position.y = entry.baseY + Math.sin(elapsed * 2.4 + phase) * 0.07;
      });

      // Animate vinyl disc spin
      if (vinylPlaying) {
        vinylDisc.rotation.y += dt * 2.5;
      }

      // Animate refrigerator & wardrobe doors smoothly
      const targetFridgeY = fridgeOpen ? 1.35 : 0;
      fridgeDoorPivot.rotation.y = THREE.MathUtils.damp(fridgeDoorPivot.rotation.y, targetFridgeY, 8, dt);
      const targetWardY = wardrobeOpen ? -1.3 : 0;
      wardDoorPivot.rotation.y = THREE.MathUtils.damp(wardDoorPivot.rotation.y, targetWardY, 8, dt);

      // Animate dice bounce
      if (diceBounceTimer > 0) {
        diceBounceTimer = Math.max(0, diceBounceTimer - dt);
        const hop = Math.abs(Math.sin(diceBounceTimer * 18)) * 0.12 * (diceBounceTimer / 0.55);
        die1.position.y = 0.51 + hop;
        die2.position.y = 0.51 + hop * 0.85;
      }

      // Animate atrium butterflies
      butterflies.forEach((bf, i) => {
        const t = elapsed * (1.2 + i * 0.25) + i * 2.1;
        bf.position.x = 0.05 + Math.cos(t) * 0.55;
        bf.position.z = -4.1 + Math.sin(t * 1.3) * 0.55;
        bf.position.y = 1.6 + Math.sin(t * 2.4) * 0.22;
        bf.rotation.y = -t;
        const flap = Math.sin(elapsed * 18 + i) * 0.7;
        bf.children[0].rotation.z = flap;
        bf.children[1].rotation.z = -flap;
      });

      // Animate beach ball bobbing in pool
      beachBall.position.y = 0.2 + Math.sin(elapsed * 1.8) * 0.03;
      beachBall.rotation.y += dt * 0.35;

      // Update TV canvas texture ~10Hz
      if (elapsed - lastTvUpdate > 0.12) {
        lastTvUpdate = elapsed;
        drawTVChannel(tvCtx, tvChannel, elapsed);
        tvTexture.needsUpdate = true;
      }

      // Emit ambient steam/water particles
      if (Math.random() < dt * 8) {
        if (stoveOn) spawnParticle(3.59, 1.12, -4.44, (Math.random() - 0.5) * 0.12, 0.45, (Math.random() - 0.5) * 0.12, 0xf8fafc, 0.9, 0.8);
        if (espressoBrewing) spawnParticle(2.65, 1.0, -4.4, 0, 0.35, 0, 0xfef3c7, 0.65, 0.5);
        if (kitchenTapOn) spawnParticle(1.75, 0.92, -4.55, (Math.random() - 0.5) * 0.25, 0.25, (Math.random() - 0.5) * 0.25, 0xbae6fd, 0.35, 0.5);
        if (fountainOn) spawnParticle(0.6, 0.95, -4.4, (Math.random() - 0.5) * 0.35, 0.4, (Math.random() - 0.5) * 0.35, 0xbae6fd, 0.55, 0.6);
        if (showerRunning) spawnParticle(0.65 + (Math.random() - 0.5) * 0.35, 2.1, -2.5 + (Math.random() - 0.5) * 0.4, 0, -2.2, 0, 0x93c5fd, 0.85, 0.45);
        if (grillOn) spawnParticle(6.0, 0.95, -3.0, (Math.random() - 0.5) * 0.2, 0.65, (Math.random() - 0.5) * 0.2, 0xd6d3d1, 1.1, 0.9);
      }

      // Advance pooled particle ring buffer
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.setScalar(0.001);
          _dummy.updateMatrix();
          particleInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = 1 - p.life / p.maxLife;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.scale.setScalar(p.scale * fade);
        _dummy.rotation.set(p.life * 2, p.life, 0);
        _dummy.updateMatrix();
        particleInst.setMatrixAt(i, _dummy.matrix);
        particleInst.setColorAt(i, p.color);
      }
      particleInst.instanceMatrix.needsUpdate = true;
      if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;

      // Update light intensities gently
      const interiorMult = 0.65 + nightFactor * 1.6;
      livingPointLight.intensity = (livingLampOn ? 1.5 : 0.7) * interiorMult;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
      villaAudio.stopVinyl();
    },
  };
}
