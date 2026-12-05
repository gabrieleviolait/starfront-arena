import test from 'node:test';
import assert from 'node:assert/strict';
import {length, makeWorld, spawn, step, sub, BARRAGE_RULES} from '../public/sim.js';
import {zoneName} from '../public/maps.js';

test('a carrier bot climbs through the forward shaft to reach the upper deck', () => {
  const world = makeWorld('carrier');
  const bot = spawn(world, 'bot', 'Bot', 'heavy', true);
  const target = spawn(world, 'target', 'Target', 'heavy');
  Object.assign(bot, {pos: [-200, 0, -200], yaw: Math.PI / 2, vel: [0, 0, 0], protect: 100});
  Object.assign(target, {pos: [40, 149, -215], vel: [0, 0, 0], anchored: true, protect: 100});

  const zones = new Set();
  for (let tick = 0; tick < 600 && !zones.has('Sala osservazione'); tick++) {
    step(world);
    zones.add(zoneName(bot.pos));
  }
  assert.ok(zones.has('Pozzo di prua'));
  assert.ok(zones.has('Sala osservazione'));
});

test('carrier bots break away from a head-on pass and stay in flight', () => {
  const world = makeWorld('carrier');
  const first = spawn(world, 'first', 'First', 'assault', true);
  const second = spawn(world, 'second', 'Second', 'assault', true);
  // Isolate normal dogfight steering: a simultaneous point-blank Missile Storm
  // can kill both pilots before the pass, which is not an avoidance failure.
  Object.assign(first, {pos: [-200, 0, -250], yaw: Math.PI, vel: [0, 0, 45], protect: 0, skillCd: BARRAGE_RULES.cooldown});
  Object.assign(second, {pos: [-200, 0, -145], yaw: 0, vel: [0, 0, -45], protect: 0, skillCd: BARRAGE_RULES.cooldown});

  let closest = Infinity;
  for (let tick = 0; tick < 60; tick++) {
    step(world);
    closest = Math.min(closest, length(sub(first.pos, second.pos)));
    assert.ok(!first.wallContact && !second.wallContact);
    assert.ok(!first.dead && !second.dead, 'both pilots must remain alive during the steering trial');
  }
  assert.ok(closest > 22);
  assert.ok(length(sub(first.pos, second.pos)) > 90,JSON.stringify({closest,final:length(sub(first.pos,second.pos)),first:first.pos,second:second.pos,velocities:[first.vel,second.vel],vertical:Math.max(Math.abs(first.pos[1]),Math.abs(second.pos[1])),fired:world.events.some(e=>e.type==='fire'),deaths:[first.deaths,second.deaths]}));
  assert.ok(Math.max(Math.abs(first.pos[1]), Math.abs(second.pos[1])) > 8);
  assert.ok(world.events.some(event => event.type === 'fire'));
});

test('carrier bots use the lower tunnel and its shafts to reach targets', () => {
  for (const [start, targetPos, passage] of [
    [[-200, 0, 230], [-180, -154, 245], 'Pozzo inferiore di poppa'],
    [[-200, -154, 263], [-180, -154, -455], 'Tunnel di servizio'],
    [[-200, -154, -465], [-180, 0, -445], 'Pozzo inferiore di prua'],
  ]) {
    const world = makeWorld('carrier');
    const bot = spawn(world, 'bot', 'Bot', 'heavy', true);
    const target = spawn(world, 'target', 'Target', 'heavy');
    Object.assign(bot, {pos: start, yaw: 0, vel: [0, 0, 0], protect: 100});
    Object.assign(target, {pos: targetPos, vel: [0, 0, 0], anchored: true, protect: 100});

    const destination = zoneName(targetPos);
    const visited = new Set();
    for (let tick = 0; tick < 1000 && !visited.has(destination); tick++) {
      step(world);
      visited.add(zoneName(bot.pos));
    }
    assert.ok(visited.has(passage));
    assert.ok(visited.has(destination));
  }
});

test('a carrier bot climbs from the bridge to the crown observatory', () => {
  const world = makeWorld('carrier');
  const bot = spawn(world, 'bot', 'Bot', 'heavy', true);
  const target = spawn(world, 'target', 'Target', 'heavy');
  Object.assign(bot, {pos: [0, 149, 10], yaw: 0, vel: [0, 0, 0], protect: 100});
  Object.assign(target, {pos: [-10, 359, -180], vel: [0, 0, 0], anchored: true, protect: 100});
  const visited = new Set();
  for (let tick = 0; tick < 600 && !visited.has('Osservatorio della Corona'); tick++) {
    step(world);
    visited.add(zoneName(bot.pos));
  }
  assert.ok(visited.has('Pozzo della Corona'));
  assert.ok(visited.has('Osservatorio della Corona'));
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

test('bots split up when a second target is nearly as close', () => {
  function turnWithWingman(hasWingman) {
    const world = makeWorld('space');
    const primary = spawn(world, 'primary', 'Primary');
    const alternate = spawn(world, 'alternate', 'Alternate');
    Object.assign(primary, {pos: [0, 0, -120], anchored: true, vel: [0, 0, 0], protect: 0});
    Object.assign(alternate, {pos: [160, 0, -156], anchored: true, vel: [0, 0, 0], protect: 0});

    if (hasWingman) {
      const wingman = spawn(world, 'wingman', 'Wingman', 'assault', true);
      Object.assign(wingman, {pos: [-130, 0, 120], yaw: 0, pitch: 0, vel: [0, 0, -24]});
    }
    const bot = spawn(world, 'bot', 'Bot', 'assault', true);
    Object.assign(bot, {pos: [130, 0, 120], yaw: 0, pitch: 0, vel: [0, 0, -24]});

    step(world);
    return Math.sin(bot.yaw);
  }

  assert.ok(turnWithWingman(false) < 0);
  assert.ok(turnWithWingman(true) > 0);
});
