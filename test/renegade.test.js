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
 assert.ok(Number.isInteger(FLIGHT_VERSION)&&FLIGHT_VERSION>=51);assert.equal(Object.keys(SHIPS).length,8);
 const p=spawn(makeWorld(),'r','R','renegade');
 assert.equal(p.ship,'renegade');assert.equal(p.hp,105);assert.equal(p.shield,85);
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

test('Raptor and Renegade revised flight balance',()=>{const r=SHIPS.raptor,n=SHIPS.renegade;assert.deepEqual([r.speed,r.boost,r.turn,r.shield,r.hp,r.damage],[84,159,1.68,85,92,39]);assert.deepEqual([n.speed,n.boost,n.turn,n.shield,n.hp,n.damage],[90,167,1.78,85,105,27]);});
