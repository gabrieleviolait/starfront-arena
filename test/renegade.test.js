import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,spawn,makeWorld,FLIGHT_VERSION,ATTACK_RANGES} from '../public/sim.js';
import {SHIP_NOZZLES} from '../public/ship-engines.js';
import {shipLamps} from '../public/ship-lights.js';
import {SHIP_MATERIALS,COCKPIT_TINTS} from '../public/ship-materials.js';
import {PROFILES} from '../public/ship-radar.js';
import {PLASMA_PROFILES} from '../public/plasma.js';
import {readFileSync} from 'node:fs';
test('Renegade is a seventh independent selectable and networked class',()=>{
 assert.equal(FLIGHT_VERSION,31);assert.equal(Object.keys(SHIPS).length,7);
 const p=spawn(makeWorld(),'r','R','renegade');
 assert.equal(p.ship,'renegade');assert.equal(p.hp,105);assert.equal(p.shield,75);
 assert.ok(SHIPS.renegade.turn>SHIPS.raptor.turn&&SHIPS.renegade.damage<SHIPS.raptor.damage);
 for(const lookup of [SHIP_MATERIALS,COCKPIT_TINTS,PROFILES,PLASMA_PROFILES,ATTACK_RANGES])assert.ok(lookup.renegade);
 for(const mode of ['asset','procedural','canvas']){
  assert.equal(SHIP_NOZZLES.renegade[mode].length,3);
  assert.equal(shipLamps('renegade',mode).length,4);
 }
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/data-ship="renegade"><b>07 \/ RENEGADE/);
 const renderer=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(renderer,/\['renegade','raven',9.4\]/);
 assert.match(renderer,/if\(legacy\)\{/);
});
