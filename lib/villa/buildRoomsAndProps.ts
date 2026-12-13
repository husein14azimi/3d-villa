import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { VillaMaterialLibrary } from './materials';
import type { InteractableItem } from './types';
import { drawTVChannel } from './textures';
import { villaAudio } from './audio';

export interface AnimatedPropController {
  update: (dt: number, elapsed: number, nightFactor: number) => void;
  setDayNightLights: (nightFactor: number) => void;
  setHouseFuse: (on: boolean) => void;
  isHouseFuseOn: () => boolean;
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
  isSoftwareGl: boolean,
  onSecretTriggered: (secretId: string) => void,
  onHouseFuseChanged?: (on: boolean) => void
): AnimatedPropController {
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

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

  // --- REAL ARCHITECTURAL MIRROR BUILDER (Planar Reflector + Beveled Brass Frame + Backlit Halo) ---
  const mirrorHaloMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xffd280,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    })
  );
  const mirrorFallbackMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.04,
      envMapIntensity: 1.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const createArchitecturalMirror = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    radius: number,
    frameMat: THREE.Material
  ) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(x, y, z);
    mGroup.rotation.y = rotY;

    // Backlit LED halo ring slightly recessed behind mirror
    const haloGeo = track(new THREE.TorusGeometry(radius + 0.012, 0.014, 10, 36));
    const halo = new THREE.Mesh(haloGeo, mirrorHaloMat);
    halo.position.z = -0.006;
    mGroup.add(halo);

    // Beveled frame ring
    const frameGeo = track(new THREE.TorusGeometry(radius + 0.005, 0.02, 12, 36));
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.z = 0.004;
    mGroup.add(frame);

    // Backing plate
    const backGeo = track(new THREE.CircleGeometry(radius, 32));
    const back = new THREE.Mesh(backGeo, mats.darkSteel);
    back.position.z = -0.002;
    mGroup.add(back);

    // Real planar reflector (faces +Z in local space) or glossy fallback on software WebGL
    const faceGeo = track(new THREE.CircleGeometry(radius - 0.01, 32));
    if (!isSoftwareGl) {
      const reflector = new Reflector(faceGeo, {
        clipBias: 0.003,
        textureWidth: 512,
        textureHeight: 512,
        color: 0xb8c4d0,
      });
      reflector.position.z = 0.008;
      disposables.push(reflector);
      mGroup.add(reflector);
    } else {
      const fallback = new THREE.Mesh(faceGeo, mirrorFallbackMat);
      fallback.position.z = 0.008;
      mGroup.add(fallback);
    }

    propsGroup.add(mGroup);
    return mGroup;
  };

  // --- POOLED PARTICLE SYSTEM ---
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

  // --- COMPOSITE SOFA & ARMCHAIR FACTORIES (Ghost passthrough in motion) ---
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
    const width = seats === 3 ? 1.65 : 0.6;
    const depth = 0.64;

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
    makeMesh(g, new THREE.BoxGeometry(width, 0.12, depth), mats.oakWood, 0, 0.19, 0, true, true);
    const cushionCount = seats;
    const cw = (width - 0.16) / cushionCount;
    for (let i = 0; i < cushionCount; i++) {
      const cx = -((cushionCount - 1) / 2) * cw + i * cw;
      makeMesh(g, new THREE.BoxGeometry(cw - 0.02, 0.15, depth - 0.12), fabricMat, cx, 0.32, 0.03, true, true);
      makeMesh(g, new THREE.BoxGeometry(cw - 0.02, 0.38, 0.14), fabricMat, cx, 0.56, -depth / 2 + 0.11, true, true);
    }
    makeMesh(g, new THREE.BoxGeometry(0.11, 0.32, depth - 0.04), fabricMat, -width / 2 + 0.055, 0.39, 0, true, true);
    makeMesh(g, new THREE.BoxGeometry(0.11, 0.32, depth - 0.04), fabricMat, width / 2 - 0.055, 0.39, 0, true, true);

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
  makeMesh(propsGroup, new THREE.BoxGeometry(0.95, 0.02, 0.55), mats.rugSand, -4.05, 0.015, 4.45);
  const lobbyBench = new THREE.Group();
  lobbyBench.position.set(-4.58, 0, 3.65);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.42, 0.06, 1.05), mats.oakWood, 0, 0.44, 0, true, true);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.38, 0.42, 0.06), mats.darkSteel, 0, 0.21, -0.45);
  makeMesh(lobbyBench, new THREE.BoxGeometry(0.38, 0.42, 0.06), mats.darkSteel, 0, 0.21, 0.45);
  makeMesh(lobbyBench, new THREE.CylinderGeometry(0.12, 0.09, 0.05, 16), mats.ceramicWhite, 0, 0.49, 0.1);
  propsGroup.add(lobbyBench);

  // Lobby Full-Depth Brass Mirror on West Wall
  createArchitecturalMirror(-4.87, 1.48, 3.65, Math.PI / 2, 0.33, mats.brassMetal);

  // Interactive Smart Doorbell/Keypad beside Front Door
  const keypadMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x10b981, emissiveIntensity: 0.6 }));
  const keypad = makeMesh(propsGroup, new THREE.BoxGeometry(0.08, 0.14, 0.04), keypadMat, -3.42, 1.32, 4.83);
  interactables.push({
    id: 'lobby_keypad',
    label: 'صفحه کلید هوشمند ویلا',
    actionVerb: 'زنگ خوش‌آمدگویی',
    roomId: 'lobby',
    mesh: keypad,
    worldPos: new THREE.Vector3(-3.42, 1.32, 4.82),
    anchorPos: new THREE.Vector3(-3.42, 1.54, 4.82),
    radius: 2.0,
    onInteract: () => {
      villaAudio.playChime();
      keypadMat.emissive.setHex(0xf59e0b);
      setTimeout(() => keypadMat.emissive.setHex(houseFuseOn ? 0x10b981 : 0x064e3b), 600);
      return 'خوش آمدید! زنگ ورودی ویلا به صدا درآمد.';
    },
  });

  // --- WHOLE-HOUSE MASTER FUSE BOX (فیوز کل برق ویلا) on Lobby West Wall ---
  const fuseBoxGroup = new THREE.Group();
  fuseBoxGroup.position.set(-4.86, 1.44, 2.82);
  const fuseCabinet = makeMesh(fuseBoxGroup, new THREE.BoxGeometry(0.07, 0.36, 0.28), mats.darkSteel, 0, 0, 0, true, true);
  makeMesh(fuseBoxGroup, new THREE.BoxGeometry(0.02, 0.28, 0.21), mats.chromeMetal, 0.032, 0, 0);
  // Breaker toggle lever
  const fuseLeverPivot = new THREE.Group();
  fuseLeverPivot.position.set(0.045, 0.02, 0);
  const fuseLever = makeMesh(fuseLeverPivot, new THREE.BoxGeometry(0.05, 0.03, 0.09), mats.terracotta, 0.025, 0, 0);
  fuseBoxGroup.add(fuseLeverPivot);
  // Status LED indicator
  const fuseLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.3 })
  );
  makeMesh(fuseBoxGroup, new THREE.SphereGeometry(0.018, 10, 10), fuseLedMat, 0.045, 0.1, -0.06);
  propsGroup.add(fuseBoxGroup);

  let houseFuseOn = true;
  let lastNightFactor = 0.38;

  // --- ZONE 3: MAIN LIVING HALL (Ghost furniture, Tea Set, Vinyl Turntable; No Backgammon, No Standing Lamp) ---
  makeMesh(propsGroup, new THREE.BoxGeometry(2.75, 0.025, 3.85), mats.rugCrimson, -1.05, 0.015, 2.1, false, true);
  createSofa(-2.04, 2.1, Math.PI / 2, mats.sofaFabricWarm, 0x991b1b, 3);
  createSofa(-0.06, 2.1, -Math.PI / 2, mats.sofaFabricWarm, 0xb45309, 3);
  createSofa(-1.39, 0.72, 0, mats.sofaFabricWarm, 0x0f766e, 1);
  createSofa(-0.71, 0.72, 0, mats.sofaFabricWarm, 0x0f766e, 1);
  createSofa(-1.39, 3.48, Math.PI, mats.sofaFabricWarm, 0x991b1b, 1);
  createSofa(-0.71, 3.48, Math.PI, mats.sofaFabricWarm, 0x991b1b, 1);

  // Walnut Coffee Table + Persian Tea Set
  const livingTable = new THREE.Group();
  livingTable.position.set(-1.05, 0, 2.1);
  makeMesh(livingTable, new THREE.BoxGeometry(0.72, 0.055, 0.94), mats.darkWalnut, 0, 0.42, 0, true, true);
  makeMesh(livingTable, new THREE.BoxGeometry(0.64, 0.39, 0.04), mats.darkSteel, 0, 0.2, -0.38);
  makeMesh(livingTable, new THREE.BoxGeometry(0.64, 0.39, 0.04), mats.darkSteel, 0, 0.2, 0.38);
  makeMesh(livingTable, new THREE.CylinderGeometry(0.18, 0.16, 0.02, 20), mats.brassMetal, 0, 0.46, 0);
  makeMesh(
    livingTable,
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.06, 0.02),
        new THREE.Vector2(0.075, 0.09),
        new THREE.Vector2(0.035, 0.16),
        new THREE.Vector2(0.045, 0.19),
        new THREE.Vector2(0.01, 0.21),
      ],
      16
    ),
    mats.brassMetal,
    -0.04,
    0.47,
    -0.01
  );
  const teaGlassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.25, roughness: 0.15 })
  );
  makeMesh(livingTable, new THREE.CylinderGeometry(0.028, 0.022, 0.06, 12), teaGlassMat, 0.08, 0.5, 0.04);
  makeMesh(livingTable, new THREE.CylinderGeometry(0.028, 0.022, 0.06, 12), teaGlassMat, 0.07, 0.5, -0.07);
  propsGroup.add(livingTable);

  // Interactive Vinyl Turntable Console
  const vinylGroup = new THREE.Group();
  vinylGroup.position.set(-2.65, 0, 4.62);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.82, 0.58, 0.36), mats.darkWalnut, 0, 0.34, 0, true, true);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.76, 0.08, 0.04), mats.darkSteel, 0, 0.04, 0.14);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.76, 0.08, 0.04), mats.darkSteel, 0, 0.04, -0.14);
  const ttBase = makeMesh(vinylGroup, new THREE.BoxGeometry(0.4, 0.05, 0.32), mats.oakWood, -0.14, 0.655, 0);
  const vinylMat = track(new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.25, metalness: 0.2 }));
  const vinylDisc = makeMesh(vinylGroup, new THREE.CylinderGeometry(0.13, 0.13, 0.012, 24), vinylMat, -0.14, 0.688, 0);
  makeMesh(vinylDisc, new THREE.CylinderGeometry(0.042, 0.042, 0.015, 16), mats.bedThrow, 0, 0.002, 0);
  const toneArm = makeMesh(vinylGroup, new THREE.BoxGeometry(0.015, 0.015, 0.14), mats.brassMetal, 0.02, 0.71, -0.04);
  makeMesh(vinylGroup, new THREE.BoxGeometry(0.2, 0.32, 0.2), mats.darkSteel, 0.24, 0.79, 0, true, true);
  makeMesh(vinylGroup, new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16), mats.brassMetal, 0.24, 0.74, 0.1).rotation.x = Math.PI / 2;
  propsGroup.add(vinylGroup);

  let vinylPlaying = false;
  interactables.push({
    id: 'vinyl_turntable',
    label: 'گرامافون وینیل',
    actionVerb: 'پخش / توقف صفحه',
    roomId: 'living',
    secretId: 'vinyl_play',
    mesh: ttBase,
    worldPos: new THREE.Vector3(-2.65, 0.7, 4.62),
    anchorPos: new THREE.Vector3(-2.65, 1.08, 4.62),
    radius: 2.1,
    onInteract: () => {
      vinylPlaying = villaAudio.toggleVinyl();
      toneArm.rotation.y = vinylPlaying ? 0.35 : 0;
      if (vinylPlaying) {
        onSecretTriggered('vinyl_play');
        spawnBurst(-2.65, 0.9, 4.62, 0xf59e0b, 8);
      }
      return vinylPlaying ? 'پخش موسیقی آرام جز از صفحه گرامافون.' : 'گرامافون متوقف شد.';
    },
  });

  // Wall Art in Living, Formal Reception, and Bedroom
  const art1 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 1.15, 0.9), mats.darkWalnut, -4.87, 1.85, 3.8);
  makeMesh(art1, new THREE.PlaneGeometry(0.82, 1.05), mats.artworkMaterials[0], 0.025, 0, 0).rotation.y = Math.PI / 2;

  const art2 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 1.05, 0.85), mats.darkWalnut, 4.87, 1.75, 0.15);
  makeMesh(art2, new THREE.PlaneGeometry(0.76, 0.96), mats.artworkMaterials[1], -0.025, 0, 0).rotation.y = -Math.PI / 2;

  const art3 = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.92, 0.72), mats.darkWalnut, -4.87, 1.65, -3.75);
  makeMesh(art3, new THREE.PlaneGeometry(0.64, 0.84), mats.artworkMaterials[2], 0.025, 0, 0).rotation.y = Math.PI / 2;

  // --- EXTERIOR COURTYARD GARDEN & SOUTH FRONT POOL TERRACE (Visible from Living Glass Wall!) ---
  const lawn = makeMesh(propsGroup, new THREE.PlaneGeometry(140, 140), mats.grassGround, 0, -0.09, 0, false, true);
  lawn.rotation.x = -Math.PI / 2;

  // Front stone walkway & integrated South Front Pool Terrace Deck (x: -3.2..5.4, z: 5.0..11.4)
  makeMesh(propsGroup, new THREE.BoxGeometry(2.1, 0.04, 5.4), mats.patioStone, -4.05, -0.05, 7.7, false, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(8.6, 0.05, 6.4), mats.patioStone, 1.1, -0.045, 8.2, false, true);

  // Swimming Pool right in front of Living & Reception Glass Wall (x = -1.6..3.6, z = 6.7..9.9)
  makeMesh(propsGroup, new THREE.BoxGeometry(5.35, 0.18, 3.35), mats.patioStone, 1.0, 0.01, 8.3, false, true);
  const poolWaterMesh = makeMesh(propsGroup, new THREE.PlaneGeometry(4.95, 2.95), mats.poolWater, 1.0, 0.11, 8.3, false, true);
  poolWaterMesh.rotation.x = -Math.PI / 2;

  // Floating beach ball
  const ballMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 }));
  const beachBall = makeMesh(propsGroup, new THREE.SphereGeometry(0.18, 16, 16), ballMat, 1.5, 0.22, 8.15, true, false);

  // Poolside loungers on East deck (leaving center South glass sightline completely open!)
  for (const lz of [7.3, 9.15]) {
    makeMesh(propsGroup, new THREE.BoxGeometry(1.55, 0.12, 0.64), mats.oakWood, 4.45, 0.22, lz, true, true);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.5, 0.22, 0.6), mats.bedLinen, 4.92, 0.34, lz);
  }

  // Interactive Outdoor BBQ Grill on South-East Terrace
  const grillGroup = new THREE.Group();
  grillGroup.position.set(4.55, 0, 5.75);
  const grillBody = makeMesh(grillGroup, new THREE.BoxGeometry(0.76, 0.86, 0.52), mats.darkSteel, 0, 0.43, 0, true, true);
  const grillEmbersMat = track(new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xf97316, emissiveIntensity: 0 }));
  makeMesh(grillGroup, new THREE.BoxGeometry(0.64, 0.04, 0.4), grillEmbersMat, 0, 0.87, 0);
  propsGroup.add(grillGroup);

  let grillOn = false;
  interactables.push({
    id: 'patio_grill',
    label: 'باربیکیو ذغالی حیاط',
    actionVerb: 'روشن کردن ذغال',
    roomId: 'garden',
    mesh: grillBody,
    worldPos: new THREE.Vector3(4.55, 0.75, 5.75),
    anchorPos: new THREE.Vector3(4.55, 1.15, 5.75),
    radius: 2.2,
    onInteract: () => {
      grillOn = !grillOn;
      grillEmbersMat.emissiveIntensity = grillOn ? 1.2 : 0;
      villaAudio.playClick(grillOn);
      return grillOn ? 'ذغال باربیکیو در حیاط گداخته شد!' : 'باربیکیو خاموش شد.';
    },
  });

  // Instanced Cypress Trees (framed around perimeter without blocking South Living->Pool view!)
  const cypressCoords: Array<[number, number, number]> = [
    [-7.8, -6.5, 1.1],
    [-8.4, -1.5, 0.95],
    [-8.0, 4.2, 1.15],
    [-7.4, 9.6, 1.0],
    [-3.2, 12.8, 1.05],
    [1.2, 13.4, 1.1],
    [6.4, 12.2, 1.05],
    [8.4, 7.0, 1.1],
    [8.8, 1.2, 1.0],
    [8.2, -5.5, 1.15],
    [-1.2, -7.8, 1.05],
    [3.5, -8.0, 1.2],
    [-12.5, -9.5, 1.25],
    [13.5, -9.0, 1.2],
    [14.0, 9.5, 1.15],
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
      _tmpColor.setHex(tier === 0 ? 0x2a4a28 : tier === 1 ? 0x355c32 : 0x456f3d);
      crownInst.setColorAt(idx * 3 + tier, _tmpColor);
    }
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  crownInst.castShadow = true;
  propsGroup.add(trunkInst, crownInst);

  // --- ZONE +3: FORMAL RECEPTION ---
  makeMesh(propsGroup, new THREE.BoxGeometry(2.75, 0.025, 3.85), mats.rugTeal, 3.1, 0.015, 2.1, false, true);
  createSofa(1.68, 2.1, Math.PI / 2, mats.sofaFabricTeal, 0xd9a441, 3);
  createSofa(2.74, 0.72, 0, mats.sofaFabricTeal, 0xf3e8d2, 1);
  createSofa(3.46, 0.72, 0, mats.sofaFabricTeal, 0xf3e8d2, 1);
  createSofa(2.74, 3.48, Math.PI, mats.sofaFabricTeal, 0xd9a441, 1);
  createSofa(3.46, 3.48, Math.PI, mats.sofaFabricTeal, 0xd9a441, 1);

  const formalTable = new THREE.Group();
  formalTable.position.set(3.1, 0, 2.1);
  makeMesh(formalTable, new THREE.BoxGeometry(0.7, 0.05, 0.92), mats.counterMarble, 0, 0.4, 0, true, true);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, -0.26, 0.19, -0.36);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, 0.26, 0.19, -0.36);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, -0.26, 0.19, 0.36);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.brassMetal, 0.26, 0.19, 0.36);
  makeMesh(formalTable, new THREE.CylinderGeometry(0.14, 0.09, 0.06, 16), mats.brassMetal, 0, 0.45, 0);
  propsGroup.add(formalTable);

  // Media Console & 65" Smart TV
  const tvGroup = new THREE.Group();
  tvGroup.position.set(4.68, 0, 2.1);
  makeMesh(tvGroup, new THREE.BoxGeometry(0.42, 0.44, 2.35), mats.darkWalnut, 0, 0.28, 0, true, true);
  makeMesh(tvGroup, new THREE.BoxGeometry(0.36, 0.08, 2.2), mats.darkSteel, 0, 0.04, 0);
  makeMesh(tvGroup, new THREE.BoxGeometry(0.12, 0.07, 1.15), mats.darkSteel, -0.08, 0.54, 0);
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
      color: 0xffffff,
    })
  );
  const tvScreen = makeMesh(tvGroup, new THREE.PlaneGeometry(1.68, 0.94), tvScreenMat, 0.14, 1.38, 0, false, false);
  tvScreen.rotation.y = -Math.PI / 2;
  propsGroup.add(tvGroup);

  const tvChannelNames = ['حالت آماده (خاموش)', 'شومینه گرم', 'آسمان پرستاره شب', 'بازی کلاسیک'];
  interactables.push({
    id: 'smart_tv',
    label: 'تلویزیون هوشمند ۶۵ اینچ',
    actionVerb: 'تغییر شبکه',
    roomId: 'formal',
    secretId: 'tv_channel',
    mesh: tvScreen,
    worldPos: new THREE.Vector3(4.6, 1.38, 2.1),
    anchorPos: new THREE.Vector3(4.6, 1.98, 2.1),
    radius: 2.5,
    onInteract: () => {
      if (!houseFuseOn) return 'برق ویلا قطع است — ابتدا فیوز اصلی را وصل کنید.';
      tvChannel = (tvChannel + 1) % 4;
      villaAudio.playClick(true);
      onSecretTriggered('tv_channel');
      return `تلویزیون هوشمند: ${tvChannelNames[tvChannel]}`;
    },
  });

  // Modern Brass Ring Chandelier
  const chandGroup = new THREE.Group();
  chandGroup.position.set(3.05, 2.85, 2.1);
  makeMesh(chandGroup, new THREE.TorusGeometry(0.55, 0.025, 10, 32), mats.brassMetal, 0, 0, 0).rotation.x = Math.PI / 2;
  const chandGlowMat = track(new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xffcb77, emissiveIntensity: 1.0 }));
  makeMesh(chandGroup, new THREE.TorusGeometry(0.55, 0.015, 8, 32), chandGlowMat, 0, -0.02, 0).rotation.x = Math.PI / 2;
  makeMesh(chandGroup, new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8), mats.darkSteel, 0, 0.2, 0);
  propsGroup.add(chandGroup);

  // Living Room Minimalist Ceiling Pendant (visual anchor for living light)
  const livingPendant = new THREE.Group();
  livingPendant.position.set(-1.3, 2.88, 2.1);
  makeMesh(livingPendant, new THREE.TorusGeometry(0.42, 0.02, 10, 28), mats.brassMetal, 0, 0, 0).rotation.x = Math.PI / 2;
  makeMesh(livingPendant, new THREE.TorusGeometry(0.42, 0.013, 8, 28), chandGlowMat, 0, -0.015, 0).rotation.x = Math.PI / 2;
  makeMesh(livingPendant, new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8), mats.darkSteel, 0, 0.18, 0);
  propsGroup.add(livingPendant);

  // --- ZONE 4: CHEF KITCHEN & PENINSULA DINING ---
  makeMesh(propsGroup, new THREE.BoxGeometry(3.55, 0.86, 0.62), mats.wallAccent, 3.05, 0.43, -4.55, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(3.6, 0.05, 0.66), mats.counterMarble, 3.05, 0.885, -4.55, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(3.55, 0.65, 0.03), mats.kitchenTile, 3.05, 1.24, -4.87, false, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(1.4, 0.65, 0.36), mats.oakWood, 2.0, 2.25, -4.7, true, true);

  // Double Sink & Interactive Faucet
  makeMesh(propsGroup, new THREE.BoxGeometry(0.68, 0.06, 0.42), mats.chromeMetal, 1.75, 0.9, -4.55);
  const kFaucet = makeMesh(propsGroup, new THREE.CylinderGeometry(0.018, 0.02, 0.24, 10), mats.chromeMetal, 1.75, 1.02, -4.72);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.03, 0.03, 0.14), mats.chromeMetal, 1.75, 1.13, -4.65);
  const waterJetMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 }));
  const kitchenStream = makeMesh(propsGroup, new THREE.CylinderGeometry(0.012, 0.016, 0.22, 8), waterJetMat, 1.75, 1.0, -4.58);
  kitchenStream.visible = false;

  let kitchenTapOn = false;
  interactables.push({
    id: 'kitchen_faucet',
    label: 'شیر آب آشپزخانه',
    actionVerb: 'باز / بسته کردن آب',
    roomId: 'kitchen',
    mesh: kFaucet,
    worldPos: new THREE.Vector3(1.75, 1.02, -4.55),
    anchorPos: new THREE.Vector3(1.75, 1.26, -4.55),
    radius: 2.0,
    onInteract: () => {
      kitchenTapOn = !kitchenTapOn;
      kitchenStream.visible = kitchenTapOn;
      villaAudio.playWaterSplash();
      return `شیر آب آشپزخانه ${kitchenTapOn ? 'باز شد' : 'بسته شد'}`;
    },
  });

  // Espresso Machine
  const espressoGroup = new THREE.Group();
  espressoGroup.position.set(2.65, 0.91, -4.52);
  const espBody = makeMesh(espressoGroup, new THREE.BoxGeometry(0.28, 0.32, 0.28), mats.darkSteel, 0, 0.16, 0, true, false);
  makeMesh(espressoGroup, new THREE.BoxGeometry(0.22, 0.04, 0.14), mats.chromeMetal, 0, 0.22, 0.12);
  makeMesh(espressoGroup, new THREE.CylinderGeometry(0.04, 0.03, 0.06, 12), mats.ceramicWhite, 0, 0.05, 0.12);
  propsGroup.add(espressoGroup);

  let espressoBrewing = false;
  interactables.push({
    id: 'espresso_machine',
    label: 'اسپرسوساز باریستا',
    actionVerb: 'دم کردن اسپرسو',
    roomId: 'kitchen',
    secretId: 'espresso_brew',
    mesh: espBody,
    worldPos: new THREE.Vector3(2.65, 1.08, -4.45),
    anchorPos: new THREE.Vector3(2.65, 1.35, -4.45),
    radius: 2.0,
    onInteract: () => {
      if (!houseFuseOn) return 'برق ویلا قطع است — ابتدا فیوز اصلی را وصل کنید.';
      espressoBrewing = !espressoBrewing;
      villaAudio.playWaterSplash();
      onSecretTriggered('espresso_brew');
      spawnBurst(2.65, 1.1, -4.4, 0xfef3c7, 8);
      return espressoBrewing ? 'در حال دم کردن اسپرسو تازه!' : 'فنجان اسپرسو آماده نوشیدن است.';
    },
  });

  // 4-Burner Gas Cooktop + Range Hood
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
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.11, 0.1, 0.14, 16), mats.chromeMetal, 3.59, 1.03, -4.44, true, false);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.86, 0.12, 0.56), mats.chromeMetal, 3.75, 1.92, -4.58, true, false);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.28, 1.25, 0.24), mats.chromeMetal, 3.75, 2.6, -4.72);

  let stoveOn = false;
  interactables.push({
    id: 'gas_stove',
    label: 'اجاق گاز ۴ شعله',
    actionVerb: 'روشن کردن شعله',
    roomId: 'kitchen',
    secretId: 'stove_ignite',
    mesh: stoveBody,
    worldPos: new THREE.Vector3(3.75, 1.0, -4.45),
    anchorPos: new THREE.Vector3(3.75, 1.32, -4.45),
    radius: 2.1,
    onInteract: () => {
      stoveOn = !stoveOn;
      flames.forEach((f) => (f.visible = stoveOn));
      villaAudio.playClick(stoveOn);
      if (stoveOn) onSecretTriggered('stove_ignite');
      return stoveOn ? 'شعله‌های اجاق روشن شد — خورشت زعفرانی در حال قل‌قل!' : 'اجاق گاز خاموش شد.';
    },
  });

  // East Pantry Counter & Interactive Recessed Refrigerator (hinged door opens cleanly outward!)
  makeMesh(propsGroup, new THREE.BoxGeometry(0.62, 0.86, 1.05), mats.wallAccent, 4.55, 0.43, -3.72, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.66, 0.05, 1.08), mats.counterMarble, 4.55, 0.885, -3.72);

  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(4.52, 0, -2.7);
  // 5-sided hollow recessed fridge cabinet (open on -X front face)
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.06, 2.02, 0.78), mats.chromeMetal, 0.33, 1.01, 0, true, true); // back
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.64, 0.08, 0.78), mats.chromeMetal, 0.04, 1.98, 0, true, true); // top
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.64, 0.08, 0.78), mats.chromeMetal, 0.04, 0.04, 0, true, true); // bottom
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.64, 1.94, 0.06), mats.chromeMetal, 0.04, 1.01, -0.36, true, true); // north wall
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.64, 1.94, 0.06), mats.chromeMetal, 0.04, 1.01, 0.36, true, true); // south wall
  // Lit white interior backplate & shelves
  const fridgeGlow = track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.02, 1.84, 0.64), fridgeGlow, 0.28, 1.01, 0);
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.5, 0.025, 0.64), mats.glassClear, 0.02, 1.25, 0);
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.5, 0.025, 0.64), mats.glassClear, 0.02, 0.78, 0);
  // Stocked items inside
  makeMesh(fridgeGroup, new THREE.BoxGeometry(0.11, 0.22, 0.11), mats.ceramicWhite, 0.04, 1.38, -0.14);
  makeMesh(fridgeGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10), mats.terracotta, 0.02, 1.39, 0.1);
  makeMesh(fridgeGroup, new THREE.SphereGeometry(0.065, 10, 10), mats.foliageOlive, 0.02, 0.86, -0.08);
  makeMesh(fridgeGroup, new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10), mats.sofaFabricTeal, 0.04, 0.89, 0.14);

  // Hinged door (North-West corner pivot; negative Y rotation swings +Z leaf cleanly outward toward -X!)
  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(-0.29, 0, -0.38);
  const fridgeDoor = makeMesh(fridgeDoorPivot, new THREE.BoxGeometry(0.06, 1.98, 0.76), mats.chromeMetal, 0, 1.01, 0.38, true, true);
  makeMesh(fridgeDoorPivot, new THREE.CylinderGeometry(0.015, 0.015, 0.84, 8), mats.darkSteel, -0.05, 1.15, 0.68);
  fridgeGroup.add(fridgeDoorPivot);
  propsGroup.add(fridgeGroup);

  let fridgeOpen = false;
  interactables.push({
    id: 'refrigerator',
    label: 'یخچال استیل',
    actionVerb: 'باز / بسته کردن یخچال',
    roomId: 'kitchen',
    secretId: 'fridge_open',
    mesh: fridgeDoor,
    worldPos: new THREE.Vector3(4.2, 1.1, -2.7),
    anchorPos: new THREE.Vector3(4.2, 2.1, -2.7),
    radius: 2.1,
    onInteract: () => {
      fridgeOpen = !fridgeOpen;
      villaAudio.playDoor(fridgeOpen);
      if (fridgeOpen) onSecretTriggered('fridge_open');
      return fridgeOpen ? 'درب یخچال باز شد — پر از میوه و نوشیدنی تازه!' : 'درب یخچال بسته شد.';
    },
  });

  // Peninsula Breakfast Bar & Dining Table
  makeMesh(propsGroup, new THREE.BoxGeometry(2.5, 0.88, 0.62), mats.oakWood, 3.6, 0.44, -1.65, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(2.56, 0.05, 0.72), mats.counterMarble, 3.6, 0.9, -1.65, true, true);
  for (const sx of [2.78, 3.6, 4.42]) {
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.18, 0.16, 0.05, 16), mats.sofaFabricTeal, sx, 0.66, -2.18, true, true);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.025, 0.04, 0.64, 10), mats.darkSteel, sx, 0.32, -2.18);
  }
  const diningTableTop = makeMesh(propsGroup, new THREE.BoxGeometry(2.25, 0.05, 0.68), mats.darkWalnut, 3.6, 0.74, -1.15, true, true);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.06, 0.72, 0.6), mats.darkSteel, 2.55, 0.36, -1.15);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.06, 0.72, 0.6), mats.darkSteel, 4.65, 0.36, -1.15);
  for (const cx of [2.95, 3.6, 4.25]) {
    makeMesh(propsGroup, new THREE.BoxGeometry(0.4, 0.05, 0.4), mats.sofaFabricWarm, cx, 0.45, -0.78, true, true);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.4, 0.42, 0.05), mats.oakWood, cx, 0.68, -0.6);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.44, 0.36), mats.darkSteel, cx - 0.17, 0.22, -0.78);
    makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 0.44, 0.36), mats.darkSteel, cx + 0.17, 0.22, -0.78);
  }
  const feastGroup = new THREE.Group();
  for (const px of [2.95, 3.6, 4.25]) {
    makeMesh(feastGroup, new THREE.CylinderGeometry(0.14, 0.11, 0.02, 16), mats.ceramicWhite, px, 0.775, -1.08);
    makeMesh(feastGroup, new THREE.CylinderGeometry(0.035, 0.025, 0.1, 10), mats.glassClear, px + 0.16, 0.815, -1.18);
  }
  makeMesh(feastGroup, new THREE.CylinderGeometry(0.18, 0.14, 0.08, 16), mats.brassMetal, 3.6, 0.8, -1.25);
  feastGroup.visible = false;
  propsGroup.add(feastGroup);

  interactables.push({
    id: 'dining_feast',
    label: 'چیدمان میز ناهارخوری',
    actionVerb: 'چیدن / جمع کردن میز',
    roomId: 'kitchen',
    mesh: diningTableTop,
    worldPos: new THREE.Vector3(3.6, 0.76, -1.15),
    anchorPos: new THREE.Vector3(3.6, 1.05, -1.15),
    radius: 2.2,
    onInteract: () => {
      feastGroup.visible = !feastGroup.visible;
      villaAudio.playClick(feastGroup.visible);
      return feastGroup.visible ? 'ظروف چینی و لیوان‌های پذیرایی روی میز چیده شد!' : 'میز ناهارخوری جمع شد.';
    },
  });

  // --- ZONE 5: SUNLIT SKYLIGHT ATRIUM ---
  const pebbleGeo = track(new THREE.DodecahedronGeometry(0.055, 0));
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, mats.roofConcrete, 36);
  for (let i = 0; i < 36; i++) {
    const px = -0.6 + ((i * 37) % 16) * 0.1;
    const pz = -4.85 + ((i * 53) % 14) * 0.11;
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

  const treeGroup = new THREE.Group();
  treeGroup.position.set(-0.02, 0, -4.48);
  makeMesh(treeGroup, new THREE.CylinderGeometry(0.28, 0.22, 0.42, 16), mats.terracotta, 0, 0.21, 0, true, true);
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

  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0.66, 0, -4.42);
  const fBasin = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.34, 0.28, 0.34, 18), mats.patioStone, 0, 0.17, 0, true, true);
  makeMesh(fountainGroup, new THREE.CylinderGeometry(0.07, 0.09, 0.42, 12), mats.patioStone, 0, 0.46, 0);
  makeMesh(fountainGroup, new THREE.CylinderGeometry(0.2, 0.12, 0.1, 16), mats.patioStone, 0, 0.68, 0);
  const fWaterPool = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), mats.poolWater, 0, 0.33, 0);
  const fPlume = makeMesh(fountainGroup, new THREE.CylinderGeometry(0.025, 0.06, 0.28, 10), waterJetMat, 0, 0.85, 0);
  fPlume.visible = true;
  propsGroup.add(fountainGroup);

  let fountainOn = true;
  interactables.push({
    id: 'atrium_fountain',
    label: 'آبنمای سنگی نورگیر',
    actionVerb: 'روشن / خاموش',
    roomId: 'atrium',
    secretId: 'atrium_fountain',
    mesh: fBasin,
    worldPos: new THREE.Vector3(0.66, 0.5, -4.42),
    anchorPos: new THREE.Vector3(0.66, 1.05, -4.42),
    radius: 2.0,
    onInteract: () => {
      fountainOn = !fountainOn;
      fPlume.visible = fountainOn;
      fWaterPool.visible = true;
      villaAudio.playWaterSplash();
      if (fountainOn) onSecretTriggered('atrium_fountain');
      return fountainOn ? 'آبنمای نورگیر به جریان افتاد.' : 'آبنمای نورگیر متوقف شد.';
    },
  });

  const butterflyMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }));
  const butterflies: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const bf = new THREE.Group();
    const wL = makeMesh(bf, new THREE.PlaneGeometry(0.06, 0.08), butterflyMat, -0.03, 0, 0);
    const wR = makeMesh(bf, new THREE.PlaneGeometry(0.06, 0.08), butterflyMat, 0.03, 0, 0);
    wL.rotation.x = Math.PI / 2;
    wR.rotation.x = Math.PI / 2;
    bf.position.set(0.2, 1.55 + i * 0.25, -4.1);
    propsGroup.add(bf);
    butterflies.push(bf);
  }

  // --- ZONE 6: GUEST POWDER ROOM & WC ---
  makeMesh(propsGroup, new THREE.BoxGeometry(0.84, 0.14, 0.36), mats.oakWood, -0.82, 0.76, -0.88, true, true);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.17, 0.13, 0.12, 16), mats.ceramicWhite, -0.82, 0.88, -0.88);
  const wcFaucet = makeMesh(propsGroup, new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), mats.chromeMetal, -0.82, 0.92, -0.76);
  // Real planar reflective vanity mirror facing North (-Z)
  createArchitecturalMirror(-0.82, 1.48, -0.76, Math.PI, 0.3, mats.chromeMetal);

  let wcHaloOn = true;
  interactables.push({
    id: 'wc_vanity',
    label: 'آینه هالو و روشویی',
    actionVerb: 'نور آینه و شیر آب',
    roomId: 'wc',
    mesh: wcFaucet,
    worldPos: new THREE.Vector3(-0.82, 1.15, -0.88),
    anchorPos: new THREE.Vector3(-0.82, 1.88, -0.82),
    radius: 1.9,
    onInteract: () => {
      wcHaloOn = !wcHaloOn;
      syncAllLights();
      villaAudio.playWaterSplash();
      return `نور هالو آینه و شیر روشویی ${wcHaloOn ? 'روشن شد' : 'خاموش شد'}`;
    },
  });

  // Inner WC (accessible seamlessly through the hanging curtain!)
  const toiletGroup = new THREE.Group();
  toiletGroup.position.set(0.72, 0, -1.5);
  makeMesh(toiletGroup, new THREE.CylinderGeometry(0.16, 0.12, 0.38, 14), mats.ceramicWhite, 0, 0.19, 0);
  makeMesh(toiletGroup, new THREE.BoxGeometry(0.32, 0.44, 0.16), mats.ceramicWhite, 0.24, 0.52, 0);
  const toiletLid = makeMesh(toiletGroup, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), mats.ceramicWhite, 0, 0.4, 0);
  propsGroup.add(toiletGroup);
  makeMesh(propsGroup, new THREE.BoxGeometry(0.56, 0.03, 0.44), mats.ceramicWhite, 0.72, 0.02, -0.96);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.08, 0.06, 0.04, 12), mats.darkSteel, 0.62, 0.03, -0.96);

  let toiletLidOpen = false;
  interactables.push({
    id: 'wc_toilet',
    label: 'توالت فرنگی',
    actionVerb: 'سیفون',
    roomId: 'wc',
    mesh: toiletLid,
    worldPos: new THREE.Vector3(0.72, 0.45, -1.5),
    anchorPos: new THREE.Vector3(0.72, 0.85, -1.5),
    radius: 1.9,
    onInteract: () => {
      toiletLidOpen = !toiletLidOpen;
      toiletLid.rotation.z = toiletLidOpen ? -1.35 : 0;
      toiletLid.position.set(toiletLidOpen ? 0.15 : 0, toiletLidOpen ? 0.55 : 0.4, 0);
      villaAudio.playWaterSplash();
      return 'سیفون کشیده شد.';
    },
  });

  // --- ZONE 8: EN-SUITE FULL BATHROOM (Entered from inside Bedroom 7) ---
  makeMesh(propsGroup, new THREE.BoxGeometry(0.72, 0.14, 0.38), mats.oakWood, -0.22, 0.76, -2.1, true, true);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.16, 0.13, 0.11, 16), mats.ceramicWhite, -0.22, 0.88, -2.1);
  // Real planar reflective bathroom mirror facing North (-Z)
  createArchitecturalMirror(-0.22, 1.48, -1.94, Math.PI, 0.3, mats.brassMetal);

  makeMesh(propsGroup, new THREE.BoxGeometry(0.68, 0.04, 1.15), mats.patioStone, 0.72, 0.025, -2.52);
  const showerGlass = makeMesh(propsGroup, new THREE.BoxGeometry(0.04, 2.1, 1.08), mats.glassClear, 0.36, 1.05, -2.52, false, false);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), mats.chromeMetal, 0.76, 2.22, -2.52);
  makeMesh(propsGroup, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), mats.chromeMetal, 0.92, 2.22, -2.52).rotation.z = Math.PI / 2;

  let showerRunning = false;
  interactables.push({
    id: 'rain_shower',
    label: 'دوش بارانی شیشه‌ای',
    actionVerb: 'باز / بسته کردن دوش',
    roomId: 'bathroom',
    secretId: 'shower_toggle',
    mesh: showerGlass,
    worldPos: new THREE.Vector3(0.65, 1.2, -2.52),
    anchorPos: new THREE.Vector3(0.65, 2.25, -2.52),
    radius: 2.0,
    onInteract: () => {
      showerRunning = !showerRunning;
      villaAudio.playWaterSplash();
      if (showerRunning) onSecretTriggered('shower_toggle');
      return showerRunning ? 'دوش بارانی گرم باز شد!' : 'دوش بارانی بسته شد.';
    },
  });

  // --- ZONE 7: EN-SUITE BEDROOM ---
  makeMesh(propsGroup, new THREE.BoxGeometry(2.1, 0.025, 2.4), mats.rugSand, -3.45, 0.015, -3.7, false, true);
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-4.05, 0, -3.75);
  makeMesh(bedGroup, new THREE.BoxGeometry(1.7, 0.24, 1.48), mats.oakWood, 0, 0.18, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.12, 1.02, 1.56), mats.sofaFabricTeal, -0.82, 0.56, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(1.62, 0.22, 1.4), mats.bedLinen, 0.03, 0.4, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.92, 0.24, 1.42), mats.bedThrow, 0.36, 0.41, 0, true, true);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.32, 0.12, 0.55), mats.bedLinen, -0.56, 0.56, -0.34);
  makeMesh(bedGroup, new THREE.BoxGeometry(0.32, 0.12, 0.55), mats.bedLinen, -0.56, 0.56, 0.34);
  propsGroup.add(bedGroup);

  const bedLampMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.75 }));
  let bedLampOn = true;
  for (const [nz, idx] of [
    [-4.68, 1],
    [-2.82, 2],
  ] as const) {
    makeMesh(propsGroup, new THREE.BoxGeometry(0.42, 0.46, 0.42), mats.oakWood, -4.65, 0.23, nz, true, true);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10), mats.brassMetal, -4.65, 0.52, nz);
    const shade = makeMesh(propsGroup, new THREE.CylinderGeometry(0.09, 0.13, 0.16, 12), bedLampMat, -4.65, 0.66, nz);
    if (idx === 1) {
      interactables.push({
        id: 'bedroom_lamps',
        label: 'چراغ‌های کنار تخت',
        actionVerb: 'روشن / خاموش',
        roomId: 'bedroom',
        mesh: shade,
        worldPos: new THREE.Vector3(-4.5, 0.65, -4.68),
        anchorPos: new THREE.Vector3(-4.65, 0.9, -4.68),
        radius: 2.2,
        onInteract: () => {
          if (!houseFuseOn) return 'برق ویلا قطع است — ابتدا فیوز اصلی را وصل کنید.';
          bedLampOn = !bedLampOn;
          syncAllLights();
          villaAudio.playClick(bedLampOn);
          return `چراغ‌های کنار تخت ${bedLampOn ? 'روشن شد' : 'خاموش شد'}`;
        },
      });
    }
  }

  // Interactive Built-in Bedroom Wardrobe
  const wardGroup = new THREE.Group();
  wardGroup.position.set(-4.12, 0, -2.14);
  makeMesh(wardGroup, new THREE.BoxGeometry(1.44, 2.2, 0.46), mats.oakWood, 0, 1.1, 0, true, true);
  makeMesh(wardGroup, new THREE.CylinderGeometry(0.015, 0.015, 1.32, 8), mats.chromeMetal, 0, 1.65, 0).rotation.z = Math.PI / 2;
  const wardDoorPivot = new THREE.Group();
  wardDoorPivot.position.set(-0.7, 0, -0.24);
  const wardDoor = makeMesh(wardDoorPivot, new THREE.BoxGeometry(0.7, 2.14, 0.04), mats.wallAccent, 0.35, 1.07, 0);
  makeMesh(wardDoorPivot, new THREE.BoxGeometry(0.02, 0.25, 0.04), mats.brassMetal, 0.62, 1.08, -0.03);
  wardGroup.add(wardDoorPivot);
  makeMesh(wardGroup, new THREE.BoxGeometry(0.7, 2.14, 0.04), mats.wallAccent, 0.35, 1.07, -0.24);
  propsGroup.add(wardGroup);

  let wardrobeOpen = false;
  interactables.push({
    id: 'bedroom_wardrobe',
    label: 'کمد چوبی بلوط',
    actionVerb: 'باز / بسته',
    roomId: 'bedroom',
    mesh: wardDoor,
    worldPos: new THREE.Vector3(-4.12, 1.1, -2.4),
    anchorPos: new THREE.Vector3(-4.12, 2.22, -2.4),
    radius: 2.0,
    onInteract: () => {
      wardrobeOpen = !wardrobeOpen;
      villaAudio.playDoor(wardrobeOpen);
      return `کمد اتاق خواب ${wardrobeOpen ? 'باز شد' : 'بسته شد'}`;
    },
  });

  // Garden Path & Poolside Lanterns
  const lanternBulbMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffb347, emissiveIntensity: 0.45 }));
  for (const [lx, lz] of [
    [-5.2, 6.2],
    [-2.9, 6.2],
    [-2.1, 10.6],
    [4.2, 10.6],
  ]) {
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8), mats.darkSteel, lx, 0.32, lz);
    makeMesh(propsGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), lanternBulbMat, lx, 0.7, lz);
  }

  // --- LIGHTING RIG: 5 Architectural Point Lights Controlled by Master Fuse & Time of Day ---
  const livingPointLight = new THREE.PointLight(0xffca7a, 4.0, 14, 1.6);
  livingPointLight.position.set(-1.3, 2.75, 2.1);
  const formalPointLight = new THREE.PointLight(0xffd296, 3.8, 13, 1.6);
  formalPointLight.position.set(3.05, 2.65, 2.1);
  const kitchenPointLight = new THREE.PointLight(0xfff0d6, 3.5, 12, 1.6);
  kitchenPointLight.position.set(3.0, 2.65, -3.0);
  const bedroomPointLight = new THREE.PointLight(0xffc77d, 3.4, 11, 1.6);
  bedroomPointLight.position.set(-2.9, 2.55, -3.2);
  const atriumPointLight = new THREE.PointLight(0xeef7c8, 2.8, 10, 1.6);
  atriumPointLight.position.set(0.05, 2.65, -3.8);
  propsGroup.add(livingPointLight, formalPointLight, kitchenPointLight, bedroomPointLight, atriumPointLight);

  const syncAllLights = () => {
    if (!houseFuseOn) {
      livingPointLight.intensity = 0;
      formalPointLight.intensity = 0;
      kitchenPointLight.intensity = 0;
      bedroomPointLight.intensity = 0;
      atriumPointLight.intensity = 0;
      chandGlowMat.emissiveIntensity = 0;
      mirrorHaloMat.emissiveIntensity = 0;
      bedLampMat.emissiveIntensity = 0;
      lanternBulbMat.emissiveIntensity = 0;
      keypadMat.emissiveIntensity = 0.08;
      tvScreenMat.color.setHex(0x11151d);
      fridgeGlow.color.setHex(0x334155);
      fuseLedMat.color.setHex(0xef4444);
      fuseLedMat.emissive.setHex(0xef4444);
      return;
    }

    const interiorMult = 0.35 + lastNightFactor * 1.15;
    livingPointLight.intensity = 4.6 * interiorMult;
    formalPointLight.intensity = 4.4 * interiorMult;
    kitchenPointLight.intensity = 4.1 * interiorMult;
    bedroomPointLight.intensity = (bedLampOn ? 4.0 : 2.2) * interiorMult;
    atriumPointLight.intensity = (0.9 + lastNightFactor * 2.4);
    chandGlowMat.emissiveIntensity = 0.65 + lastNightFactor * 1.5;
    mirrorHaloMat.emissiveIntensity = wcHaloOn ? 0.55 + lastNightFactor * 1.1 : 0;
    bedLampMat.emissiveIntensity = bedLampOn ? 0.65 + lastNightFactor * 1.0 : 0;
    lanternBulbMat.emissiveIntensity = 0.25 + lastNightFactor * 1.9;
    keypadMat.emissiveIntensity = 0.6;
    tvScreenMat.color.setHex(0xffffff);
    fridgeGlow.color.setHex(0xe0f2fe);
    fuseLedMat.color.setHex(0x10b981);
    fuseLedMat.emissive.setHex(0x10b981);
  };

  const setHouseFuse = (on: boolean) => {
    if (houseFuseOn === on) return;
    houseFuseOn = on;
    syncAllLights();
    onSecretTriggered('house_fuse');
    onHouseFuseChanged?.(houseFuseOn);
  };

  interactables.push({
    id: 'house_fuse',
    label: 'فیوز کل برق ویلا',
    actionVerb: 'قطع / وصل برق کل',
    roomId: 'lobby',
    secretId: 'house_fuse',
    mesh: fuseCabinet,
    worldPos: new THREE.Vector3(-4.82, 1.44, 2.82),
    anchorPos: new THREE.Vector3(-4.82, 1.72, 2.82),
    radius: 2.1,
    onInteract: () => {
      setHouseFuse(!houseFuseOn);
      villaAudio.playClick(houseFuseOn);
      spawnBurst(-4.75, 1.44, 2.82, houseFuseOn ? 0xfbbf24 : 0x64748b, 10);
      return houseFuseOn ? 'فیوز اصلی وصل شد — روشنایی تمام ویلا روشن گردید!' : 'فیوز اصلی قطع شد — تمام چراغ‌های خانه خاموش شدند.';
    },
  });

  syncAllLights();

  let lastTvUpdate = 0;

  return {
    setDayNightLights: (nightFactor: number) => {
      lastNightFactor = nightFactor;
      syncAllLights();
    },
    setHouseFuse,
    isHouseFuseOn: () => houseFuseOn,
    spawnBurst,
    update: (dt: number, elapsed: number, nightFactor: number) => {
      lastNightFactor = nightFactor;

      if (vinylPlaying && houseFuseOn) {
        vinylDisc.rotation.y += dt * 2.5;
      }

      // Smoothly animate Refrigerator (outward -X), Wardrobe (outward -Z), and Master Fuse Lever
      const targetFridgeY = fridgeOpen ? -1.52 : 0;
      fridgeDoorPivot.rotation.y = THREE.MathUtils.damp(fridgeDoorPivot.rotation.y, targetFridgeY, 8, dt);
      const targetWardY = wardrobeOpen ? 1.35 : 0;
      wardDoorPivot.rotation.y = THREE.MathUtils.damp(wardDoorPivot.rotation.y, targetWardY, 8, dt);
      const targetFuseRot = houseFuseOn ? -0.45 : 0.45;
      fuseLeverPivot.rotation.z = THREE.MathUtils.damp(fuseLeverPivot.rotation.z, targetFuseRot, 12, dt);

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

      // Animate beach ball bobbing in South front pool
      beachBall.position.y = 0.2 + Math.sin(elapsed * 1.8) * 0.03;
      beachBall.rotation.y += dt * 0.35;

      // Update Smart TV canvas texture ~10Hz only when power is ON
      if (houseFuseOn && elapsed - lastTvUpdate > 0.12) {
        lastTvUpdate = elapsed;
        drawTVChannel(tvCtx, tvChannel, elapsed);
        tvTexture.needsUpdate = true;
      }

      // Ambient particles
      if (Math.random() < dt * 8) {
        if (stoveOn) spawnParticle(3.59, 1.12, -4.44, (Math.random() - 0.5) * 0.12, 0.45, (Math.random() - 0.5) * 0.12, 0xf8fafc, 0.9, 0.8);
        if (espressoBrewing && houseFuseOn) spawnParticle(2.65, 1.0, -4.4, 0, 0.35, 0, 0xfef3c7, 0.65, 0.5);
        if (kitchenTapOn) spawnParticle(1.75, 0.92, -4.55, (Math.random() - 0.5) * 0.25, 0.25, (Math.random() - 0.5) * 0.25, 0xbae6fd, 0.35, 0.5);
        if (fountainOn) spawnParticle(0.66, 0.95, -4.42, (Math.random() - 0.5) * 0.35, 0.4, (Math.random() - 0.5) * 0.35, 0xbae6fd, 0.55, 0.6);
        if (showerRunning) spawnParticle(0.72 + (Math.random() - 0.5) * 0.3, 2.1, -2.52 + (Math.random() - 0.5) * 0.4, 0, -2.2, 0, 0x93c5fd, 0.85, 0.45);
        if (grillOn) spawnParticle(4.55, 0.95, 5.75, (Math.random() - 0.5) * 0.2, 0.65, (Math.random() - 0.5) * 0.2, 0xd6d3d1, 1.1, 0.9);
      }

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
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
      villaAudio.stopVinyl();
    },
  };
}
