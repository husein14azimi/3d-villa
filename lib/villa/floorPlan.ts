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
  | 'mezzanine'
  | 'garden';

export interface RoomDefinition {
  id: RoomId;
  code: string;
  name: string;
  persianName: string;
  areaSqm: number;
  description: string;
  spawn: { x: number; y: number; z: number; yaw: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY?: number };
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
export const MEZZANINE_Y = 2.85;
export const PLAYER_EYE_HEIGHT = 1.62;
export const PLAYER_RADIUS = 0.27;

export const ROOMS: RoomDefinition[] = [
  {
    id: 'lobby',
    code: '1',
    name: 'Entrance Lobby',
    persianName: 'لابی ورودی',
    areaSqm: 2.5,
    description: 'Sunlit south-west foyer with oak front door and smart keypad.',
    spawn: { x: -3.95, y: 0, z: 3.9, yaw: -Math.PI * 0.22 },
    bounds: { minX: -5.0, maxX: -3.1, minZ: 2.8, maxZ: 5.0, minY: -0.2, maxY: 2.4 },
    mapRect: { x: 0, y: 78, w: 19, h: 22 },
    accentColor: '#d97706',
  },
  {
    id: 'stairs',
    code: '2',
    name: 'Curved Duplex Stairs',
    persianName: 'پله دوبلکس',
    areaSqm: 8.0,
    description: 'Sculpted sweeping oak staircase rising to the upper gallery mezzanine.',
    spawn: { x: -4.1, y: 0, z: 2.35, yaw: 0 },
    bounds: { minX: -5.0, maxX: -2.15, minZ: -1.6, maxZ: 2.8, minY: -0.2, maxY: 2.75 },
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
    spawn: { x: -1.35, y: 0, z: 3.0, yaw: 0.15 },
    bounds: { minX: -3.1, maxX: 1.15, minZ: -0.65, maxZ: 5.0, minY: -0.2, maxY: 2.6 },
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
    spawn: { x: 2.22, y: 0, z: 1.25, yaw: -Math.PI * 0.35 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -0.65, maxZ: 5.0, minY: -0.2, maxY: 2.6 },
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
    spawn: { x: 2.65, y: 0, z: -2.95, yaw: -0.25 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -5.0, maxZ: -0.65, minY: -0.2, maxY: 2.6 },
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
    spawn: { x: -0.35, y: 0, z: -3.55, yaw: -Math.PI * 0.25 },
    bounds: { minX: -1.05, maxX: 1.15, minZ: -5.0, maxZ: -3.15, minY: -0.2, maxY: 3.5 },
    mapRect: { x: 39, y: 0, w: 22, h: 19 },
    accentColor: '#15803d',
  },
  {
    id: 'wc',
    code: '6',
    name: 'Powder Room & WC',
    persianName: 'توالت و روشویی',
    areaSqm: 3.0,
    description: 'Tiled vanity anteroom leading to dual Western and Persian sanitary suite.',
    spawn: { x: -1.45, y: 0, z: -1.3, yaw: -Math.PI * 0.5 },
    bounds: { minX: -2.05, maxX: 1.15, minZ: -1.85, maxZ: -0.65, minY: -0.2, maxY: 2.6 },
    mapRect: { x: 30, y: 31, w: 31, h: 13 },
    accentColor: '#6d28d9',
  },
  {
    id: 'bedroom',
    code: '7',
    name: 'Guest Bedroom',
    persianName: 'خواب میهمان',
    areaSqm: 11.0,
    description: 'Serene north-west suite with tufted double bed, reading lamps, and oak wardrobe.',
    spawn: { x: -2.75, y: 0, z: -2.85, yaw: Math.PI * 0.25 },
    bounds: { minX: -5.0, maxX: -2.15, minZ: -5.0, maxZ: -1.85, minY: -0.2, maxY: 2.6 },
    mapRect: { x: 0, y: 0, w: 28, h: 31 },
    accentColor: '#4338ca',
  },
  {
    id: 'bathroom',
    code: '8',
    name: 'Full Bathroom',
    persianName: 'سرویس',
    areaSqm: 2.6,
    description: 'Glass-enclosed rain shower, floating vanity, and backlit circular mirror.',
    spawn: { x: -0.35, y: 0, z: -2.55, yaw: -Math.PI * 0.4 },
    bounds: { minX: -1.05, maxX: 1.15, minZ: -3.15, maxZ: -1.85, minY: -0.2, maxY: 2.6 },
    mapRect: { x: 39, y: 19, w: 22, h: 12 },
    accentColor: '#0284c7',
  },
  {
    id: 'mezzanine',
    code: 'M',
    name: 'Upper Gallery Loft',
    persianName: 'بالکن طبقه بالا',
    areaSqm: 12.0,
    description: 'Elevated mezzanine lounge overlooking the double-height living room with library & telescope.',
    spawn: { x: -3.2, y: MEZZANINE_Y, z: 0.9, yaw: -Math.PI * 0.65 },
    bounds: { minX: -4.9, maxX: -1.4, minZ: -1.5, maxZ: 2.7, minY: 2.45, maxY: 5.5 },
    mapRect: { x: 2, y: 36, w: 24, h: 36 },
    accentColor: '#ca8a04',
  },
  {
    id: 'garden',
    code: 'G',
    name: 'Courtyard & Pool Patio',
    persianName: 'حیاط و استخر',
    areaSqm: 96.0,
    description: 'Mediterranean courtyard garden with reflecting pool, cypress trees, loungers, and BBQ grill.',
    spawn: { x: -4.0, y: 0, z: 7.4, yaw: 0 },
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20, minY: -1, maxY: 10 },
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
  'mezzanine',
];

export const GOLDEN_KEYS: GoldenKeySpec[] = [
  { id: 'key_lobby', roomId: 'lobby', title: 'Threshold Key', hint: 'Near the foyer console by the entrance door.', x: -4.45, y: 1.05, z: 3.35 },
  { id: 'key_living', roomId: 'living', title: 'Hearth Key', hint: 'Resting beside the living room vinyl record console.', x: -2.85, y: 0.98, z: 3.75 },
  { id: 'key_formal', roomId: 'formal', title: 'Salon Key', hint: 'In front of the panoramic south terrace window.', x: 4.15, y: 0.95, z: 4.15 },
  { id: 'key_kitchen', roomId: 'kitchen', title: 'Espresso Key', hint: 'On the marble kitchen breakfast bar.', x: 3.35, y: 1.15, z: -1.85 },
  { id: 'key_atrium', roomId: 'atrium', title: 'Olive Grove Key', hint: 'Inside the sunlit glass atrium beside the fountain.', x: 0.55, y: 0.95, z: -4.35 },
  { id: 'key_bedroom', roomId: 'bedroom', title: 'Dreamer Key', hint: 'On the north-west bedroom nightstand.', x: -4.45, y: 0.85, z: -4.55 },
  { id: 'key_bathroom', roomId: 'bathroom', title: 'Raindrop Key', hint: 'Tucked on the bathroom vanity counter.', x: -0.75, y: 1.05, z: -2.05 },
  { id: 'key_wc', roomId: 'wc', title: 'Mosaic Key', hint: 'In the guest powder room anteroom.', x: -1.45, y: 1.05, z: -1.62 },
  { id: 'key_mezzanine', roomId: 'mezzanine', title: 'Skyline Key', hint: 'Climb the curved duplex staircase to the upper gallery!', x: -3.85, y: MEZZANINE_Y + 0.95, z: 1.65 },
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
 * Static AABB colliders for walls, railings, and major solid furniture.
 * Doorways are represented as separate gaps or dynamic `doorId` colliders.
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
  // North wall (continuous solid from -5.1 to +5.1, with window sill still blocking body)
  add('ext_north', -5.1, 5.1, -5.1, -4.85);
  // West wall
  add('ext_west', -5.1, -4.85, -5.1, 5.1);
  // East wall
  add('ext_east', 4.85, 5.1, -5.1, 5.1);
  // South wall (split around Main Entrance Doorway x: -4.55..-3.55)
  add('ext_south_w', -5.1, -4.55, 4.85, 5.1);
  add('ext_south_main', -3.55, 5.1, 4.85, 5.1);
  add('door_front', -4.55, -3.55, 4.85, 5.1, 0, 2.3, 'front_door');

  // --- INTERIOR WALLS ---
  // Bedroom 7 South wall: x -5.0..-2.15, with doorway at x: -3.05..-2.15
  add('bed_south_w', -5.0, -3.05, -1.92, -1.78);
  add('door_bedroom', -3.05, -2.15, -1.92, -1.78, 0, 2.3, 'bedroom_door');
  // Bedroom 7 East wall: x -2.22..-2.08, z -5.0..-1.85
  add('bed_east', -2.22, -2.08, -5.0, -1.85);

  // Atrium 5 West glass wall: x -1.12..-0.98, z -5.0..-3.15 with sliding door z: -4.55..-3.55
  add('atrium_west_n', -1.12, -0.98, -5.0, -4.55);
  add('atrium_west_s', -1.12, -0.98, -3.55, -3.15);
  add('door_atrium', -1.12, -0.98, -4.55, -3.55, 0, 2.3, 'atrium_door');
  // Atrium 5 South wall (shared with Bath 8): z -3.22..-3.08, x -1.05..1.15
  add('atrium_south', -1.05, 1.15, -3.22, -3.08);
  // Atrium 5 + Bath 8 + WC 6 East wall (shared with Kitchen 4): x 1.08..1.22, z -5.0..-0.65
  add('core_east_wall', 1.08, 1.22, -5.0, -0.65);

  // Bath 8 West wall: x -1.12..-0.98, z -3.15..-1.85 with doorway z: -2.95..-2.15
  add('bath_west_s', -1.12, -0.98, -2.15, -1.85);
  add('door_bathroom', -1.12, -0.98, -2.95, -2.15, 0, 2.3, 'bathroom_door');
  // Bath 8 South wall (shared with WC 6): z -1.92..-1.78, x -1.05..1.15
  add('bath_south', -1.05, 1.15, -1.92, -1.78);

  // WC 6 North wall (anteroom entry from hallway at x: -1.95..-1.15)
  add('door_wc_outer', -1.95, -1.15, -1.92, -1.78, 0, 2.3, 'wc_outer_door');
  // WC 6 West wall: x -2.12..-1.98, z -1.85..-0.65
  add('wc_west', -2.12, -1.98, -1.85, -0.65);
  // WC 6 South wall: z -0.75..-0.60, x -2.05..1.15
  add('wc_south', -2.05, 1.15, -0.75, -0.60);
  // WC 6 Inner partition (x -0.72..-0.58, doorway z: -1.65..-0.90)
  add('wc_inner_n', -0.72, -0.58, -1.85, -1.65);
  add('wc_inner_s', -0.72, -0.58, -0.90, -0.65);
  add('door_wc_inner', -0.72, -0.58, -1.65, -0.90, 0, 2.3, 'wc_inner_door');

  // Decorative wood screen ("دید کور") separating stair curve from living hall: x -2.5..-2.3, z -1.65..-0.6
  add('decor_screen', -2.52, -2.28, -1.65, -0.62, 0, 2.75);

  // --- MAJOR SOLID FURNITURE COLLIDERS (keep generous walkable paths!) ---
  // Bedroom double bed
  add('bed_body', -4.85, -3.15, -4.45, -3.05, 0, 0.9);
  // Bedroom wardrobe
  add('bed_wardrobe', -4.85, -3.35, -2.42, -1.92, 0, 2.2);

  // Living coffee table + sofas (left lounge)
  add('living_table', -1.75, -0.85, 1.55, 2.65, 0, 0.6);
  add('living_sofa_l', -2.95, -2.25, 1.15, 3.05, 0, 0.85);
  add('living_sofa_r', -0.35, 0.35, 1.15, 3.05, 0, 0.85);
  add('living_armchair_nw', -1.95, -1.3, 0.25, 0.85, 0, 0.85);
  add('living_armchair_ne', -1.25, -0.6, 0.25, 0.85, 0, 0.85);
  add('living_armchair_sw', -1.95, -1.3, 3.35, 3.95, 0, 0.85);
  add('living_armchair_se', -1.25, -0.6, 3.35, 3.95, 0, 0.85);

  // Formal Reception (+3) coffee table + sofas
  add('formal_table', 2.65, 3.55, 1.55, 2.65, 0, 0.6);
  add('formal_sofa_l', 1.25, 1.88, 1.15, 3.05, 0, 0.85);
  add('formal_armchair_nw', 2.4, 3.05, 0.25, 0.85, 0, 0.85);
  add('formal_armchair_ne', 3.15, 3.8, 0.25, 0.85, 0, 0.85);
  add('formal_armchair_sw', 2.4, 3.05, 3.35, 3.95, 0, 0.85);
  add('formal_armchair_se', 3.15, 3.8, 3.35, 3.95, 0, 0.85);
  add('tv_console', 4.45, 4.88, 0.85, 3.35, 0, 0.9);

  // Kitchen counters, fridge & peninsula
  add('kitchen_north_counter', 1.22, 4.85, -4.85, -4.22, 0, 1.0);
  add('kitchen_east_counter', 4.18, 4.85, -4.22, -2.25, 0, 2.1);
  add('kitchen_peninsula', 1.85, 4.85, -2.05, -1.05, 0, 1.0);

  // Atrium olive tree planter
  add('atrium_fountain', 0.25, 0.95, -4.75, -4.05, 0, 1.2);
  add('atrium_tree', -0.45, 0.15, -4.75, -4.15, 0, 2.5);

  // Upper Mezzanine safety balustrade (only active at y >= 2.1)
  add('mezz_rail_e', -1.52, -1.38, -0.5, 2.7, 2.4, 4.2);
  add('mezz_rail_s', -4.85, -1.4, 2.58, 2.72, 2.4, 4.2);

  // Garden pool basin wall/rim so player walks around pool deck or steps nicely
  add('garden_pool_water', 6.8, 10.6, -2.0, 3.6, -0.5, 0.35);

  return c;
}

/**
 * Computes floor elevation at (x, z) given the player's current Y,
 * allowing smooth walking up and down the curved duplex staircase (Zone 2)
 * and onto the Upper Gallery Mezzanine (y = MEZZANINE_Y).
 */
export function getFloorHeightAt(x: number, z: number, currentY: number): number {
  // Check if player is on the upper mezzanine platform
  const onMezzDeck = x >= -4.85 && x <= -1.42 && z >= -1.55 && z <= 2.68;
  // Upper landing bridge connecting curved stairs to mezzanine deck
  const onUpperBridge = x >= -2.95 && x <= -1.42 && z >= -1.55 && z <= -0.25;

  // Straight lower flight of curved stairs: x in [-4.85, -3.35], z from 2.65 down to 0.20
  if (x >= -4.85 && x <= -3.30 && z >= 0.20 && z <= 2.75) {
    // Only climb if player is below 2.1m (so walking on mezzanine directly above does not drop down!)
    if (currentY < 2.05 || z > 2.35) {
      const t = Math.max(0, Math.min(1, (2.65 - z) / (2.65 - 0.20)));
      return t * (MEZZANINE_Y * 0.52);
    }
  }

  // Curved upper quarter-turn flight: pivot at (-2.95, 0.20), outer radius ~1.9m
  const dx = x - -2.95;
  const dz = z - 0.20;
  const dist = Math.hypot(dx, dz);
  if (x <= -1.85 && z <= 0.25 && dist >= 0.35 && dist <= 2.05) {
    // Angle goes from PI (West, z=0.20, x< -2.95) clockwise to PI/2 (North, x=-2.95, z<0.20)
    // Wait in x-z plane: West is (-1, 0), North is (0, -1).
    // atan2(-dz, -dx): at (-4.1, 0.2) -> dx=-1.15, dz=0 -> angle = 0; at (-2.95, -1.0) -> dx=0, dz=-1.2 -> angle = PI/2
    const angle = Math.atan2(-dz, -dx);
    if (angle >= -0.15 && angle <= Math.PI * 0.62) {
      const t = Math.max(0, Math.min(1, angle / (Math.PI * 0.5)));
      const stairH = MEZZANINE_Y * (0.52 + 0.48 * t);
      if (Math.abs(stairH - currentY) < 1.45 || currentY > 1.0) {
        return stairH;
      }
    }
  }

  // Straight top landing run into mezzanine: x in [-2.95, -1.90], z in [-1.55, -0.35]
  if (x >= -2.95 && x <= -1.85 && z >= -1.55 && z <= -0.35 && currentY >= 1.8) {
    return MEZZANINE_Y;
  }

  if (currentY >= 2.0 && (onMezzDeck || onUpperBridge)) {
    return MEZZANINE_Y;
  }

  // Porch / Exterior slight step down (-0.08m outside 10x10 footprint)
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
    const playerBottom = ny + 0.25; // allow slight step clearance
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

  const nextY = getFloorHeightAt(nextX, nextZ, pos.y);
  return { x: nextX, y: nextY, z: nextZ };
}

/**
 * Determines which architectural zone the player is currently standing in.
 */
export function detectRoom(x: number, y: number, z: number): RoomDefinition {
  // Check mezzanine first if elevated
  if (y >= 2.2) {
    const mezz = ROOMS.find((r) => r.id === 'mezzanine')!;
    if (
      x >= mezz.bounds.minX &&
      x <= mezz.bounds.maxX &&
      z >= mezz.bounds.minZ &&
      z <= mezz.bounds.maxZ
    ) {
      return mezz;
    }
  }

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
