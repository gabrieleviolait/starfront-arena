import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS, mapFlightClear, mapSpawnCandidates} from '../public/maps.js';
import {SHIPS, TICK, add, basis, length, makeWorld, mul, spawn, step, sub} from '../public/sim.js';

test('respawn maximizes the distance to the nearest living opponent on every map', () => {
  for (const map of Object.keys(MAPS)) {
    const world = makeWorld(map);
    world.time = 73;
    const first = spawn(world, 'first', 'First');
    const second = spawn(world, 'second', 'Second');
    const pilot = spawn(world, 'pilot', 'Pilot', 'interceptor', true);
    const wreck = spawn(world, 'wreck', 'Wreck');
    const enemies = [first, second];
    for (const enemy of enemies) enemy.anchored = true;
    const nearest = pos => Math.min(...enemies.map(enemy => length(sub(enemy.pos, pos))));
    const ship = SHIPS[pilot.ship];

    const best = [...mapSpawnCandidates(map, 0, true)]
      .filter(({pos, yaw, pitch = 0}) => {
        const departure = add(pos, mul(basis(yaw, pitch).f, ship.minSpeed));
        return mapFlightClear(map, pos, pos, ship.radius + 2, world.time + TICK) &&
          mapFlightClear(map, pos, departure, ship.radius + 2, world.time + TICK);
      })
      .sort((a, b) => nearest(b.pos) - nearest(a.pos))[0];

    Object.assign(wreck, {pos: best.pos, dead: 2, wreckGrounded: true});
    Object.assign(pilot, {dead: TICK / 2, deaths: 1, wreckGrounded: true});
    step(world);

    assert.equal(pilot.dead, 0, map);
    assert.ok(pilot.protect > 0, map);
    assert.ok(Math.abs(nearest(pilot.pos) - nearest(best.pos)) < 1e-8, map);
    assert.ok(mapFlightClear(map, pilot.pos, add(pilot.pos, pilot.vel), ship.radius, world.time), map);
    assert.ok(world.events.some(event => event.type === 'spawn' && event.id === pilot.id), map);
  }
});
