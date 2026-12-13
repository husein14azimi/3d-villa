export type RoomId =
  | 'lobby'
  | 'stairs'
  | 'living'
  | 'formal'
  | 'kitchen'
  | 'atrium'
  | 'wc'
  | 'bedroom'
  | 'bathroom'
  | 'garden';

export interface RoomDefinition {
  id: RoomId;
  code: string;
  name: string;
  persianName: string;
  areaSqm: number;
  description: string;
  spawn: { x: number; y: number; z: number; yaw: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  mapRect: { x: number; y: number; w: number; h: number }; // percentage 0..100 on 10x10 plan
  accentColor: string;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  doorId?: string; // If linked to an interactive door, collider disables when door is open
}

export interface GoldenKeySpec {
  id: string;
  roomId: RoomId;
  title: string;
  hint: string;
  x: number;
  y: number;
  z: number;
}

export interface SecretSpec {
  id: string;
  roomId: RoomId;
  title: string;
}

export const VILLA_SIZE = 10;
export const VILLA_HALF = 5;
export const WALL_HEIGHT = 3.25;
export const PLAYER_EYE_HEIGHT = 1.62;
export const PLAYER_RADIUS = 0.22;

export const ROOMS: RoomDefinition[] = [
  {
    id: 'lobby',
    code: '1',
    name: 'Entrance Lobby',
    persianName: 'لابی ورودی',
    areaSqm: 2.5,
    description: 'Sunlit south-west foyer with oak front door and smart keypad.',
    spawn: { x: -3.95, y: 0, z: 3.9, yaw: -Math.PI * 0.22 },
    bounds: { minX: -5.0, maxX: -3.05, minZ: 2.95, maxZ: 5.0 },
    mapRect: { x: 0, y: 78, w: 19, h: 22 },
    accentColor: '#d97706',
  },
  {
    id: 'stairs',
    code: '2',
    name: 'Curved Staircase Alcove',
    persianName: 'پله دوبلکس',
    areaSqm: 8.0,
    description: 'Architectural sweeping oak staircase sculpture along the western wall.',
    spawn: { x: -3.95, y: 0, z: 2.55, yaw: 0 },
    bounds: { minX: -5.0, maxX: -3.05, minZ: -1.65, maxZ: 2.95 },
    mapRect: { x: 0, y: 34, w: 28, h: 44 },
    accentColor: '#b45309',
  },
  {
    id: 'living',
    code: '3',
    name: 'Main Living Hall',
    persianName: 'نشیمن',
    areaSqm: 27.0,
    description: 'Conversation lounge with Persian rug, backgammon table, and vinyl turntable.',
    spawn: { x: -1.05, y: 0, z: 4.25, yaw: 0 },
    bounds: { minX: -3.05, maxX: 1.15, minZ: -0.65, maxZ: 5.0 },
    mapRect: { x: 19, y: 44, w: 42, h: 56 },
    accentColor: '#0f766e',
  },
  {
    id: 'formal',
    code: '+3',
    name: 'Formal Reception',
    persianName: 'پذیرایی',
    areaSqm: 20.0,
    description: 'East reception salon with panoramic south glazing and 65" interactive Smart TV.',
    spawn: { x: 2.35, y: 0, z: 1.25, yaw: -Math.PI * 0.35 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -0.65, maxZ: 5.0 },
    mapRect: { x: 61, y: 44, w: 39, h: 56 },
    accentColor: '#0369a1',
  },
  {
    id: 'kitchen',
    code: '4',
    name: 'Kitchen & Dining',
    persianName: 'آشپزخانه',
    areaSqm: 14.5,
    description: 'Chef kitchen with 4-burner gas range, espresso bar, refrigerator, and peninsula dining.',
    spawn: { x: 2.65, y: 0, z: -3.0, yaw: -0.25 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -5.0, maxZ: -0.65 },
    mapRect: { x: 61, y: 0, w: 39, h: 44 },
    accentColor: '#be123c',
  },
  {
    id: 'atrium',
    code: '5',
    name: 'Skylight Atrium',
    persianName: 'نورگیر',
    areaSqm: 3.0,
    description: 'Glass-walled indoor courtyard with olive tree, fluttering butterflies, and fountain.',
    spawn: { x: -0.28, y: 0, z: -3.72, yaw: -Math.PI * 0.25 },
    bounds: { minX: -0.75, maxX: 1.15, minZ: -5.0, maxZ: -3.2 },
    mapRect: { x: 41, y: 0, w: 20, h: 19 },
    accentColor: '#15803d',
  },
  {
    id: 'wc',
    code: '6',
    name: 'Powder Room & WC',
    persianName: 'توالت و روشویی',
    areaSqm: 3.0,
    description: 'Tiled vanity anteroom leading to dual Western and Persian sanitary suite.',
    spawn: { x: -0.82, y: 0, z: -1.25, yaw: -Math.PI * 0.5 },
    bounds: { minX: -1.45, maxX: 1.15, minZ: -1.85, maxZ: -0.65 },
    mapRect: { x: 35, y: 31, w: 26, h: 13 },
    accentColor: '#6d28d9',
  },
  {
    id: 'bedroom',
    code: '7',
    name: 'Guest Bedroom',
    persianName: 'خواب میهمان',
    areaSqm: 11.0,
    description: 'Serene north-west suite with tufted double bed, reading lamps, and oak wardrobe.',
    spawn: { x: -2.6, y: 0, z: -2.75, yaw: Math.PI * 0.25 },
    bounds: { minX: -5.0, maxX: -2.05, minZ: -5.0, maxZ: -1.85 },
    mapRect: { x: 0, y: 0, w: 29, h: 31 },
    accentColor: '#4338ca',
  },
  {
    id: 'bathroom',
    code: '8',
    name: 'Full Bathroom',
    persianName: 'سرویس',
    areaSqm: 2.6,
    description: 'Glass-enclosed rain shower, floating vanity, and backlit circular mirror.',
    spawn: { x: -0.15, y: 0, z: -2.55, yaw: -Math.PI * 0.4 },
    bounds: { minX: -0.75, maxX: 1.15, minZ: -3.2, maxZ: -1.85 },
    mapRect: { x: 41, y: 19, w: 20, h: 12 },
    accentColor: '#0284c7',
  },
  {
    id: 'garden',
    code: 'G',
    name: 'Courtyard & Pool Patio',
    persianName: 'حیاط و استخر',
    areaSqm: 96.0,
    description: 'Mediterranean courtyard garden with reflecting pool, cypress trees, loungers, and BBQ grill.',
    spawn: { x: -4.0, y: 0, z: 7.4, yaw: 0 },
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    mapRect: { x: 0, y: 100, w: 100, h: 14 },
    accentColor: '#059669',
  },
];

export const DISCOVERABLE_GROUND_ROOMS: RoomId[] = [
  'lobby',
  'stairs',
  'living',
  'formal',
  'kitchen',
  'atrium',
  'wc',
  'bedroom',
  'bathroom',
];

export const GOLDEN_KEYS: GoldenKeySpec[] = [
  { id: 'key_lobby', roomId: 'lobby', title: 'Threshold Key', hint: 'Near the foyer console by the entrance door.', x: -4.45, y: 1.05, z: 3.35 },
  { id: 'key_stairs', roomId: 'stairs', title: 'Staircase Alcove Key', hint: 'At the foot of the decorative curved oak staircase.', x: -4.05, y: 0.98, z: 2.58 },
  { id: 'key_living', roomId: 'living', title: 'Hearth Key', hint: 'Resting beside the living room vinyl record console.', x: -2.65, y: 0.98, z: 3.95 },
  { id: 'key_formal', roomId: 'formal', title: 'Salon Key', hint: 'In front of the panoramic south terrace window.', x: 4.15, y: 0.95, z: 4.15 },
  { id: 'key_kitchen', roomId: 'kitchen', title: 'Espresso Key', hint: 'On the marble kitchen breakfast bar.', x: 3.55, y: 1.15, z: -1.85 },
  { id: 'key_atrium', roomId: 'atrium', title: 'Olive Grove Key', hint: 'Inside the sunlit glass atrium beside the fountain.', x: 0.58, y: 0.95, z: -4.35 },
  { id: 'key_bedroom', roomId: 'bedroom', title: 'Dreamer Key', hint: 'On the north-west bedroom nightstand.', x: -4.45, y: 0.85, z: -4.55 },
  { id: 'key_bathroom', roomId: 'bathroom', title: 'Raindrop Key', hint: 'Tucked on the bathroom vanity counter.', x: -0.35, y: 1.05, z: -2.1 },
  { id: 'key_wc', roomId: 'wc', title: 'Mosaic Key', hint: 'In the guest powder room anteroom.', x: -0.85, y: 1.05, z: -1.52 },
  { id: 'key_garden', roomId: 'garden', title: 'Poolside Key', hint: 'Outside on the south-east pool patio deck.', x: 6.4, y: 0.95, z: 2.2 },
];

export const VILLA_SECRETS: SecretSpec[] = [
  { id: 'tv_channel', roomId: 'formal', title: 'Switch Smart TV Channel' },
  { id: 'vinyl_play', roomId: 'living', title: 'Spin the Vinyl Turntable' },
  { id: 'dice_roll', roomId: 'living', title: 'Roll Backgammon Dice' },
  { id: 'stove_ignite', roomId: 'kitchen', title: 'Ignite the Gas Range' },
  { id: 'espresso_brew', roomId: 'kitchen', title: 'Brew Fresh Espresso' },
  { id: 'fridge_open', roomId: 'kitchen', title: 'Peek Inside the Fridge' },
  { id: 'atrium_fountain', roomId: 'atrium', title: 'Activate Atrium Fountain' },
  { id: 'shower_toggle', roomId: 'bathroom', title: 'Run the Rain Shower' },
];

/**
 * Static AABB colliders for walls, the non-walkable staircase sculpture, and major solid furniture.
 * All doorways & interior hallways provide wide (>= 0.95m - 1.6m) unobstructed clearances.
 */
export function buildVillaColliders(): ColliderBox[] {
  const c: ColliderBox[] = [];
  const add = (
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY = 0,
    maxY = WALL_HEIGHT,
    doorId?: string
  ) => {
    c.push({ id, minX, maxX, minZ, maxZ, minY, maxY, doorId });
  };

  // --- EXTERIOR WALLS (10x10m perimeter at +-4.9 to +-5.1) ---
  add('ext_north', -5.1, 5.1, -5.1, -4.85);
  add('ext_west', -5.1, -4.85, -5.1, 5.1);
  add('ext_east', 4.85, 5.1, -5.1, 5.1);
  // South wall (split around wide Front Entrance Doorway x: -4.58..-3.48 -> 1.10m clear)
  add('ext_south_w', -5.1, -4.58, 4.85, 5.1);
  add('ext_south_main', -3.48, 5.1, 4.85, 5.1);
  add('door_front', -4.58, -3.48, 4.85, 5.1, 0, 2.3, 'front_door');

  // --- INTERIOR WALLS (Wide Hallways & Unobstructed Bedroom Entrance) ---
  // Bedroom 7 South wall: x -5.0..-2.05, wide unobstructed doorway at x: -3.02..-2.08 (0.94m clear)
  add('bed_south_w', -5.0, -3.02, -1.92, -1.78);
  add('door_bedroom', -3.02, -2.08, -1.92, -1.78, 0, 2.3, 'bedroom_door');
  // Bedroom 7 East wall: x -2.12..-1.98, z -5.0..-1.85 (leaves 1.23m wide corridor to Atrium/Bath!)
  add('bed_east', -2.12, -1.98, -5.0, -1.85);

  // Atrium 5 West glass wall: x -0.82..-0.68, z -5.0..-3.20 with wide sliding door z: -4.60..-3.50 (1.10m clear)
  add('atrium_west_n', -0.82, -0.68, -5.0, -4.6);
  add('atrium_west_s', -0.82, -0.68, -3.5, -3.2);
  add('door_atrium', -0.82, -0.68, -4.6, -3.5, 0, 2.3, 'atrium_door');
  // Atrium 5 South wall (shared with Bath 8): z -3.27..-3.13, x -0.75..1.15
  add('atrium_south', -0.75, 1.15, -3.27, -3.13);
  // Core East Wall (Atrium 5 + Bath 8 + WC 6 shared with Kitchen 4): x 1.08..1.22, z -5.0..-0.65
  add('core_east_wall', 1.08, 1.22, -5.0, -0.65);

  // Bath 8 West wall: x -0.82..-0.68, z -3.20..-1.85 with wide doorway z: -3.02..-2.08 (0.94m clear)
  add('bath_west_n', -0.82, -0.68, -3.2, -3.02);
  add('bath_west_s', -0.82, -0.68, -2.08, -1.85);
  add('door_bathroom', -0.82, -0.68, -3.02, -2.08, 0, 2.3, 'bathroom_door');
  // Bath 8 South wall (shared with WC 6): z -1.92..-1.78, x -0.75..1.15
  add('bath_south', -0.75, 1.15, -1.92, -1.78);

  // WC 6 North wall (anteroom entry from central corridor at x: -1.38..-0.48 -> 0.90m clear)
  //Note: x = -2.05..-1.45 is completely open North-South corridor straight to Bedroom Door & Atrium!
  add('wc_north_e', -0.48, -0.15, -1.92, -1.78);
  add('door_wc_outer', -1.38, -0.48, -1.92, -1.78, 0, 2.3, 'wc_outer_door');
  // WC 6 West wall: x -1.52..-1.38, z -1.85..-0.65
  add('wc_west', -1.52, -1.38, -1.85, -0.65);
  // WC 6 South wall: z -0.75..-0.60, x -1.45..1.15
  add('wc_south', -1.45, 1.15, -0.75, -0.6);
  // WC 6 Inner partition (x -0.22..-0.08, doorway z: -1.68..-0.85 -> 0.83m clear)
  add('wc_inner_n', -0.22, -0.08, -1.85, -1.68);
  add('wc_inner_s', -0.22, -0.08, -0.85, -0.65);
  add('door_wc_inner', -0.22, -0.08, -1.68, -0.85, 0, 2.3, 'wc_inner_door');

  // Non-interactive Decorative Curved Staircase Body (Zone 2) + Wood Screen ("دید کور")
  // Positioned strictly west of x = -3.08 so the 1.63m corridor to Bedroom 7 & Atrium is wide open!
  add('stairs_sculpture', -5.0, -3.14, -1.7, 2.25, 0, WALL_HEIGHT);
  add('decor_screen', -3.16, -3.02, -1.65, -0.62, 0, 2.75);

  // --- MAJOR SOLID FURNITURE COLLIDERS (generous >= 1.0m walking lanes!) ---
  // Bedroom double bed (tucked west) & wardrobe (clear of bedroom doorway)
  add('bed_body', -4.85, -3.22, -4.45, -3.05, 0, 0.9);
  add('bed_wardrobe', -4.85, -3.38, -2.4, -1.92, 0, 2.2);

  // Living coffee table + sofas (shifted slightly east & compact for wide perimeter lanes!)
  add('living_table', -1.42, -0.68, 1.62, 2.58, 0, 0.6);
  add('living_sofa_l', -2.35, -1.72, 1.25, 2.95, 0, 0.85);
  add('living_sofa_r', -0.38, 0.25, 1.25, 2.95, 0, 0.85);
  add('living_armchair_nw', -1.68, -1.1, 0.45, 1.0, 0, 0.85);
  add('living_armchair_ne', -1.0, -0.42, 0.45, 1.0, 0, 0.85);
  add('living_armchair_sw', -1.68, -1.1, 3.2, 3.75, 0, 0.85);
  add('living_armchair_se', -1.0, -0.42, 3.2, 3.75, 0, 0.85);

  // Formal Reception (+3) coffee table + sofas (1.10m central avenue from Living Hall!)
  add('formal_table', 2.75, 3.45, 1.62, 2.58, 0, 0.6);
  add('formal_sofa_l', 1.38, 1.98, 1.25, 2.95, 0, 0.85);
  add('formal_armchair_nw', 2.45, 3.03, 0.45, 1.0, 0, 0.85);
  add('formal_armchair_ne', 3.17, 3.75, 0.45, 1.0, 0, 0.85);
  add('formal_armchair_sw', 2.45, 3.03, 3.2, 3.75, 0, 0.85);
  add('formal_armchair_se', 3.17, 3.75, 3.2, 3.75, 0, 0.85);
  add('tv_console', 4.48, 4.88, 0.95, 3.25, 0, 0.9);

  // Kitchen counters, fridge & peninsula (wide 1.13m entrance between x=1.22 and x=2.35!)
  add('kitchen_north_counter', 1.22, 4.85, -4.85, -4.22, 0, 1.0);
  add('kitchen_east_counter', 4.2, 4.85, -4.22, -2.3, 0, 2.1);
  add('kitchen_peninsula', 2.35, 4.85, -2.05, -1.05, 0, 1.0);

  // Atrium olive tree planter & stone fountain (clear 0.95m entry pad inside sliding door!)
  add('atrium_fountain', 0.35, 0.98, -4.75, -4.08, 0, 1.2);
  add('atrium_tree', -0.25, 0.25, -4.75, -4.22, 0, 2.5);

  // Garden pool basin wall/rim
  add('garden_pool_water', 6.8, 10.6, -2.0, 3.6, -0.5, 0.35);

  return c;
}

/**
 * Computes single-story floor elevation at (x, z).
 * Inside the 10x10m ground floor: 0m; outdoor courtyard lawn/patio: -0.06m.
 */
export function getFloorHeightAt(x: number, z: number): number {
  if (Math.abs(x) > 5.08 || Math.abs(z) > 5.08) {
    return -0.06;
  }
  return 0;
}

/**
 * Resolves 2D circle-vs-AABB collision with smooth wall sliding.
 */
export function resolveMovement(
  pos: { x: number; y: number; z: number },
  dx: number,
  dz: number,
  colliders: ColliderBox[],
  openDoors: Record<string, boolean>,
  radius = PLAYER_RADIUS
): { x: number; y: number; z: number } {
  const WORLD_LIMIT = 15.5;

  const collidesAt = (nx: number, ny: number, nz: number): boolean => {
    if (nx < -WORLD_LIMIT || nx > WORLD_LIMIT || nz < -WORLD_LIMIT || nz > WORLD_LIMIT) {
      return true;
    }
    const playerBottom = ny + 0.25;
    const playerTop = ny + PLAYER_EYE_HEIGHT;

    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (box.doorId && openDoors[box.doorId]) continue;
      if (playerTop <= box.minY || playerBottom >= box.maxY) continue;

      const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
      const distX = nx - closestX;
      const distZ = nz - closestZ;
      if (distX * distX + distZ * distZ < radius * radius) {
        return true;
      }
    }
    return false;
  };

  let nextX = pos.x;
  let nextZ = pos.z;

  if (!collidesAt(nextX + dx, pos.y, nextZ)) {
    nextX += dx;
  }
  if (!collidesAt(nextX, pos.y, nextZ + dz)) {
    nextZ += dz;
  }

  const nextY = getFloorHeightAt(nextX, nextZ);
  return { x: nextX, y: nextY, z: nextZ };
}

/**
 * Determines which architectural ground-floor zone the player is currently standing in.
 */
export function detectRoom(x: number, _y: number, z: number): RoomDefinition {
  // Outside the 10x10 villa walls -> garden
  if (x < -5.05 || x > 5.05 || z < -5.05 || z > 5.05) {
    return ROOMS.find((r) => r.id === 'garden')!;
  }

  // Check indoor rooms in priority order (smaller/specific rooms before larger open hall)
  const priorityOrder: RoomId[] = [
    'lobby',
    'bedroom',
    'atrium',
    'bathroom',
    'wc',
    'kitchen',
    'stairs',
    'formal',
    'living',
  ];

  for (const id of priorityOrder) {
    const room = ROOMS.find((r) => r.id === id)!;
    if (
      x >= room.bounds.minX &&
      x <= room.bounds.maxX &&
      z >= room.bounds.minZ &&
      z <= room.bounds.maxZ
    ) {
      return room;
    }
  }

  return ROOMS.find((r) => r.id === 'living')!;
}

export function calculateDiscoveryScore(
  keysCollected: number,
  roomsVisited: number,
  secretsTriggered: number
): { percentage: number; rank: string } {
  const total = GOLDEN_KEYS.length + DISCOVERABLE_GROUND_ROOMS.length + VILLA_SECRETS.length;
  const done = keysCollected + roomsVisited + secretsTriggered;
  const percentage = Math.min(100, Math.round((done / total) * 100));

  let rank = 'First-Time Guest';
  if (percentage >= 100) rank = 'Master Villa Architect';
  else if (percentage >= 75) rank = 'Interior Connoisseur';
  else if (percentage >= 45) rank = 'Curious Explorer';
  else if (percentage >= 15) rank = 'Welcome Visitor';

  return { percentage, rank };
}
