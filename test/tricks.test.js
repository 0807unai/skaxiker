import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, score, createDetector } from '../www/tricks.js';

test('nombres de trucos', () => {
  assert.equal(classify({ x: 0, y: 20, z: 10 }), null);
  assert.equal(classify({ x: 0, y: 350, z: 0 }).name, 'Kickflip');
  assert.equal(classify({ x: 0, y: -720, z: 0 }).name, 'Double Kickflip');
  assert.equal(classify({ x: 0, y: 0, z: 180 }).name, 'Shove-it');
  assert.equal(classify({ x: 0, y: 0, z: 360 }).name, '360 Shove-it');
  assert.equal(classify({ x: 0, y: 360, z: 180 }).name, 'Varial Kickflip');
  assert.equal(classify({ x: 0, y: 360, z: 360 }).name, 'Tre Flip');
  assert.equal(classify({ x: 360, y: 0, z: 0 }).name, 'Impossible');
});

test('puntos: velocidad y combo multiplican', () => {
  assert.equal(score(100, 0, 1), 100);
  assert.equal(score(100, 720, 1), 200);
  assert.equal(score(100, 720, 3), 600);
  assert.equal(score(100, 99999, 1), 300); // bonus de velocidad con tope
});

test('detector: un kickflip de 0,5 s a 720º/s', () => {
  const d = createDetector();
  const dt = 1 / 60;
  let out = null;
  for (let i = 0; i < 30; i++) out = d.update({ x: 0, y: 720, z: 0 }, dt) || out;
  assert.equal(out, null);
  for (let i = 0; i < 20 && !out; i++) out = d.update({ x: 0, y: 0, z: 0 }, dt);
  assert.ok(out);
  assert.ok(Math.abs(out.rot.y - 360) < 15, `giro y = ${out.rot.y}`);
  assert.equal(classify(out.rot).name, 'Kickflip');
  assert.ok(out.avgSpeed > 650);
});

test('detector: movimiento lento se ignora', () => {
  const d = createDetector();
  for (let i = 0; i < 120; i++) assert.equal(d.update({ x: 50, y: 100, z: 30 }, 1 / 60), null);
});
