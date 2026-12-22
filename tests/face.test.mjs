import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attention } from '../js/face.js';

const face = (noseX) => {
  const points = [];
  points[0] = { x: 0, y: 0 };
  points[16] = { x: 100, y: 0 };
  points[30] = { x: noseX, y: 0 };
  return points;
};

test('attention falls as the face turns away, the same to both sides', () => {
  assert.equal(attention(face(50)), 1);
  assert.equal(attention(face(20)), 0.25);
  assert.equal(attention(face(80)), 0.25);
});
