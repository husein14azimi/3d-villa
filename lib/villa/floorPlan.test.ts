import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOMS,
  GOLDEN_KEYS,
  VILLA_SECRETS,
  MEZZANINE_Y,
  PLAYER_RADIUS,
  buildVillaColliders,
  detectRoom,
  getFloorHeightAt,
  resolveMovement,
  calculateDiscoveryScore,
} from './floorPlan';

test('detectRoom accurately resolves all 8 ground rooms, +3 lounge, mezzanine, and garden', () => {
  assert.equal(detectRoom(-4.0, 0, 4.0).id, 'lobby');
  assert.equal(detectRoom(-4.0, 0.5, 1.5).id, 'stairs');
  assert.equal(detectRoom(-1.3, 0, 2.1).id, 'living');
  assert.equal(detectRoom(3.0, 0, 2.1).id, 'formal');
  assert.equal(detectRoom(2.8, 0, -3.0).id, 'kitchen');
  assert.equal(detectRoom(0.0, 0, -4.0).id, 'atrium');
  assert.equal(detectRoom(-1.2, 0, -1.2).id, 'wc');
  assert.equal(detectRoom(-3.5, 0, -3.5).id, 'bedroom');
  assert.equal(detectRoom(0.0, 0, -2.5).id, 'bathroom');
  assert.equal(detectRoom(-3.2, MEZZANINE_Y, 0.9).id, 'mezzanine');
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

test('curved duplex staircase rises smoothly from ground to mezzanine height', () => {
  const hStart = getFloorHeightAt(-4.0, 2.6, 0);
  const hMid = getFloorHeightAt(-4.0, 1.2, hStart);
  const hCurve = getFloorHeightAt(-3.6, -0.4, hMid);
  const hTop = getFloorHeightAt(-2.4, -1.0, 2.3);
  assert.ok(hStart < 0.2, `Expected near 0 at stair foot, got ${hStart}`);
  assert.ok(hMid > hStart && hMid < 1.6, `Expected mid height, got ${hMid}`);
  assert.ok(hCurve > hMid, `Expected rising curve height, got ${hCurve}`);
  assert.equal(hTop, MEZZANINE_Y);
});

test('resolveMovement blocks closed doors and lets player pass when door opens', () => {
  const colliders = buildVillaColliders();
  const start = { x: -4.0, y: 0, z: 4.55 };

  // Closed front door should stop south movement across z = 4.9
  const blocked = resolveMovement(start, 0, 0.5, colliders, { front_door: false });
  assert.equal(blocked.z, start.z);

  // Open front door lets player step south onto the porch
  const passed = resolveMovement(start, 0, 0.5, colliders, { front_door: true });
  assert.ok(passed.z > start.z);
});

test('discovery score calculates percentage and architectural rank accurately', () => {
  assert.equal(GOLDEN_KEYS.length, 10);
  assert.equal(VILLA_SECRETS.length, 8);
  assert.deepEqual(calculateDiscoveryScore(0, 0, 0), {
    percentage: 0,
    rank: 'First-Time Guest',
  });
  assert.deepEqual(calculateDiscoveryScore(10, 10, 8), {
    percentage: 100,
    rank: 'Master Villa Architect',
  });
});
