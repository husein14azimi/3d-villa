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
    wc_inner_door: false,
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

  // --- 1. MAIN GROUND SLAB & ROOM FLOOR OVERLAYS (Y offset >= 0.02 prevents Z-fighting) ---
  addBox(villaGroup, 10.2, 0.24, 10.2, 0, -0.12, 0, mats.floorMain, false, true);

  // Kitchen floor zone (Zone 4) subtle marble/tile inlay
  addBox(villaGroup, 3.7, 0.02, 4.2, 3.05, 0.01, -2.85, mats.counterMarble, false, true);
  // Bathroom (Zone 8) & WC (Zone 6) tiled floors
  addBox(villaGroup, 1.9, 0.02, 1.35, 0.2, 0.01, -2.52, mats.bathTile, false, true);
  addBox(villaGroup, 2.6, 0.02, 1.2, -0.15, 0.01, -1.25, mats.bathTile, false, true);
  // Atrium (Zone 5) recessed stone/pebble courtyard pad
  addBox(villaGroup, 1.88, 0.025, 1.75, 0.2, 0.012, -4.1, mats.patioStone, false, true);

  // Decorative ceiling beam separating Living (3) & Formal (+3)
  addBox(villaGroup, 0.18, 0.22, 5.5, 1.15, WALL_HEIGHT - 0.11, 2.15, mats.oakWood, true, false);

  // --- 2. STRUCTURAL COLUMNS (Matching the 8 plan columns) ---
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

  // East Wall (solid along kitchen & TV feature wall, with glazed window in upper dining)
  addBox(villaGroup, 0.2, WALL_HEIGHT, 6.2, 5.0, WALL_HEIGHT / 2, 1.9, mats.wallMain);
  addBox(villaGroup, 0.2, 1.0, 3.8, 5.0, 0.5, -3.1, mats.wallMain);
  addBox(villaGroup, 0.2, 0.85, 3.8, 5.0, WALL_HEIGHT - 0.425, -3.1, mats.wallMain);
  addBox(villaGroup, 0.06, 1.4, 3.6, 5.0, 1.7, -3.1, mats.glassClear, false, false);

  // North Wall (-Z): Bedroom window (-3.8..-2.1), Corridor solid (-2.1..-0.75), Atrium glass (-0.75..1.15), Kitchen window (1.15..4.9)
  addBox(villaGroup, 1.2, WALL_HEIGHT, 0.2, -4.4, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 0.95, 0.2, -2.95, 0.475, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 0.8, 0.2, -2.95, WALL_HEIGHT - 0.4, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 1.5, 0.06, -2.95, 1.7, -5.0, mats.glassClear, false, false);
  addBox(villaGroup, 1.72, 0.06, 0.14, -2.95, 0.97, -5.0, mats.darkSteel, false, false);
  addBox(villaGroup, 0.06, 1.5, 0.14, -2.95, 1.7, -5.0, mats.darkSteel, false, false);

  // Hallway & Atrium North glazing (x: -2.10..1.15)
  addBox(villaGroup, 1.35, WALL_HEIGHT, 0.2, -1.425, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 1.9, 0.35, 0.2, 0.2, 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 1.9, 0.35, 0.2, 0.2, WALL_HEIGHT - 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 1.9, 2.55, 0.06, 0.2, 1.62, -5.0, mats.glassClear, false, false);

  // Kitchen North wall (x: 1.15..5.0)
  addBox(villaGroup, 3.85, 1.05, 0.2, 3.07, 0.525, -5.0, mats.wallMain);
  addBox(villaGroup, 3.85, 0.85, 0.2, 3.07, WALL_HEIGHT - 0.425, -5.0, mats.wallMain);
  addBox(villaGroup, 3.65, 1.35, 0.06, 3.07, 1.72, -5.0, mats.glassClear, false, false);

  // South Wall (+Z): Wide Front Entrance Doorway (x: -4.58..-3.48) + Panoramic Windows
  addBox(villaGroup, 0.52, WALL_HEIGHT, 0.2, -4.84, WALL_HEIGHT / 2, 5.0, mats.wallMain);
  addBox(villaGroup, 1.1, 0.95, 0.2, -4.03, WALL_HEIGHT - 0.475, 5.0, mats.wallMain);
  addBox(villaGroup, 8.48, 0.28, 0.2, 0.76, 0.14, 5.0, mats.wallAccent);
  addBox(villaGroup, 8.48, 0.48, 0.2, 0.76, WALL_HEIGHT - 0.24, 5.0, mats.wallMain);
  addBox(villaGroup, 8.36, 2.5, 0.06, 0.76, 1.52, 5.0, mats.glassClear, false, false);
  for (const mx of [-3.42, -1.9, -0.1, 1.5, 3.2, 4.8]) {
    addBox(villaGroup, 0.07, 2.52, 0.14, mx, 1.52, 5.0, mats.darkSteel, true, false);
  }

  // --- 4. INTERIOR PARTITION WALLS (Wide Corridors & Unobstructed Bedroom Entrance) ---
  // Bedroom 7 East wall (x = -2.05)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 3.15, -2.05, WALL_HEIGHT / 2, -3.42, mats.wallMain);
  // Bedroom 7 South wall (wide unobstructed doorway at x: -3.02..-2.08)
  addBox(villaGroup, 1.98, WALL_HEIGHT, 0.14, -4.01, WALL_HEIGHT / 2, -1.85, mats.wallMain);
  addBox(villaGroup, 0.94, 0.95, 0.14, -2.55, WALL_HEIGHT - 0.475, -1.85, mats.wallMain);

  // Atrium 5 West glass wall (x = -0.75, wide sliding doorway z: -4.60..-3.50)
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.4, -0.75, WALL_HEIGHT / 2, -4.8, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.3, -0.75, WALL_HEIGHT / 2, -3.35, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, 0.95, 1.1, -0.75, WALL_HEIGHT - 0.475, -4.05, mats.glassClear, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -0.75, WALL_HEIGHT / 2, -4.6, mats.darkSteel, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -0.75, WALL_HEIGHT / 2, -3.5, mats.darkSteel, false, false);

  // Atrium 5 South frosted divider to Full Bath 8 (z = -3.20)
  addBox(villaGroup, 1.9, 1.35, 0.14, 0.2, 0.675, -3.2, mats.wallMain);
  addBox(villaGroup, 1.9, 1.9, 0.08, 0.2, 2.3, -3.2, mats.glassFrosted, false, false);

  // Core East Wall (separating Kitchen 4 from Atrium 5, Bath 8, WC 6)
  addBox(villaGroup, 0.08, WALL_HEIGHT, 1.8, 1.15, WALL_HEIGHT / 2, -4.1, mats.glassClear, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, 1.15, WALL_HEIGHT / 2, -3.2, mats.darkSteel, false, false);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 2.55, 1.15, WALL_HEIGHT / 2, -1.925, mats.wallMain);

  // Bath 8 West wall (x = -0.75, wide doorway z: -3.02..-2.08)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.18, -0.75, WALL_HEIGHT / 2, -3.11, mats.wallMain);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.23, -0.75, WALL_HEIGHT / 2, -1.965, mats.wallMain);
  addBox(villaGroup, 0.14, 0.95, 0.94, -0.75, WALL_HEIGHT - 0.475, -2.55, mats.wallMain);

  // Bath 8 / WC 6 shared wall (z = -1.85)
  addBox(villaGroup, 1.9, WALL_HEIGHT, 0.14, 0.2, WALL_HEIGHT / 2, -1.85, mats.wallMain);

  // WC 6 North wall (outer door x: -1.38..-0.48, right post x: -0.48..-0.15)
  addBox(villaGroup, 0.33, WALL_HEIGHT, 0.14, -0.315, WALL_HEIGHT / 2, -1.85, mats.wallMain);
  addBox(villaGroup, 0.9, 0.95, 0.14, -0.93, WALL_HEIGHT - 0.475, -1.85, mats.wallMain);

  // WC 6 West & South walls
  addBox(villaGroup, 0.14, WALL_HEIGHT, 1.2, -1.45, WALL_HEIGHT / 2, -1.25, mats.wallMain);
  addBox(villaGroup, 2.6, WALL_HEIGHT, 0.14, -0.15, WALL_HEIGHT / 2, -0.68, mats.wallMain);

  // WC 6 Inner partition (x = -0.15, doorway z: -1.68..-0.85)
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.17, -0.15, WALL_HEIGHT / 2, -1.765, mats.wallMain);
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.2, -0.15, WALL_HEIGHT / 2, -0.75, mats.wallMain);
  addBox(villaGroup, 0.12, 0.95, 0.83, -0.15, WALL_HEIGHT - 0.475, -1.265, mats.wallMain);

  // --- 5. DECORATIVE WOOD SCREEN ("دید کور") via InstancedMesh ---
  // Aligned neatly west of Bedroom 7 door (x = -3.08) so hallway entry is 1.63m wide!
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

  // --- 6. INTERACTIVE DOORS (wide apertures & brass lever handles) ---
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

    const worldPos = new THREE.Vector3(hingeX, 1.1, hingeZ);
    worldPos.x += Math.cos(-baseRotY) * (width * 0.5);
    worldPos.z += Math.sin(-baseRotY) * (width * 0.5);

    interactables.push({
      id: doorId,
      label,
      actionVerb: 'Open / Close',
      roomId,
      mesh: leaf,
      worldPos,
      radius: 1.95,
      onInteract: () => {
        doorState.isOpen = !doorState.isOpen;
        doorState.targetValue = doorState.isOpen ? baseRotY + openAngle : baseRotY;
        openDoorMap[doorId] = doorState.isOpen;
        villaAudio.playDoor(doorState.isOpen);
        onDoorToggle?.(doorId, doorState.isOpen);
        return `${label} ${doorState.isOpen ? 'opened' : 'closed'}`;
      },
    });
  };

  // Front Entrance Door (1.06m leaf)
  createHingedDoor('front_door', 'Front Entrance Door', 'lobby', -4.56, 4.95, 1.06, 2.26, 0, Math.PI * 0.48, mats.darkWalnut);
  // Bedroom Door (0.90m leaf, unobstructed on both sides)
  createHingedDoor('bedroom_door', 'Bedroom Door', 'bedroom', -3.0, -1.85, 0.9, 2.22, 0, Math.PI * 0.48, mats.oakWood);
  // Bathroom Door (0.90m leaf)
  createHingedDoor('bathroom_door', 'Bathroom Door', 'bathroom', -0.75, -3.0, 0.9, 2.22, -Math.PI * 0.5, Math.PI * 0.48, mats.oakWood);
  // WC Anteroom Outer Door (0.86m leaf)
  createHingedDoor('wc_outer_door', 'Powder Room Door', 'wc', -1.36, -1.85, 0.86, 2.22, 0, -Math.PI * 0.46, mats.oakWood);
  // WC Inner Door (0.79m leaf)
  createHingedDoor('wc_inner_door', 'WC Stall Door', 'wc', -0.15, -1.66, 0.79, 2.22, -Math.PI * 0.5, Math.PI * 0.45, mats.oakWood);

  // Atrium Sliding Glass Door (1.08m clear width)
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
    label: 'Atrium Glass Door',
    actionVerb: 'Slide Door',
    roomId: 'atrium',
    mesh: atriumLeaf,
    worldPos: new THREE.Vector3(-0.75, 1.1, -4.05),
    radius: 1.95,
    onInteract: () => {
      atriumDoorState.isOpen = !atriumDoorState.isOpen;
      atriumDoorState.targetValue = atriumDoorState.isOpen ? -3.05 : -4.05;
      openDoorMap.atrium_door = atriumDoorState.isOpen;
      villaAudio.playDoor(atriumDoorState.isOpen);
      onDoorToggle?.('atrium_door', atriumDoorState.isOpen);
      return `Atrium Glass Door ${atriumDoorState.isOpen ? 'slid open' : 'closed'}`;
    },
  });

  // --- 7. NON-INTERACTIVE ARCHITECTURAL CURVED STAIRCASE SCULPTURE (Zone 2, Ground Floor Feature) ---
  // Purely visual feature matching the ground-floor plan; capped cleanly below single-story ceiling (y <= 3.15m).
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

  // Curved upper quarter-turn flight around pivot (-3.22, 0.25)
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
  // West roof wing (Bedroom 7 + Staircase Alcove + Lobby + West Living): x -5.1..-0.75
  addBox(roofGroup, 4.35, 0.22, 10.2, -2.925, WALL_HEIGHT + 0.11, 0, mats.roofConcrete);
  // East roof wing (Kitchen + Formal Reception + East Living): x 1.15..5.1
  addBox(roofGroup, 3.95, 0.22, 10.2, 3.125, WALL_HEIGHT + 0.11, 0, mats.roofConcrete);
  // Center roof band south of Atrium (Bath 8 + WC 6 + Center Living): x -0.75..1.15, z -3.2..5.1
  addBox(roofGroup, 1.9, 0.22, 8.3, 0.2, WALL_HEIGHT + 0.11, 0.95, mats.roofConcrete);

  // Crisp Dark Steel Fascia Trim around all 4 perimeter roof edges
  addBox(roofGroup, 10.3, 0.1, 0.08, 0, WALL_HEIGHT + 0.22, 5.14, mats.darkSteel, false, false);
  addBox(roofGroup, 10.3, 0.1, 0.08, 0, WALL_HEIGHT + 0.22, -5.14, mats.darkSteel, false, false);
  addBox(roofGroup, 0.08, 0.1, 10.3, 5.14, WALL_HEIGHT + 0.22, 0, mats.darkSteel, false, false);
  addBox(roofGroup, 0.08, 0.1, 10.3, -5.14, WALL_HEIGHT + 0.22, 0, mats.darkSteel, false, false);

  // Skylight Atrium Timber Pergola Louvers over Zone 5 (x: -0.75..1.15, z: -5.0..-3.2)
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

  return { villaGroup, roofGroup, doors, openDoorMap, disposables };
}
