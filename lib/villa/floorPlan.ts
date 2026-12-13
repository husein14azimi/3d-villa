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
  doorId?: string;
  blocksSight?: boolean;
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

export function toPersianDigits(value: string | number): string {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => persian[Number(d)]);
}

export function computeResponsiveFov(
  aspect: number,
  cameraMode: 'walk' | 'dollhouse',
  lensMode: 'normal' | 'wide'
): number {
  const safeAspect = Math.max(0.35, Math.min(2.6, aspect || 1));
  if (cameraMode === 'dollhouse') {
    if (safeAspect < 1) {
      const base = lensMode === 'wide' ? 82 : 72;
      return Math.min(86, Math.max(54, base - (safeAspect - 0.46) * 28));
    }
    return lensMode === 'wide' ? 68 : 54;
  }
  const targetHFovDeg = lensMode === 'wide' ? 104 : 88;
  const targetHFovRad = (targetHFovDeg * Math.PI) / 180;
  const vFovRad = 2 * Math.atan(Math.tan(targetHFovRad / 2) / safeAspect);
  const vFovDeg = (vFovRad * 180) / Math.PI;
  const minFov = lensMode === 'wide' ? 78 : 62;
  const maxFov = lensMode === 'wide' ? 108 : 94;
  return Math.max(minFov, Math.min(maxFov, vFovDeg));
}

export const ROOMS: RoomDefinition[] = [
  {
    id: 'lobby',
    code: '۱',
    name: 'لابی ورودی',
    persianName: 'لابی ورودی',
    areaSqm: 2.5,
    description: 'ورودی جنوب غربی با درب چوب بلوط، جعبه فیوز کل برق و آینه برنجی.',
    spawn: { x: -3.95, y: 0, z: 3.9, yaw: -Math.PI * 0.22 },
    bounds: { minX: -5.0, maxX: -3.05, minZ: 2.95, maxZ: 5.0 },
    mapRect: { x: 0, y: 78, w: 24, h: 22 },
    accentColor: '#d97706',
  },
  {
    id: 'stairs',
    code: '۲',
    name: 'فضای پله خمیده',
    persianName: 'پله دوبلکس',
    areaSqm: 8.0,
    description: 'پله تزئینی خمیده از چوب بلوط در راستای دیوار غربی.',
    spawn: { x: -3.95, y: 0, z: 2.55, yaw: 0 },
    bounds: { minX: -5.0, maxX: -3.05, minZ: -1.65, maxZ: 2.95 },
    mapRect: { x: 0, y: 31, w: 24, h: 47 },
    accentColor: '#b45309',
  },
  {
    id: 'living',
    code: '۳',
    name: 'نشیمن اصلی',
    persianName: 'نشیمن',
    areaSqm: 27.0,
    description: 'فضای نشیمن رو به استخر جلویی با فرش ایرانی، سماور برنجی و گرامافون وینیل.',
    spawn: { x: -1.05, y: 0, z: 4.15, yaw: Math.PI },
    bounds: { minX: -3.05, maxX: 1.15, minZ: -0.65, maxZ: 5.0 },
    mapRect: { x: 24, y: 44, w: 37, h: 56 },
    accentColor: '#0f766e',
  },
  {
    id: 'formal',
    code: '+۳',
    name: 'سالن پذیرایی',
    persianName: 'پذیرایی',
    areaSqm: 20.0,
    description: 'پذیرایی شرقی با پنجره قدی رو به استخر و تلویزیون هوشمند ۶۵ اینچ.',
    spawn: { x: 2.35, y: 0, z: 1.25, yaw: -Math.PI * 0.35 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -0.65, maxZ: 5.0 },
    mapRect: { x: 61, y: 44, w: 39, h: 56 },
    accentColor: '#0369a1',
  },
  {
    id: 'kitchen',
    code: '۴',
    name: 'آشپزخانه و ناهارخوری',
    persianName: 'آشپزخانه',
    areaSqm: 14.5,
    description: 'آشپزخانه مجهز با اجاق گاز ۴ شعله، اسپرسوساز، یخچال و میز ناهارخوری.',
    spawn: { x: 2.65, y: 0, z: -3.0, yaw: -0.25 },
    bounds: { minX: 1.15, maxX: 5.0, minZ: -5.0, maxZ: -0.65 },
    mapRect: { x: 61, y: 0, w: 39, h: 44 },
    accentColor: '#be123c',
  },
  {
    id: 'atrium',
    code: '۵',
    name: 'نورگیر و حیاط مرکزی',
    persianName: 'نورگیر',
    areaSqm: 3.0,
    description: 'پاسیوی شیشه‌ای با درخت زیتون، پروانه‌های در حال پرواز و آبنمای سنگی.',
    spawn: { x: -0.28, y: 0, z: -3.72, yaw: -Math.PI * 0.25 },
    bounds: { minX: -0.75, maxX: 1.15, minZ: -5.0, maxZ: -3.2 },
    mapRect: { x: 41, y: 0, w: 20, h: 19 },
    accentColor: '#15803d',
  },
  {
    id: 'wc',
    code: '۶',
    name: 'سرویس بهداشتی میهمان',
    persianName: 'توالت و روشویی',
    areaSqm: 3.0,
    description: 'فضای روشویی آینه‌دار با پرده حریم داخلی به سمت سرویس فرنگی و ایرانی.',
    spawn: { x: -0.9, y: 0, z: -1.28, yaw: -Math.PI * 0.5 },
    bounds: { minX: -1.45, maxX: 1.15, minZ: -1.85, maxZ: -0.65 },
    mapRect: { x: 35, y: 31, w: 26, h: 13 },
    accentColor: '#6d28d9',
  },
  {
    id: 'bedroom',
    code: '۷',
    name: 'اتاق خواب مستر',
    persianName: 'اتاق خواب',
    areaSqm: 14.0,
    description: 'اتاق خواب متصل به حمام اختصاصی و نورگیر شیشه‌ای با تخت دونفره و کمد بلوط.',
    spawn: { x: -2.0, y: 0, z: -2.75, yaw: Math.PI * 0.2 },
    bounds: { minX: -5.0, maxX: -0.75, minZ: -5.0, maxZ: -1.85 },
    mapRect: { x: 0, y: 0, w: 41, h: 31 },
    accentColor: '#4338ca',
  },
  {
    id: 'bathroom',
    code: '۸',
    name: 'حمام اختصاصی',
    persianName: 'حمام',
    areaSqm: 2.6,
    description: 'حمام داخل اتاق خواب با دوش بارانی شیشه‌ای، روشویی معلق و آینه انعکاسی.',
    spawn: { x: -0.15, y: 0, z: -2.55, yaw: -Math.PI * 0.4 },
    bounds: { minX: -0.75, maxX: 1.15, minZ: -3.2, maxZ: -1.85 },
    mapRect: { x: 41, y: 19, w: 20, h: 12 },
    accentColor: '#0284c7',
  },
  {
    id: 'garden',
    code: 'ح',
    name: 'حیاط جلویی و استخر',
    persianName: 'حیاط و استخر',
    areaSqm: 96.0,
    description: 'محوطه جنوبی روبه‌روی پنجره قدی نشیمن با استخر، تخت آفتاب‌گیر و باربیکیو.',
    spawn: { x: -2.3, y: 0, z: 6.0, yaw: -Math.PI * 0.78 },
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

export const VILLA_SECRETS: SecretSpec[] = [
  { id: 'house_fuse', roomId: 'lobby', title: 'قطع و وصل فیوز کل برق ویلا' },
  { id: 'tv_channel', roomId: 'formal', title: 'تغییر شبکه تلویزیون هوشمند' },
  { id: 'vinyl_play', roomId: 'living', title: 'پخش صفحه گرامافون وینیل' },
  { id: 'stove_ignite', roomId: 'kitchen', title: 'روشن کردن اجاق گاز' },
  { id: 'espresso_brew', roomId: 'kitchen', title: 'دم کردن اسپرسو تازه' },
  { id: 'fridge_open', roomId: 'kitchen', title: 'باز کردن یخچال استیل' },
  { id: 'atrium_fountain', roomId: 'atrium', title: 'روشن کردن آبنمای نورگیر' },
  { id: 'shower_toggle', roomId: 'bathroom', title: 'باز کردن دوش بارانی' },
];

/**
 * Static AABB colliders for structural walls, doors, non-walkable staircase sculpture,
 * and exterior swimming pool basin. Interior furniture and tables use ghost passthrough
 * so they never obstruct movement.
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
    doorId?: string,
    blocksSight = true
  ) => {
    c.push({ id, minX, maxX, minZ, maxZ, minY, maxY, doorId, blocksSight });
  };

  // --- EXTERIOR WALLS (10x10m perimeter) ---
  add('ext_north', -5.1, 5.1, -5.1, -4.85);
  add('ext_west', -5.1, -4.85, -5.1, 5.1);
  add('ext_east', 4.85, 5.1, -5.1, 5.1);
  // South wall (split around wide Front Entrance Doorway x: -4.58..-3.48)
  add('ext_south_w', -5.1, -4.58, 4.85, 5.1);
  // Panoramic South glass wall lets you see outside clearly (does not block sight!)
  add('ext_south_main', -3.48, 5.1, 4.85, 5.1, 0, WALL_HEIGHT, undefined, false);
  add('door_front', -4.58, -3.48, 4.85, 5.1, 0, 2.3, 'front_door', true);

  // --- INTERIOR WALLS (No Hallway: Bedroom #7 encloses East up to Atrium & En-suite Bath #8) ---
  // Bedroom 7 South wall: x -5.0..-1.38 with Bedroom Door right next to WC at x: -2.42..-1.52
  add('bed_south_w', -5.0, -2.42, -1.92, -1.78);
  add('door_bedroom', -2.42, -1.52, -1.92, -1.78, 0, 2.3, 'bedroom_door', true);
  add('bed_south_post', -1.52, -1.38, -1.92, -1.78);

  // Atrium 5 West glass wall (separating Bedroom 7 from Atrium 5, sliding glass door z: -4.60..-3.50)
  add('atrium_west_n', -0.82, -0.68, -5.0, -4.6, 0, WALL_HEIGHT, undefined, false);
  add('atrium_west_s', -0.82, -0.68, -3.5, -3.2, 0, WALL_HEIGHT, undefined, false);
  add('door_atrium', -0.82, -0.68, -4.6, -3.5, 0, 2.3, 'atrium_door', false);
  // Atrium 5 South wall (shared with Bath 8)
  add('atrium_south', -0.75, 1.15, -3.27, -3.13);
  // Core East Wall (Atrium glass + Bath 8 + WC 6 shared with Kitchen 4)
  add('core_east_atrium', 1.08, 1.22, -5.0, -3.2, 0, WALL_HEIGHT, undefined, false);
  add('core_east_wall', 1.08, 1.22, -3.2, -0.65);

  // En-suite Bath 8 West wall (opens directly inside Bedroom 7 at z: -3.02..-2.08!)
  add('bath_west_n', -0.82, -0.68, -3.2, -3.02);
  add('bath_west_s', -0.82, -0.68, -2.08, -1.85);
  add('door_bathroom', -0.82, -0.68, -3.02, -2.08, 0, 2.3, 'bathroom_door', true);
  // Bath 8 South wall (shared with WC 6)
  add('bath_south', -0.75, 1.15, -1.92, -1.78);

  // WC 6 North wall (solid wall shared with Bedroom 7 & Bath 8)
  add('wc_north', -1.45, -0.75, -1.92, -1.78);
  // WC 6 West wall with WC Outer Door right next to Bedroom Door (z: -1.72..-0.86 -> 0.86m clear)
  add('wc_west_n', -1.52, -1.38, -1.85, -1.72);
  add('door_wc_outer', -1.52, -1.38, -1.72, -0.86, 0, 2.3, 'wc_outer_door', true);
  add('wc_west_s', -1.52, -1.38, -0.86, -0.65);
  // WC 6 South wall
  add('wc_south', -1.45, 1.15, -0.75, -0.6);
  // WC 6 Inner partition nibs (curtain spans z: -1.68..-0.84 with ZERO door/collider!)
  add('wc_inner_n', -0.22, -0.08, -1.85, -1.68);
  add('wc_inner_s', -0.22, -0.08, -0.84, -0.65);

  // Decorative Curved Staircase Sculpture (Zone 2) + Wood Screen ("دید کور")
  add('stairs_sculpture', -5.0, -3.14, -1.7, 2.25, 0, WALL_HEIGHT, undefined, false);
  add('decor_screen', -3.16, -3.02, -1.65, -0.62, 0, 2.75, undefined, false);

  // South Front Swimming Pool Basin (visible directly through Living & Reception glass!)
  add('garden_pool_water', -1.65, 3.65, 6.65, 9.95, -0.5, 0.35, undefined, false);

  return c;
}

/**
 * Checks 2D line-of-sight between player camera and an object against solid opaque walls & closed doors.
 */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  colliders: ColliderBox[],
  openDoors: Record<string, boolean>
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) return true;

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (!box.blocksSight) continue;
    if (box.doorId && openDoors[box.doorId]) continue;

    // Slab intersection on [0.02, 0.96] so points flush with a wall face don't self-occlude
    let tMin = 0.02;
    let tMax = 0.96;

    if (Math.abs(dx) < 1e-6) {
      if (ax < box.minX || ax > box.maxX) continue;
    } else {
      const invDx = 1 / dx;
      let t1 = (box.minX - ax) * invDx;
      let t2 = (box.maxX - ax) * invDx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (az < box.minZ || az > box.maxZ) continue;
    } else {
      const invDz = 1 / dz;
      let t1 = (box.minZ - az) * invDz;
      let t2 = (box.maxZ - az) * invDz;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    if (tMin <= tMax) return false;
  }

  return true;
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
  if (x < -5.05 || x > 5.05 || z < -5.05 || z > 5.05) {
    return ROOMS.find((r) => r.id === 'garden')!;
  }

  const priorityOrder: RoomId[] = [
    'lobby',
    'atrium',
    'bathroom',
    'bedroom',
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
  roomsVisited: number,
  secretsTriggered: number
): { percentage: number; rank: string } {
  const total = DISCOVERABLE_GROUND_ROOMS.length + VILLA_SECRETS.length;
  const done = roomsVisited + secretsTriggered;
  const percentage = Math.min(100, Math.round((done / total) * 100));

  let rank = 'میهمان تازه‌وارد';
  if (percentage >= 100) rank = 'معمار ارشد ویلا';
  else if (percentage >= 75) rank = 'خبره معماری داخلی';
  else if (percentage >= 45) rank = 'کاوشگر کنجکاو';
  else if (percentage >= 15) rank = 'بازدیدکننده خوش‌ذوق';

  return { percentage, rank };
}
