import * as THREE from 'three';
import { WALL_HEIGHT } from './floorPlan';
import type { VillaMaterialLibrary } from './materials';
import type { InteractableItem } from './types';
import { villaAudio } from './audio';

export interface DoorAnimationState {
  doorId: string;
  pivot: THREE.Group;
  isOpen: boolean;
  currentValue: number;
  targetValue: number;
  mode: 'swing' | 'slide';
  openAngle?: number;
  slideDistance?: number;
}

export interface ArchitectureBuildResult {
  villaGroup: THREE.Group;
  roofGroup: THREE.Group;
  doors: DoorAnimationState[];
  openDoorMap: Record<string, boolean>;
  updateCurtain: (playerX: number, playerZ: number, dt: number) => void;
  disposables: THREE.BufferGeometry[];
}

export function buildArchitecture(
  mats: VillaMaterialLibrary,
  interactables: InteractableItem[],
  onDoorToggle?: (doorId: string, isOpen: boolean) => void
): ArchitectureBuildResult {
  const villaGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const doors: DoorAnimationState[] = [];
  const openDoorMap: Record<string, boolean> = {
    front_door: false,
    bedroom_door: false,
    bathroom_door: false,
    wc_outer_door: false,
    atrium_door: false,
  };
  const disposables: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ) => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // --- 1. MAIN GROUND SLAB & ROOM FLOOR OVERLAYS ---
  addBox(villaGroup, 10.2, 0.24, 10.2, 0, -0.12, 0, mats.floorMain, false, true);

  // Kitchen floor zone (Zone 4) marble inlay
  addBox(villaGroup, 3.7, 0.02, 4.2, 3.05, 0.01, -2.85, mats.counterMarble, false, true);
  // Bathroom (Zone 8) & WC (Zone 6) tiled floors
  addBox(villaGroup, 1.9, 0.02, 1.35, 0.2, 0.01, -2.52, mats.bathTile, false, true);
  addBox(villaGroup, 2.6, 0.02, 1.2, -0.15, 0.01, -1.25, mats.bathTile, false, true);
  // Atrium (Zone 5) recessed stone/pebble courtyard pad
  addBox(villaGroup, 1.88, 0.025, 1.75, 0.2, 0.012, -4.1, mats.patioStone, false, true);

  // Decorative ceiling beam separating Living (3) & Formal (+3)
  addBox(villaGroup, 0.18, 0.22, 5.5, 1.15, WALL_HEIGHT - 0.11, 2.15, mats.oakWood, true, false);

  // --- 2. STRUCTURAL COLUMNS ---
  const columns: Array<[number, number]> = [
    [-4.9, -4.9],
    [-4.9, -1.65],
    [-4.9, 4.9],
    [-0.1, -4.9],
    [-0.1, 4.9],
    [4.9, -4.9],
    [4.9, -1.3],
    [4.9, 4.9],
  ];
  for (const [cx, cz] of columns) {
    addBox(villaGroup, 0.3, WALL_HEIGHT + 0.1, 0.3, cx, WALL_HEIGHT / 2, cz, mats.wallAccent);
  }

  // --- 3. EXTERIOR WALLS WITH PANORAMIC GLAZING ---
  // West Wall
  addBox(villaGroup, 0.2, WALL_HEIGHT, 10.0, -5.0, WALL_HEIGHT / 2, 0, mats.wallMain);

  // East Wall
  addBox(villaGroup, 0.2, WALL_HEIGHT, 6.2, 5.0, WALL_HEIGHT / 2, 1.9, mats.wallMain);
  addBox(villaGroup, 0.2, 1.0, 3.8, 5.0, 0.5, -3.1, mats.wallMain);
  addBox(villaGroup, 0.2, 0.85, 3.8, 5.0, WALL_HEIGHT - 0.425, -3.1, mats.wallMain);
  addBox(villaGroup, 0.06, 1.4, 3.6, 5.0, 1.7, -3.1, mats.glassClear, false, false);

  // North Wall (-Z): Bedroom window (-3.8..-2.1), Bedroom East solid (-2.1..-0.75), Atrium glass (-0.75..1.15), Kitchen window (1.15..5.0)
  addBox(villaGroup, 1.2, WALL_HEIGHT, 0.2, -4.4, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 0.95, 0.2, -2.95, 0.475, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 0.8, 0.2, -2.95, WALL_HEIGHT - 0.4, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 1.5, 0.06, -2.95, 1.7, -5.0, mats.glassClear, false, false);
  addBox(villaGroup, 1.72, 0.06, 0.14, -2.95, 0.97, -5.0, mats.darkSteel, false, false);
  addBox(villaGroup, 0.06, 1.5, 0.14, -2.95, 1.7, -5.0, mats.darkSteel, false, false);

  // Bedroom East-North solid segment & Atrium North glazing (x: -2.10..1.15)
  addBox(villaGroup, 1.35, WALL_HEIGHT, 0.2, -1.425, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 1.9, 0.35, 0.2, 0.2, 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 1.9, 0.35, 0.2, 0.2, WALL_HEIGHT - 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 1.9, 2.55, 0.06, 0.2, 1.62, -5.0, mats.glassClear, false, false);

  // Kitchen North wall (x: 1.15..5.0)
  addBox(villaGroup, 3.85, 1.05, 0.2, 3.07, 0.525, -5.0, mats.wallMain);
  addBox(villaGroup, 3.85, 0.85, 0.2, 3.07, WALL_HEIGHT - 0.425, -5.0, mats.wallMain);
  addBox(villaGroup, 3.65, 1.35, 0.06, 3.07, 1.72, -5.0, mats.glassClear, false, false);

  // South Wall (+Z): Front Entrance Doorway (x: -4.58..-3.48) + Panoramic Glass Framing the Front Pool
  addBox(villaGroup, 0.52, WALL_HEIGHT, 0.2, -4.84, WALL_HEIGHT / 2, 5.0, mats.wallMain);
  addBox(villaGroup, 1.1, 0.95, 0.2, -4.03, WALL_HEIGHT - 0.475, 5.0, mats.wallMain);
  addBox(villaGroup, 8.48, 0.28, 0.2, 0.76, 0.14, 5.0, mats.wallAccent);
  addBox(villaGroup, 8.48, 0.48, 0.2, 0.76, WALL_HEIGHT - 0.24, 5.0, mats.wallMain);
  addBox(villaGroup, 8.36, 2.5, 0.06, 0.76, 1.52, 5.0, mats.glassClear, false, false);
  for (const mx of [-3.42, -1.9, -0.1, 1.5, 3.2, 4.8]) {
    addBox(villaGroup, 0.07, 2.52, 0.14, mx, 1.52, 5.0, mats.darkSteel, true, false);
  }

  // --- 4. INTERIOR PARTITION WALLS (No Hallway: En-suite Bath #8 inside Bedroom #7, Bedroom & WC Doors Adjacent) ---
  // Bedroom 7 South wall (x: -5.0..-1.38, doorway at x: -2.42..-1.52 right next to WC door)
  addBox(villaGroup, 2.58, WALL_HEIGHT, 0.14, -3.71, WALL_HEIGHT / 2, -1.85, mats.wallMain);
  addBox(villaGroup, 0.9, 0.98, 0.14, -1.97, WALL_HEIGHT - 0.49, -1.85, mats.wallMain);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.14, -1.45, WALL_HEIGHT / 2, -1.85, mats.wallMain);

  // Atrium 5 West glass wall (x = -0.75, connects Bedroom 7 directly to Atrium 5)
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.4, -0.75, WALL_HEIGHT / 2, -4.8, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.3, -0.75, WALL_HEIGHT / 2, -3.35, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, 0.95, 1.1, -0.75, WALL_HEIGHT - 0.475, -4.05, mats.glassClear, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -0.75, WALL_HEIGHT / 2, -4.6, mats.darkSteel, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -0.75, WALL_HEIGHT / 2, -3.5, mats.darkSteel, false, false);

  // Atrium 5 South frosted divider to En-suite Bath 8 (z = -3.20)
  addBox(villaGroup, 1.9, 1.35, 0.14, 0.2, 0.675, -3.2, mats.wallMain);
  addBox(villaGroup, 1.9, 1.9, 0.08, 0.2, 2.3, -3.2, mats.glassFrosted, false, false);

  // Core East Wall (separating Kitchen 4 from Atrium 5, Bath 8, WC 6)
  addBox(villaGroup, 0.08, WALL_HEIGHT, 1.8, 1.15, WALL_HEIGHT / 2, -4.1, mats.glassClear, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, 1.15, WALL_HEIGHT / 2, -3.2, mats.darkSteel, false, false);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 2.55, 1.15, WALL_HEIGHT / 2, -1.925, mats.wallMain);

  // Bath 8 West wall (x = -0.75, opens directly INTO Bedroom 7 at z: -3.02..-2.08)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.18, -0.75, WALL_HEIGHT / 2, -3.11, mats.wallMain);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.23, -0.75, WALL_HEIGHT / 2, -1.965, mats.wallMain);
  addBox(villaGroup, 0.14, 0.98, 0.94, -0.75, WALL_HEIGHT - 0.49, -2.55, mats.wallMain);

  // Shared North Wall of WC 6 (spanning Bedroom/WC boundary & Bath/WC boundary at z = -1.85)
  addBox(villaGroup, 2.6, WALL_HEIGHT, 0.14, -0.15, WALL_HEIGHT / 2, -1.85, mats.wallMain);

  // WC 6 West wall (outer door right next to Bedroom door at z: -1.72..-0.86)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.13, -1.45, WALL_HEIGHT / 2, -1.785, mats.wallMain);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.21, -1.45, WALL_HEIGHT / 2, -0.755, mats.wallMain);
  addBox(villaGroup, 0.14, 0.98, 0.86, -1.45, WALL_HEIGHT - 0.49, -1.29, mats.wallMain);

  // WC 6 South wall
  addBox(villaGroup, 2.6, WALL_HEIGHT, 0.14, -0.15, WALL_HEIGHT / 2, -0.68, mats.wallMain);

  // WC 6 Inner partition jambs (x = -0.15, open pass-through z: -1.68..-0.84 with hanging curtain)
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.17, -0.15, WALL_HEIGHT / 2, -1.765, mats.wallMain);
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.19, -0.15, WALL_HEIGHT / 2, -0.745, mats.wallMain);
  addBox(villaGroup, 0.12, 0.98, 0.84, -0.15, WALL_HEIGHT - 0.49, -1.26, mats.wallMain);

  // --- WC INNER PRIVACY CURTAIN (No blocking door — softly parts as player walks through) ---
  const curtainRodGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.88, 10));
  const curtainRod = new THREE.Mesh(curtainRodGeo, mats.chromeMetal);
  curtainRod.position.set(-0.15, 2.22, -1.26);
  curtainRod.rotation.x = Math.PI / 2;
  villaGroup.add(curtainRod);

  const curtainFoldCount = 8;
  const curtainPanels: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; baseZ: number; gatheredZ: number }> = [];
  const foldGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 2.12, 10));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.022, 0.005, 6, 12));
  for (let i = 0; i < curtainFoldCount; i++) {
    const t = i / (curtainFoldCount - 1);
    const baseZ = -1.64 + t * 0.74;
    const gatheredZ = -1.66 + t * 0.22; // slides smoothly toward north jamb when player passes
    const fold = new THREE.Mesh(foldGeo, mats.bedLinen);
    fold.position.set(-0.15 + (i % 2 === 0 ? 0.015 : -0.015), 1.13, baseZ);
    fold.scale.set(0.65, 1, 1.35);
    fold.castShadow = true;
    fold.receiveShadow = true;
    villaGroup.add(fold);

    const ring = new THREE.Mesh(ringGeo, mats.brassMetal);
    ring.position.set(-0.15, 2.22, baseZ);
    ring.rotation.y = Math.PI / 2;
    villaGroup.add(ring);

    curtainPanels.push({ mesh: fold, ring, baseZ, gatheredZ });
  }
  let curtainOpenBlend = 0;
  const updateCurtain = (playerX: number, playerZ: number, dt: number) => {
    const nearCurtain =
      Math.abs(playerX - -0.15) < 0.78 && playerZ > -1.85 && playerZ < -0.68;
    const target = nearCurtain ? 1 : 0;
    curtainOpenBlend = THREE.MathUtils.damp(curtainOpenBlend, target, 9, dt);
    for (let i = 0; i < curtainPanels.length; i++) {
      const p = curtainPanels[i];
      const zPos = THREE.MathUtils.lerp(p.baseZ, p.gatheredZ, curtainOpenBlend);
      p.mesh.position.z = zPos;
      p.ring.position.z = zPos;
    }
  };

  // --- 5. DECORATIVE WOOD SCREEN ("دید کور") via InstancedMesh ---
  const slatCount = 10;
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.85, 0.07));
  const slatInst = new THREE.InstancedMesh(slatGeo, mats.oakWood, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    dummy.position.set(-3.08, 1.425, -1.6 + i * 0.105);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.computeBoundingSphere();
  slatInst.castShadow = true;
  slatInst.receiveShadow = true;
  villaGroup.add(slatInst);

  // --- 6. INTERACTIVE DOORS ---
  const createHingedDoor = (
    doorId: string,
    label: string,
    roomId: InteractableItem['roomId'],
    hingeX: number,
    hingeZ: number,
    width: number,
    height: number,
    baseRotY: number,
    openAngle: number,
    mat: THREE.Material
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, 0, hingeZ);
    pivot.rotation.y = baseRotY;

    const leaf = addBox(pivot, width, height, 0.055, width / 2, height / 2, 0, mat, true, true);
    addBox(pivot, 0.12, 0.03, 0.08, width - 0.12, 1.02, 0.04, mats.brassMetal, false, false);
    addBox(pivot, 0.12, 0.03, 0.08, width - 0.12, 1.02, -0.04, mats.brassMetal, false, false);

    villaGroup.add(pivot);

    const doorState: DoorAnimationState = {
      doorId,
      pivot,
      isOpen: false,
      currentValue: baseRotY,
      targetValue: baseRotY,
      mode: 'swing',
      openAngle: baseRotY + openAngle,
    };
    doors.push(doorState);

    const cx = hingeX + Math.cos(-baseRotY) * (width * 0.5);
    const cz = hingeZ + Math.sin(-baseRotY) * (width * 0.5);
    const worldPos = new THREE.Vector3(cx, 1.15, cz);
    const anchorPos = new THREE.Vector3(cx, height - 0.15, cz);

    interactables.push({
      id: doorId,
      label,
      actionVerb: 'باز / بسته',
      roomId,
      mesh: leaf,
      worldPos,
      anchorPos,
      radius: 2.0,
      onInteract: () => {
        doorState.isOpen = !doorState.isOpen;
        doorState.targetValue = doorState.isOpen ? baseRotY + openAngle : baseRotY;
        openDoorMap[doorId] = doorState.isOpen;
        villaAudio.playDoor(doorState.isOpen);
        onDoorToggle?.(doorId, doorState.isOpen);
        return `${label} ${doorState.isOpen ? 'باز شد' : 'بسته شد'}`;
      },
    });
  };

  // Front Entrance Door (1.06m leaf)
  createHingedDoor('front_door', 'درب ورودی اصلی', 'lobby', -4.56, 4.95, 1.06, 2.26, 0, Math.PI * 0.48, mats.darkWalnut);
  // Bedroom Door (0.90m leaf, positioned right beside WC door with no hallway)
  createHingedDoor('bedroom_door', 'درب اتاق خواب', 'bedroom', -2.4, -1.85, 0.88, 2.22, 0, Math.PI * 0.48, mats.oakWood);
  // En-suite Bathroom Door (inside Bedroom 7 -> Bathroom 8)
  createHingedDoor('bathroom_door', 'درب حمام', 'bathroom', -0.75, -3.0, 0.9, 2.22, -Math.PI * 0.5, Math.PI * 0.48, mats.oakWood);
  // WC Outer Door (on WC West wall, immediately adjacent to Bedroom Door)
  createHingedDoor('wc_outer_door', 'درب سرویس بهداشتی', 'wc', -1.45, -1.7, 0.84, 2.22, -Math.PI * 0.5, Math.PI * 0.46, mats.oakWood);

  // Atrium Sliding Glass Door (1.08m clear width, between Bedroom 7 and Atrium 5)
  const atriumPivot = new THREE.Group();
  atriumPivot.position.set(-0.75, 0, -4.05);
  const atriumLeaf = addBox(atriumPivot, 0.05, 2.25, 1.08, 0, 1.125, 0, mats.glassClear, false, false);
  addBox(atriumPivot, 0.07, 2.25, 0.06, 0, 1.125, 0.51, mats.darkSteel, false, false);
  addBox(atriumPivot, 0.07, 2.25, 0.06, 0, 1.125, -0.51, mats.darkSteel, false, false);
  addBox(atriumPivot, 0.09, 0.25, 0.04, 0, 1.05, 0.38, mats.brassMetal, false, false);
  villaGroup.add(atriumPivot);
  const atriumDoorState: DoorAnimationState = {
    doorId: 'atrium_door',
    pivot: atriumPivot,
    isOpen: false,
    currentValue: -4.05,
    targetValue: -4.05,
    mode: 'slide',
    slideDistance: 1.02,
  };
  doors.push(atriumDoorState);
  interactables.push({
    id: 'atrium_door',
    label: 'درب شیشه‌ای نورگیر',
    actionVerb: 'لغزش درب',
    roomId: 'atrium',
    mesh: atriumLeaf,
    worldPos: new THREE.Vector3(-0.75, 1.15, -4.05),
    anchorPos: new THREE.Vector3(-0.75, 2.1, -4.05),
    radius: 2.0,
    onInteract: () => {
      atriumDoorState.isOpen = !atriumDoorState.isOpen;
      atriumDoorState.targetValue = atriumDoorState.isOpen ? -3.05 : -4.05;
      openDoorMap.atrium_door = atriumDoorState.isOpen;
      villaAudio.playDoor(atriumDoorState.isOpen);
      onDoorToggle?.('atrium_door', atriumDoorState.isOpen);
      return `درب شیشه‌ای نورگیر ${atriumDoorState.isOpen ? 'باز شد' : 'بسته شد'}`;
    },
  });

  // --- 7. NON-INTERACTIVE ARCHITECTURAL CURVED STAIRCASE SCULPTURE (Zone 2) ---
  const stairGroup = new THREE.Group();
  const STAIR_TOP_Y = 2.25;
  const straightSteps = 7;
  const straightRise = (STAIR_TOP_Y * 0.52) / straightSteps;
  const straightRun = (2.05 - 0.25) / straightSteps;

  const balusterPositions: Array<[number, number, number]> = [];

  for (let i = 0; i < straightSteps; i++) {
    const sy = (i + 0.5) * straightRise;
    const sz = 2.05 - (i + 0.5) * straightRun;
    addBox(stairGroup, 1.34, 0.075, straightRun + 0.03, -4.2, sy, sz, mats.oakWood, true, true);
    addBox(stairGroup, 1.28, straightRise, 0.04, -4.2, sy - straightRise * 0.45, sz + straightRun * 0.42, mats.wallMain, false, true);
    balusterPositions.push([-3.55, sy + 0.4, sz]);
  }

  const curveSteps = 7;
  const curveBaseY = STAIR_TOP_Y * 0.52;
  const curveRise = (STAIR_TOP_Y * 0.48) / curveSteps;
  const pivotX = -3.22;
  const pivotZ = 0.25;
  const railPoints: THREE.Vector3[] = [
    new THREE.Vector3(-3.55, 0.85, 1.98),
    new THREE.Vector3(-3.55, curveBaseY + 0.82, 0.28),
  ];

  for (let i = 0; i < curveSteps; i++) {
    const t = (i + 0.5) / curveSteps;
    const angle = t * (Math.PI * 0.5);
    const midR = 0.98;
    const tx = pivotX - Math.cos(angle) * midR;
    const tz = pivotZ - Math.sin(angle) * midR;
    const ty = curveBaseY + (i + 0.5) * curveRise;

    const treadGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.075, 0.32));
    const tread = new THREE.Mesh(treadGeo, mats.oakWood);
    tread.position.set(tx, ty, tz);
    tread.rotation.y = -angle;
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);

    const innerR = 0.34;
    const bx = pivotX - Math.cos(angle) * innerR;
    const bz = pivotZ - Math.sin(angle) * innerR;
    balusterPositions.push([bx, ty + 0.38, bz]);
    railPoints.push(new THREE.Vector3(bx, ty + 0.82, bz));
  }

  const balGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.78, 8));
  const balInst = new THREE.InstancedMesh(balGeo, mats.brassMetal, balusterPositions.length);
  balusterPositions.forEach(([bx, by, bz], idx) => {
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(idx, dummy.matrix);
  });
  balInst.computeBoundingSphere();
  stairGroup.add(balInst);

  railPoints.push(new THREE.Vector3(-3.18, STAIR_TOP_Y + 0.8, -0.35));
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const railGeo = trackGeo(new THREE.TubeGeometry(railCurve, 32, 0.032, 8, false));
  const railMesh = new THREE.Mesh(railGeo, mats.darkWalnut);
  railMesh.castShadow = true;
  stairGroup.add(railMesh);
  villaGroup.add(stairGroup);

  // --- 8. SINGLE-STORY FLAT ARCHITECTURAL ROOF & SKYLIGHT ATRIUM PERGOLA ---
  addBox(roofGroup, 4.35, 0.22, 10.2, -2.925, WALL_HEIGHT + 0.11, 0, mats.roofConcrete);
  addBox(roofGroup, 3.95, 0.22, 10.2, 3.125, WALL_HEIGHT + 0.11, 0, mats.roofConcrete);
  addBox(roofGroup, 1.9, 0.22, 8.3, 0.2, WALL_HEIGHT + 0.11, 0.95, mats.roofConcrete);

  addBox(roofGroup, 10.3, 0.1, 0.08, 0, WALL_HEIGHT + 0.22, 5.14, mats.darkSteel, false, false);
  addBox(roofGroup, 10.3, 0.1, 0.08, 0, WALL_HEIGHT + 0.22, -5.14, mats.darkSteel, false, false);
  addBox(roofGroup, 0.08, 0.1, 10.3, 5.14, WALL_HEIGHT + 0.22, 0, mats.darkSteel, false, false);
  addBox(roofGroup, 0.08, 0.1, 10.3, -5.14, WALL_HEIGHT + 0.22, 0, mats.darkSteel, false, false);

  const louverGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.14, 0.06));
  const louverInst = new THREE.InstancedMesh(louverGeo, mats.oakWood, 8);
  for (let i = 0; i < 8; i++) {
    dummy.position.set(0.2, WALL_HEIGHT + 0.08, -4.9 + i * 0.24);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    louverInst.setMatrixAt(i, dummy.matrix);
  }
  louverInst.computeBoundingSphere();
  louverInst.castShadow = true;
  roofGroup.add(louverInst);
  addBox(roofGroup, 1.95, 0.04, 1.85, 0.2, WALL_HEIGHT + 0.17, -4.1, mats.glassClear, false, false);

  villaGroup.add(roofGroup);

  return { villaGroup, roofGroup, doors, openDoorMap, updateCurtain, disposables };
}
