import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOMS,
  VILLA_SECRETS,
  DISCOVERABLE_GROUND_ROOMS,
  PLAYER_RADIUS,
  buildVillaColliders,
  computeResponsiveFov,
  detectRoom,
  getFloorHeightAt,
  hasLineOfSight,
  resolveMovement,
  calculateDiscoveryScore,
  toPersianDigits,
} from './floorPlan.ts';

test('detectRoom resolves all hallway-free ground floor zones and South garden', () => {
  assert.equal(detectRoom(-4.0, 0, 4.0).id, 'lobby');
  assert.equal(detectRoom(-3.95, 0, 2.55).id, 'stairs');
  assert.equal(detectRoom(-1.05, 0, 3.05).id, 'living');
  assert.equal(detectRoom(3.0, 0, 2.1).id, 'formal');
  assert.equal(detectRoom(2.8, 0, -3.0).id, 'kitchen');
  assert.equal(detectRoom(0.0, 0, -4.0).id, 'atrium');
  assert.equal(detectRoom(-0.82, 0, -1.25).id, 'wc');
  assert.equal(detectRoom(-3.5, 0, -3.5).id, 'bedroom');
  assert.equal(detectRoom(-1.2, 0, -3.5).id, 'bedroom'); // expanded bedroom without hallway
  assert.equal(detectRoom(0.0, 0, -2.5).id, 'bathroom');
  assert.equal(detectRoom(0, 0, 7.5).id, 'garden');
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

test('bathroom #8 is en-suite inside bedroom #7 and WC curtain has no door blocker', () => {
  const colliders = buildVillaColliders();
  let pos = { x: -1.97, y: 0, z: -0.9 }; // North living hall right beside adjacent Bedroom & WC doors
  const openDoors = { bedroom_door: true, bathroom_door: true };

  // Walk straight North into Bedroom 7
  for (let i = 0; i < 16; i++) {
    pos = resolveMovement(pos, 0, -0.1, colliders, openDoors);
  }
  assert.equal(detectRoom(pos.x, pos.y, pos.z).id, 'bedroom');

  // From inside Bedroom 7, walk East through Bathroom door into En-suite Bathroom 8
  for (let i = 0; i < 20; i++) {
    pos = resolveMovement(pos, 0.1, 0, colliders, openDoors);
  }
  assert.equal(detectRoom(pos.x, pos.y, pos.z).id, 'bathroom');

  // Inside WC 6, walk seamlessly through the inner privacy curtain (x = -0.15, z = -1.26)
  let wcPos = { x: -0.8, y: 0, z: -1.26 };
  for (let i = 0; i < 14; i++) {
    wcPos = resolveMovement(wcPos, 0.1, 0, colliders, {});
  }
  assert.ok(wcPos.x > 0.4, `Expected unobstructed walk through WC curtain, stopped at x=${wcPos.x.toFixed(2)}`);
});

test('furniture and tables allow ghost passthrough while walls, stairs, and pool block', () => {
  const colliders = buildVillaColliders();
  // Walk right through Living coffee table (-1.05, 2.1) & sofas
  let pos = { x: -2.4, y: 0, z: 2.1 };
  for (let i = 0; i < 26; i++) {
    pos = resolveMovement(pos, 0.1, 0, colliders, {});
  }
  assert.ok(pos.x > 0.1, `Expected ghost passthrough over furniture/tables, stopped at x=${pos.x.toFixed(2)}`);

  // Decorative stairs still block
  const atFoot = { x: -3.95, y: 0, z: 2.55 };
  const tryClimb = resolveMovement(atFoot, 0, -0.6, colliders, {});
  assert.equal(getFloorHeightAt(-1.0, 2.0), 0);
  assert.ok(tryClimb.z >= 2.25);

  // South front pool water blocks walking into pool basin
  const poolEdge = { x: 1.0, y: -0.06, z: 6.35 };
  const intoPool = resolveMovement(poolEdge, 0, 0.6, colliders, {});
  assert.ok(intoPool.z <= 6.65);
});

test('hasLineOfSight respects opaque walls & closed doors but passes open doors and glass', () => {
  const colliders = buildVillaColliders();
  assert.equal(hasLineOfSight(-1.0, 2.0, 1.0, 8.0, colliders, {}), true); // South panoramic glass
  assert.equal(hasLineOfSight(-1.5, -2.55, 0.5, -2.55, colliders, { bathroom_door: false }), false);
  assert.equal(hasLineOfSight(-1.5, -2.55, 0.5, -2.55, colliders, { bathroom_door: true }), true);
});

test('discovery score calculates percentage and Persian rank without keys', () => {
  assert.equal(DISCOVERABLE_GROUND_ROOMS.length, 9);
  assert.equal(VILLA_SECRETS.length, 8);
  assert.deepEqual(calculateDiscoveryScore(0, 0), {
    percentage: 0,
    rank: 'میهمان تازه‌وارد',
  });
  assert.deepEqual(calculateDiscoveryScore(9, 8), {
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
