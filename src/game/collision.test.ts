import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isInsideBox,
  makeCenterBox,
  resolveCircleCollisions,
  stepWithWallSliding,
} from './collision';

test('resolveCircleCollisions prevents entering a solid building box', () => {
  const tower = makeCenterBox(0, -20, 16, 12, 'skyscraper');
  const res = resolveCircleCollisions(0, -14.5, 0.8, [tower]);
  assert.equal(res.hit, true);
  assert.equal(isInsideBox(res.x, res.z, tower, 0.79), false);
  assert.ok(res.z >= -14 + 0.79);
});

test('stepWithWallSliding lets player slide smoothly along a skyscraper wall', () => {
  const wall = makeCenterBox(0, 0, 20, 4, 'wall');
  // Move diagonally into the front face of the wall
  const res = stepWithWallSliding(0, 3.0, 4.0, 1.5, 0.6, [wall]);
  assert.equal(res.hit, true);
  assert.ok(res.x > 3.5); // slid sideways freely!
  assert.ok(res.z >= 2.59); // stopped cleanly outside the wall
});

test('resolveCircleCollisions pushes out an entity trapped inside a box', () => {
  const box = makeCenterBox(10, 10, 10, 10);
  const res = resolveCircleCollisions(11, 14, 0.5, [box]);
  assert.equal(res.hit, true);
  assert.equal(isInsideBox(res.x, res.z, box, 0.49), false);
});
