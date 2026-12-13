import * as THREE from 'three';
import { MEZZANINE_Y, WALL_HEIGHT } from './floorPlan';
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
  addBox(villaGroup, 2.2, 0.02, 1.3, 0.05, 0.01, -2.5, mats.bathTile, false, true);
  addBox(villaGroup, 3.2, 0.02, 1.2, -0.45, 0.01, -1.25, mats.bathTile, false, true);
  // Atrium (Zone 5) recessed stone/pebble courtyard pad
  addBox(villaGroup, 2.15, 0.025, 1.8, 0.05, 0.012, -4.05, mats.patioStone, false, true);

  // Subtle decorative ceiling beam + "+3" formal lounge timber soffit border
  addBox(villaGroup, 0.18, 0.22, 5.5, 1.15, WALL_HEIGHT - 0.11, 2.15, mats.oakWood, true, false);

  // --- 2. STRUCTURAL COLUMNS (Matching the 8 green plan columns) ---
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
  // West Wall (continuous with small stairwell clerestory light window high up)
  addBox(villaGroup, 0.2, WALL_HEIGHT, 10.0, -5.0, WALL_HEIGHT / 2, 0, mats.wallMain);

  // East Wall (solid along kitchen & TV feature wall, with glazed window in upper dining)
  addBox(villaGroup, 0.2, WALL_HEIGHT, 6.2, 5.0, WALL_HEIGHT / 2, 1.9, mats.wallMain); // formal TV side
  addBox(villaGroup, 0.2, 1.0, 3.8, 5.0, 0.5, -3.1, mats.wallMain); // kitchen east sill
  addBox(villaGroup, 0.2, 0.85, 3.8, 5.0, WALL_HEIGHT - 0.425, -3.1, mats.wallMain); // kitchen east header
  addBox(villaGroup, 0.06, 1.4, 3.6, 5.0, 1.7, -3.1, mats.glassClear, false, false);

  // North Wall (-Z): Bedroom window (-4.2..-2.5), Atrium glass (-1.05..1.15), Kitchen window (1.5..4.6)
  addBox(villaGroup, 1.2, WALL_HEIGHT, 0.2, -4.4, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 0.95, 0.2, -2.95, 0.475, -5.0, mats.wallMain); // bedroom N sill
  addBox(villaGroup, 1.7, 0.8, 0.2, -2.95, WALL_HEIGHT - 0.4, -5.0, mats.wallMain);
  addBox(villaGroup, 1.7, 1.5, 0.06, -2.95, 1.7, -5.0, mats.glassClear, false, false);
  // Dark window frame mullions for Bedroom N window
  addBox(villaGroup, 1.72, 0.06, 0.14, -2.95, 0.97, -5.0, mats.darkSteel, false, false);
  addBox(villaGroup, 0.06, 1.5, 0.14, -2.95, 1.7, -5.0, mats.darkSteel, false, false);

  // Hallway & Atrium North glazing (x: -2.15..1.15)
  addBox(villaGroup, 1.1, WALL_HEIGHT, 0.2, -1.6, WALL_HEIGHT / 2, -5.0, mats.wallMain);
  addBox(villaGroup, 2.2, 0.35, 0.2, 0.05, 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 2.2, 0.35, 0.2, 0.05, WALL_HEIGHT - 0.175, -5.0, mats.wallAccent);
  addBox(villaGroup, 2.2, 2.55, 0.06, 0.05, 1.62, -5.0, mats.glassClear, false, false);

  // Kitchen North wall (x: 1.15..5.0)
  addBox(villaGroup, 3.85, 1.05, 0.2, 3.07, 0.525, -5.0, mats.wallMain);
  addBox(villaGroup, 3.85, 0.85, 0.2, 3.07, WALL_HEIGHT - 0.425, -5.0, mats.wallMain);
  addBox(villaGroup, 3.65, 1.35, 0.06, 3.07, 1.72, -5.0, mats.glassClear, false, false);

  // South Wall (+Z): Main Entrance Doorway (x: -4.55..-3.55) + Panoramic Villa Windows!
  addBox(villaGroup, 0.55, WALL_HEIGHT, 0.2, -4.82, WALL_HEIGHT / 2, 5.0, mats.wallMain);
  addBox(villaGroup, 1.0, 0.95, 0.2, -4.05, WALL_HEIGHT - 0.475, 5.0, mats.wallMain); // header above front door
  // South glazing bays (Living + Formal Reception panoramic floor-to-ceiling windows)
  addBox(villaGroup, 8.55, 0.28, 0.2, 0.72, 0.14, 5.0, mats.wallAccent); // low sill
  addBox(villaGroup, 8.55, 0.48, 0.2, 0.72, WALL_HEIGHT - 0.24, 5.0, mats.wallMain); // lintel
  addBox(villaGroup, 8.4, 2.5, 0.06, 0.72, 1.52, 5.0, mats.glassClear, false, false);
  // Steel mullions along South panoramic glass
  for (const mx of [-3.48, -1.9, -0.1, 1.5, 3.2, 4.8]) {
    addBox(villaGroup, 0.07, 2.52, 0.14, mx, 1.52, 5.0, mats.darkSteel, true, false);
  }

  // --- 4. INTERIOR PARTITION WALLS ---
  // Bedroom 7 East wall
  addBox(villaGroup, 0.14, WALL_HEIGHT, 3.15, -2.15, WALL_HEIGHT / 2, -3.42, mats.wallMain);
  // Bedroom 7 South wall (doorway x: -3.05..-2.15)
  addBox(villaGroup, 1.95, WALL_HEIGHT, 0.14, -4.02, WALL_HEIGHT / 2, -1.85, mats.wallMain);
  addBox(villaGroup, 0.9, 0.95, 0.14, -2.6, WALL_HEIGHT - 0.475, -1.85, mats.wallMain);

  // Atrium 5 West glass wall (doorway z: -4.55..-3.55)
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.45, -1.05, WALL_HEIGHT / 2, -4.77, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, WALL_HEIGHT, 0.4, -1.05, WALL_HEIGHT / 2, -3.35, mats.glassClear, false, false);
  addBox(villaGroup, 0.08, 0.95, 1.0, -1.05, WALL_HEIGHT - 0.475, -4.05, mats.glassClear, false, false);
  // Atrium aluminum frames
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -1.05, WALL_HEIGHT / 2, -4.55, mats.darkSteel, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, -1.05, WALL_HEIGHT / 2, -3.55, mats.darkSteel, false, false);

  // Atrium 5 South glass/frosted divider to Full Bath 8
  addBox(villaGroup, 2.2, 1.35, 0.14, 0.05, 0.675, -3.15, mats.wallMain);
  addBox(villaGroup, 2.2, 1.9, 0.08, 0.05, 2.3, -3.15, mats.glassFrosted, false, false);

  // Core East Wall (separating Kitchen 4 from Atrium 5, Bath 8, WC 6)
  // Atrium portion is glass! Bath/WC portion is solid wall.
  addBox(villaGroup, 0.08, WALL_HEIGHT, 1.85, 1.15, WALL_HEIGHT / 2, -4.07, mats.glassClear, false, false);
  addBox(villaGroup, 0.1, WALL_HEIGHT, 0.06, 1.15, WALL_HEIGHT / 2, -3.15, mats.darkSteel, false, false);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 2.5, 1.15, WALL_HEIGHT / 2, -1.9, mats.wallMain);

  // Bath 8 West wall (doorway z: -2.95..-2.15)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.2, -1.05, WALL_HEIGHT / 2, -3.05, mats.wallMain);
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.3, -1.05, WALL_HEIGHT / 2, -2.0, mats.wallMain);
  addBox(villaGroup, 0.14, 0.95, 0.8, -1.05, WALL_HEIGHT - 0.475, -2.55, mats.wallMain);

  // Bath 8 / WC 6 shared wall
  addBox(villaGroup, 2.2, WALL_HEIGHT, 0.14, 0.05, WALL_HEIGHT / 2, -1.85, mats.wallMain);

  // WC 6 North wall (outer door x: -1.95..-1.15)
  addBox(villaGroup, 0.14, WALL_HEIGHT, 0.14, -2.02, WALL_HEIGHT / 2, -1.85, mats.wallMain);
  addBox(villaGroup, 0.85, 0.95, 0.14, -1.55, WALL_HEIGHT - 0.475, -1.85, mats.wallMain);

  // WC 6 West & South walls
  addBox(villaGroup, 0.14, WALL_HEIGHT, 1.2, -2.05, WALL_HEIGHT / 2, -1.25, mats.wallMain);
  addBox(villaGroup, 3.2, WALL_HEIGHT, 0.14, -0.45, WALL_HEIGHT / 2, -0.68, mats.wallMain);

  // WC 6 Inner partition (doorway z: -1.65..-0.90)
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.22, -0.65, WALL_HEIGHT / 2, -1.74, mats.wallMain);
  addBox(villaGroup, 0.12, WALL_HEIGHT, 0.25, -0.65, WALL_HEIGHT / 2, -0.78, mats.wallMain);
  addBox(villaGroup, 0.12, 0.95, 0.75, -0.65, WALL_HEIGHT - 0.475, -1.27, mats.wallMain);

  // --- 5. DECORATIVE WOOD SCREEN ("دید کور") via InstancedMesh ---
  const slatCount = 10;
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.85, 0.07));
  const slatInst = new THREE.InstancedMesh(slatGeo, mats.oakWood, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    dummy.position.set(-2.38, 1.425, -1.6 + i * 0.105);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.computeBoundingSphere();
  slatInst.castShadow = true;
  slatInst.receiveShadow = true;
  villaGroup.add(slatInst);

  // --- 6. INTERACTIVE DOORS (with brass handles & jambs) ---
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
    // Brass lever handles on both sides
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
    // Offset slightly toward door center
    worldPos.x += Math.cos(-baseRotY) * (width * 0.5);
    worldPos.z += Math.sin(-baseRotY) * (width * 0.5);

    interactables.push({
      id: doorId,
      label,
      actionVerb: 'Open / Close',
      roomId,
      mesh: leaf,
      worldPos,
      radius: 1.75,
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

  // Front Entrance Door (swings inward North-East)
  createHingedDoor('front_door', 'Front Entrance Door', 'lobby', -4.53, 4.95, 0.96, 2.26, 0, Math.PI * 0.48, mats.darkWalnut);
  // Bedroom Door
  createHingedDoor('bedroom_door', 'Bedroom Door', 'bedroom', -3.03, -1.85, 0.86, 2.22, 0, Math.PI * 0.48, mats.oakWood);
  // Bathroom Door (swings West-to-East inward)
  createHingedDoor('bathroom_door', 'Bathroom Door', 'bathroom', -1.05, -2.93, 0.78, 2.22, -Math.PI * 0.5, Math.PI * 0.48, mats.oakWood);
  // WC Anteroom Outer Door
  createHingedDoor('wc_outer_door', 'Powder Room Door', 'wc', -1.92, -1.85, 0.78, 2.22, 0, -Math.PI * 0.46, mats.oakWood);
  // WC Inner Door
  createHingedDoor('wc_inner_door', 'WC Stall Door', 'wc', -0.65, -1.62, 0.72, 2.22, -Math.PI * 0.5, Math.PI * 0.45, mats.oakWood);

  // Atrium Sliding Glass Door
  const atriumPivot = new THREE.Group();
  atriumPivot.position.set(-1.05, 0, -4.05);
  const atriumLeaf = addBox(atriumPivot, 0.05, 2.25, 0.98, 0, 1.125, 0, mats.glassClear, false, false);
  addBox(atriumPivot, 0.07, 2.25, 0.06, 0, 1.125, 0.46, mats.darkSteel, false, false);
  addBox(atriumPivot, 0.07, 2.25, 0.06, 0, 1.125, -0.46, mats.darkSteel, false, false);
  addBox(atriumPivot, 0.09, 0.25, 0.04, 0, 1.05, 0.36, mats.brassMetal, false, false);
  villaGroup.add(atriumPivot);
  const atriumDoorState: DoorAnimationState = {
    doorId: 'atrium_door',
    pivot: atriumPivot,
    isOpen: false,
    currentValue: -4.05,
    targetValue: -4.05,
    mode: 'slide',
    slideDistance: 0.92,
  };
  doors.push(atriumDoorState);
  interactables.push({
    id: 'atrium_door',
    label: 'Atrium Glass Door',
    actionVerb: 'Slide Door',
    roomId: 'atrium',
    mesh: atriumLeaf,
    worldPos: new THREE.Vector3(-1.05, 1.1, -4.05),
    radius: 1.75,
    onInteract: () => {
      atriumDoorState.isOpen = !atriumDoorState.isOpen;
      atriumDoorState.targetValue = atriumDoorState.isOpen ? -3.15 : -4.05;
      openDoorMap.atrium_door = atriumDoorState.isOpen;
      villaAudio.playDoor(atriumDoorState.isOpen);
      onDoorToggle?.('atrium_door', atriumDoorState.isOpen);
      return `Atrium Glass Door ${atriumDoorState.isOpen ? 'slid open' : 'closed'}`;
    },
  });

  // --- 7. CURVED DUPLEX STAIRCASE (Zone 2) & UPPER MEZZANINE GALLERY ---
  const stairGroup = new THREE.Group();
  const straightSteps = 8;
  const straightRise = (MEZZANINE_Y * 0.52) / straightSteps;
  const straightRun = (2.65 - 0.2) / straightSteps;

  const balusterPositions: Array<[number, number, number]> = [];

  for (let i = 0; i < straightSteps; i++) {
    const sy = (i + 0.5) * straightRise;
    const sz = 2.65 - (i + 0.5) * straightRun;
    addBox(stairGroup, 1.48, 0.075, straightRun + 0.03, -4.1, sy, sz, mats.oakWood, true, true);
    // Riser plate
    addBox(stairGroup, 1.42, straightRise, 0.04, -4.1, sy - straightRise * 0.45, sz + straightRun * 0.42, mats.wallMain, false, true);
    balusterPositions.push([-3.38, sy + 0.45, sz]);
  }

  // Curved upper flight around pivot (-2.95, 0.20)
  const curveSteps = 8;
  const curveBaseY = MEZZANINE_Y * 0.52;
  const curveRise = (MEZZANINE_Y * 0.48) / curveSteps;
  const pivotX = -2.95;
  const pivotZ = 0.2;
  const railPoints: THREE.Vector3[] = [
    new THREE.Vector3(-3.38, 0.92, 2.55),
    new THREE.Vector3(-3.38, curveBaseY + 0.9, 0.25),
  ];

  for (let i = 0; i < curveSteps; i++) {
    const t = (i + 0.5) / curveSteps;
    const angle = t * (Math.PI * 0.5); // 0 (West) -> PI/2 (North)
    const midR = 1.15;
    const tx = pivotX - Math.cos(angle) * midR;
    const tz = pivotZ - Math.sin(angle) * midR;
    const ty = curveBaseY + (i + 0.5) * curveRise;

    const treadGeo = trackGeo(new THREE.BoxGeometry(1.48, 0.075, 0.36));
    const tread = new THREE.Mesh(treadGeo, mats.oakWood);
    tread.position.set(tx, ty, tz);
    tread.rotation.y = -angle;
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);

    // Inner & outer handrail curve points
    const innerR = 0.44;
    const bx = pivotX - Math.cos(angle) * innerR;
    const bz = pivotZ - Math.sin(angle) * innerR;
    balusterPositions.push([bx, ty + 0.42, bz]);
    railPoints.push(new THREE.Vector3(bx, ty + 0.9, bz));
  }

  // Instanced brass balusters (0.84m height terminates cleanly inside underside of handrail)
  const balGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 8));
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

  // Sweeping Handrail Tube
  railPoints.push(new THREE.Vector3(-2.45, MEZZANINE_Y + 0.9, -0.35));
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const railGeo = trackGeo(new THREE.TubeGeometry(railCurve, 36, 0.034, 8, false));
  const railMesh = new THREE.Mesh(railGeo, mats.darkWalnut);
  railMesh.castShadow = true;
  stairGroup.add(railMesh);
  villaGroup.add(stairGroup);

  // --- 8. UPPER MEZZANINE GALLERY LOFT (y = MEZZANINE_Y) ---
  // Main loft platform + clean plaster underside soffit (prevents upside-down wood planks)
  addBox(villaGroup, 3.45, 0.14, 4.25, -3.15, MEZZANINE_Y - 0.07, 0.55, mats.floorMain, true, true);
  addBox(villaGroup, 3.45, 0.04, 4.25, -3.15, MEZZANINE_Y - 0.16, 0.55, mats.wallMain, false, true);
  // Glass & oak gallery railing along East edge (x = -1.45) and South edge (z = 2.65)
  addBox(villaGroup, 0.04, 0.92, 4.2, -1.45, MEZZANINE_Y + 0.46, 0.55, mats.glassClear, false, false);
  addBox(villaGroup, 0.06, 0.05, 4.24, -1.45, MEZZANINE_Y + 0.94, 0.55, mats.darkWalnut, true, false);
  addBox(villaGroup, 3.42, 0.92, 0.04, -3.15, MEZZANINE_Y + 0.46, 2.65, mats.glassClear, false, false);
  addBox(villaGroup, 3.44, 0.05, 0.06, -3.15, MEZZANINE_Y + 0.94, 2.65, mats.darkWalnut, true, false);

  // --- 9. ROOF & SKYLIGHT ATRIUM PERGOLA (Cutaway toggleable!) ---
  // North roof over Bedroom/Bath/Kitchen (with cutout directly above Zone 5 Atrium!)
  addBox(roofGroup, 4.0, 0.22, 4.4, -3.1, WALL_HEIGHT + 0.11, -3.0, mats.roofConcrete);
  addBox(roofGroup, 4.1, 0.22, 4.4, 3.15, WALL_HEIGHT + 0.11, -3.0, mats.roofConcrete);
  // Central roof band over Bath 8 & WC 6 (south of Atrium)
  addBox(roofGroup, 2.3, 0.22, 2.6, 0.05, WALL_HEIGHT + 0.11, -1.9, mats.roofConcrete);
  // Double-height / Living & Formal South roof slab + dark steel fascia trim
  addBox(roofGroup, 6.7, 0.22, 6.0, 1.85, WALL_HEIGHT + 0.11, 2.2, mats.roofConcrete);
  addBox(roofGroup, 10.3, 0.1, 0.08, 0, WALL_HEIGHT + 0.22, 5.14, mats.darkSteel, false, false);
  addBox(roofGroup, 0.08, 0.1, 10.3, 5.14, WALL_HEIGHT + 0.22, 0, mats.darkSteel, false, false);
  // High roof over Mezzanine Loft (y = 5.45) + West clerestory wall
  addBox(roofGroup, 3.8, 0.24, 4.6, -3.25, 5.55, 0.55, mats.roofConcrete);
  addBox(roofGroup, 3.84, 0.1, 4.64, -3.25, 5.66, 0.55, mats.darkSteel, false, false);
  addBox(roofGroup, 0.2, 2.3, 4.6, -5.0, 4.4, 0.55, mats.wallMain);
  addBox(roofGroup, 3.6, 2.3, 0.2, -3.2, 4.4, -1.65, mats.wallMain);
  // Clerestory east glass above mezzanine
  addBox(roofGroup, 0.08, 2.2, 4.3, -1.45, 4.4, 0.55, mats.glassClear, false, false);
  addBox(roofGroup, 3.5, 2.2, 0.08, -3.2, 4.4, 2.75, mats.glassClear, false, false);

  // Skylight Atrium Timber Pergola Louvers over Zone 5
  const louverGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.06));
  const louverInst = new THREE.InstancedMesh(louverGeo, mats.oakWood, 8);
  for (let i = 0; i < 8; i++) {
    dummy.position.set(0.05, WALL_HEIGHT + 0.08, -4.9 + i * 0.25);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    louverInst.setMatrixAt(i, dummy.matrix);
  }
  louverInst.computeBoundingSphere();
  louverInst.castShadow = true;
  roofGroup.add(louverInst);
  // Glass skylight pane above pergola
  addBox(roofGroup, 2.25, 0.04, 1.9, 0.05, WALL_HEIGHT + 0.17, -4.05, mats.glassClear, false, false);

  villaGroup.add(roofGroup);

  return { villaGroup, roofGroup, doors, openDoorMap, disposables };
}
