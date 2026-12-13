import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOMS,
  GOLDEN_KEYS,
  VILLA_SECRETS,
  DISCOVERABLE_GROUND_ROOMS,
  PLAYER_RADIUS,
  buildVillaColliders,
  computeResponsiveFov,
  detectRoom,
  getFloorHeightAt,
  resolveMovement,
  calculateDiscoveryScore,
  toPersianDigits,
} from './floorPlan.ts';

test('detectRoom accurately resolves all single-story plan zones and garden', () => {
  assert.equal(detectRoom(-4.0, 0, 4.0).id, 'lobby');
  assert.equal(detectRoom(-3.95, 0, 2.55).id, 'stairs');
  assert.equal(detectRoom(-1.05, 0, 3.05).id, 'living');
  assert.equal(detectRoom(3.0, 0, 2.1).id, 'formal');
  assert.equal(detectRoom(2.8, 0, -3.0).id, 'kitchen');
  assert.equal(detectRoom(0.0, 0, -4.0).id, 'atrium');
  assert.equal(detectRoom(-0.82, 0, -1.25).id, 'wc');
  assert.equal(detectRoom(-3.5, 0, -3.5).id, 'bedroom');
  assert.equal(detectRoom(0.0, 0, -2.5).id, 'bathroom');
  assert.equal(detectRoom(0, 0, 7.5).id, 'garden');
  assert.equal(ROOMS.some((r) => (r.id as string) === 'mezzanine'), false);
});

test('every room spawn coordinate sits cleanly outside solid colliders', () => {
  const colliders = buildVillaColliders();
  for (const room of ROOMS) {
    const { x, y, z } = room.spawn;
    const playerBottom = y + 0.25;
    const playerTop = y + 1.62;
    for (const box of colliders) {
      if (box.doorId) continue;
      if (playerTop <= box.minY || playerBottom >= box.maxY) continue;
      const cx = Math.max(box.minX, Math.min(x, box.maxX));
      const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dist = Math.hypot(x - cx, z - cz);
      assert.ok(
        dist >= PLAYER_RADIUS,
        `Spawn for room "${room.id}" (${x}, ${y}, ${z}) overlaps collider "${box.id}" (dist=${dist.toFixed(3)})`
      );
    }
  }
});

test('villa keeps single-story floor height and blocks walking onto decorative staircase', () => {
  assert.equal(getFloorHeightAt(-1.0, 2.0), 0);
  assert.equal(getFloorHeightAt(-3.5, -3.5), 0);
  assert.equal(getFloorHeightAt(0, 7.5), -0.06);

  const colliders = buildVillaColliders();
  const atFoot = { x: -3.95, y: 0, z: 2.55 };
  const tryClimb = resolveMovement(atFoot, 0, -0.6, colliders, {});
  assert.equal(tryClimb.y, 0);
  assert.ok(tryClimb.z >= 2.25, `Expected decorative stairs to block climbing past z=2.25, got ${tryClimb.z}`);
});

test('player can walk unobstructed from Living Hall straight through Bedroom Door into Bedroom 7', () => {
  const colliders = buildVillaColliders();
  let pos = { x: -2.55, y: 0, z: 0.1 }; // North Living Hall approaching Bedroom corridor
  const openDoors = { bedroom_door: true };

  // Walk straight North along x = -2.55 into Bedroom 7
  for (let step = 0; step < 30; step++) {
    pos = resolveMovement(pos, 0, -0.1, colliders, openDoors);
  }

  assert.ok(
    pos.z <= -2.5,
    `Expected unobstructed walk through bedroom entrance into bedroom (z <= -2.5), stopped at z=${pos.z.toFixed(2)}`
  );
  assert.equal(detectRoom(pos.x, pos.y, pos.z).id, 'bedroom');
});

test('resolveMovement blocks closed doors and lets player pass when door opens', () => {
  const colliders = buildVillaColliders();
  const start = { x: -4.0, y: 0, z: 4.55 };

  const blocked = resolveMovement(start, 0, 0.5, colliders, { front_door: false });
  assert.equal(blocked.z, start.z);

  const passed = resolveMovement(start, 0, 0.5, colliders, { front_door: true });
  assert.ok(passed.z > start.z);
});

test('discovery score calculates percentage and Persian architectural rank accurately', () => {
  assert.equal(GOLDEN_KEYS.length, 10);
  assert.equal(DISCOVERABLE_GROUND_ROOMS.length, 9);
  assert.equal(VILLA_SECRETS.length, 8);
  assert.deepEqual(calculateDiscoveryScore(0, 0, 0), {
    percentage: 0,
    rank: 'میهمان تازه‌وارد',
  });
  assert.deepEqual(calculateDiscoveryScore(10, 9, 8), {
    percentage: 100,
    rank: 'معمار ارشد ویلا',
  });
});

test('computeResponsiveFov widens portrait phone FOV and supports wide lens toggle', () => {
  const desktopNormal = computeResponsiveFov(16 / 9, 'walk', 'normal');
  const phonePortraitNormal = computeResponsiveFov(390 / 844, 'walk', 'normal');
  const phonePortraitWide = computeResponsiveFov(390 / 844, 'walk', 'wide');
  const dollhousePortrait = computeResponsiveFov(390 / 844, 'dollhouse', 'normal');

  assert.ok(phonePortraitNormal > desktopNormal + 20);
  assert.ok(phonePortraitWide > phonePortraitNormal);
  assert.ok(dollhousePortrait >= 70);
  assert.equal(toPersianDigits('10/2026'), '۱۰/۲۰۲۶');
});
