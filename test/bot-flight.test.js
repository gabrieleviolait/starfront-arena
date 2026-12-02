import test from 'node:test';
import assert from 'node:assert/strict';
import {length, makeWorld, spawn, step, sub} from '../public/sim.js';

test('carrier bots break away from a head-on pass and stay in flight', () => {
  const world = makeWorld('carrier');
  const first = spawn(world, 'first', 'First', 'assault', true);
  const second = spawn(world, 'second', 'Second', 'assault', true);
  Object.assign(first, {pos: [-200, 0, -250], yaw: Math.PI, vel: [0, 0, 45], protect: 0});
  Object.assign(second, {pos: [-200, 0, -145], yaw: 0, vel: [0, 0, -45], protect: 0});

  let closest = Infinity;
  for (let tick = 0; tick < 60; tick++) {
    step(world);
    closest = Math.min(closest, length(sub(first.pos, second.pos)));
    assert.ok(!first.wallContact && !second.wallContact);
  }
  assert.ok(closest > 22);
  assert.ok(length(sub(first.pos, second.pos)) > 90);
  assert.ok(Math.max(Math.abs(first.pos[1]), Math.abs(second.pos[1])) > 8);
  assert.ok(world.events.some(event => event.type === 'fire'));
});

test('bots separate even when they start at the same position and heading', () => {
  const world = makeWorld('carrier');
  const first = spawn(world, 'first', 'First', 'assault', true);
  const second = spawn(world, 'second', 'Second', 'assault', true);
  for (const bot of [first, second]) {
    Object.assign(bot, {pos: [-200, 0, -200], yaw: 0, vel: [0, 0, -35]});
  }

  for (let tick = 0; tick < 24; tick++) step(world);
  assert.ok(length(sub(first.pos, second.pos)) > 25);
});

test('a lone heavy bot turns ahead of the carrier hull and resumes cruising', () => {
  const world = makeWorld('carrier');
  const bot = spawn(world, 'heavy', 'Heavy', 'heavy', true);
  Object.assign(bot, {pos: [-200, 35, -257], yaw: 0, pitch: .25, vel: [0, 12, -38]});

  for (let tick = 0; tick < 60; tick++) {
    step(world);
    assert.ok(!bot.wallContact);
  }
  assert.ok(length(bot.vel) > 25);
  assert.ok(bot.pos[0] > -170);
});
